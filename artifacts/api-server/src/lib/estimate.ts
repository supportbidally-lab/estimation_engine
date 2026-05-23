import { calculateDetailedCost, type CostEstimateResult, type CostLineItem, type CostSummary } from "../services/costEngine.js";

export interface EstimateResult {
  baseHours: number;
  adjustedHours: number;
  coordHoursLow: number;
  coordHoursHigh: number;
  totalHoursLow: number;
  totalHoursHigh: number;
  priceLow: number;
  priceHigh: number;
  rateLow: number;
  rateHigh: number;
  costBreakdown: CostSummary;
  lineItems: CostLineItem[];
  methodology: string;
  profileApplied: boolean;
}

export interface ProfilePricingOverrides {
  laborRateLow?: number;
  laborRateHigh?: number;
  markupPercent?: number;
  overheadPercent?: number;
  profitPercent?: number;
}

export interface WorkbookFactors {
  unionProject?: boolean;
  prevailingWage?: boolean;
  regionMultiplier?: number;
  complexityMultiplier?: number;
  rushCharge?: boolean;
  rushSurchargePct?: number;
  distanceToSiteMi?: number;
}

// Workbook-derived premium percentages (sheet '00 Inputs' rows 48-50)
const UNION_PREMIUM_PCT = 0.35;
const PREVAILING_WAGE_PREMIUM_PCT = 0.40;
// Workbook transport assumption: $4/mi round-trip (sheet '11 Transportation')
const TRANSPORT_PER_MILE_USD = 4;

export function calcEstimate(
  scope: any,
  detailMult: number,
  awiMult: number,
  schedMult: number,
  projectInfo?: any,
  profilePricing?: ProfilePricingOverrides,
  workbook?: WorkbookFactors,
): EstimateResult {
  const awiGrade = awiMult >= 1.3 ? "custom" : awiMult <= 0.8 ? "economy" : "premium";
  const location = projectInfo?.location || "Default";

  const overheadPct =
    profilePricing?.overheadPercent !== undefined && profilePricing.overheadPercent > 0
      ? profilePricing.overheadPercent
      : 12;
  const profitPct =
    profilePricing?.profitPercent !== undefined && profilePricing.profitPercent > 0
      ? profilePricing.profitPercent
      : 10;
  const contingencyPct = 5;

  const profileApplied = !!(
    profilePricing &&
    (profilePricing.overheadPercent !== undefined ||
      profilePricing.profitPercent !== undefined ||
      profilePricing.laborRateLow !== undefined ||
      profilePricing.laborRateHigh !== undefined ||
      profilePricing.markupPercent !== undefined)
  );

  const costResult = calculateDetailedCost(scope, {
    awiGrade,
    location,
    overheadPct,
    profitPct,
    contingencyPct,
    laborRateOverride:
      profilePricing?.laborRateLow !== undefined || profilePricing?.laborRateHigh !== undefined
        ? {
            shopRate: profilePricing?.laborRateLow,
            fieldRate:
              profilePricing?.laborRateHigh !== undefined
                ? profilePricing.laborRateHigh
                : profilePricing?.laborRateLow,
          }
        : undefined,
  });

  const summary = costResult.summary;

  const scheduleMult = schedMult || 1.0;
  const markupMult =
    profilePricing?.markupPercent !== undefined && profilePricing.markupPercent > 0
      ? 1 + profilePricing.markupPercent / 100
      : 1;

  // Workbook factors compose multiplicatively on top of base price
  const unionMult = workbook?.unionProject ? 1 + UNION_PREMIUM_PCT : 1;
  const prevailingMult = workbook?.prevailingWage ? 1 + PREVAILING_WAGE_PREMIUM_PCT : 1;
  const regionMult = workbook?.regionMultiplier && workbook.regionMultiplier > 0 ? workbook.regionMultiplier : 1;
  const complexityMult = workbook?.complexityMultiplier && workbook.complexityMultiplier > 0 ? workbook.complexityMultiplier : 1;
  const rushMult = workbook?.rushCharge ? 1 + (workbook.rushSurchargePct ?? 0.2) : 1;
  const transportAdder = (workbook?.distanceToSiteMi ?? 0) * TRANSPORT_PER_MILE_USD;

  const workbookMult = unionMult * prevailingMult * regionMult * complexityMult * rushMult;
  const adjustedLow = Math.round(summary.priceLow * scheduleMult * markupMult * workbookMult + transportAdder);
  const adjustedHigh = Math.round(summary.priceHigh * scheduleMult * markupMult * workbookMult + transportAdder);

  const base = summary.totalLaborHours;
  const adj = base * detailMult;

  const rateLow = profilePricing?.laborRateLow ?? 0;
  const rateHigh = profilePricing?.laborRateHigh ?? profilePricing?.laborRateLow ?? 0;

  return {
    baseHours: Math.round(base * 10) / 10,
    adjustedHours: Math.round(adj * 10) / 10,
    coordHoursLow: Math.round(adj * 0.15 * 10) / 10,
    coordHoursHigh: Math.round(adj * 0.2 * 10) / 10,
    totalHoursLow: Math.round(summary.totalLaborHours * 0.9),
    totalHoursHigh: Math.round(summary.totalLaborHours * 1.15),
    priceLow: roundTo50(adjustedLow),
    priceHigh: roundTo50(adjustedHigh),
    rateLow,
    rateHigh,
    costBreakdown: summary,
    lineItems: costResult.lineItems,
    methodology: costResult.methodology,
    profileApplied,
  };
}

function roundTo50(val: number): number {
  return Math.round(val / 50) * 50;
}
