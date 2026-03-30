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

export function fallbackScope() {
  return {
    projectType: "Commercial",
    buildingLevels: 1,
    drawingTypesFound: ["Floor Plan", "Elevations"],
    detailingLevel: "Standard",
    detailingReason: "Standard assumed",
    totalItems: 4,
    totalBaseHours: 32,
    projectCrux:
      "Commercial millwork project with casework and trim scope.",
    keyRisks: [
      "Verify dimensions on site",
      "Coordinate with electrical for under-cabinet lighting",
    ],
    scopeSummary: {
      casework: { count: 2, hours: 20 },
      millwork: { count: 1, hours: 8 },
      trim: { count: 1, hours: 4 },
    },
    levels: [
      {
        level: "Level 1",
        rooms: [
          {
            room: "Kitchen",
            roomType: "kitchen",
            items: [
              {
                item: "Base Cabinets",
                category: "casework",
                unit: "LF",
                qty: 12,
                baseHours: 3.5,
                drawingRefs: ["A-101", "A-401"],
                notes: "Soft-close",
              },
              {
                item: "Upper Cabinets",
                category: "casework",
                unit: "LF",
                qty: 8,
                baseHours: 2.5,
                drawingRefs: ["A-101", "A-401"],
                notes: "",
              },
            ],
          },
          {
            room: "Reception",
            roomType: "reception",
            items: [
              {
                item: "Reception Desk",
                category: "millwork",
                unit: "EA",
                qty: 1,
                baseHours: 12,
                drawingRefs: ["A-102", "A-402"],
                notes: "Custom L-shape",
              },
            ],
          },
          {
            room: "Corridors",
            roomType: "corridor",
            items: [
              {
                item: "Base Trim",
                category: "trim",
                unit: "LF",
                qty: 80,
                baseHours: 0.8,
                drawingRefs: ["A-101"],
                notes: "Painted",
              },
            ],
          },
        ],
      },
    ],
  };
}
