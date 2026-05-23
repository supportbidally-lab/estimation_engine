import { sql } from "drizzle-orm";
import {
  db,
  accessoriesRatesTable,
  awiGradeRulesTable,
  cabinetLibraryTable,
  doorStyleRatesTable,
  hardwareRatesTable,
  laborBaseRatesTable,
  laborZoneMultipliersTable,
  materialRatesTable,
} from "@workspace/db";
import { logger } from "../lib/logger";

const MATERIAL_RATES = [
  { materialClass: "Plywood Veneer", boxPricePerSheet: "168.00", doorPricePerSheet: "168.00", edgePricePerFt: "1.50", notes: "Default box + door material" },
  { materialClass: "Solid Wood", boxPricePerSheet: "285.00", doorPricePerSheet: "320.00", edgePricePerFt: "2.50", notes: "Premium solid hardwood" },
  { materialClass: "MDF", boxPricePerSheet: "95.00", doorPricePerSheet: "115.00", edgePricePerFt: "0.85", notes: "Paint grade, economy" },
  { materialClass: "Laminate", boxPricePerSheet: "145.00", doorPricePerSheet: "195.00", edgePricePerFt: "1.85", notes: "HPL on substrate" },
  { materialClass: "Melamine TFL", boxPricePerSheet: "78.00", doorPricePerSheet: "95.00", edgePricePerFt: "1.10", notes: "Economy commercial" },
  { materialClass: "Stainless Steel", boxPricePerSheet: "455.00", doorPricePerSheet: "525.00", edgePricePerFt: "4.50", notes: "Healthcare grade" },
  { materialClass: "Particleboard", boxPricePerSheet: "62.00", doorPricePerSheet: "78.00", edgePricePerFt: "0.75", notes: "Budget substrate" },
];

const HARDWARE_RATES = [
  { item: "Hinge", economy: "3.50", custom: "6.00", premium: "9.50", architecturalPremium: "14.00" },
  { item: "Drawer Slide", economy: "18.00", custom: "38.00", premium: "65.00", architecturalPremium: "95.00" },
  { item: "Pull", economy: "4.50", custom: "9.00", premium: "16.00", architecturalPremium: "32.00" },
  { item: "Shelf Pin", economy: "0.10", custom: "0.15", premium: "0.25", architecturalPremium: "0.45" },
  { item: "LED Strip", economy: "22.00", custom: "38.00", premium: "55.00", architecturalPremium: "95.00" },
  { item: "Lazy Susan", economy: "35.00", custom: "65.00", premium: "95.00", architecturalPremium: "145.00" },
];

const DOOR_STYLE_RATES = [
  { doorStyle: "Slab", multiplier: "1.000" },
  { doorStyle: "Shaker", multiplier: "1.150" },
  { doorStyle: "Beadboard", multiplier: "1.300" },
  { doorStyle: "V-Groove", multiplier: "1.280" },
  { doorStyle: "Raised Panel", multiplier: "1.350" },
  { doorStyle: "Cathedral", multiplier: "1.450" },
  { doorStyle: "Mullion Glass", multiplier: "1.550" },
  { doorStyle: "Glass Front", multiplier: "1.400" },
  { doorStyle: "Louvered", multiplier: "1.500" },
  { doorStyle: "Inset Shaker", multiplier: "1.550" },
  { doorStyle: "Reclaimed Plank", multiplier: "1.650" },
  { doorStyle: "Industrial Metal", multiplier: "1.700" },
  { doorStyle: "High Gloss Acrylic", multiplier: "1.600" },
  { doorStyle: "Thermofoil", multiplier: "0.850" },
  { doorStyle: "None (Open)", multiplier: "0.600" },
];

const AWI_GRADE_RULES = [
  { awiGrade: "Economy", costMultiplier: "0.850", finishPerSqmPlyVeneer: "8.50", finishPerSqmSolidWood: "8.50", finishPerSqmMdf: "8.50", finishPerSqmLaminate: "8.50", finishPerSqmDefault: "8.50" },
  { awiGrade: "Custom", costMultiplier: "1.000", finishPerSqmPlyVeneer: "18.50", finishPerSqmSolidWood: "24.00", finishPerSqmMdf: "18.50", finishPerSqmLaminate: "18.50", finishPerSqmDefault: "18.50" },
  { awiGrade: "Premium", costMultiplier: "1.250", finishPerSqmPlyVeneer: "32.00", finishPerSqmSolidWood: "38.00", finishPerSqmMdf: "32.00", finishPerSqmLaminate: "32.00", finishPerSqmDefault: "32.00" },
  { awiGrade: "Architectural Premium", costMultiplier: "1.600", finishPerSqmPlyVeneer: "65.00", finishPerSqmSolidWood: "65.00", finishPerSqmMdf: "65.00", finishPerSqmLaminate: "65.00", finishPerSqmDefault: "65.00" },
];

const ACCESSORIES_RATES = [
  { cabinetClass: "Base", standard: "25.00", premium: "75.00" },
  { cabinetClass: "Base Corner", standard: "75.00", premium: "195.00" },
  { cabinetClass: "Base Specialty", standard: "95.00", premium: "225.00" },
  { cabinetClass: "Wall", standard: "15.00", premium: "45.00" },
  { cabinetClass: "Wall Display", standard: "65.00", premium: "165.00" },
  { cabinetClass: "Tall", standard: "65.00", premium: "165.00" },
  { cabinetClass: "Tall Specialty", standard: "145.00", premium: "285.00" },
  { cabinetClass: "Vanity", standard: "45.00", premium: "125.00" },
  { cabinetClass: "Built-in", standard: "85.00", premium: "245.00" },
  { cabinetClass: "Furniture", standard: "55.00", premium: "165.00" },
  { cabinetClass: "Specialty", standard: "125.00", premium: "325.00" },
];

const LABOR_BASE_RATES = [
  { role: "Helper", baseRatePerHr: "18.00" },
  { role: "Mid-Level Carpenter", baseRatePerHr: "28.00" },
  { role: "Senior Carpenter", baseRatePerHr: "36.00" },
  { role: "CNC Operator", baseRatePerHr: "32.00" },
  { role: "Finisher", baseRatePerHr: "34.00" },
  { role: "Standard Installer", baseRatePerHr: "34.00" },
  { role: "Senior Installer", baseRatePerHr: "42.00" },
  { role: "Driver", baseRatePerHr: "22.00" },
];

const LABOR_ZONE_MULTIPLIERS = [
  { zone: "Right-to-Work South", multiplier: "0.850", notes: "TX, FL, GA, NC, SC, TN, AL, MS" },
  { zone: "Standard Midwest", multiplier: "1.000", notes: "Default — OH, IN, MI, MO, KS" },
  { zone: "Mid-Atlantic", multiplier: "1.100", notes: "PA, MD, VA, DE" },
  { zone: "West Coast", multiplier: "1.250", notes: "CA, WA, OR" },
  { zone: "Chicago Union Belt", multiplier: "1.300", notes: "IL, southern WI" },
  { zone: "NYC Metro", multiplier: "1.450", notes: "NY, NJ, CT" },
];

// Stub library — 7 representative hospitality SKUs so the engine can be verified
// end-to-end. The full 949-product library is imported via scripts/importCabinetLibrary.
const CABINET_LIBRARY_STUB = [
  { productId: "HOS-GR-001", description: "Hospitality Guest Room Headboard, King", category: "Hospitality", subCategory: "Guest Room", cabinetClass: "Built-in", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 0, drawers: 0, drawerType: null, widthMm: 1800, heightMm: 1200, depthMm: 100, sheetAreaSqm: "3.500", edgeLengthM: "8.000", pulls: 0, shelfPins: 0, prodHrs: "8.000", installHrs: "3.000", awiGrade: "Custom", notes: "Upholstery sub by buyout if needed" },
  { productId: "HOS-GR-004", description: "Hospitality TV Console, 60in", category: "Hospitality", subCategory: "Guest Room", cabinetClass: "Base", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 2, drawers: 0, drawerType: null, widthMm: 1524, heightMm: 600, depthMm: 450, sheetAreaSqm: "2.800", edgeLengthM: "10.000", pulls: 2, shelfPins: 4, prodHrs: "6.000", installHrs: "2.500", awiGrade: "Custom", notes: "Cable management grommets" },
  { productId: "HOS-GR-005", description: "Hospitality Minibar Cabinet", category: "Hospitality", subCategory: "Guest Room", cabinetClass: "Base", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 1, drawers: 1, drawerType: "Standard", widthMm: 600, heightMm: 850, depthMm: 600, sheetAreaSqm: "1.800", edgeLengthM: "6.000", pulls: 2, shelfPins: 4, prodHrs: "4.000", installHrs: "2.000", awiGrade: "Custom", notes: "Minibar fridge cutout" },
  { productId: "HOS-GR-008", description: "Hospitality Wardrobe / Closet, Double", category: "Hospitality", subCategory: "Guest Room", cabinetClass: "Tall", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 2, drawers: 2, drawerType: "Standard", widthMm: 1500, heightMm: 2200, depthMm: 600, sheetAreaSqm: "4.500", edgeLengthM: "14.000", pulls: 4, shelfPins: 8, prodHrs: "9.000", installHrs: "4.000", awiGrade: "Custom", notes: "Includes hanger rod and shelf" },
  { productId: "HOS-BA-001", description: "Hospitality Bathroom Vanity, 60in Double", category: "Hospitality", subCategory: "Bathroom", cabinetClass: "Vanity", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 2, drawers: 2, drawerType: "Soft Close", widthMm: 1524, heightMm: 850, depthMm: 550, sheetAreaSqm: "2.600", edgeLengthM: "9.000", pulls: 4, shelfPins: 4, prodHrs: "5.000", installHrs: "2.000", awiGrade: "Custom", notes: "Stone top by buyout" },
  { productId: "HOS-FB-001", description: "Bar Back, 120in", category: "Hospitality", subCategory: "F&B", cabinetClass: "Tall", doorStyle: "Glass Front", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 4, drawers: 2, drawerType: "Soft Close", widthMm: 3048, heightMm: 2200, depthMm: 450, sheetAreaSqm: "6.500", edgeLengthM: "18.000", pulls: 6, shelfPins: 12, prodHrs: "14.000", installHrs: "5.000", awiGrade: "Architectural Premium", notes: "LED strip + glass shelving included via accessories" },
  { productId: "HOS-FB-002", description: "Bar Front, 144in", category: "Hospitality", subCategory: "F&B", cabinetClass: "Built-in", doorStyle: "Slab", construction: "Frameless", overlay: "Full", materialClass: "Plywood Veneer", styleEra: "Modern", doors: 0, drawers: 0, drawerType: null, widthMm: 3658, heightMm: 1100, depthMm: 600, sheetAreaSqm: "7.500", edgeLengthM: "22.000", pulls: 0, shelfPins: 0, prodHrs: "16.000", installHrs: "6.000", awiGrade: "Architectural Premium", notes: "Front panel detail per drawings" },
];

export interface SeedReport {
  materialRates: number;
  hardwareRates: number;
  doorStyleRates: number;
  awiGradeRules: number;
  accessoriesRates: number;
  laborBaseRates: number;
  laborZoneMultipliers: number;
  cabinetLibrary: number;
  cabinetLibrarySeededNew: number;
}

export async function seedPricingTables(): Promise<SeedReport> {
  // Rate tables: idempotent upsert on primary key
  await db.insert(materialRatesTable).values(MATERIAL_RATES).onConflictDoNothing();
  await db.insert(hardwareRatesTable).values(HARDWARE_RATES).onConflictDoNothing();
  await db.insert(doorStyleRatesTable).values(DOOR_STYLE_RATES).onConflictDoNothing();
  await db.insert(awiGradeRulesTable).values(AWI_GRADE_RULES).onConflictDoNothing();
  await db.insert(accessoriesRatesTable).values(ACCESSORIES_RATES).onConflictDoNothing();
  await db.insert(laborBaseRatesTable).values(LABOR_BASE_RATES).onConflictDoNothing();
  await db.insert(laborZoneMultipliersTable).values(LABOR_ZONE_MULTIPLIERS).onConflictDoNothing();

  // Cabinet library stub — only insert if empty (real data comes from CSV import)
  const [{ count: existing }] = await db.execute<{ count: number }>(
    sql`SELECT COUNT(*)::int AS count FROM cabinet_library`,
  ).then((r) => r.rows as any);
  let inserted = 0;
  if (existing === 0) {
    await db.insert(cabinetLibraryTable).values(CABINET_LIBRARY_STUB);
    inserted = CABINET_LIBRARY_STUB.length;
  }

  const counts = await db.execute<{ count: number }>(
    sql`SELECT COUNT(*)::int AS count FROM cabinet_library`,
  ).then((r) => (r.rows as any)[0].count);

  const report: SeedReport = {
    materialRates: MATERIAL_RATES.length,
    hardwareRates: HARDWARE_RATES.length,
    doorStyleRates: DOOR_STYLE_RATES.length,
    awiGradeRules: AWI_GRADE_RULES.length,
    accessoriesRates: ACCESSORIES_RATES.length,
    laborBaseRates: LABOR_BASE_RATES.length,
    laborZoneMultipliers: LABOR_ZONE_MULTIPLIERS.length,
    cabinetLibrary: counts,
    cabinetLibrarySeededNew: inserted,
  };
  logger.info({ seed: report }, "Pricing tables seeded");
  return report;
}
