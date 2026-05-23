import {
  db,
  accessoriesRatesTable,
  awiGradeRulesTable,
  doorStyleRatesTable,
  hardwareRatesTable,
  laborBaseRatesTable,
  laborZoneMultipliersTable,
  materialRatesTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import type { RateTables, HardwareRateTier } from "./estimationEngine";

let cache: { value: RateTables; loadedAt: number } | null = null;
const TTL_MS = 60 * 60 * 1000; // 1 hour — rate tables are seeded and rarely change

const n = (v: unknown): number => (v == null ? 0 : Number(v as string));

export async function loadRates(): Promise<RateTables> {
  if (cache && Date.now() - cache.loadedAt < TTL_MS) return cache.value;

  const [materials, hardware, doorStyles, awi, accessories, labor, zones] =
    await Promise.all([
      db.select().from(materialRatesTable),
      db.select().from(hardwareRatesTable),
      db.select().from(doorStyleRatesTable),
      db.select().from(awiGradeRulesTable),
      db.select().from(accessoriesRatesTable),
      db.select().from(laborBaseRatesTable).where(eq(laborBaseRatesTable.role, "Mid-Level Carpenter")),
      db.select().from(laborZoneMultipliersTable),
    ]);

  const value: RateTables = {
    materials: Object.fromEntries(
      materials.map((m) => [
        m.materialClass,
        {
          boxPricePerSheet: n(m.boxPricePerSheet),
          doorPricePerSheet: n(m.doorPricePerSheet),
          edgePricePerFt: n(m.edgePricePerFt),
        },
      ]),
    ),
    hardwareByAwi: Object.fromEntries(
      hardware.map((h) => [
        h.item,
        {
          economy: n(h.economy),
          custom: n(h.custom),
          premium: n(h.premium),
          architecturalPremium: n(h.architecturalPremium),
        } as unknown as HardwareRateTier,
      ]),
    ),
    doorStyleMultipliers: Object.fromEntries(
      doorStyles.map((d) => [d.doorStyle, n(d.multiplier)]),
    ),
    awiRules: Object.fromEntries(
      awi.map((a) => [
        a.awiGrade,
        {
          costMultiplier: n(a.costMultiplier),
          finishPerSqm: {
            "Plywood Veneer": n(a.finishPerSqmPlyVeneer),
            "Solid Wood": n(a.finishPerSqmSolidWood),
            MDF: n(a.finishPerSqmMdf),
            Laminate: n(a.finishPerSqmLaminate),
            _default: n(a.finishPerSqmDefault),
          },
        },
      ]),
    ),
    accessories: Object.fromEntries(
      accessories.map((a) => [
        a.cabinetClass,
        { standard: n(a.standard), premium: n(a.premium) },
      ]),
    ),
    baseRatePerHr: n(labor[0]?.baseRatePerHr ?? 28),
    laborZoneMultipliers: Object.fromEntries(
      zones.map((z) => [z.zone, n(z.multiplier)]),
    ),
  };

  cache = { value, loadedAt: Date.now() };
  return value;
}

export function invalidateRateCache(): void {
  cache = null;
}
