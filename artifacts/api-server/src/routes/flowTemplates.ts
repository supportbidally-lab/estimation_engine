import { Router, type Request, type Response } from "express";
import { db, flowTemplatesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const flowTemplatesRouter = Router();

const PIPELINE_STEPS = [
  {
    type: "analyze",
    label: "Document Analysis",
    description: "AI reads and extracts quantities, materials, and dimensions from uploaded drawings",
    category: "input",
    configurable: false,
  },
  {
    type: "pricing-lookup",
    label: "Pricing Lookup",
    description: "Match extracted items against a pricing database — your own, the built-in database, or both for comparison",
    category: "pricing",
    configurable: true,
    configSchema: {
      pricingSource: {
        type: "select",
        label: "Pricing Source",
        options: [
          { value: "builtin", label: "Built-in Pricing Database" },
          { value: "custom", label: "My Pricing Database" },
          { value: "both", label: "Compare Both (side-by-side)" },
        ],
        default: "builtin",
      },
    },
  },
  {
    type: "scenario-compare",
    label: "Scenario Comparison",
    description: "Apply one or more pricing scenarios to see cost variations — rush vs standard, union vs non-union, budget vs premium",
    category: "pricing",
    configurable: true,
    configSchema: {
      compareScenarios: {
        type: "boolean",
        label: "Compare multiple scenarios side-by-side",
        default: false,
      },
      scenarioIds: {
        type: "multi-select",
        label: "Scenarios to apply",
        source: "pricing_scenarios",
        default: [],
      },
    },
  },
  {
    type: "scope",
    label: "Scope of Work",
    description: "Generate detailed scope breakdown with inclusions, exclusions, and assumptions",
    category: "analysis",
    configurable: false,
  },
  {
    type: "rfi",
    label: "RFI Log",
    description: "Auto-generate requests for information based on ambiguities and missing specs",
    category: "analysis",
    configurable: false,
  },
  {
    type: "risk",
    label: "Risk Analysis",
    description: "Identify risks, flag problem areas, and suggest mitigation strategies",
    category: "analysis",
    configurable: false,
  },
  {
    type: "project-report",
    label: "Project Intelligence Report",
    description: "Executive summary with cost breakdown, risk flags, and recommendations",
    category: "output",
    configurable: false,
  },
  {
    type: "bid",
    label: "Bid Assembly",
    description: "Compile final bid document with pricing, scope, and all supporting data",
    category: "output",
    configurable: true,
    configSchema: {
      includeScopeInBid: {
        type: "boolean",
        label: "Include scope of work in bid document",
        default: true,
      },
      includeRFIInBid: {
        type: "boolean",
        label: "Include RFI log in bid document",
        default: false,
      },
    },
  },
];

flowTemplatesRouter.get("/services", async (_req: Request, res: Response) => {
  res.json({ data: PIPELINE_STEPS });
});

flowTemplatesRouter.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const flows = await db
    .select()
    .from(flowTemplatesTable)
    .where(eq(flowTemplatesTable.userId, req.user.id))
    .orderBy(desc(flowTemplatesTable.isDefault), desc(flowTemplatesTable.updatedAt));

  res.json({ data: flows });
});

flowTemplatesRouter.get("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [flow] = await db
    .select()
    .from(flowTemplatesTable)
    .where(
      and(
        eq(flowTemplatesTable.id, Number(req.params.id)),
        eq(flowTemplatesTable.userId, req.user.id)
      )
    );

  if (!flow) {
    res.status(404).json({ error: "Flow not found" });
    return;
  }

  res.json({ data: flow });
});

flowTemplatesRouter.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, steps, scenarioIds, isDefault } = req.body;

  if (!name || !steps || !Array.isArray(steps)) {
    res.status(400).json({ error: "Name and steps array are required" });
    return;
  }

  if (isDefault) {
    await db
      .update(flowTemplatesTable)
      .set({ isDefault: false })
      .where(eq(flowTemplatesTable.userId, req.user.id));
  }

  const [flow] = await db
    .insert(flowTemplatesTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      steps,
      scenarioIds: scenarioIds || [],
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: flow });
});

flowTemplatesRouter.put("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(flowTemplatesTable)
    .where(
      and(
        eq(flowTemplatesTable.id, Number(req.params.id)),
        eq(flowTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Flow not found" });
    return;
  }

  const { name, description, steps, scenarioIds, isDefault } = req.body;

  if (isDefault) {
    await db
      .update(flowTemplatesTable)
      .set({ isDefault: false })
      .where(eq(flowTemplatesTable.userId, req.user.id));
  }

  const [updated] = await db
    .update(flowTemplatesTable)
    .set({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(steps !== undefined && { steps }),
      ...(scenarioIds !== undefined && { scenarioIds }),
      ...(isDefault !== undefined && { isDefault }),
    })
    .where(eq(flowTemplatesTable.id, Number(req.params.id)))
    .returning();

  res.json({ data: updated });
});

flowTemplatesRouter.delete("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(flowTemplatesTable)
    .where(
      and(
        eq(flowTemplatesTable.id, Number(req.params.id)),
        eq(flowTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Flow not found" });
    return;
  }

  await db
    .delete(flowTemplatesTable)
    .where(eq(flowTemplatesTable.id, Number(req.params.id)));

  res.json({ ok: true });
});

flowTemplatesRouter.post("/:id/duplicate", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(flowTemplatesTable)
    .where(
      and(
        eq(flowTemplatesTable.id, Number(req.params.id)),
        eq(flowTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Flow not found" });
    return;
  }

  const [duplicate] = await db
    .insert(flowTemplatesTable)
    .values({
      userId: req.user.id,
      name: `${existing.name} (Copy)`,
      description: existing.description,
      steps: existing.steps,
      scenarioIds: existing.scenarioIds,
      isDefault: false,
    })
    .returning();

  res.status(201).json({ data: duplicate });
});
