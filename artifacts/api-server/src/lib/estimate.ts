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

export function calcEstimate(
  scope: any,
  detailMult: number,
  awiMult: number,
  schedMult: number,
  projectInfo?: any,
  profilePricing?: ProfilePricingOverrides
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

  const adjustedLow = Math.round(summary.priceLow * scheduleMult * markupMult);
  const adjustedHigh = Math.round(summary.priceHigh * scheduleMult * markupMult);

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
