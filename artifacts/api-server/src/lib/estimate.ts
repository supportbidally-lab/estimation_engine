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
    rfis: [
      {
        id: "RFI-001",
        subject: "Cabinet hardware specification missing",
        description: "Drawings reference soft-close hinges but do not specify manufacturer or model number. Confirm Blum, Grass, or approved equal.",
        drawingRef: "A-401",
        priority: "High",
        discipline: "Millwork",
      },
      {
        id: "RFI-002",
        subject: "Reception desk finish unclear",
        description: "Elevation shows wood veneer but species and finish are not called out. Confirm walnut, oak, or other.",
        drawingRef: "A-402",
        priority: "Medium",
        discipline: "Arch",
      },
    ],
    riskAnalysis: [
      {
        id: "RISK-001",
        title: "Custom reception desk geometry",
        description: "L-shaped reception desk with curved front may require CNC routing and specialized templating. Lead time 6-8 weeks.",
        severity: "Medium",
        category: "Schedule",
        mitigation: "Confirm design intent early and begin shop drawing approval process within first week.",
      },
      {
        id: "RISK-002",
        title: "Electrical coordination for under-cabinet lighting",
        description: "Under-cabinet LED lighting requires coordination with electrical contractor for power feeds and switching.",
        severity: "High",
        category: "Coordination",
        mitigation: "Issue RFI to electrical engineer for conduit routing and junction box locations before cabinet fabrication.",
      },
    ],
    projectReport: {
      executiveSummary: "Single-level commercial project with standard casework scope in kitchen area, custom reception desk, and corridor trim package. Moderate complexity driven by custom reception desk geometry. Overall scope is well-defined with minor gaps in hardware and finish specifications.",
      complexityRating: "Medium",
      complexityFactors: ["Custom reception desk", "Hardware spec TBD", "Electrical coordination required"],
      drawingCoverage: {
        "Floor Plans": "Complete",
        "Elevations": "Complete",
        "RCPs": "Missing",
        "Sections": "Missing",
        "Finish Schedule": "Partial",
      },
      recommendations: [
        "Request RCP drawings for soffit/bulkhead coordination",
        "Confirm hardware specifications before shop drawing phase",
        "Coordinate under-cabinet lighting with electrical contractor",
        "Request finish schedule for reception desk veneer selection",
      ],
    },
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
