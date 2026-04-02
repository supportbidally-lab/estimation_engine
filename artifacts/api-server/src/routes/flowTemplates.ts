import { Router, type Request, type Response } from "express";
import { db, flowTemplatesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const flowTemplatesRouter = Router();

const AVAILABLE_SERVICES = [
  { type: "takeoff", label: "Online Takeoff", description: "AI-powered quantity extraction from drawings" },
  { type: "scope", label: "Scope of Work", description: "Detailed scope breakdown with inclusions/exclusions" },
  { type: "rfi", label: "RFI Log", description: "Request for Information generation" },
  { type: "project-report", label: "Project Intelligence Report", description: "Executive summary with risk flags" },
  { type: "bid", label: "Bid Creator", description: "Cost estimation and bid document generation" },
  { type: "risk", label: "Risk Analysis", description: "Risk identification and mitigation strategies" },
];

flowTemplatesRouter.get("/services", async (_req: Request, res: Response) => {
  res.json({ data: AVAILABLE_SERVICES });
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

  const { name, description, steps, defaultScenarioId, isDefault } = req.body;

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
      defaultScenarioId: defaultScenarioId || null,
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

  const { name, description, steps, defaultScenarioId, isDefault } = req.body;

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
      ...(defaultScenarioId !== undefined && { defaultScenarioId }),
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
      defaultScenarioId: existing.defaultScenarioId,
      isDefault: false,
    })
    .returning();

  res.status(201).json({ data: duplicate });
});
