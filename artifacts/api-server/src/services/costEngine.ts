import {
  type CostEntry,
  type MeasureUnit,
  findBestMatch,
  GENERAL_CATEGORY_FALLBACKS,
  MILLWORK_COST_DATABASE,
} from "../data/costDatabase.js";
import {
  LABOR_HOURS,
  REGIONAL_LABOR_RATES,
  getLaborRate,
} from "../data/domainKnowledge.js";

export interface DimensionInfo {
  widthInches?: number;
  heightInches?: number;
  depthInches?: number;
  lengthLF?: number;
  areaSF?: number;
  volumeCF?: number;
}

export interface CostLineItem {
  itemName: string;
  category: string;
  matchedCostEntry: string | null;
  matchConfidence: "exact" | "category" | "fallback";
  unit: MeasureUnit;
  quantity: number;
  dimensions: DimensionInfo;
  materialCostPerUnit: number;
  materialCostTotal: number;
  shopLaborHours: number;
  fieldLaborHours: number;
  finishLaborHours: number;
  totalLaborHours: number;
  shopLaborCost: number;
  fieldLaborCost: number;
  finishLaborCost: number;
  totalLaborCost: number;
  wasteCost: number;
  lineTotalCost: number;
  notes: string;
  room: string;
  level: string;
  drawingRefs: string[];
  complexityRating: string;
}

export interface CostEstimateResult {
  lineItems: CostLineItem[];
  summary: CostSummary;
  methodology: string;
}

export interface CostSummary {
  totalMaterialCost: number;
  totalLaborCost: number;
  totalWasteCost: number;
  subtotal: number;
  overheadPct: number;
  overheadCost: number;
  profitPct: number;
  profitCost: number;
  contingencyPct: number;
  contingencyCost: number;
  grandTotal: number;
  priceLow: number;
  priceHigh: number;
  totalShopHours: number;
  totalFieldHours: number;
  totalFinishHours: number;
  totalLaborHours: number;
  totalItems: number;
  categoryBreakdown: CategoryCost[];
  unitBreakdown: { unit: string; count: number; totalCost: number }[];
}

export interface CategoryCost {
  category: string;
  itemCount: number;
  materialCost: number;
  laborCost: number;
  totalCost: number;
  percentage: number;
}

function parseDimensionsFromText(text: string): DimensionInfo {
  const info: DimensionInfo = {};

  const lfMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:LF|linear\s*f(?:oo)?t|lin\.?\s*ft)/i);
  if (lfMatch) info.lengthLF = parseFloat(lfMatch[1]);

  const sfMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:SF|sq\.?\s*f(?:oo)?t|square\s*f(?:oo)?t)/i);
  if (sfMatch) info.areaSF = parseFloat(sfMatch[1]);

  const ftInPattern = /(\d+)['\u2032]\s*[-–]?\s*(\d+)(?:\s*(\d+)\/(\d+))?["\u2033]?/g;
  const dimMatches: number[] = [];
  let m: RegExpExecArray | null;
  const searchText = text;
  const usedIndices = new Set<number>();
  while ((m = ftInPattern.exec(searchText)) !== null) {
    if (usedIndices.has(m.index)) continue;
    usedIndices.add(m.index);
    const ft = parseInt(m[1]);
    const inches = parseInt(m[2]);
    const frac = m[3] ? parseInt(m[3]) / parseInt(m[4]) : 0;
    dimMatches.push(ft * 12 + inches + frac);
  }

  const inchPattern = /(\d+(?:\.\d+)?)\s*(?:"|in(?:ch(?:es)?)?|″)/g;
  while ((m = inchPattern.exec(searchText)) !== null) {
    if (usedIndices.has(m.index)) continue;
    usedIndices.add(m.index);
    dimMatches.push(parseFloat(m[1]));
  }

  const wMatch = text.match(/(\d+(?:\.\d+)?)\s*["\u2033]?\s*[Ww](?:ide)?/);
  if (wMatch) info.widthInches = parseFloat(wMatch[1]);

  const hMatch = text.match(/(\d+(?:\.\d+)?)\s*["\u2033]?\s*[Hh](?:igh|eight)?/);
  if (hMatch) info.heightInches = parseFloat(hMatch[1]);

  const dMatch = text.match(/(\d+(?:\.\d+)?)\s*["\u2033]?\s*[Dd](?:eep|epth)?/);
  if (dMatch) info.depthInches = parseFloat(dMatch[1]);

  if (dimMatches.length >= 2 && !info.widthInches && !info.heightInches) {
    dimMatches.sort((a, b) => a - b);
    info.widthInches = dimMatches[dimMatches.length - 1];
    info.heightInches = dimMatches.length >= 2 ? dimMatches[dimMatches.length - 2] : undefined;
    if (dimMatches.length >= 3) info.depthInches = dimMatches[0];
  }

  return info;
}

function determineBestUnit(
  item: any,
  costEntry: CostEntry | null,
  dims: DimensionInfo
): { unit: MeasureUnit; effectiveQty: number } {
  const aiUnit = (item.unit || "EA").toUpperCase() as MeasureUnit;
  const rawQty = Number(item.qty);
  const aiQty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;

  if (costEntry) {
    const dbUnit = costEntry.unit;

    if (dbUnit === aiUnit) {
      return { unit: dbUnit, effectiveQty: aiQty };
    }

    if (dbUnit === "SF" && dims.areaSF) {
      return { unit: "SF", effectiveQty: dims.areaSF * (aiUnit === "EA" ? aiQty : 1) };
    }
    if (dbUnit === "SF" && dims.widthInches && dims.heightInches) {
      const sf = (dims.widthInches * dims.heightInches) / 144;
      return { unit: "SF", effectiveQty: roundTo2(sf * aiQty) };
    }

    if (dbUnit === "LF") {
      if (dims.lengthLF) return { unit: "LF", effectiveQty: roundTo2(dims.lengthLF * (aiUnit === "EA" ? aiQty : 1)) };
      if (dims.widthInches) return { unit: "LF", effectiveQty: roundTo2((dims.widthInches / 12) * aiQty) };
      if (aiUnit === "LF") return { unit: "LF", effectiveQty: aiQty };
      return { unit: "EA", effectiveQty: aiQty };
    }

    if (dbUnit === "EA") {
      return { unit: "EA", effectiveQty: aiQty };
    }

    return { unit: dbUnit, effectiveQty: aiQty };
  }

  return { unit: aiUnit as MeasureUnit, effectiveQty: aiQty };
}

function roundTo2(val: number): number {
  return Math.round(val * 100) / 100;
}

function roundTo50(val: number): number {
  return Math.round(val / 50) * 50;
}

export function calculateDetailedCost(
  scopeData: any,
  options: {
    awiGrade?: string;
    location?: string;
    unionLabor?: boolean;
    prevailingWage?: boolean;
    overheadPct?: number;
    profitPct?: number;
    contingencyPct?: number;
  } = {}
): CostEstimateResult {
  const {
    awiGrade = "premium",
    location = "Default",
    unionLabor = false,
    prevailingWage = false,
    overheadPct = 12,
    profitPct = 10,
    contingencyPct = 5,
  } = options;

  const laborRates = getLaborRate(location, unionLabor, prevailingWage);
  const awiKey = awiGrade.toLowerCase() as "economy" | "premium" | "custom";

  const lineItems: CostLineItem[] = [];

  const levels = scopeData?.levels || [];
  for (const level of levels) {
    const levelName = level.level || "Level 1";
    for (const room of (level.rooms || [])) {
      const roomName = room.room || "General";
      for (const item of (room.items || [])) {
        const itemName = item.item || "";
        const category = item.category || "";
        const notes = item.notes || "";
        const fullText = `${itemName} ${category} ${notes}`;
        const complexity = item.complexityRating || "Medium";

        const costEntry = findBestMatch(itemName, category);
        const matchConfidence: "exact" | "category" | "fallback" = costEntry
          ? "exact"
          : GENERAL_CATEGORY_FALLBACKS[category.toLowerCase()]
            ? "category"
            : "fallback";

        const effectiveEntry = costEntry
          || GENERAL_CATEGORY_FALLBACKS[category.toLowerCase()]
          || GENERAL_CATEGORY_FALLBACKS["casework"];

        if (!effectiveEntry) continue;

        const dims = parseDimensionsFromText(fullText);
        const { unit, effectiveQty } = determineBestUnit(item, effectiveEntry, dims);

        const awiMult = effectiveEntry.awiGradeMultipliers[awiKey] || 1.0;
        const complexKey = complexity === "Simple" ? "simple"
          : complexity === "Complex" ? "complex"
          : complexity === "High_Custom" ? "highCustom"
          : "standard";
        const compMult = effectiveEntry.complexityMultipliers[complexKey] || 1.0;

        const safeQty = Number.isFinite(effectiveQty) && effectiveQty > 0 ? effectiveQty : 1;
        const materialPerUnit = roundTo2(effectiveEntry.materialCostPerUnit * awiMult * compMult);
        const materialTotal = roundTo2(materialPerUnit * safeQty);

        const shopHrs = roundTo2(effectiveEntry.shopLaborHoursPerUnit * compMult * safeQty);
        const fieldHrs = roundTo2(effectiveEntry.fieldLaborHoursPerUnit * compMult * safeQty);
        const finishHrs = roundTo2(effectiveEntry.finishLaborHoursPerUnit * compMult * safeQty);
        const totalHrs = roundTo2(shopHrs + fieldHrs + finishHrs);

        const shopCost = roundTo2(shopHrs * laborRates.shopRate);
        const fieldCost = roundTo2(fieldHrs * laborRates.fieldRate);
        const finishCost = roundTo2(finishHrs * laborRates.shopRate);
        const totalLaborCost = roundTo2(shopCost + fieldCost + finishCost);

        const wasteCost = roundTo2(materialTotal * effectiveEntry.wasteFactor);

        const lineTotal = roundTo2(materialTotal + totalLaborCost + wasteCost);

        lineItems.push({
          itemName,
          category,
          matchedCostEntry: effectiveEntry.id,
          matchConfidence,
          unit,
          quantity: effectiveQty,
          dimensions: dims,
          materialCostPerUnit: materialPerUnit,
          materialCostTotal: materialTotal,
          shopLaborHours: shopHrs,
          fieldLaborHours: fieldHrs,
          finishLaborHours: finishHrs,
          totalLaborHours: totalHrs,
          shopLaborCost: shopCost,
          fieldLaborCost: fieldCost,
          finishLaborCost: finishCost,
          totalLaborCost,
          wasteCost,
          lineTotalCost: lineTotal,
          notes: `Matched: ${effectiveEntry.description} (${matchConfidence})`,
          room: roomName,
          level: levelName,
          drawingRefs: item.drawingRefs || [],
          complexityRating: complexity,
        });
      }
    }
  }

  const totalMaterial = roundTo2(lineItems.reduce((s, i) => s + i.materialCostTotal, 0));
  const totalLabor = roundTo2(lineItems.reduce((s, i) => s + i.totalLaborCost, 0));
  const totalWaste = roundTo2(lineItems.reduce((s, i) => s + i.wasteCost, 0));
  const subtotal = roundTo2(totalMaterial + totalLabor + totalWaste);

  const overheadCost = roundTo2(subtotal * (overheadPct / 100));
  const profitCost = roundTo2(subtotal * (profitPct / 100));
  const contingencyCost = roundTo2(subtotal * (contingencyPct / 100));
  const grandTotal = roundTo50(subtotal + overheadCost + profitCost + contingencyCost);

  const priceLow = roundTo50(grandTotal * 0.90);
  const priceHigh = roundTo50(grandTotal * 1.12);

  const catMap = new Map<string, { count: number; material: number; labor: number; total: number }>();
  for (const item of lineItems) {
    const cat = item.category || "Other";
    const existing = catMap.get(cat) || { count: 0, material: 0, labor: 0, total: 0 };
    existing.count++;
    existing.material += item.materialCostTotal;
    existing.labor += item.totalLaborCost;
    existing.total += item.lineTotalCost;
    catMap.set(cat, existing);
  }
  const categoryBreakdown: CategoryCost[] = Array.from(catMap.entries())
    .map(([cat, v]) => ({
      category: cat,
      itemCount: v.count,
      materialCost: roundTo2(v.material),
      laborCost: roundTo2(v.labor),
      totalCost: roundTo2(v.total),
      percentage: subtotal > 0 ? roundTo2((v.total / subtotal) * 100) : 0,
    }))
    .sort((a, b) => b.totalCost - a.totalCost);

  const unitMap = new Map<string, { count: number; total: number }>();
  for (const item of lineItems) {
    const u = item.unit;
    const existing = unitMap.get(u) || { count: 0, total: 0 };
    existing.count++;
    existing.total += item.lineTotalCost;
    unitMap.set(u, existing);
  }
  const unitBreakdown = Array.from(unitMap.entries())
    .map(([unit, v]) => ({ unit, count: v.count, totalCost: roundTo2(v.total) }))
    .sort((a, b) => b.totalCost - a.totalCost);

  const totalShopHrs = roundTo2(lineItems.reduce((s, i) => s + i.shopLaborHours, 0));
  const totalFieldHrs = roundTo2(lineItems.reduce((s, i) => s + i.fieldLaborHours, 0));
  const totalFinishHrs = roundTo2(lineItems.reduce((s, i) => s + i.finishLaborHours, 0));

  return {
    lineItems,
    summary: {
      totalMaterialCost: totalMaterial,
      totalLaborCost: totalLabor,
      totalWasteCost: totalWaste,
      subtotal,
      overheadPct,
      overheadCost,
      profitPct,
      profitCost,
      contingencyPct,
      contingencyCost,
      grandTotal,
      priceLow,
      priceHigh,
      totalShopHours: totalShopHrs,
      totalFieldHours: totalFieldHrs,
      totalFinishHours: totalFinishHrs,
      totalLaborHours: roundTo2(totalShopHrs + totalFieldHrs + totalFinishHrs),
      totalItems: lineItems.length,
      categoryBreakdown,
      unitBreakdown,
    },
    methodology: `Cost estimate generated using RS Means-calibrated millwork cost database with ${MILLWORK_COST_DATABASE.length} reference items. ` +
      `AWI Grade: ${awiGrade}. Labor rates: Shop $${laborRates.shopRate}/hr, Field $${laborRates.fieldRate}/hr (${location}). ` +
      `Measurement units automatically selected per item type (EA, LF, SF, CF). ` +
      `${unionLabor ? "Union labor rates applied. " : ""}${prevailingWage ? "Prevailing wage applied. " : ""}` +
      `Overhead: ${overheadPct}%, Profit: ${profitPct}%, Contingency: ${contingencyPct}%.`,
  };
}
