import ExcelJS from "exceljs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile, access } from "node:fs/promises";
import type { TakeoffItem, TakeoffMeta, ProjectInfo } from "./takeoffTypes";
import type { ScopeItem, ScopeMeta } from "./scopeTypes";

const MAX_DATA_ROWS = 40;
const DATA_START_ROW = 5;
const DATA_END_ROW = DATA_START_ROW + MAX_DATA_ROWS - 1;
const SCOPE_SHEET = "05 Scope Hierarchy";
const INPUTS_SHEET = "00 Inputs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

async function findTemplate(): Promise<string> {
  // Prefer the dist/assets location written by build.mjs (runtime), fall back to source tree for dev/test.
  const candidates = [
    path.resolve(HERE, "assets/A2Z_workbook_template.xlsx"),
    path.resolve(HERE, "../assets/A2Z_workbook_template.xlsx"),
    path.resolve(process.cwd(), "artifacts/api-server/dist/assets/A2Z_workbook_template.xlsx"),
    path.resolve(HERE, "../src/assets/A2Z_workbook_template.xlsx"),
    path.resolve(process.cwd(), "artifacts/api-server/src/assets/A2Z_workbook_template.xlsx"),
  ];
  for (const p of candidates) {
    try {
      await access(p);
      return p;
    } catch {}
  }
  throw new Error("A2Z_workbook_template.xlsx not found in any known location");
}

async function loadTemplate(): Promise<ExcelJS.Workbook> {
  const p = await findTemplate();
  const buf = await readFile(p);
  const wb = new ExcelJS.Workbook();
  // exceljs's Buffer type predates the Buffer<ArrayBufferLike> generic in modern @types/node.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await wb.xlsx.load(buf as any);
  return wb;
}

export interface WorkbookInputs {
  projectCode?: string;
  projectName?: string;
  client?: string;
  cityState?: string;
  projectType?: string;
  awiGrade?: string;
  estimateDate?: string;
  estimator?: string;
}

export interface ScopeRow {
  floor: string;
  roomCode: string;
  roomName: string;
  roomType: string;
  productId: string;
  qty: number;
  widthMm?: number | null;
  heightMm?: number | null;
  depthMm?: number | null;
  bodyMaterial?: string;
  doorMaterial?: string;
  notes?: string;
  dwgSheetNo?: string;
  detailRef?: string;
  elevationRef?: string;
  specSection?: string;
  awiGradeOverride?: string;
  issueRev?: string;
}

function setCellValue(ws: ExcelJS.Worksheet, row: number, col: number, val: string | number | null | undefined) {
  if (val == null || val === "") return;
  const cell = ws.getCell(row, col);
  const cur = cell.value;
  if (cur && typeof cur === "object" && "formula" in cur) return;
  cell.value = val;
}

function overwriteCellValue(ws: ExcelJS.Worksheet, row: number, col: number, val: string | number | null | undefined) {
  const cell = ws.getCell(row, col);
  const cur = cell.value;
  if (cur && typeof cur === "object" && "formula" in cur) return;
  cell.value = val == null || val === "" ? null : val;
}

function clearScopeRow(ws: ExcelJS.Worksheet, row: number) {
  // Cols A-R (1-18) are user-input on Scope Hierarchy. Only clear if not a formula cell.
  for (let c = 1; c <= 18; c++) {
    const cell = ws.getCell(row, c);
    const v = cell.value;
    if (v && typeof v === "object" && "formula" in v) continue;
    cell.value = null;
  }
}

function populateInputs(wb: ExcelJS.Workbook, inputs: WorkbookInputs) {
  const ws = wb.getWorksheet(INPUTS_SHEET);
  if (!ws) return;
  // Col B holds the editable values for these rows (per template):
  // R5 Project Code, R6 Project Name, R7 Client, R8 City/State, R9 Project Type,
  // R10 AWI Grade, R11 Estimate Date, R12 Estimator
  const map: Array<[number, string | undefined]> = [
    [5, inputs.projectCode],
    [6, inputs.projectName],
    [7, inputs.client],
    [8, inputs.cityState],
    [9, inputs.projectType],
    [10, inputs.awiGrade],
    [11, inputs.estimateDate],
    [12, inputs.estimator],
  ];
  for (const [r, v] of map) {
    overwriteCellValue(ws, r, 2, v && String(v).trim() !== "" ? String(v) : null);
  }
}

function populateScope(wb: ExcelJS.Workbook, rows: ScopeRow[]): { written: number; truncated: number } {
  const ws = wb.getWorksheet(SCOPE_SHEET);
  if (!ws) throw new Error(`${SCOPE_SHEET} sheet missing from template`);

  // Clear all data rows first (so leftover sample data does not pollute output)
  for (let r = DATA_START_ROW; r <= DATA_END_ROW; r++) clearScopeRow(ws, r);

  const toWrite = rows.slice(0, MAX_DATA_ROWS);
  toWrite.forEach((row, i) => {
    const r = DATA_START_ROW + i;
    setCellValue(ws, r, 1, row.floor || "F1");
    setCellValue(ws, r, 2, row.roomCode || "");
    setCellValue(ws, r, 3, row.roomName || "");
    setCellValue(ws, r, 4, row.roomType || "");
    setCellValue(ws, r, 5, row.productId || "");
    setCellValue(ws, r, 6, row.qty || 1);
    if (row.widthMm) setCellValue(ws, r, 7, row.widthMm);
    if (row.heightMm) setCellValue(ws, r, 8, row.heightMm);
    if (row.depthMm) setCellValue(ws, r, 9, row.depthMm);
    setCellValue(ws, r, 10, row.bodyMaterial || "");
    setCellValue(ws, r, 11, row.doorMaterial || "");
    setCellValue(ws, r, 12, row.notes || "");
    setCellValue(ws, r, 13, row.dwgSheetNo || "");
    setCellValue(ws, r, 14, row.detailRef || "");
    setCellValue(ws, r, 15, row.elevationRef || "");
    setCellValue(ws, r, 16, row.specSection || "");
    setCellValue(ws, r, 17, row.awiGradeOverride || "");
    setCellValue(ws, r, 18, row.issueRev || "IFC");
  });

  const truncated = Math.max(0, rows.length - MAX_DATA_ROWS);
  if (truncated > 0) {
    const note = ws.getCell(DATA_END_ROW + 2, 1);
    note.value = `NOTE: ${truncated} additional item(s) truncated — template supports ${MAX_DATA_ROWS} rows per workbook. Split into multiple batches for full coverage.`;
    note.font = { bold: true, color: { argb: "C0392B" }, italic: true };
  }

  // Force Excel to recalculate all formulas on open
  wb.calcProperties.fullCalcOnLoad = true;

  return { written: toWrite.length, truncated };
}

function inToMm(inches: number | string | undefined): number | null {
  const n = typeof inches === "string" ? parseFloat(inches) : inches;
  if (!n || !Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 25.4);
}

function numOrOne(v: number | string | undefined): number {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return n && Number.isFinite(n) && n > 0 ? n : 1;
}

function takeoffItemToScopeRow(item: TakeoffItem, idx: number): ScopeRow {
  const roomCode = String(item.room_number || item.location || `R${idx + 1}`).trim() || `R${idx + 1}`;
  // Only forward an ID to Product ID column if it looks like a library SKU (same gate as scope).
  // takeoff `item_number` is normalised upstream to a row index (1,2,3...), so check both
  // `item_name` and `item_number` and pick whichever actually shapes like a SKU.
  const itemNameStr = String(item.item_name || "").trim();
  const itemNumStr = String(item.item_number || "").trim();
  const productId = looksLikeLibrarySku(itemNameStr)
    ? itemNameStr
    : looksLikeLibrarySku(itemNumStr)
      ? itemNumStr
      : "";
  // Surface the original label in Notes when no SKU was promoted (or when item_name differs from the SKU)
  const itemLabel = itemNameStr && itemNameStr !== productId ? `Item: ${itemNameStr}` : "";
  const refForNotes = !productId && itemNumStr ? `Ref: ${itemNumStr}` : "";
  const noteParts = [
    itemLabel,
    refForNotes,
    item.description,
    item.notes,
    item.scope_of_work,
    item.hardware ? `HW: ${item.hardware}` : "",
  ]
    .filter((s) => s && String(s).trim() !== "")
    .map(String);
  const issueRev = item.revision_flag ? "REV" : "IFC";
  return {
    floor: String(item.level || "F1").trim() || "F1",
    roomCode,
    roomName: String(item.location || roomCode).trim(),
    roomType: String(item.category || "").trim(),
    productId,
    qty: numOrOne(item.quantity),
    widthMm: inToMm(item.width_inches),
    heightMm: inToMm(item.height_inches),
    depthMm: inToMm(item.depth_inches),
    bodyMaterial: String(item.material || "").trim(),
    doorMaterial: String(item.finish || "").trim(),
    notes: noteParts.join(" | ").slice(0, 500),
    dwgSheetNo: String(item.sheet_ref || "").trim(),
    detailRef: String(item.section_detail_ref || "").trim(),
    elevationRef: "",
    specSection: "",
    awiGradeOverride: String(item.awi_grade_tag || "").trim(),
    issueRev,
  };
}

// Heuristic: forward an ID to the workbook's Product ID column only when it looks like a
// library SKU (matches the A2Z library import pattern, e.g. "HOS-GR-001", "RES-KB-1D-12-SH").
// AI-generated analysis IDs (SOW-001), UUIDs, or pure numeric IDs are rejected so the
// estimator can fill the yellow cell from the library manually.
const SOW_OR_ANALYSIS_PREFIX = /^(SOW|JOB|ITEM|LINE|TASK|REQ|RFI)[-_]/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIBRARY_SKU_RE = /^[A-Z]{2,5}-[A-Za-z0-9][A-Za-z0-9-]*$/;
function looksLikeLibrarySku(s: string): boolean {
  const t = s.trim();
  if (!t) return false;
  if (UUID_RE.test(t)) return false;
  if (SOW_OR_ANALYSIS_PREFIX.test(t)) return false;
  return LIBRARY_SKU_RE.test(t);
}

function scopeItemToScopeRow(item: ScopeItem, idx: number): ScopeRow {
  const roomCode = String(item.location_room || `R${idx + 1}`).trim().slice(0, 30) || `R${idx + 1}`;
  const candidateSku = String(item.id || "").trim();
  // Put a SKU-shaped id in Product ID; otherwise leave blank so the estimator can fill it
  // from the library in Excel (yellow editable cell), and put the item name in Notes for context.
  const productId = looksLikeLibrarySku(candidateSku) ? candidateSku : "";
  const noteParts = [
    item.item_name ? `Item: ${item.item_name}` : "",
    !productId && candidateSku ? `Ref: ${candidateSku}` : "",
    item.description,
    item.notes,
  ].filter((s) => s && String(s).trim() !== "").map(String);
  return {
    floor: String(item.location_level || "F1").trim() || "F1",
    roomCode,
    roomName: String(item.location_room || "").trim(),
    roomType: String(item.category || "").trim(),
    productId,
    qty: numOrOne(item.quantity),
    widthMm: null,
    heightMm: null,
    depthMm: null,
    bodyMaterial: String(item.material || "").trim(),
    doorMaterial: String(item.finish || "").trim(),
    notes: noteParts.join(" | ").slice(0, 500),
    dwgSheetNo: String(item.sheet_ref_plan || "").trim(),
    detailRef: "",
    elevationRef: String(item.sheet_ref_elevation || "").trim(),
    specSection: String(item.special_conditions || "").trim(),
    awiGradeOverride: String(item.awi_grade || "").trim(),
    issueRev: item.inclusion_status === "excluded" ? "NIC" : "IFC",
  };
}

export async function buildTakeoffWorkbook(
  items: TakeoffItem[],
  _meta: TakeoffMeta | undefined,
  projectInfo: Partial<ProjectInfo> | undefined,
): Promise<Buffer> {
  const wb = await loadTemplate();

  const inputs: WorkbookInputs = {
    projectName: projectInfo?.project_name,
    client: projectInfo?.client_name,
    cityState: projectInfo?.project_address,
    projectType: projectInfo?.project_type || projectInfo?.building_type,
    awiGrade: projectInfo?.awi_grade,
    estimateDate: projectInfo?.bid_date || new Date().toISOString().slice(0, 10),
    estimator: projectInfo?.architect_name || "Bidally AI",
  };
  populateInputs(wb, inputs);

  const rows = items.map((it, i) => takeoffItemToScopeRow(it, i));
  populateScope(wb, rows);

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}

export async function buildScopeWorkbook(
  items: ScopeItem[],
  meta: ScopeMeta | undefined,
  projectInfo: Record<string, string> | undefined,
): Promise<Buffer> {
  const wb = await loadTemplate();

  const inputs: WorkbookInputs = {
    projectName: projectInfo?.project_name || meta?.project_name,
    client: projectInfo?.client_name,
    cityState: projectInfo?.project_address,
    projectType: projectInfo?.project_type || projectInfo?.building_type,
    awiGrade: projectInfo?.awi_grade,
    estimateDate: meta?.date || projectInfo?.bid_date || new Date().toISOString().slice(0, 10),
    estimator: meta?.architect || projectInfo?.architect_name || "Bidally AI",
  };
  populateInputs(wb, inputs);

  const rows = items.map((it, i) => scopeItemToScopeRow(it, i));
  populateScope(wb, rows);

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}
