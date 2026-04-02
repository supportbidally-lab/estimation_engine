import { Router, type Request, type Response } from "express";
import { db, pricingScenariosTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const pricingScenariosRouter = Router();

pricingScenariosRouter.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const scenarios = await db
    .select()
    .from(pricingScenariosTable)
    .where(eq(pricingScenariosTable.userId, req.user.id))
    .orderBy(desc(pricingScenariosTable.isDefault), desc(pricingScenariosTable.updatedAt));

  res.json({ data: scenarios });
});

pricingScenariosRouter.get("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [scenario] = await db
    .select()
    .from(pricingScenariosTable)
    .where(
      and(
        eq(pricingScenariosTable.id, Number(req.params.id)),
        eq(pricingScenariosTable.userId, req.user.id)
      )
    );

  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" });
    return;
  }

  res.json({ data: scenario });
});

pricingScenariosRouter.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, formulas, conditions, isDefault } = req.body;

  if (!name || !formulas) {
    res.status(400).json({ error: "Name and formulas are required" });
    return;
  }

  if (isDefault) {
    await db
      .update(pricingScenariosTable)
      .set({ isDefault: false })
      .where(eq(pricingScenariosTable.userId, req.user.id));
  }

  const [scenario] = await db
    .insert(pricingScenariosTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      formulas,
      conditions: conditions || null,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: scenario });
});

pricingScenariosRouter.put("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pricingScenariosTable)
    .where(
      and(
        eq(pricingScenariosTable.id, Number(req.params.id)),
        eq(pricingScenariosTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Scenario not found" });
    return;
  }

  const { name, description, formulas, conditions, isDefault } = req.body;

  if (isDefault) {
    await db
      .update(pricingScenariosTable)
      .set({ isDefault: false })
      .where(eq(pricingScenariosTable.userId, req.user.id));
  }

  const [updated] = await db
    .update(pricingScenariosTable)
    .set({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(formulas !== undefined && { formulas }),
      ...(conditions !== undefined && { conditions }),
      ...(isDefault !== undefined && { isDefault }),
    })
    .where(eq(pricingScenariosTable.id, Number(req.params.id)))
    .returning();

  res.json({ data: updated });
});

pricingScenariosRouter.delete("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pricingScenariosTable)
    .where(
      and(
        eq(pricingScenariosTable.id, Number(req.params.id)),
        eq(pricingScenariosTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Scenario not found" });
    return;
  }

  await db
    .delete(pricingScenariosTable)
    .where(eq(pricingScenariosTable.id, Number(req.params.id)));

  res.json({ ok: true });
});

pricingScenariosRouter.post("/:id/duplicate", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pricingScenariosTable)
    .where(
      and(
        eq(pricingScenariosTable.id, Number(req.params.id)),
        eq(pricingScenariosTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Scenario not found" });
    return;
  }

  const [duplicate] = await db
    .insert(pricingScenariosTable)
    .values({
      userId: req.user.id,
      name: `${existing.name} (Copy)`,
      description: existing.description,
      formulas: existing.formulas,
      conditions: existing.conditions,
      isDefault: false,
    })
    .returning();

  res.status(201).json({ data: duplicate });
});
