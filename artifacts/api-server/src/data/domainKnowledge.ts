export const STANDARD_BASE_WIDTHS = [9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 42, 48];
export const STANDARD_UPPER_WIDTHS = [9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 42, 48];
export const STANDARD_TALL_WIDTHS = [18, 21, 24, 27, 30, 33, 36];

export const STANDARD_DIMENSIONS = {
  base: { height: 34.5, depth: 24, toeKick: { height: 3.5, depth: 3 } },
  upper: { heights: [30, 36, 42], depth: 12, mountHeight: 54 },
  tall: { heights: [84, 90, 96], depth: 24 },
  vanity: { height: 34, depth: 21, adaHeight: 34, adaClearance: 27 },
  countertop: {
    thickness: { laminate: 1.5, stone: 1.25, solidSurface: 0.75 },
    overhang: { standard: 1.5, breakfast: 12, island: 9 },
    backsplash: 4,
  },
};

export type ComplexityRating = "Simple" | "Medium" | "Complex" | "High_Custom";
export type AWIGrade = "custom" | "premium" | "economy" | "mixed";

export interface DecodedCabinet {
  type: string;
  width: number;
  height: number;
  depth: number;
  description: string;
}

export function decodeCabinetCode(code: string): DecodedCabinet | null {
  const upper = code.toUpperCase().trim();

  const baseMatch = upper.match(/^B(\d{2})$/);
  if (baseMatch) {
    const w = parseInt(baseMatch[1]);
    return { type: "Base Cabinet", width: w, height: STANDARD_DIMENSIONS.base.height, depth: STANDARD_DIMENSIONS.base.depth, description: `${w}" Base Cabinet` };
  }

  const wallMatch = upper.match(/^W(\d{2})(\d{2})$/);
  if (wallMatch) {
    const w = parseInt(wallMatch[1]);
    const h = parseInt(wallMatch[2]);
    return { type: "Upper Cabinet", width: w, height: h, depth: STANDARD_DIMENSIONS.upper.depth, description: `${w}"W × ${h}"H Upper Cabinet` };
  }

  const tallMatch = upper.match(/^T(\d{2,3})$/);
  if (tallMatch) {
    const h = parseInt(tallMatch[1]);
    return { type: "Tall Cabinet", width: 24, height: h, depth: STANDARD_DIMENSIONS.tall.depth, description: `24" × ${h}"H Tall Cabinet` };
  }

  const vanityMatch = upper.match(/^VB(\d{2})$/);
  if (vanityMatch) {
    const w = parseInt(vanityMatch[1]);
    return { type: "Vanity Cabinet", width: w, height: STANDARD_DIMENSIONS.vanity.height, depth: STANDARD_DIMENSIONS.vanity.depth, description: `${w}" Vanity Base Cabinet` };
  }

  const sinkMatch = upper.match(/^SB(\d{2})$/);
  if (sinkMatch) {
    const w = parseInt(sinkMatch[1]);
    return { type: "Sink Base Cabinet", width: w, height: STANDARD_DIMENSIONS.base.height, depth: STANDARD_DIMENSIONS.base.depth, description: `${w}" Sink Base Cabinet` };
  }

  const drawerMatch = upper.match(/^DB(\d{2})$/);
  if (drawerMatch) {
    const w = parseInt(drawerMatch[1]);
    return { type: "Drawer Base Cabinet", width: w, height: STANDARD_DIMENSIONS.base.height, depth: STANDARD_DIMENSIONS.base.depth, description: `${w}" Drawer Base Cabinet` };
  }

  if (upper.startsWith("OHD")) {
    return { type: "Overhead Door Cabinet", width: 0, height: 0, depth: 0, description: "Overhead Door Cabinet — verify dimensions" };
  }

  return null;
}

export const DRAWING_NOTATIONS: Record<string, { meaning: string; action: string; includeInScope: boolean }> = {
  "TYP":    { meaning: "Typical — applies to all similar conditions", action: "Count all similar instances", includeInScope: true },
  "SIM":    { meaning: "Similar but not identical", action: "Verify each instance individually", includeInScope: true },
  "NIC":    { meaning: "Not in contract", action: "Exclude from scope", includeInScope: false },
  "OFCI":   { meaning: "Owner furnished, contractor installed", action: "Include installation labor only, no material", includeInScope: true },
  "OFOI":   { meaning: "Owner furnished, owner installed", action: "Exclude entirely", includeInScope: false },
  "BY GC":  { meaning: "General contractor scope", action: "Exclude from millwork scope", includeInScope: false },
  "BY OTH": { meaning: "By others", action: "Exclude from millwork scope", includeInScope: false },
  "FV":     { meaning: "Field verify", action: "Flag for field measurement before fabrication", includeInScope: true },
  "VIF":    { meaning: "Verify in field", action: "Flag for field measurement before fabrication", includeInScope: true },
  "TBD":    { meaning: "To be determined", action: "Include as allowance item", includeInScope: true },
  "EXIST":  { meaning: "Existing — to remain", action: "Exclude unless scope says modify", includeInScope: false },
  "NEW":    { meaning: "New work", action: "Include in scope", includeInScope: true },
  "ALT":    { meaning: "Alternate", action: "Price separately as alternate", includeInScope: false },
  "FF&E":   { meaning: "Furniture, fixtures and equipment", action: "Exclude — not millwork scope", includeInScope: false },
};

export const MILLWORK_CATEGORIES = [
  "Base Cabinets", "Upper Cabinets", "Tall Cabinets / Pantry", "Vanity Cabinets",
  "Countertops", "Millwork Trim / Moulding", "Paneling / Wainscoting",
  "Reception / Custom Casework", "Shelving / Bookcases", "Doors / Frames",
  "Hardware", "Specialty Millwork", "Sinks & Faucets", "Other",
] as const;

export type MillworkCategory = (typeof MILLWORK_CATEGORIES)[number];

export interface ItemFlag {
  type: string;
  message: string;
  severity: "critical" | "warning" | "info";
  requiresRFI: boolean;
}

export interface ScopeItem {
  item: string;
  category: string;
  unit: string;
  qty: number;
  baseHours: number;
  drawingRefs: string[];
  notes: string;
  decodedCabinet?: DecodedCabinet | null;
  zone?: { zone: string; isWetArea: boolean; isHighTraffic: boolean; isPublic: boolean };
  complexityRating?: ComplexityRating;
  complexityScore?: number;
  complexityReasons?: string[];
  confidenceScore?: number;
  confidenceLevel?: string;
  flags?: ItemFlag[];
  isDuplicate?: boolean;
}

export function scoreComplexity(item: ScopeItem): { rating: ComplexityRating; score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  const cat = item.category?.toLowerCase() || "";
  const name = item.item?.toLowerCase() || "";

  if (cat === "casework" || cat === "specialty") { score += 30; }
  else if (cat === "countertop") { score += 20; }
  else if (cat === "millwork" || cat === "trim") { score += 10; }
  else if (cat === "doors") { score += 15; }
  else { score += 10; }

  if (name.includes("reception") || name.includes("custom")) { score += 25; reasons.push("Custom/reception piece"); }
  if (name.includes("curved") || name.includes("radius")) { score += 20; reasons.push("Curved/radius work"); }
  if (name.includes("ada") || name.includes("accessible")) { score += 10; reasons.push("ADA compliance"); }
  if (name.includes("waterfall")) { score += 10; reasons.push("Waterfall edge detail"); }
  if (name.includes("integrated") || name.includes("built-in")) { score += 10; reasons.push("Integrated/built-in construction"); }

  if (item.zone?.isWetArea) { score += 10; reasons.push("Wet area — moisture resistant spec required"); }

  const cabinetCode = extractCabinetCodeFromName(name);
  if (cabinetCode) {
    const decoded = decodeCabinetCode(cabinetCode);
    if (decoded && decoded.width > 0 && !STANDARD_BASE_WIDTHS.includes(decoded.width)) {
      score += 15;
      reasons.push(`Non-standard cabinet width: ${decoded.width}"`);
    }
  }

  const rating: ComplexityRating =
    score < 20 ? "Simple" :
    score < 40 ? "Medium" :
    score < 60 ? "Complex" : "High_Custom";

  return { rating, score, reasons };
}

export function generateFlags(item: ScopeItem, roomName: string): ItemFlag[] {
  const flags: ItemFlag[] = [];
  const name = item.item?.toLowerCase() || "";
  const notes = item.notes?.toLowerCase() || "";
  const zone = classifyZone(roomName);

  if (item.qty === 0) {
    flags.push({ type: "zero_quantity", message: "Item has zero quantity — verify scope.", severity: "warning", requiresRFI: true });
  }

  if (!item.drawingRefs || item.drawingRefs.length === 0) {
    flags.push({ type: "no_drawing_ref", message: "No drawing reference — cannot verify item.", severity: "warning", requiresRFI: false });
  }

  if (zone.isWetArea && !name.includes("moisture") && !name.includes("marine") && !notes.includes("moisture")) {
    flags.push({ type: "wet_area_no_spec", message: `Wet area item (${roomName}) — verify moisture-resistant spec.`, severity: "warning", requiresRFI: true });
  }

  for (const [notation, info] of Object.entries(DRAWING_NOTATIONS)) {
    if (name.includes(notation.toLowerCase()) || notes.includes(notation.toLowerCase())) {
      if (!info.includeInScope) {
        flags.push({ type: "exclusion_notation", message: `"${notation}" notation found — ${info.meaning}. ${info.action}.`, severity: "info", requiresRFI: false });
      }
    }
  }

  if (name.includes("field verify") || name.includes("field measure") || notes.includes("fv") || notes.includes("vif")) {
    flags.push({ type: "field_verify", message: "Field measurement required before fabrication.", severity: "info", requiresRFI: false });
  }

  if (name.includes("long lead") || notes.includes("long lead")) {
    flags.push({ type: "long_lead", message: "Potential long lead time — confirm availability before bid submission.", severity: "info", requiresRFI: false });
  }

  return flags;
}

export function classifyZone(roomName: string): { zone: string; isWetArea: boolean; isHighTraffic: boolean; isPublic: boolean } {
  const name = roomName.toLowerCase();
  const wetKeywords = ["bath", "toilet", "restroom", "kitchen", "break", "sink", "shower", "laundry", "janitor", "mop", "powder"];
  const publicKeywords = ["lobby", "reception", "corridor", "hall", "conference", "boardroom", "waiting", "entry", "foyer"];
  const highTrafficKeywords = ["lobby", "corridor", "hall", "reception", "break room", "kitchen", "cafeteria"];

  return {
    zone: publicKeywords.some(k => name.includes(k)) ? "Public" : "Back-of-House",
    isWetArea: wetKeywords.some(k => name.includes(k)),
    isHighTraffic: highTrafficKeywords.some(k => name.includes(k)),
    isPublic: publicKeywords.some(k => name.includes(k)),
  };
}

export function parseDimension(raw: string): number | null {
  if (!raw) return null;
  const str = raw.trim().replace(/\s+/g, " ");

  const decFt = str.match(/^([\d.]+)'$/);
  if (decFt) return parseFloat(decFt[1]) * 12;

  const ftIn = str.match(/^(\d+)'[-\s]?(\d+)(?:\s+(\d+)\/(\d+))?"?$/);
  if (ftIn) {
    const ft = parseInt(ftIn[1]) * 12;
    const inches = parseInt(ftIn[2]);
    const frac = ftIn[3] ? parseInt(ftIn[3]) / parseInt(ftIn[4]) : 0;
    return ft + inches + frac;
  }

  const inFrac = str.match(/^(\d+)(?:\s+(\d+)\/(\d+))?"?$/);
  if (inFrac) {
    const inches = parseInt(inFrac[1]);
    const frac = inFrac[2] ? parseInt(inFrac[2]) / parseInt(inFrac[3]) : 0;
    return inches + frac;
  }

  const mm = str.match(/^(\d+)\s*mm$/);
  if (mm) return parseInt(mm[1]) / 25.4;

  return null;
}

export function calculateHardwareEstimate(items: ScopeItem[]): {
  hinges: number;
  drawerSlides: number;
  pulls: number;
  softClose: number;
  summary: string;
} {
  let hinges = 0;
  let drawerSlides = 0;
  let pulls = 0;

  for (const item of items) {
    const qty = item.qty ?? 0;
    if (qty === 0) continue;
    const cat = item.category?.toLowerCase() || "";
    const name = item.item?.toLowerCase() || "";

    if (cat === "casework" || name.includes("cabinet") || name.includes("vanity") || name.includes("casework")) {
      const estimatedDoors = Math.max(1, Math.round(qty));
      const hingesPerDoor = 2;
      hinges += estimatedDoors * hingesPerDoor;
      pulls += estimatedDoors;

      if (name.includes("drawer")) {
        const drawerCount = 3;
        drawerSlides += drawerCount * 2 * qty;
        pulls += drawerCount * qty;
      }
    }
  }

  const softClose = hinges + drawerSlides;
  return {
    hinges,
    drawerSlides,
    pulls,
    softClose,
    summary: `Est. ${hinges} hinges, ${drawerSlides} drawer slides, ${pulls} pulls, ${softClose} soft-close mechanisms`,
  };
}

export const AWI_MATERIAL_STANDARDS: Record<AWIGrade, {
  caseBody: string; caseFace: string; drawerBox: string; doorStyle: string;
  edgeBanding: string; finish: string; joinery: string;
}> = {
  custom: {
    caseBody: "Hardwood plywood — furniture grade",
    caseFace: "Solid hardwood face frame",
    drawerBox: "Solid hardwood or dovetail",
    doorStyle: "Solid hardwood frame and panel",
    edgeBanding: "Solid hardwood, min 3/4\" wide",
    finish: "Conversion varnish or catalyzed lacquer",
    joinery: "Mortise and tenon, dovetail",
  },
  premium: {
    caseBody: "Hardwood plywood — veneer core",
    caseFace: "Hardwood face frame or frameless",
    drawerBox: "Hardwood or high-quality MDF",
    doorStyle: "MDF or plywood with veneer or laminate",
    edgeBanding: "3mm PVC or wood veneer",
    finish: "Catalyzed lacquer or high-pressure laminate",
    joinery: "Dowel, confirmat, or dado",
  },
  economy: {
    caseBody: "Particle board or MDF",
    caseFace: "MDF or particle board",
    drawerBox: "MDF or melamine",
    doorStyle: "Melamine or TFL",
    edgeBanding: "1mm or 2mm PVC",
    finish: "Melamine or TFL overlay",
    joinery: "Cam lock or staple",
  },
  mixed: {
    caseBody: "Verify per spec",
    caseFace: "Verify per spec",
    drawerBox: "Verify per spec",
    doorStyle: "Verify per spec",
    edgeBanding: "Verify per spec",
    finish: "Verify per spec",
    joinery: "Verify per spec",
  },
};

export const LABOR_HOURS: Record<string, { shopHours: number; fieldHours: number; unit: string }> = {
  "Base Cabinets":               { shopHours: 4,    fieldHours: 1.5, unit: "EA" },
  "Upper Cabinets":              { shopHours: 3.5,  fieldHours: 1.5, unit: "EA" },
  "Tall Cabinets / Pantry":      { shopHours: 6,    fieldHours: 2,   unit: "EA" },
  "Vanity Cabinets":             { shopHours: 4.5,  fieldHours: 2,   unit: "EA" },
  "Countertops":                 { shopHours: 2,    fieldHours: 1,   unit: "LF" },
  "Millwork Trim / Moulding":    { shopHours: 0.1,  fieldHours: 0.15, unit: "LF" },
  "Paneling / Wainscoting":      { shopHours: 0.15, fieldHours: 0.2, unit: "SF" },
  "Reception / Custom Casework": { shopHours: 12,   fieldHours: 4,   unit: "EA" },
  "Shelving / Bookcases":        { shopHours: 3,    fieldHours: 1,   unit: "EA" },
  "Doors / Frames":              { shopHours: 2,    fieldHours: 1.5, unit: "EA" },
  "Specialty Millwork":          { shopHours: 16,   fieldHours: 6,   unit: "EA" },
};

export const REGIONAL_LABOR_RATES: Record<string, { shopRate: number; fieldRate: number; unionPremium: number; prevailingWagePremium: number }> = {
  "Austin, TX":      { shopRate: 45, fieldRate: 55, unionPremium: 1.35, prevailingWagePremium: 1.25 },
  "Dallas, TX":      { shopRate: 45, fieldRate: 55, unionPremium: 1.35, prevailingWagePremium: 1.25 },
  "Houston, TX":     { shopRate: 44, fieldRate: 54, unionPremium: 1.35, prevailingWagePremium: 1.25 },
  "New York, NY":    { shopRate: 75, fieldRate: 95, unionPremium: 1.45, prevailingWagePremium: 1.40 },
  "Los Angeles, CA": { shopRate: 65, fieldRate: 82, unionPremium: 1.42, prevailingWagePremium: 1.38 },
  "Chicago, IL":     { shopRate: 60, fieldRate: 75, unionPremium: 1.40, prevailingWagePremium: 1.35 },
  "Toronto, ON":     { shopRate: 55, fieldRate: 68, unionPremium: 1.38, prevailingWagePremium: 1.30 },
  "Windsor, ON":     { shopRate: 48, fieldRate: 58, unionPremium: 1.38, prevailingWagePremium: 1.30 },
  "Default":         { shopRate: 50, fieldRate: 62, unionPremium: 1.35, prevailingWagePremium: 1.25 },
};

export function getLaborRate(location: string, union: boolean, prevailingWage: boolean): { shopRate: number; fieldRate: number } {
  const rates = REGIONAL_LABOR_RATES[location] || REGIONAL_LABOR_RATES["Default"];
  let shopRate = rates.shopRate;
  let fieldRate = rates.fieldRate;
  if (union) { shopRate *= rates.unionPremium; fieldRate *= rates.unionPremium; }
  if (prevailingWage) { shopRate *= rates.prevailingWagePremium; fieldRate *= rates.prevailingWagePremium; }
  return { shopRate: Math.round(shopRate), fieldRate: Math.round(fieldRate) };
}

function extractCabinetCodeFromName(name: string): string | null {
  const match = name.match(/\b([BWTVS][BV]?\d{2,4})\b/i);
  return match ? match[1] : null;
}

export function runSanityChecks(levels: any[]): string[] {
  const warnings: string[] = [];
  const allItems: { item: string; category: string; qty: number; unit: string; room: string; notes: string }[] = [];

  for (const level of levels) {
    for (const room of (level.rooms || [])) {
      for (const item of (room.items || [])) {
        allItems.push({ item: item.item, category: item.category, qty: item.qty, unit: item.unit, room: room.room, notes: item.notes || "" });
      }
    }
  }

  const caseworkItems = allItems.filter(i => i.category === "casework");
  const hasBaseCabinets = caseworkItems.some(i => i.item.toLowerCase().includes("base cabinet") || i.item.toLowerCase().includes("base cab"));
  const hasUpperCabinets = caseworkItems.some(i => i.item.toLowerCase().includes("upper cabinet") || i.item.toLowerCase().includes("wall cabinet") || i.item.toLowerCase().includes("upper cab"));

  if (hasBaseCabinets && !hasUpperCabinets) {
    warnings.push("Base cabinets found but no upper/wall cabinets — verify if uppers are intentionally excluded");
  }

  const hasCountertops = allItems.some(i => i.category === "countertop");
  if (hasBaseCabinets && !hasCountertops) {
    warnings.push("Base cabinets found but no countertops extracted — verify countertop scope");
  }

  const hasDoors = allItems.some(i => i.category === "doors");
  if (hasDoors) {
    const doorItems = allItems.filter(i => i.category === "doors");
    const hasHardwareNotes = doorItems.some(i => i.notes?.toLowerCase().includes("hardware") || i.item.toLowerCase().includes("hardware"));
    if (!hasHardwareNotes) {
      warnings.push("Wood doors found but no hardware specifications noted — verify door hardware scope");
    }
  }

  const totalItems = allItems.length;
  if (totalItems === 0) {
    warnings.push("No scope items extracted — drawings may not contain millwork or may be illegible");
  } else if (totalItems < 3) {
    warnings.push(`Only ${totalItems} item(s) extracted — drawings may be missing sheets or scope may be incomplete`);
  }

  const roomsWithItems = new Set(allItems.map(i => i.room));
  const wetRooms = [...roomsWithItems].filter(r => classifyZone(r).isWetArea);
  if (wetRooms.length > 0) {
    warnings.push(`Wet area millwork found in: ${wetRooms.join(", ")} — ensure moisture-resistant specifications are called out`);
  }

  return warnings;
}
