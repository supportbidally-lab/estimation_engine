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
}

export function calcEstimate(
  scope: any,
  detailMult: number,
  awiMult: number,
  schedMult: number,
  projectInfo?: any
): EstimateResult {
  const awiGrade = awiMult >= 1.3 ? "custom" : awiMult <= 0.8 ? "economy" : "premium";
  const location = projectInfo?.location || "Default";

  const costResult = calculateDetailedCost(scope, {
    awiGrade,
    location,
    overheadPct: 12,
    profitPct: 10,
    contingencyPct: 5,
  });

  const summary = costResult.summary;

  const scheduleMult = schedMult || 1.0;
  const adjustedLow = Math.round(summary.priceLow * scheduleMult);
  const adjustedHigh = Math.round(summary.priceHigh * scheduleMult);

  const base = summary.totalLaborHours;
  const adj = base * detailMult;

  return {
    baseHours: Math.round(base * 10) / 10,
    adjustedHours: Math.round(adj * 10) / 10,
    coordHoursLow: Math.round(adj * 0.15 * 10) / 10,
    coordHoursHigh: Math.round(adj * 0.2 * 10) / 10,
    totalHoursLow: Math.round(summary.totalLaborHours * 0.9),
    totalHoursHigh: Math.round(summary.totalLaborHours * 1.15),
    priceLow: roundTo50(adjustedLow),
    priceHigh: roundTo50(adjustedHigh),
    rateLow: 0,
    rateHigh: 0,
    costBreakdown: summary,
    lineItems: costResult.lineItems,
    methodology: costResult.methodology,
  };
}

function roundTo50(val: number): number {
  return Math.round(val / 50) * 50;
}
