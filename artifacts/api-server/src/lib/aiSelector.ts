/**
 * AI Product Selector for Bidally AI.
 *
 * Uses Claude to parse natural-language scope into structured cabinet
 * requirements, then resolves each requirement against the seeded
 * cabinet_library via deterministic search. If Claude fails or returns
 * unusable output, falls back to a pure keyword search.
 */
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db, cabinetLibraryTable } from "@workspace/db";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { logger } from "./logger";
import { calculateLineCost, type CabinetProduct, type LineCostResult } from "./estimationEngine";
import { loadRates } from "./rateLoader";

const MODEL = "claude-sonnet-4-20250514";

const RequirementZ = z.object({
  cabinetType: z.string(),
  quantity: z.number().int().min(1).default(1),
  notes: z.string().optional().default(""),
  suggestedSearch: z.string().optional().default(""),
});
const RequirementsArray = z.array(RequirementZ);

export interface ScopeRequest {
  description: string;
  projectType: string;
  awiGrade: string;
  roomType?: string;
  stylePreference?: string;
  budgetHintUsd?: number;
  laborZone: string;
  isUnion?: boolean;
  isPrevailingWage?: boolean;
  isRush?: boolean;
}

export interface MatchedRequirement {
  requirement: z.infer<typeof RequirementZ>;
  matches: Array<{
    product: typeof cabinetLibraryTable.$inferSelect;
    priced: LineCostResult;
  }>;
}

function makeClient(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  return new Anthropic({ apiKey });
}

function rowToProduct(row: typeof cabinetLibraryTable.$inferSelect): CabinetProduct {
  const n = (v: unknown) => Number(v as string);
  return {
    productId: row.productId,
    description: row.description,
    cabinetClass: row.cabinetClass,
    doorStyle: row.doorStyle,
    materialClass: row.materialClass,
    doors: row.doors,
    drawers: row.drawers,
    pulls: row.pulls,
    shelfPins: row.shelfPins,
    sheetAreaSqm: n(row.sheetAreaSqm),
    edgeLengthM: n(row.edgeLengthM),
    prodHrs: n(row.prodHrs),
    installHrs: n(row.installHrs),
    awiGrade: row.awiGrade,
  };
}

async function callClaudeForRequirements(req: ScopeRequest): Promise<z.infer<typeof RequirementsArray> | null> {
  const client = makeClient();
  if (!client) {
    logger.warn("ANTHROPIC_API_KEY not set — falling back to keyword scope generation");
    return null;
  }
  const system =
    "You are a millwork estimation AI. Given a room description, extract: room type, cabinet types needed, " +
    "quantities, dimensions (if mentioned), AWI grade, door style, material preference, and any special notes. " +
    'Return a JSON array of: { cabinetType, quantity, notes, suggestedSearch }. ' +
    "suggestedSearch is a short keyword string to look up in the cabinet library. " +
    "Only output JSON. No preamble. No code fences.";

  const user = JSON.stringify({
    description: req.description,
    projectType: req.projectType,
    awiGrade: req.awiGrade,
    roomType: req.roomType,
    stylePreference: req.stylePreference,
    budgetHintUsd: req.budgetHintUsd,
  });

  try {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = resp.content
      .filter((c) => c.type === "text")
      .map((c) => (c as { type: "text"; text: string }).text)
      .join("\n")
      .trim();
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned);
    const validated = RequirementsArray.safeParse(parsed);
    if (!validated.success) {
      logger.warn({ issues: validated.error.issues }, "Claude scope output failed validation");
      return null;
    }
    return validated.data;
  } catch (err) {
    logger.error({ err }, "Claude scope generation failed");
    return null;
  }
}

function keywordFallbackRequirements(req: ScopeRequest): z.infer<typeof RequirementsArray> {
  // Minimal deterministic fallback — surface a few generic items from category
  const base: Record<string, string[]> = {
    Hospitality: ["Headboard", "TV Console", "Minibar", "Closet", "Bathroom Vanity"],
    Residential: ["Base Cabinet", "Wall Cabinet", "Vanity"],
    Healthcare: ["Nurse Station", "Exam Room", "Reception"],
    Education: ["Classroom Cabinet", "Library"],
    Retail: ["Display Cabinet", "Reception"],
    "Commercial Office": ["Reception", "Office Storage"],
    Specialty: ["Custom Cabinet"],
  };
  const items = base[req.projectType] ?? base.Hospitality;
  return items.map((t) => ({ cabinetType: t, quantity: 1, notes: "Auto-fallback (no AI)", suggestedSearch: t }));
}

async function findMatches(search: string, awiGrade: string, projectType: string, limit = 3) {
  const tokens = search
    .split(/\s+/)
    .filter((t) => t.length >= 3)
    .slice(0, 4);

  const tokenConds = tokens.length
    ? or(
        ...tokens.flatMap((t) => [
          ilike(cabinetLibraryTable.description, `%${t}%`),
          ilike(cabinetLibraryTable.subCategory, `%${t}%`),
          ilike(cabinetLibraryTable.cabinetClass, `%${t}%`),
        ]),
      )
    : undefined;

  // Try: exact category + tokens + AWI
  let rows = await db
    .select()
    .from(cabinetLibraryTable)
    .where(
      and(
        eq(cabinetLibraryTable.category, projectType),
        eq(cabinetLibraryTable.awiGrade, awiGrade),
        tokenConds ?? sql`TRUE`,
      ),
    )
    .limit(limit);
  if (rows.length > 0) return rows;

  // Fallback: category + tokens (any AWI)
  rows = await db
    .select()
    .from(cabinetLibraryTable)
    .where(and(eq(cabinetLibraryTable.category, projectType), tokenConds ?? sql`TRUE`))
    .limit(limit);
  if (rows.length > 0) return rows;

  // Fallback: tokens only
  if (tokenConds) {
    rows = await db.select().from(cabinetLibraryTable).where(tokenConds).limit(limit);
    if (rows.length > 0) return rows;
  }

  // Last resort: any product in category
  return db
    .select()
    .from(cabinetLibraryTable)
    .where(eq(cabinetLibraryTable.category, projectType))
    .orderBy(desc(cabinetLibraryTable.sheetAreaSqm))
    .limit(limit);
}

export async function generateScope(req: ScopeRequest): Promise<{
  requirements: MatchedRequirement[];
  totalEstimatedSell: number;
  aiUsed: boolean;
}> {
  const claudeOut = await callClaudeForRequirements(req);
  const aiUsed = claudeOut !== null;
  const requirements = claudeOut ?? keywordFallbackRequirements(req);

  const rates = await loadRates();
  const projectSettings = {
    laborZone: req.laborZone,
    isUnion: !!req.isUnion,
    isPrevailingWage: !!req.isPrevailingWage,
    isRush: !!req.isRush,
    complexityMultiplier: 1.0,
    cabinetMarkupPct: 0.4,
  };

  const out: MatchedRequirement[] = [];
  let total = 0;
  for (const r of requirements) {
    const search = r.suggestedSearch || r.cabinetType;
    const rows = await findMatches(search, req.awiGrade, req.projectType, 3);
    const matches = rows.map((row) => {
      const priced = calculateLineCost(
        rowToProduct(row),
        r.quantity,
        { awiGrade: req.awiGrade },
        projectSettings,
        rates,
      );
      return { product: row, priced };
    });
    if (matches[0]) total += matches[0].priced.totalSellPrice;
    out.push({ requirement: r, matches });
  }

  return { requirements: out, totalEstimatedSell: round2(total), aiUsed };
}

const OptimizeRequest = z.object({
  scope: z.array(
    z.object({
      productId: z.string(),
      qty: z.number().int().min(1),
      awiGrade: z.string(),
      priority: z.enum(["high", "medium", "low"]).default("medium"),
    }),
  ),
  targetBudgetUsd: z.number().positive(),
  projectSettings: z.object({
    laborZone: z.string(),
    isUnion: z.boolean().default(false),
    isPrevailingWage: z.boolean().default(false),
    isRush: z.boolean().default(false),
    complexityMultiplier: z.number().positive().default(1.0),
    cabinetMarkupPct: z.number().min(0).max(5).default(0.4),
  }),
});

const STEP_DOWN_AWI: Record<string, string> = {
  "Architectural Premium": "Premium",
  Premium: "Custom",
  Custom: "Economy",
};

export async function optimizeScope(
  input: z.infer<typeof OptimizeRequest>,
): Promise<{
  steps: Array<{ step: string; savings: number; runningTotal: number }>;
  originalTotal: number;
  finalTotal: number;
  optimizedScope: z.infer<typeof OptimizeRequest>["scope"];
}> {
  const rates = await loadRates();
  const productIds = Array.from(new Set(input.scope.map((s) => s.productId)));
  const products = await db
    .select()
    .from(cabinetLibraryTable)
    .where(sql`${cabinetLibraryTable.productId} = ANY(${productIds})`);
  const byId = new Map(products.map((p) => [p.productId, p]));

  const priceScope = (scope: typeof input.scope) =>
    scope.reduce((sum, s) => {
      const row = byId.get(s.productId);
      if (!row) return sum;
      const r = calculateLineCost(rowToProduct(row), s.qty, { awiGrade: s.awiGrade }, input.projectSettings, rates);
      return sum + r.totalSellPrice;
    }, 0);

  const originalTotal = round2(priceScope(input.scope));
  let current = input.scope.map((s) => ({ ...s }));
  const steps: Array<{ step: string; savings: number; runningTotal: number }> = [];

  // Step 1: step down AWI
  if (priceScope(current) > input.targetBudgetUsd) {
    const before = priceScope(current);
    current = current.map((s) => ({ ...s, awiGrade: STEP_DOWN_AWI[s.awiGrade] ?? s.awiGrade }));
    const after = priceScope(current);
    steps.push({
      step: "Step down AWI grade by one tier",
      savings: round2(before - after),
      runningTotal: round2(after),
    });
  }

  // Step 2: reduce qty of low-priority items by 1
  if (priceScope(current) > input.targetBudgetUsd) {
    const before = priceScope(current);
    current = current.map((s) =>
      s.priority === "low" && s.qty > 1 ? { ...s, qty: s.qty - 1 } : s,
    );
    const after = priceScope(current);
    if (before > after) {
      steps.push({
        step: "Reduce low-priority item quantities by 1",
        savings: round2(before - after),
        runningTotal: round2(after),
      });
    }
  }

  return {
    steps,
    originalTotal,
    finalTotal: round2(priceScope(current)),
    optimizedScope: current,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export { OptimizeRequest };
