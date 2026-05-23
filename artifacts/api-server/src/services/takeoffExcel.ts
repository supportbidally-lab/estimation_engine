import ExcelJS from "exceljs";
import type {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
} from "./takeoffTypes";
import { groupByLevelThenRoom, totalQty } from "./takeoffTypes";

import { getThemeForProfile } from "../lib/brandTheme";

const DARK_NAVY = getThemeForProfile().navyHexNoHash;
const MEDIUM_NAVY = "2C3E6B";
const LIGHT_BLUE = "D6E4F0";
const VERY_LIGHT_BLUE = "EDF2F9";
const BORDER_GRAY = "999999";
const WHITE = "FFFFFF";
const GOLD_ACCENT = getThemeForProfile().goldHexNoHash;

const FONT_DATA: Partial<ExcelJS.Font> = { name: "Calibri", size: 10 };
const FONT_HEADER: Partial<ExcelJS.Font> = { name: "Calibri", size: 10, bold: true, color: { argb: WHITE } };
const FONT_SUB_HEADER: Partial<ExcelJS.Font> = { name: "Calibri", size: 10, bold: true, color: { argb: WHITE } };
const FONT_COVER_TITLE: Partial<ExcelJS.Font> = { name: "Calibri", size: 20, bold: true, color: { argb: DARK_NAVY } };
const FONT_COVER_SUBTITLE: Partial<ExcelJS.Font> = { name: "Calibri", size: 14, bold: true, color: { argb: MEDIUM_NAVY } };
const FONT_COVER_LABEL: Partial<ExcelJS.Font> = { name: "Calibri", size: 11, bold: true, color: { argb: DARK_NAVY } };
const FONT_COVER_VALUE: Partial<ExcelJS.Font> = { name: "Calibri", size: 11 };
const FONT_SECTION_TITLE: Partial<ExcelJS.Font> = { name: "Calibri", size: 12, bold: true, color: { argb: DARK_NAVY } };

const WRAP_ALIGN: Partial<ExcelJS.Alignment> = { vertical: "top", wrapText: true };
const CENTER_WRAP: Partial<ExcelJS.Alignment> = { vertical: "middle", horizontal: "center", wrapText: true };

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: BORDER_GRAY } },
  bottom: { style: "thin", color: { argb: BORDER_GRAY } },
  left: { style: "thin", color: { argb: BORDER_GRAY } },
  right: { style: "thin", color: { argb: BORDER_GRAY } },
};

function headerFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: DARK_NAVY } };
}

function subHeaderFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: MEDIUM_NAVY } };
}

function altRowFill(rowIdx: number): ExcelJS.Fill {
  return {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: rowIdx % 2 === 0 ? LIGHT_BLUE : VERY_LIGHT_BLUE },
  };
}

function estimateRowHeight(values: any[], widths: number[], fontSize: number = 10): number {
  const charWidthPx = fontSize * 0.75;
  let maxLines = 1;
  for (let i = 0; i < values.length; i++) {
    const text = String(values[i] || "");
    if (!text) continue;
    const colChars = Math.floor((widths[i] || 14) * 7.5 / charWidthPx);
    const lines = Math.ceil(text.length / Math.max(colChars, 5));
    if (lines > maxLines) maxLines = lines;
  }
  return Math.max(20, maxLines * 15 + 6);
}

function applyHeaderRow(ws: ExcelJS.Worksheet, rowNum: number, colCount: number) {
  const row = ws.getRow(rowNum);
  row.height = 28;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = FONT_HEADER;
    cell.fill = headerFill();
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  }
  row.commit();
}

function applyDataRow(ws: ExcelJS.Worksheet, rowNum: number, colCount: number, dataIdx: number, widths: number[], values?: any[]) {
  const row = ws.getRow(rowNum);
  const fill = altRowFill(dataIdx);
  if (values) {
    row.height = estimateRowHeight(values, widths);
  }
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = FONT_DATA;
    cell.fill = fill;
    cell.border = THIN_BORDER;
    cell.alignment = WRAP_ALIGN;
  }
  row.commit();
}

function applySubHeaderRow(ws: ExcelJS.Worksheet, rowNum: number, colCount: number) {
  const row = ws.getRow(rowNum);
  row.height = 22;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = FONT_SUB_HEADER;
    cell.fill = subHeaderFill();
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: "middle", wrapText: true };
  }
  row.commit();
}

function setupSheet(ws: ExcelJS.Worksheet, headers: string[], widths: number[], companyName?: string) {
  ws.columns = headers.map((h, i) => ({ header: h, width: widths[i] || 16 }));
  applyHeaderRow(ws, 1, headers.length);
  ws.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  const footer = `${companyName || "A2Z Millwork Design LLC"} — Manufacturer's Takeoff`;
  ws.headerFooter = { oddFooter: `&L&8${footer}&R&8Page &P of &N` };
}

export async function generateTakeoffExcel(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo,
  branding?: { companyName?: string },
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const companyName = branding?.companyName?.trim() || "A2Z Millwork Design LLC";
  wb.creator = `${companyName} — Bidally AI`;
  wb.created = new Date();

  const projectName = projectInfo?.project_name || meta?.project_name || "Millwork Takeoff";

  buildCoverSheet(wb, projectName, projectInfo, meta, items.length, companyName);
  buildSummarySheet(wb, items, companyName);
  buildDetailSheet(wb, items, companyName);
  buildHardwareSheet(wb, meta, companyName);
  buildMaterialSheet(wb, meta, companyName);
  buildFinishSheet(wb, meta, companyName);
  buildDrawingIndexSheet(wb, meta, companyName);

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

function buildCoverSheet(wb: ExcelJS.Workbook, projectName: string, pi: ProjectInfo, meta: TakeoffMeta, itemCount: number, companyName: string) {
  const ws = wb.addWorksheet("Cover Page");
  ws.pageSetup = { orientation: "portrait" };

  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 28;
  ws.getColumn(3).width = 50;

  let r = 2;
  ws.mergeCells(r, 2, r, 3);
  const co = ws.getCell(r, 2);
  co.value = companyName.toUpperCase();
  co.font = { name: "Calibri", size: 12, bold: true, color: { argb: GOLD_ACCENT } };
  co.alignment = { horizontal: "center" };
  r += 2;

  ws.mergeCells(r, 2, r, 3);
  const titleCell = ws.getCell(r, 2);
  titleCell.value = "MANUFACTURER'S MILLWORK TAKEOFF";
  titleCell.font = FONT_COVER_TITLE;
  titleCell.alignment = { horizontal: "center" };
  r += 2;

  ws.mergeCells(r, 2, r, 3);
  ws.getCell(r, 2).value = projectName;
  ws.getCell(r, 2).font = FONT_COVER_SUBTITLE;
  ws.getCell(r, 2).alignment = { horizontal: "center" };
  r += 3;

  const tb = meta?.title_block;

  const sections: { title: string; fields: [string, string][] }[] = [
    {
      title: "PROJECT INFORMATION",
      fields: [
        ["Project Name", projectName],
        ["Project Code", tb?.project_code || ""],
        ["Project Address", pi?.project_address || tb?.project_address || ""],
        ["Building Area", pi?.square_footage ? `${pi.square_footage} SF` : tb?.building_area || ""],
        ["Building / Occupancy Type", pi?.building_type || tb?.occupancy_type || ""],
        ["Drawing Set Revision", tb?.revision || ""],
        ["Drawing Date", tb?.date || ""],
        ["AWI Standard / Grade", pi?.awi_grade || tb?.applicable_standards || "Custom Grade"],
      ],
    },
    {
      title: "ARCHITECT / DESIGNER",
      fields: [
        ["Architect / Design Firm", pi?.architect_name || tb?.architect || ""],
        ["Architect Address", tb?.architect_address || ""],
        ["Architect Phone", tb?.architect_phone || ""],
      ],
    },
    {
      title: "CLIENT / OWNER",
      fields: [
        ["Client / Owner", pi?.client_name || tb?.client_name || ""],
        ["Client Address", tb?.client_address || ""],
      ],
    },
    {
      title: "GENERAL CONTRACTOR",
      fields: [
        ["General Contractor", pi?.general_contractor || ""],
      ],
    },
    {
      title: "MANUFACTURER",
      fields: [
        ["Millwork Manufacturer", companyName],
        ["Estimation Platform", "Bidally AI"],
        ["Takeoff Date", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })],
      ],
    },
    {
      title: "TAKEOFF SUMMARY",
      fields: [
        ["Sheets Analyzed", String(meta?.sheets_analyzed || 0)],
        ["Total Millwork Line Items", String(itemCount)],
        ["Overall AI Confidence", meta?.drawing_confidence || "Medium"],
        ["Scope", pi?.scope_inclusions?.length ? pi.scope_inclusions.join(", ") : "Per drawings"],
        ["Exclusions", pi?.scope_exclusions || "None noted"],
      ],
    },
  ];

  for (const section of sections) {
    ws.mergeCells(r, 2, r, 3);
    const sCell = ws.getCell(r, 2);
    sCell.value = section.title;
    sCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: WHITE } };
    sCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: DARK_NAVY } };
    sCell.alignment = { horizontal: "left", vertical: "middle" };
    ws.getCell(r, 3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: DARK_NAVY } };
    ws.getRow(r).height = 22;
    r++;

    for (const [label, value] of section.fields) {
      if (!value) continue;
      ws.getCell(r, 2).value = label;
      ws.getCell(r, 2).font = FONT_COVER_LABEL;
      ws.getCell(r, 2).alignment = WRAP_ALIGN;
      ws.getCell(r, 3).value = value;
      ws.getCell(r, 3).font = FONT_COVER_VALUE;
      ws.getCell(r, 3).alignment = WRAP_ALIGN;
      r++;
    }
    r++;
  }
}

function buildSummarySheet(wb: ExcelJS.Workbook, items: TakeoffItem[], companyName: string) {
  const ws = wb.addWorksheet("Takeoff Summary");
  const headers = [
    "Area / Room", "Room #", "Level", "Scope of Work",
    "Total Items", "Total Qty", "Fabrication Types",
    "Drawing Ref", "Scale", "Notes",
  ];
  const widths = [28, 10, 14, 28, 12, 10, 24, 16, 14, 36];
  setupSheet(ws, headers, widths, companyName);

  const levelMap = groupByLevelThenRoom(items);
  let rowNum = 2;
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    ws.getRow(rowNum).values = Array(headers.length).fill("");
    applySubHeaderRow(ws, rowNum, headers.length);
    ws.mergeCells(rowNum, 1, rowNum, headers.length);
    ws.getCell(rowNum, 1).value = `▸ ${level}`;
    rowNum++;

    for (const [room, roomItems] of roomMap) {
      const scopes = [...new Set(roomItems.map(i => i.scope_of_work || i.category))].join(", ");
      const refs = [...new Set(roomItems.map(i => i.sheet_ref).filter(Boolean))].join(", ");
      const scales = [...new Set(roomItems.map(i => i.drawing_scale).filter(Boolean))].join(", ");
      const roomNums = [...new Set(roomItems.map(i => i.room_number).filter(Boolean))].join(", ");
      const fabTypes = [...new Set(roomItems.map(i => i.fabrication_type).filter(Boolean))].join(", ");

      const vals = [
        room, roomNums, level, scopes,
        roomItems.length, totalQty(roomItems), fabTypes,
        refs, scales, "",
      ];
      ws.getRow(rowNum).values = vals;
      applyDataRow(ws, rowNum, headers.length, dataIdx++, widths, vals);
      rowNum++;
    }
  }
}

function buildDetailSheet(wb: ExcelJS.Workbook, items: TakeoffItem[], companyName: string) {
  const ws = wb.addWorksheet("Detailed Takeoff");
  // Column order: NAMING (as uploaded) ▸ DIMENSIONS (L/W/H) ▸ ARCHITECTURAL REFS ▸ specs
  const headers = [
    "Item #",
    "Item Code (As Uploaded)", "Description", "Scope of Work",
    "Qty", "Unit",
    "Length (W\")", "Width (D\")", "Height (H\")",
    "Drawing Sheet", "Scale", "Section / Detail Ref",
    "Material / Substrate", "Finish Specification", "Hardware",
    "Fabrication Type", "Complexity", "AWI Grade",
    "Notes",
  ];
  const widths = [
    6,
    24, 38, 18,
    7, 7,
    11, 11, 11,
    14, 10, 18,
    22, 22, 24,
    18, 12, 11,
    32,
  ];
  setupSheet(ws, headers, widths, companyName);

  const levelMap = groupByLevelThenRoom(items);
  let rowNum = 2;
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    // ── FLOOR banner ─────────────────────────────────────────
    ws.getRow(rowNum).values = Array(headers.length).fill("");
    applyHeaderRow(ws, rowNum, headers.length);
    ws.mergeCells(rowNum, 1, rowNum, headers.length);
    const floorCell = ws.getCell(rowNum, 1);
    floorCell.value = `▼  FLOOR: ${level}`;
    floorCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    rowNum++;

    for (const [room, roomItems] of roomMap) {
      const roomNums = [...new Set(roomItems.map(i => i.room_number).filter(Boolean))].join(", ");
      const roomLabel = roomNums ? `${room}  (#${roomNums})` : room;

      // ── ROOM sub-banner ───────────────────────────────────
      ws.getRow(rowNum).values = Array(headers.length).fill("");
      applySubHeaderRow(ws, rowNum, headers.length);
      ws.mergeCells(rowNum, 1, rowNum, headers.length);
      const roomCell = ws.getCell(rowNum, 1);
      roomCell.value = `      ▸  ROOM: ${roomLabel}    —    ${roomItems.length} item(s), Qty ${totalQty(roomItems)}`;
      roomCell.alignment = { vertical: "middle", horizontal: "left", indent: 2 };
      rowNum++;

      // ── Cabinet rows ─────────────────────────────────────
      for (const item of roomItems) {
        const vals = [
          item.item_number,
          item.item_name,                    // naming convention as uploaded
          item.description,
          item.scope_of_work,
          item.quantity,
          item.unit,
          item.width_inches || "",           // Length (along wall)
          item.depth_inches || "",           // Width (depth from wall)
          item.height_inches || "",          // Height
          item.sheet_ref,                    // Architectural references ↓
          item.drawing_scale,
          item.section_detail_ref,
          item.material,
          item.finish,
          item.hardware,
          item.fabrication_type,
          item.complexity,
          item.awi_grade_tag || "",
          item.notes,
        ];
        ws.getRow(rowNum).values = vals;
        applyDataRow(ws, rowNum, headers.length, dataIdx++, widths, vals);
        rowNum++;
      }
    }
  }
}

function buildHardwareSheet(wb: ExcelJS.Workbook, meta: TakeoffMeta, companyName: string) {
  const ws = wb.addWorksheet("Hardware Schedule");
  const headers = [
    "Item #", "Hardware Item", "Manufacturer", "Model / Catalog #",
    "Finish", "Size / Spec", "Application",
    "Where Used (Rooms / Areas)", "Total Qty", "Notes",
  ];
  const widths = [8, 28, 22, 20, 16, 18, 26, 32, 10, 32];
  setupSheet(ws, headers, widths, companyName);

  const hw = meta?.hardware_schedule || [];
  let rowNum = 2;
  hw.forEach((h, i) => {
    const vals = [
      i + 1,
      h.item_name,
      h.manufacturer,
      h.model_number,
      h.finish,
      h.size_spec,
      h.application,
      h.where_used,
      h.quantity,
      h.notes,
    ];
    ws.getRow(rowNum).values = vals;
    applyDataRow(ws, rowNum, headers.length, i, widths, vals);
    rowNum++;
  });
}

function buildMaterialSheet(wb: ExcelJS.Workbook, meta: TakeoffMeta, companyName: string) {
  const ws = wb.addWorksheet("Material Specifications");
  const headers = [
    "Item #", "Material Code", "Category", "Manufacturer",
    "Product / Color", "Description", "Specification",
    "Where Used", "Est. Qty", "Lead Time", "Substitution Notes",
  ];
  const widths = [8, 14, 20, 20, 22, 36, 24, 32, 12, 18, 28];
  setupSheet(ws, headers, widths, companyName);

  const mats = meta?.material_specs || [];
  let rowNum = 2;
  mats.forEach((m, i) => {
    const vals = [
      i + 1,
      m.material_code,
      m.material_category,
      m.manufacturer,
      m.product_name,
      m.description,
      m.specification,
      m.where_used,
      m.estimated_quantity,
      m.lead_time_notes,
      m.substitution_notes,
    ];
    ws.getRow(rowNum).values = vals;
    applyDataRow(ws, rowNum, headers.length, i, widths, vals);
    rowNum++;
  });
}

function buildFinishSheet(wb: ExcelJS.Workbook, meta: TakeoffMeta, companyName: string) {
  const ws = wb.addWorksheet("Room Finish Schedule");
  const headers = [
    "Room #", "Room Name", "Base", "Floor",
    "Wall N", "Wall E", "Wall S", "Wall W",
    "Ceiling", "Ceiling Ht", "Comments",
  ];
  const widths = [10, 24, 20, 20, 20, 20, 20, 20, 20, 12, 32];
  setupSheet(ws, headers, widths, companyName);

  const rfs = meta?.room_finish_schedule || [];
  let rowNum = 2;
  rfs.forEach((rf, i) => {
    const vals = [
      rf.room_number,
      rf.room_name,
      rf.base,
      rf.floor,
      rf.wall_n,
      rf.wall_e,
      rf.wall_s,
      rf.wall_w,
      rf.ceiling,
      rf.ceiling_height,
      rf.comments,
    ];
    ws.getRow(rowNum).values = vals;
    applyDataRow(ws, rowNum, headers.length, i, widths, vals);
    rowNum++;
  });
}

function buildDrawingIndexSheet(wb: ExcelJS.Workbook, meta: TakeoffMeta, companyName: string) {
  const ws = wb.addWorksheet("Drawing Index");
  const headers = [
    "Page #", "Sheet #", "Sheet Title", "Scale",
    "Category", "Contains Millwork", "Millwork Type / Scope",
  ];
  const widths = [10, 14, 36, 16, 28, 16, 32];
  setupSheet(ws, headers, widths, companyName);

  const di = meta?.drawing_index || [];
  let rowNum = 2;
  di.forEach((d, i) => {
    const vals = [
      d.page_number,
      d.sheet_number,
      d.sheet_title,
      d.drawing_scale,
      d.category,
      d.contains_millwork ? "Yes" : "No",
      d.millwork_type,
    ];
    ws.getRow(rowNum).values = vals;
    applyDataRow(ws, rowNum, headers.length, i, widths, vals);
    rowNum++;
  });
}
