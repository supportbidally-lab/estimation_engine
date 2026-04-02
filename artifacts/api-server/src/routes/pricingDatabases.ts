import { Router, type Request, type Response } from "express";
import { db, pricingDatabasesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const pricingDatabasesRouter = Router();

function parseCSVContent(content: string): Array<{
  id: string;
  category: string;
  item: string;
  unit: string;
  unitCost: number;
  laborHours: number | null;
  materialCost: number | null;
  notes: string | null;
}> {
  const lines = content.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length < 2) return [];

  const headerLine = lines[0].toLowerCase();
  const headers = headerLine.split(",").map(h => h.trim().replace(/^"|"$/g, ""));

  const catIdx = headers.findIndex(h => h.includes("category") || h.includes("cat"));
  const itemIdx = headers.findIndex(h => h.includes("item") || h.includes("name") || h.includes("description"));
  const unitIdx = headers.findIndex(h => h.includes("unit") && !h.includes("cost") && !h.includes("price"));
  const costIdx = headers.findIndex(h => h.includes("cost") || h.includes("price") || h.includes("rate"));
  const laborIdx = headers.findIndex(h => h.includes("labor") || h.includes("hours"));
  const matIdx = headers.findIndex(h => h.includes("material"));
  const notesIdx = headers.findIndex(h => h.includes("note") || h.includes("comment"));

  if (itemIdx === -1 || costIdx === -1) return [];

  const items: ReturnType<typeof parseCSVContent> = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length <= Math.max(itemIdx, costIdx)) continue;

    const cost = parseFloat(values[costIdx] || "0");
    if (isNaN(cost)) continue;

    items.push({
      id: crypto.randomUUID(),
      category: catIdx >= 0 ? (values[catIdx] || "General").trim() : "General",
      item: (values[itemIdx] || "").trim(),
      unit: unitIdx >= 0 ? (values[unitIdx] || "EA").trim() : "EA",
      unitCost: cost,
      laborHours: laborIdx >= 0 ? parseFloat(values[laborIdx]) || null : null,
      materialCost: matIdx >= 0 ? parseFloat(values[matIdx]) || null : null,
      notes: notesIdx >= 0 ? (values[notesIdx] || "").trim() || null : null,
    });
  }

  return items;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

pricingDatabasesRouter.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const dbs = await db
    .select({
      id: pricingDatabasesTable.id,
      name: pricingDatabasesTable.name,
      description: pricingDatabasesTable.description,
      itemCount: pricingDatabasesTable.itemCount,
      sourceFileName: pricingDatabasesTable.sourceFileName,
      isDefault: pricingDatabasesTable.isDefault,
      createdAt: pricingDatabasesTable.createdAt,
      updatedAt: pricingDatabasesTable.updatedAt,
    })
    .from(pricingDatabasesTable)
    .where(eq(pricingDatabasesTable.userId, req.user.id))
    .orderBy(desc(pricingDatabasesTable.isDefault), desc(pricingDatabasesTable.updatedAt));

  res.json({ data: dbs });
});

pricingDatabasesRouter.get("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [pdb] = await db
    .select()
    .from(pricingDatabasesTable)
    .where(
      and(
        eq(pricingDatabasesTable.id, Number(req.params.id)),
        eq(pricingDatabasesTable.userId, req.user.id)
      )
    );

  if (!pdb) {
    res.status(404).json({ error: "Pricing database not found" });
    return;
  }

  res.json({ data: pdb });
});

pricingDatabasesRouter.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, items, isDefault } = req.body;

  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  if (isDefault) {
    await db
      .update(pricingDatabasesTable)
      .set({ isDefault: false })
      .where(eq(pricingDatabasesTable.userId, req.user.id));
  }

  const itemsArr = items || [];

  const [pdb] = await db
    .insert(pricingDatabasesTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      items: itemsArr,
      itemCount: itemsArr.length,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: pdb });
});

pricingDatabasesRouter.post("/upload", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, fileName, fileContent, isDefault } = req.body;

  if (!name || !fileContent) {
    res.status(400).json({ error: "Name and file content are required" });
    return;
  }

  let csvContent = fileContent;
  if (fileContent.includes(",") || fileContent.includes("base64,")) {
    const base64Data = fileContent.split("base64,").pop() || fileContent;
    csvContent = Buffer.from(base64Data, "base64").toString("utf-8");
  }

  const items = parseCSVContent(csvContent);

  if (items.length === 0) {
    res.status(400).json({
      error: "Could not parse any items from the file. Ensure CSV has columns for item/name and cost/price.",
    });
    return;
  }

  if (isDefault) {
    await db
      .update(pricingDatabasesTable)
      .set({ isDefault: false })
      .where(eq(pricingDatabasesTable.userId, req.user.id));
  }

  const [pdb] = await db
    .insert(pricingDatabasesTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      items,
      sourceFileName: fileName || null,
      itemCount: items.length,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: pdb });
});

pricingDatabasesRouter.put("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pricingDatabasesTable)
    .where(
      and(
        eq(pricingDatabasesTable.id, Number(req.params.id)),
        eq(pricingDatabasesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Pricing database not found" });
    return;
  }

  const { name, description, items, isDefault } = req.body;

  if (isDefault) {
    await db
      .update(pricingDatabasesTable)
      .set({ isDefault: false })
      .where(eq(pricingDatabasesTable.userId, req.user.id));
  }

  const updateData: Record<string, any> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (items !== undefined) {
    updateData.items = items;
    updateData.itemCount = items.length;
  }
  if (isDefault !== undefined) updateData.isDefault = isDefault;

  const [updated] = await db
    .update(pricingDatabasesTable)
    .set(updateData)
    .where(eq(pricingDatabasesTable.id, Number(req.params.id)))
    .returning();

  res.json({ data: updated });
});

pricingDatabasesRouter.delete("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pricingDatabasesTable)
    .where(
      and(
        eq(pricingDatabasesTable.id, Number(req.params.id)),
        eq(pricingDatabasesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Pricing database not found" });
    return;
  }

  await db
    .delete(pricingDatabasesTable)
    .where(eq(pricingDatabasesTable.id, Number(req.params.id)));

  res.json({ ok: true });
});
