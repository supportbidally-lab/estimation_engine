import { Router } from "express";
import { z } from "zod";
import {
  db,
  cabinetLibraryTable,
  rulesProjectsTable,
  projectFloorsTable,
  projectRoomsTable,
  estimateLineItemsTable,
  buyoutItemsTable,
} from "@workspace/db";
import { and, eq, inArray } from "drizzle-orm";
import {
  calculateLineCost,
  type CabinetProduct,
  type LineItemOverrides,
  type ProjectSettings,
} from "../lib/estimationEngine";
import { loadRates } from "../lib/rateLoader";

const router = Router();

const ProjectSettingsZ = z.object({
  laborZone: z.string(),
  isUnion: z.boolean().default(false),
  isPrevailingWage: z.boolean().default(false),
  isRush: z.boolean().default(false),
  complexityMultiplier: z.number().positive().default(1.0),
  cabinetMarkupPct: z.number().min(0).max(5).default(0.4),
});

const OverridesZ = z.object({
  materialClass: z.string().optional(),
  awiGrade: z.string().optional(),
  widthMm: z.number().int().optional(),
  heightMm: z.number().int().optional(),
  depthMm: z.number().int().optional(),
  sheetAreaSqm: z.number().optional(),
  edgeLengthM: z.number().optional(),
});

const CalcLineReq = z.object({
  productId: z.string(),
  qty: z.number().int().min(0).default(1),
  overrides: OverridesZ.default({}),
  projectSettings: ProjectSettingsZ,
});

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

router.post("/estimate/calculate-line", async (req, res) => {
  const parsed = CalcLineReq.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ ok: false, error: "Invalid request", details: parsed.error.issues });
  }
  const { productId, qty, overrides, projectSettings } = parsed.data;

  const [row] = await db
    .select()
    .from(cabinetLibraryTable)
    .where(eq(cabinetLibraryTable.productId, productId))
    .limit(1);
  if (!row) {
    return res
      .status(404)
      .json({ ok: false, error: `Product not found: ${productId}` });
  }

  const rates = await loadRates();
  try {
    const result = calculateLineCost(
      rowToProduct(row),
      qty,
      overrides as LineItemOverrides,
      projectSettings as ProjectSettings,
      rates,
    );
    res.json({ ok: true, result });
  } catch (e) {
    res.status(400).json({ ok: false, error: (e as Error).message });
  }
});

const CalcProjectReq = z.object({
  projectSettings: ProjectSettingsZ,
  lineItems: z.array(
    z.object({
      productId: z.string(),
      qty: z.number().int().min(0).default(1),
      roomId: z.union([z.string(), z.number()]).optional(),
      floorId: z.union([z.string(), z.number()]).optional(),
      overrides: OverridesZ.default({}),
    }),
  ),
  buyouts: z
    .array(
      z.object({
        description: z.string(),
        qty: z.number().int().min(0).default(1),
        vendorCostUsd: z.number().min(0),
        markupPct: z.number().min(0).max(5).default(0.15),
      }),
    )
    .default([]),
});

router.post("/estimate/calculate-project", async (req, res) => {
  const parsed = CalcProjectReq.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ ok: false, error: "Invalid request", details: parsed.error.issues });
  }
  const { projectSettings, lineItems, buyouts } = parsed.data;

  if (lineItems.length === 0 && buyouts.length === 0) {
    return res.status(400).json({ ok: false, error: "lineItems or buyouts required" });
  }

  const productIds = Array.from(new Set(lineItems.map((li) => li.productId)));
  const products = productIds.length
    ? await db
        .select()
        .from(cabinetLibraryTable)
        .where(inArray(cabinetLibraryTable.productId, productIds))
    : [];
  const byId = new Map(products.map((p) => [p.productId, p]));

  const rates = await loadRates();
  const calcLines = lineItems.map((li) => {
    const row = byId.get(li.productId);
    if (!row) {
      return { productId: li.productId, error: "Product not found" };
    }
    const result = calculateLineCost(
      rowToProduct(row),
      li.qty,
      li.overrides as LineItemOverrides,
      projectSettings as ProjectSettings,
      rates,
    );
    return {
      productId: li.productId,
      qty: li.qty,
      roomId: li.roomId ?? null,
      floorId: li.floorId ?? null,
      ...result,
    };
  });

  const calcBuyouts = buyouts.map((b) => ({
    ...b,
    sellPriceUsd: round2(b.vendorCostUsd * b.qty * (1 + b.markupPct)),
  }));

  const totalMaterial = sum(calcLines, (l) => ("matCost" in l ? l.matCost * l.qty : 0));
  const totalHardware = sum(calcLines, (l) => ("hwCost" in l ? l.hwCost * l.qty : 0));
  const totalFinish = sum(calcLines, (l) => ("finishCost" in l ? l.finishCost * l.qty : 0));
  const totalAccessories = sum(calcLines, (l) =>
    "accessoriesCost" in l ? l.accessoriesCost * l.qty : 0,
  );
  const totalLabor = sum(calcLines, (l) => ("laborCost" in l ? l.laborCost * l.qty : 0));
  const totalBuyout = sum(calcBuyouts, (b) => b.sellPriceUsd);
  const totalCabinetSell = sum(calcLines, (l) => ("totalSellPrice" in l ? l.totalSellPrice : 0));
  const grandTotal = round2(totalCabinetSell + totalBuyout);

  res.json({
    ok: true,
    summary: {
      totalMaterial: round2(totalMaterial),
      totalHardware: round2(totalHardware),
      totalFinish: round2(totalFinish),
      totalAccessories: round2(totalAccessories),
      totalLabor: round2(totalLabor),
      totalBuyout: round2(totalBuyout),
      totalCabinetSell: round2(totalCabinetSell),
      grandTotal,
    },
    lines: calcLines,
    buyouts: calcBuyouts,
  });
});

router.get("/estimate/project/:id/summary", async (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  const userId = (req.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  const projectId = Number(req.params.id);
  if (!Number.isInteger(projectId)) {
    return res.status(400).json({ ok: false, error: "Invalid project id" });
  }

  const [project] = await db
    .select()
    .from(rulesProjectsTable)
    .where(eq(rulesProjectsTable.id, projectId))
    .limit(1);
  if (!project) {
    return res.status(404).json({ ok: false, error: "Project not found" });
  }
  if (project.userId && project.userId !== userId) {
    return res.status(403).json({ ok: false, error: "Forbidden" });
  }

  const floors = await db
    .select()
    .from(projectFloorsTable)
    .where(eq(projectFloorsTable.projectId, projectId));
  const floorIds = floors.map((f) => f.id);

  const rooms = floorIds.length
    ? await db.select().from(projectRoomsTable).where(inArray(projectRoomsTable.floorId, floorIds))
    : [];
  const roomIds = rooms.map((r) => r.id);

  const lines = roomIds.length
    ? await db
        .select()
        .from(estimateLineItemsTable)
        .where(inArray(estimateLineItemsTable.roomId, roomIds))
    : [];

  const buyouts = await db
    .select()
    .from(buyoutItemsTable)
    .where(eq(buyoutItemsTable.projectId, projectId));

  const n = (v: unknown) => Number(v as string);

  const byFloor = floors.map((f) => {
    const fRooms = rooms.filter((r) => r.floorId === f.id);
    const fLines = lines.filter((l) => fRooms.some((r) => r.id === l.roomId));
    return {
      ...f,
      cabinetCount: fLines.reduce((s, l) => s + l.qty, 0),
      matCost: round2(fLines.reduce((s, l) => s + n(l.matCostUsd) * l.qty, 0)),
      hwCost: round2(fLines.reduce((s, l) => s + n(l.hwCostUsd) * l.qty, 0)),
      finishCost: round2(fLines.reduce((s, l) => s + n(l.finishCostUsd) * l.qty, 0)),
      laborCost: round2(fLines.reduce((s, l) => s + n(l.laborCostUsd) * l.qty, 0)),
      sellPrice: round2(fLines.reduce((s, l) => s + n(l.sellPriceUsd) * l.qty, 0)),
      rooms: fRooms.map((r) => {
        const rLines = lines.filter((l) => l.roomId === r.id);
        return {
          ...r,
          cabinetCount: rLines.reduce((s, l) => s + l.qty, 0),
          sellPrice: round2(rLines.reduce((s, l) => s + n(l.sellPriceUsd) * l.qty, 0)),
          lineItems: rLines,
        };
      }),
    };
  });

  const totalSell = round2(byFloor.reduce((s, f) => s + f.sellPrice, 0));
  const totalBuyout = round2(buyouts.reduce((s, b) => s + n(b.sellPriceUsd), 0));

  res.json({
    ok: true,
    project,
    summary: {
      totalSell,
      totalBuyout,
      grandTotal: round2(totalSell + totalBuyout),
      floorCount: floors.length,
      roomCount: rooms.length,
      cabinetCount: lines.reduce((s, l) => s + l.qty, 0),
    },
    floors: byFloor,
    buyouts,
  });
});

// --- helpers ---
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function sum<T>(arr: T[], pick: (item: T) => number): number {
  return arr.reduce((s, item) => s + (pick(item) || 0), 0);
}

export default router;
