import ExcelJS from "exceljs";

export interface PricingDbEntry {
  item_name: string;
  category: string;
  material_unit_cost: number;
  unit: string;
  shop_hours_per_unit: number;
  finish_hours_per_unit: number;
  install_hours_per_unit: number;
  hardware_unit_cost: number;
  notes: string;
}

export interface PricingDatabase {
  entries: PricingDbEntry[];
  source_filename: string;
  parsed_at: string;
  total_entries: number;
}

const COLUMN_ALIASES: Record<string, string[]> = {
  item_name: ["item", "item name", "item_name", "description", "product", "product name", "material", "material name", "name", "component", "element"],
  category: ["category", "cat", "type", "group", "scope", "division", "section", "class"],
  material_unit_cost: ["unit cost", "unit_cost", "material cost", "material_cost", "cost", "price", "unit price", "material_unit_cost", "mat cost", "mat_cost", "rate", "$/unit", "cost/unit"],
  unit: ["unit", "uom", "u/m", "measure", "unit of measure"],
  shop_hours_per_unit: ["shop hours", "shop_hours", "shop hrs", "shop_hours_per_unit", "fab hours", "fabrication hours", "shop labor hrs", "shop hr"],
  finish_hours_per_unit: ["finish hours", "finish_hours", "finish hrs", "finish_hours_per_unit", "finishing hours", "finish labor hrs", "finish hr", "sand hours"],
  install_hours_per_unit: ["install hours", "install_hours", "install hrs", "install_hours_per_unit", "installation hours", "field hours", "field hrs", "install labor hrs", "install hr"],
  hardware_unit_cost: ["hardware cost", "hardware_cost", "hw cost", "hardware_unit_cost", "hdw cost", "hardware price"],
  notes: ["notes", "note", "remarks", "comment", "comments", "memo"],
};

function normalizeHeader(header: string): string {
  return (header || "").toString().trim().toLowerCase().replace(/[_\-\/\\]/g, " ").replace(/\s+/g, " ");
}

function matchColumn(header: string): string | null {
  const normalized = normalizeHeader(header);
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.some(a => normalized === a || normalized.includes(a))) {
      return field;
    }
  }
  return null;
}

function parseHeaderRow(worksheet: ExcelJS.Worksheet, rowNum: number): { columnMap: Record<string, number>; hasName: boolean; hasCost: boolean } {
  const row = worksheet.getRow(rowNum);
  const columnMap: Record<string, number> = {};
  let hasName = false;
  let hasCost = false;
  row.eachCell((cell, colNumber) => {
    const val = (cell.value || "").toString();
    const field = matchColumn(val);
    if (field && !columnMap[field]) {
      columnMap[field] = colNumber;
      if (field === "item_name") hasName = true;
      if (field === "material_unit_cost") hasCost = true;
    }
  });
  return { columnMap, hasName, hasCost };
}

export async function parsePricingExcel(buffer: Buffer, filename: string): Promise<PricingDatabase> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const entries: PricingDbEntry[] = [];
  let foundSheet = false;

  for (const worksheet of workbook.worksheets) {
    let result = parseHeaderRow(worksheet, 1);
    let dataStartRow = 2;

    if (!result.hasName || !result.hasCost) {
      const row2Result = parseHeaderRow(worksheet, 2);
      if (row2Result.hasName && row2Result.hasCost) {
        result = row2Result;
        dataStartRow = 3;
      }
    }

    if (!result.hasName || !result.hasCost) continue;

    foundSheet = true;
    for (let rowNum = dataStartRow; rowNum <= worksheet.rowCount; rowNum++) {
      const row = worksheet.getRow(rowNum);
      const entry = extractEntry(row, result.columnMap);
      if (entry) entries.push(entry);
    }
  }

  if (!foundSheet) {
    throw new Error("Could not find pricing data in the uploaded file. The spreadsheet must have both 'Item Name' and 'Unit Cost' (or equivalent) columns. Expected columns: Item Name, Unit Cost, Category, Unit, Shop Hours, Finish Hours, Install Hours.");
  }

  return {
    entries,
    source_filename: filename,
    parsed_at: new Date().toISOString(),
    total_entries: entries.length,
  };
}

function extractEntry(row: ExcelJS.Row, columnMap: Record<string, number>): PricingDbEntry | null {
  const getCellStr = (field: string): string => {
    const col = columnMap[field];
    if (!col) return "";
    const val = row.getCell(col).value;
    if (val === null || val === undefined) return "";
    return String(val).trim();
  };

  const getCellNum = (field: string): number => {
    const col = columnMap[field];
    if (!col) return 0;
    const val = row.getCell(col).value;
    if (val === null || val === undefined) return 0;
    const num = typeof val === "number" ? val : parseFloat(String(val).replace(/[$,]/g, ""));
    return isNaN(num) ? 0 : num;
  };

  const itemName = getCellStr("item_name");
  if (!itemName) return null;

  const cost = getCellNum("material_unit_cost");
  if (cost <= 0) return null;

  return {
    item_name: itemName,
    category: getCellStr("category") || "General",
    material_unit_cost: cost,
    unit: getCellStr("unit") || "EA",
    shop_hours_per_unit: getCellNum("shop_hours_per_unit"),
    finish_hours_per_unit: getCellNum("finish_hours_per_unit"),
    install_hours_per_unit: getCellNum("install_hours_per_unit"),
    hardware_unit_cost: getCellNum("hardware_unit_cost"),
    notes: getCellStr("notes"),
  };
}

function normalizeItemName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function scoreMatch(dbName: string, itemName: string, dbCategory: string, itemCategory: string): number {
  const normDb = normalizeItemName(dbName);
  const normItem = normalizeItemName(itemName);

  if (normDb === normItem) return 100;

  if (normItem.includes(normDb) || normDb.includes(normItem)) {
    const longer = Math.max(normDb.length, normItem.length);
    const shorter = Math.min(normDb.length, normItem.length);
    const containScore = 60 + Math.round(40 * (shorter / longer));
    return containScore;
  }

  const dbWords = normDb.split(/\s+/).filter(w => w.length > 2);
  const itemWords = normItem.split(/\s+/).filter(w => w.length > 2);
  if (dbWords.length === 0 || itemWords.length === 0) return 0;

  const overlap = dbWords.filter(w => itemWords.some(iw => iw === w || iw.includes(w) || w.includes(iw)));
  const wordScore = overlap.length / Math.max(dbWords.length, itemWords.length);

  if (wordScore < 0.5) return 0;

  let score = Math.round(wordScore * 70);

  if (dbCategory && itemCategory &&
      normalizeItemName(dbCategory) === normalizeItemName(itemCategory)) {
    score += 20;
  }

  return Math.min(score, 95);
}

const MIN_MATCH_SCORE = 50;

export function applyPricingDatabase(
  items: any[],
  pricingDb: PricingDatabase,
): any[] {
  if (!pricingDb.entries.length) return items;

  return items.map(item => {
    const itemName = (item.item_name || "");
    const itemCategory = (item.category || "");

    let bestMatch: PricingDbEntry | null = null;
    let bestScore = 0;

    for (const entry of pricingDb.entries) {
      const score = scoreMatch(entry.item_name, itemName, entry.category, itemCategory);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }

    if (bestMatch && bestScore >= MIN_MATCH_SCORE) {
      const updated = { ...item };
      if (bestMatch.material_unit_cost > 0) {
        updated.material_unit_cost_estimate = bestMatch.material_unit_cost;
      }
      if (bestMatch.shop_hours_per_unit > 0) {
        updated.shop_hours_per_unit = bestMatch.shop_hours_per_unit;
      }
      if (bestMatch.finish_hours_per_unit > 0) {
        updated.finish_hours_per_unit = bestMatch.finish_hours_per_unit;
      }
      if (bestMatch.install_hours_per_unit > 0) {
        updated.install_hours_per_unit = bestMatch.install_hours_per_unit;
      }
      if (bestMatch.hardware_unit_cost > 0) {
        updated.hardware_cost_override = bestMatch.hardware_unit_cost;
      }
      if (bestMatch.unit && bestMatch.unit !== "EA") {
        updated.unit = bestMatch.unit;
      }
      updated._pricing_source = "database";
      updated._pricing_match = bestMatch.item_name;
      updated._pricing_score = bestScore;
      return updated;
    }

    return item;
  });
}
