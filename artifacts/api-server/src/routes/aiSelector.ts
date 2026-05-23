import { Router } from "express";
import { z } from "zod";
import { generateScope, optimizeScope, OptimizeRequest } from "../lib/aiSelector";

const router = Router();

const PROJECT_TYPES = [
  "Hospitality", "Residential", "Healthcare", "Education",
  "Retail", "Commercial Office", "Specialty",
] as const;
const AWI_GRADES = ["Economy", "Custom", "Premium", "Architectural Premium"] as const;
const LABOR_ZONES = [
  "Major Metro NE/CA", "Standard Midwest", "Rural Areas",
  "Right-to-Work States", "International (Mexico)", "International (Asia)",
] as const;

const ScopeReq = z.object({
  description: z.string().min(3).max(5000),
  projectType: z.enum(PROJECT_TYPES),
  awiGrade: z.enum(AWI_GRADES),
  roomType: z.string().max(200).optional(),
  stylePreference: z.string().max(200).optional(),
  budgetHintUsd: z.number().positive().max(1e9).optional(),
  laborZone: z.enum(LABOR_ZONES).default("Standard Midwest"),
  isUnion: z.boolean().default(false),
  isPrevailingWage: z.boolean().default(false),
  isRush: z.boolean().default(false),
});

function isClientDomainError(msg: string): boolean {
  return /^Unknown (AWI|material|door style|labor zone)/i.test(msg);
}

router.post("/ai/generate-scope", async (req, res) => {
  const parsed = ScopeReq.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ ok: false, error: "Invalid request", details: parsed.error.issues });
  }
  try {
    const result = await generateScope(parsed.data);
    res.json({ ok: true, ...result });
  } catch (e) {
    const msg = (e as Error).message;
    res.status(isClientDomainError(msg) ? 400 : 500).json({ ok: false, error: msg });
  }
});

router.post("/ai/enhance-description", async (req, res) => {
  const parsed = ScopeReq.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ ok: false, error: "Invalid request", details: parsed.error.issues });
  }
  try {
    const result = await generateScope(parsed.data);
    const top = result.requirements
      .map((r) => r.matches[0])
      .filter((m): m is NonNullable<typeof m> => !!m);

    const lo = round2(top.reduce((s, m) => s + m.priced.totalSellPrice * 0.85, 0));
    const hi = round2(top.reduce((s, m) => s + m.priced.totalSellPrice * 1.15, 0));

    res.json({
      ok: true,
      aiUsed: result.aiUsed,
      suggestedProducts: top.map((m) => `${m.product.productId} (${m.product.description})`),
      estimatedQuantities: top.map((m) => m.priced.qty),
      awiGrade: parsed.data.awiGrade,
      estimatedCostRange: `$${lo.toLocaleString()} - $${hi.toLocaleString()}`,
      notes: result.aiUsed ? "AI-suggested scope" : "Keyword fallback scope (no AI)",
    });
  } catch (e) {
    const msg = (e as Error).message;
    res.status(isClientDomainError(msg) ? 400 : 500).json({ ok: false, error: msg });
  }
});

router.post("/ai/optimize-scope", async (req, res) => {
  const parsed = OptimizeRequest.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ ok: false, error: "Invalid request", details: parsed.error.issues });
  }
  try {
    const result = await optimizeScope(parsed.data);
    res.json({ ok: true, ...result });
  } catch (e) {
    const msg = (e as Error).message;
    res.status(isClientDomainError(msg) ? 400 : 500).json({ ok: false, error: msg });
  }
});

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export default router;
