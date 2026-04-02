const RATE_LOW = 38;
const RATE_HIGH = 65;

interface ScopeData {
  totalBaseHours: number;
  [key: string]: unknown;
}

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
}

export function calcEstimate(
  scope: ScopeData,
  detailMult: number,
  awiMult: number,
  schedMult: number
): EstimateResult {
  const base = Number(scope.totalBaseHours || 0);
  const adj = base * detailMult * awiMult * schedMult;
  const cLow = adj * 0.15;
  const cHigh = adj * 0.2;
  const tLow = (adj + cLow) * 0.9;
  const tHigh = (adj + cHigh) * 1.12;
  return {
    baseHours: Math.round(base * 10) / 10,
    adjustedHours: Math.round(adj * 10) / 10,
    coordHoursLow: Math.round(cLow * 10) / 10,
    coordHoursHigh: Math.round(cHigh * 10) / 10,
    totalHoursLow: Math.round(tLow),
    totalHoursHigh: Math.round(tHigh),
    priceLow: Math.round((tLow * RATE_LOW) / 50) * 50,
    priceHigh: Math.round((tHigh * RATE_HIGH) / 50) * 50,
    rateLow: RATE_LOW,
    rateHigh: RATE_HIGH,
  };
}

