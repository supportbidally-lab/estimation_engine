import { Router, Request, Response } from "express";
import { db, trainingSamplesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

const VALID_SERVICES = ["estimator", "takeoff", "scope", "rfi", "report", "bid"] as const;

router.post("/", async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { serviceType, projectName, originalResult, refinedResult, notes } = req.body;
  if (!serviceType || !VALID_SERVICES.includes(serviceType)) {
    return res.status(400).json({ error: "Invalid service type" });
  }
  if (!refinedResult && !originalResult) {
    return res.status(400).json({ error: "At least one of originalResult or refinedResult is required" });
  }

  const [sample] = await db.insert(trainingSamplesTable).values({
    userId,
    serviceType,
    projectName: projectName || null,
    originalResult: originalResult || null,
    refinedResult: refinedResult || null,
    notes: notes || null,
  }).returning();

  return res.json({ ok: true, id: sample.id });
});

router.get("/", async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const serviceType = req.query.service as string;
  const conditions = [eq(trainingSamplesTable.userId, userId)];
  if (serviceType && VALID_SERVICES.includes(serviceType as any)) {
    conditions.push(eq(trainingSamplesTable.serviceType, serviceType));
  }

  const samples = await db
    .select({
      id: trainingSamplesTable.id,
      serviceType: trainingSamplesTable.serviceType,
      projectName: trainingSamplesTable.projectName,
      notes: trainingSamplesTable.notes,
      createdAt: trainingSamplesTable.createdAt,
    })
    .from(trainingSamplesTable)
    .where(and(...conditions))
    .orderBy(desc(trainingSamplesTable.createdAt))
    .limit(50);

  return res.json({ ok: true, samples });
});

router.delete("/:id", async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  await db.delete(trainingSamplesTable).where(
    and(eq(trainingSamplesTable.id, id), eq(trainingSamplesTable.userId, userId))
  );

  return res.json({ ok: true });
});

export default router;
