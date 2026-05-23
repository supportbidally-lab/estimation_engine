/**
 * Deterministic rules-based pricing engine for Bidally AI.
 * Pure function: given a cabinet product, qty, overrides, and project settings,
 * returns a full LineCostResult. No I/O, no AI.
 *
 * Implements the 9-step calculation defined in the Bidally Replit Prompts spec.
 */

export interface CabinetProduct {
  productId: string;
  description?: string | null;
  cabinetClass: string;
  doorStyle: string;
  materialClass: string;
  doors: number;
  drawers: number;
  pulls: number;
  shelfPins: number;
  sheetAreaSqm: number;
  edgeLengthM: number;
  prodHrs: number;
  installHrs: number;
  awiGrade: string;
}

export interface MaterialRate {
  boxPricePerSheet: number;
  doorPricePerSheet: number;
  edgePricePerFt: number;
}

export interface HardwareRateTier {
  hinge: number;
  drawerSlide: number;
  pull: number;
  shelfPin: number;
}

export interface AwiGradeRule {
  costMultiplier: number;
  finishPerSqm: Record<string, number>; // keyed by materialClass; "_default" fallback
}

export interface RateTables {
  materials: Record<string, MaterialRate>; // by materialClass
  hardwareByAwi: Record<string, HardwareRateTier>; // by AWI grade
  doorStyleMultipliers: Record<string, number>;
  awiRules: Record<string, AwiGradeRule>;
  accessories: Record<string, { standard: number; premium: number }>; // by cabinetClass
  baseRatePerHr: number; // default: Mid-Level Carpenter
  laborZoneMultipliers: Record<string, number>;
}

export interface LineItemOverrides {
  materialClass?: string;
  awiGrade?: string;
  widthMm?: number;
  heightMm?: number;
  depthMm?: number;
  sheetAreaSqm?: number;
  edgeLengthM?: number;
}

export interface ProjectSettings {
  laborZone: string;
  isUnion: boolean;
  isPrevailingWage: boolean;
  isRush: boolean;
  complexityMultiplier?: number;
  cabinetMarkupPct?: number; // default 0.40
}

export interface LineCostBreakdown {
  awiGrade: string;
  awiCostMultiplier: number;
  materialClass: string;
  doorStyle: string;
  doorStyleMultiplier: number;
  bodyCost: number;
  edgeCost: number;
  matRawWithWaste: number;
  matCost: number;
  hwHinge: number;
  hwDrawerSlide: number;
  hwPull: number;
  hwShelfPin: number;
  hwRaw: number;
  hwCost: number;
  finishPerSqm: number;
  finishCost: number;
  accessoriesTier: "standard" | "premium";
  accessoriesCost: number;
  baseRate: number;
  regionMultiplier: number;
  burdenMultiplier: number;
  unionMultiplier: number;
  prevailingWageMultiplier: number;
  rushMultiplier: number;
  complexityMultiplier: number;
  loadedRate: number;
  prodLabor: number;
  installLabor: number;
  laborCost: number;
}

export interface LineCostResult {
  productId: string;
  qty: number;
  matCost: number;
  hwCost: number;
  finishCost: number;
  accessoriesCost: number;
  laborCost: number;
  totalCostPerUnit: number;
  sellPricePerUnit: number;
  totalSellPrice: number;
  markupPct: number;
  breakdown: LineCostBreakdown;
}

// Spec constants
const MAT_WASTE = 0.10;
const HW_LOSS = 0.05;
const FINISH_WASTE = 0.15;
const TOTAL_BURDEN = 0.42;
const UNION_PREMIUM = 0.35;
const UNION_FRINGE = 0.45;
const PW_PREMIUM = 0.40;
const PW_FRINGE = 0.32;
const RUSH_PCT = 0.20;
const INSTALL_RATE_FACTOR = 0.85; // install rate = loadedRate × 0.85
const SQM_TO_SQFT = 10.764;
const SQFT_PER_SHEET = 32; // 4x8 sheet
const M_TO_FT = 3.281;
const DEFAULT_MARKUP = 0.40;

function awiTierKey(awiGrade: string): keyof HardwareRateTier extends never ? never : string {
  // Map AWI grade name to hardware tier column
  const map: Record<string, string> = {
    Economy: "economy",
    Custom: "custom",
    Premium: "premium",
    "Architectural Premium": "architecturalPremium",
  };
  return map[awiGrade] ?? "custom";
}

function isPremiumAcc(awiGrade: string): boolean {
  return awiGrade === "Premium" || awiGrade === "Architectural Premium";
}

export function calculateLineCost(
  product: CabinetProduct,
  qty: number,
  overrides: LineItemOverrides,
  projectSettings: ProjectSettings,
  rates: RateTables,
): LineCostResult {
  if (qty < 0) throw new Error("qty must be >= 0");

  // Step 1: Resolve AWI Grade
  const awiGrade = overrides.awiGrade ?? product.awiGrade;
  const awi = rates.awiRules[awiGrade];
  if (!awi) throw new Error(`Unknown AWI grade: ${awiGrade}`);
  const awiCostMultiplier = awi.costMultiplier;

  // Step 2: Resolve Material
  const materialClass = overrides.materialClass ?? product.materialClass;
  const material = rates.materials[materialClass];
  if (!material) throw new Error(`Unknown material class: ${materialClass}`);

  // Step 3: Resolve Door Style
  const doorStyleMultiplier = rates.doorStyleMultipliers[product.doorStyle] ?? 1.0;

  // Step 4: Calculate Material Cost
  const sheetAreaSqm = overrides.sheetAreaSqm ?? product.sheetAreaSqm;
  const edgeLengthM = overrides.edgeLengthM ?? product.edgeLengthM;
  const sheetCount = (sheetAreaSqm * SQM_TO_SQFT) / SQFT_PER_SHEET;
  const bodyCost = sheetCount * material.boxPricePerSheet;
  const edgeCost = edgeLengthM * M_TO_FT * material.edgePricePerFt;
  const matRawWithWaste = (bodyCost + edgeCost) * (1 + MAT_WASTE);
  const matCost = matRawWithWaste * doorStyleMultiplier * awiCostMultiplier;

  // Step 5: Calculate Hardware Cost
  const hwTierKey = awiTierKey(awiGrade);
  const hingeUnit = (rates.hardwareByAwi.Hinge?.[hwTierKey as keyof HardwareRateTier] as number) ?? 0;
  const slideUnit = (rates.hardwareByAwi["Drawer Slide"]?.[hwTierKey as keyof HardwareRateTier] as number) ?? 0;
  const pullUnit = (rates.hardwareByAwi.Pull?.[hwTierKey as keyof HardwareRateTier] as number) ?? 0;
  const pinUnit = (rates.hardwareByAwi["Shelf Pin"]?.[hwTierKey as keyof HardwareRateTier] as number) ?? 0;
  const hwHinge = product.doors * 2 * hingeUnit;
  const hwDrawerSlide = product.drawers * slideUnit;
  const hwPull = product.pulls * pullUnit;
  const hwShelfPin = product.shelfPins * pinUnit;
  const hwRaw = hwHinge + hwDrawerSlide + hwPull + hwShelfPin;
  const hwCost = hwRaw * (1 + HW_LOSS);

  // Step 6: Calculate Finish Cost
  const finishMap = awi.finishPerSqm;
  const finishPerSqm = finishMap[materialClass] ?? finishMap._default ?? 0;
  const finishCost = sheetAreaSqm * finishPerSqm * (1 + FINISH_WASTE);

  // Step 7: Calculate Accessories Cost
  const accRow = rates.accessories[product.cabinetClass];
  const accTier = isPremiumAcc(awiGrade) ? "premium" : "standard";
  const accessoriesCost = accRow ? accRow[accTier] : 0;

  // Step 8: Calculate Loaded Labor Rate
  const baseRate = rates.baseRatePerHr;
  const regionMultiplier = rates.laborZoneMultipliers[projectSettings.laborZone] ?? 1.0;
  const burdenMultiplier = 1 + TOTAL_BURDEN;
  const unionMultiplier = projectSettings.isUnion ? 1 + UNION_PREMIUM + UNION_FRINGE : 1.0;
  const prevailingWageMultiplier = projectSettings.isPrevailingWage ? 1 + PW_PREMIUM + PW_FRINGE : 1.0;
  const rushMultiplier = projectSettings.isRush ? 1 + RUSH_PCT : 1.0;
  const complexityMultiplier = projectSettings.complexityMultiplier ?? 1.0;
  const loadedRate =
    baseRate *
    regionMultiplier *
    complexityMultiplier *
    burdenMultiplier *
    unionMultiplier *
    prevailingWageMultiplier *
    rushMultiplier;
  const prodLabor = product.prodHrs * loadedRate;
  const installLabor = product.installHrs * loadedRate * INSTALL_RATE_FACTOR;
  const laborCost = prodLabor + installLabor;

  // Step 9: Totals
  const totalCostPerUnit = matCost + hwCost + finishCost + accessoriesCost + laborCost;
  const markupPct = projectSettings.cabinetMarkupPct ?? DEFAULT_MARKUP;
  const sellPricePerUnit = totalCostPerUnit * (1 + markupPct);
  const totalSellPrice = sellPricePerUnit * qty;

  return {
    productId: product.productId,
    qty,
    matCost: round2(matCost),
    hwCost: round2(hwCost),
    finishCost: round2(finishCost),
    accessoriesCost: round2(accessoriesCost),
    laborCost: round2(laborCost),
    totalCostPerUnit: round2(totalCostPerUnit),
    sellPricePerUnit: round2(sellPricePerUnit),
    totalSellPrice: round2(totalSellPrice),
    markupPct,
    breakdown: {
      awiGrade,
      awiCostMultiplier,
      materialClass,
      doorStyle: product.doorStyle,
      doorStyleMultiplier,
      bodyCost: round2(bodyCost),
      edgeCost: round2(edgeCost),
      matRawWithWaste: round2(matRawWithWaste),
      matCost: round2(matCost),
      hwHinge: round2(hwHinge),
      hwDrawerSlide: round2(hwDrawerSlide),
      hwPull: round2(hwPull),
      hwShelfPin: round2(hwShelfPin),
      hwRaw: round2(hwRaw),
      hwCost: round2(hwCost),
      finishPerSqm,
      finishCost: round2(finishCost),
      accessoriesTier: accTier,
      accessoriesCost: round2(accessoriesCost),
      baseRate,
      regionMultiplier,
      burdenMultiplier,
      unionMultiplier,
      prevailingWageMultiplier,
      rushMultiplier,
      complexityMultiplier,
      loadedRate: round2(loadedRate),
      prodLabor: round2(prodLabor),
      installLabor: round2(installLabor),
      laborCost: round2(laborCost),
    },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
