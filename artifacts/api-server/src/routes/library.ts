import { Router } from "express";
import { z } from "zod";
import { db, cabinetLibraryTable } from "@workspace/db";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";

const router = Router();

const SearchQuery = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  subcategory: z.string().optional(),
  doorStyle: z.string().optional(),
  awiGrade: z.string().optional(),
  materialClass: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

router.get("/library/search", async (req, res) => {
  const parsed = SearchQuery.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ ok: false, error: "Invalid query", details: parsed.error.issues });
  }
  const { q, category, subcategory, doorStyle, awiGrade, materialClass, limit, offset } = parsed.data;

  const conditions = [];
  if (q) {
    conditions.push(
      or(
        ilike(cabinetLibraryTable.productId, `%${q}%`),
        ilike(cabinetLibraryTable.description, `%${q}%`),
      ),
    );
  }
  if (category) conditions.push(eq(cabinetLibraryTable.category, category));
  if (subcategory) conditions.push(eq(cabinetLibraryTable.subCategory, subcategory));
  if (doorStyle) conditions.push(eq(cabinetLibraryTable.doorStyle, doorStyle));
  if (awiGrade) conditions.push(eq(cabinetLibraryTable.awiGrade, awiGrade));
  if (materialClass) conditions.push(eq(cabinetLibraryTable.materialClass, materialClass));

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(cabinetLibraryTable)
    .where(where)
    .orderBy(asc(cabinetLibraryTable.productId))
    .limit(limit)
    .offset(offset);

  const [{ count }] = (await db.execute<{ count: number }>(
    sql`SELECT COUNT(*)::int AS count FROM cabinet_library ${where ? sql`WHERE ${where}` : sql``}`,
  ).then((r) => r.rows)) as any;

  res.json({ ok: true, total: count, limit, offset, items: rows });
});

router.get("/library/categories", async (_req, res) => {
  const rows = await db.execute<{ category: string; sub_category: string | null; count: number }>(
    sql`
      SELECT category, sub_category, COUNT(*)::int AS count
      FROM cabinet_library
      GROUP BY category, sub_category
      ORDER BY category, sub_category
    `,
  );
  const grouped: Record<string, { subCategory: string | null; count: number }[]> = {};
  for (const r of rows.rows as any[]) {
    grouped[r.category] ??= [];
    grouped[r.category].push({ subCategory: r.sub_category, count: r.count });
  }
  res.json({ ok: true, categories: grouped });
});

router.get("/library/product/:productId", async (req, res) => {
  const [row] = await db
    .select()
    .from(cabinetLibraryTable)
    .where(eq(cabinetLibraryTable.productId, req.params.productId))
    .limit(1);
  if (!row) return res.status(404).json({ ok: false, error: "Product not found" });
  res.json({ ok: true, product: row });
});

router.get("/library/similar/:productId", async (req, res) => {
  const [src] = await db
    .select()
    .from(cabinetLibraryTable)
    .where(eq(cabinetLibraryTable.productId, req.params.productId))
    .limit(1);
  if (!src) return res.status(404).json({ ok: false, error: "Product not found" });

  const similar = await db
    .select()
    .from(cabinetLibraryTable)
    .where(
      and(
        eq(cabinetLibraryTable.category, src.category),
        eq(cabinetLibraryTable.cabinetClass, src.cabinetClass),
      ),
    )
    .limit(6);

  res.json({ ok: true, items: similar.filter((p) => p.productId !== src.productId).slice(0, 5) });
});

export default router;
