import ExcelJS from "exceljs";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByLevelThenRoom,
  dimStr,
  totalQty,
  confidenceStats,
} from "./takeoffTypes";

const NAVY = "0D2B45";
const NAVY_MID = "163855";
const GOLD = "C9A84C";
const WHITE = "FFFFFF";
const LGRAY = "F5F5F5";
const MGRAY = "E8E6E0";
const CREAM = "FAF3E0";
const GREEN_FG = "27AE60";
const ORANGE_FG = "E67E22";
const RED_FG = "C0392B";
const GREEN_BG = "E9F7EF";
const ORANGE_BG = "FEF9E7";
const RED_BG = "FDEDEC";
const BLUE_FG = "2980B9";

function hdrFill(hex: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + hex } };
}
function thinBorder(): Partial<ExcelJS.Borders> {
  const s: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFCCCCCC" } };
  return { top: s, bottom: s, left: s, right: s };
}
function centerAlign(wrap = true): Partial<ExcelJS.Alignment> {
  return { horizontal: "center", vertical: "middle", wrapText: wrap };
}
function leftAlign(wrap = true): Partial<ExcelJS.Alignment> {
  return { horizontal: "left", vertical: "middle", wrapText: wrap };
}
function navyBold(size = 9): Partial<ExcelJS.Font> {
  return { name: "Arial", size, bold: true, color: { argb: "FF" + NAVY } };
}
function whiteBold(size = 9): Partial<ExcelJS.Font> {
  return { name: "Arial", size, bold: true, color: { argb: "FF" + WHITE } };
}
function normalFont(size = 8): Partial<ExcelJS.Font> {
  return { name: "Arial", size };
}

function confColor(level: string): { bg: string; fg: string } {
  if (level === "High") return { bg: GREEN_BG, fg: GREEN_FG };
  if (level === "Low") return { bg: RED_BG, fg: RED_FG };
  return { bg: ORANGE_BG, fg: ORANGE_FG };
}

const TOTAL_COLS = 18;

function buildSummarySheet(
  wb: ExcelJS.Workbook,
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
) {
  const ws = wb.addWorksheet("Summary");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells(`A1:K2`);
  const title = ws.getCell("A1");
  title.value = "BIDALLY AI — MILLWORK QUANTITY TAKEOFF";
  title.font = { name: "Arial", size: 16, bold: true, color: { argb: "FF" + GOLD } };
  title.fill = hdrFill(NAVY);
  title.alignment = centerAlign();
  ws.getRow(1).height = 26;
  ws.getRow(2).height = 6;

  const stats = confidenceStats(items);
  const info = [
    ["Project Name", projectInfo.project_name || meta.project_name || "—"],
    ["Client", projectInfo.client_name || "—"],
    ["Drawing Type", meta.drawing_type],
    ["Scale", meta.scale],
    ["AWI Grade", projectInfo.awi_grade || "Premium"],
    ["Date", new Date().toISOString().slice(0, 10)],
    ["Prepared By", "A2Z Millwork Estimating Dept."],
    ["AI Confidence", meta.drawing_confidence],
    ["Total Line Items", String(items.length)],
    ["Sheets Analyzed", String(meta.sheets_analyzed || "—")],
    ["High Confidence Items", String(stats.high)],
    ["Medium Confidence Items", String(stats.medium)],
    ["Low Confidence Items", String(stats.low)],
  ];
  if (meta.title_block?.architect) {
    info.push(["Architect", meta.title_block.architect]);
  }
  if (meta.title_block?.revision) {
    info.push(["Latest Revision", meta.title_block.revision]);
  }

  info.forEach(([lbl, val], i) => {
    const row = ws.getRow(4 + i);
    const lc = row.getCell(1);
    lc.value = lbl;
    lc.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + NAVY } };
    lc.fill = hdrFill("F0F0F0");
    lc.border = thinBorder();
    const vc = row.getCell(2);
    vc.value = val;
    vc.font = normalFont(9);
    vc.border = thinBorder();

    if (lbl.includes("Confidence Items")) {
      const cc = lbl.includes("High") ? GREEN_FG : lbl.includes("Medium") ? ORANGE_FG : RED_FG;
      vc.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + cc } };
    }

    row.height = 15;
  });
  ws.getColumn(1).width = 24;
  ws.getColumn(2).width = 32;

  const levelMap = groupByLevelThenRoom(items);
  const startRow = 4 + info.length + 1;

  const locHeaders = ["Level", "Room / Area", "Line Items", "Total Qty", "% of Scope"];
  const locRow = ws.getRow(startRow);
  locHeaders.forEach((h, i) => {
    const c = locRow.getCell(1 + i);
    c.value = h;
    c.font = whiteBold();
    c.fill = hdrFill(NAVY);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  locRow.height = 18;

  let r = startRow + 1;
  const totalQ = totalQty(items);
  for (const [level, roomMap] of levelMap) {
    for (const [room, roomItems] of roomMap) {
      const roomQty = totalQty(roomItems);
      const pct = totalQ ? ((roomQty / totalQ) * 100).toFixed(1) + "%" : "0%";
      const row = ws.getRow(r);
      const bg = r % 2 === 0 ? WHITE : LGRAY;
      [level, room, roomItems.length, roomQty, pct].forEach((v, i) => {
        const c = row.getCell(1 + i);
        c.value = v as any;
        c.font = normalFont(9);
        c.fill = hdrFill(bg);
        c.alignment = i <= 1 ? leftAlign(false) : centerAlign(false);
        c.border = thinBorder();
      });
      row.height = 15;
      r++;
    }
  }

  const totalRow = ws.getRow(r);
  ["TOTAL", "", items.length, totalQ, "100%"].forEach((v, i) => {
    const c = totalRow.getCell(1 + i);
    c.value = v as any;
    c.font = navyBold(9);
    c.fill = hdrFill(GOLD);
    c.alignment = i <= 1 ? leftAlign(false) : centerAlign(false);
    c.border = thinBorder();
  });
  totalRow.height = 16;

  [3, 4, 5, 6, 7].forEach((col, i) => {
    ws.getColumn(col).width = [14, 12, 12, 12, 12][i];
  });
}

function buildBOMSheet(
  wb: ExcelJS.Workbook,
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
) {
  const ws = wb.addWorksheet("Takeoff BOM");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells(`A1:${String.fromCharCode(64 + TOTAL_COLS)}1`);
  const mainTitle = ws.getCell("A1");
  mainTitle.value = "BIDALLY AI — QUANTITY TAKEOFF — BILL OF MATERIALS";
  mainTitle.font = { name: "Arial", size: 14, bold: true, color: { argb: "FF" + GOLD } };
  mainTitle.fill = hdrFill(NAVY);
  mainTitle.alignment = centerAlign();
  ws.getRow(1).height = 28;

  ws.mergeCells(`A2:${String.fromCharCode(64 + TOTAL_COLS)}2`);
  const subTitle = ws.getCell("A2");
  subTitle.value = `Project: ${projectInfo.project_name || meta.project_name || "—"}   |   Client: ${projectInfo.client_name || "—"}   |   AWI: ${projectInfo.awi_grade || "Premium"}   |   Date: ${new Date().toISOString().slice(0, 10)}`;
  subTitle.font = { name: "Arial", size: 9, color: { argb: "FF" + NAVY } };
  subTitle.fill = hdrFill(CREAM);
  subTitle.alignment = leftAlign(false);
  ws.getRow(2).height = 18;

  ws.addRow([]);

  const cols = [
    { header: "#",              width: 5  },
    { header: "Item Name",     width: 26 },
    { header: "Description",   width: 40 },
    { header: "Category",      width: 18 },
    { header: 'W"',            width: 7  },
    { header: 'H"',            width: 7  },
    { header: 'D"',            width: 7  },
    { header: "Qty",           width: 6  },
    { header: "Unit",          width: 6  },
    { header: "Material",      width: 18 },
    { header: "Finish",        width: 14 },
    { header: "Complexity",    width: 10 },
    { header: "Confidence",    width: 10 },
    { header: "Fab. Type",     width: 16 },
    { header: "Sheet Ref",     width: 10 },
    { header: "AWI Grade",     width: 10 },
    { header: "Notes",         width: 30 },
    { header: "Cost (enter)",  width: 14 },
  ];

  cols.forEach((c, i) => {
    ws.getColumn(i + 1).width = c.width;
  });

  const hRow = ws.getRow(4);
  cols.forEach((col, i) => {
    const c = hRow.getCell(i + 1);
    c.value = col.header;
    c.font = whiteBold();
    c.fill = hdrFill(NAVY);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  hRow.height = 22;

  const levelMap = groupByLevelThenRoom(items);
  let rowNum = 5;
  let lineNum = 0;

  for (const [level, roomMap] of levelMap) {
    const lvRow = ws.getRow(rowNum);
    ws.mergeCells(rowNum, 1, rowNum, TOTAL_COLS);
    const lvCell = lvRow.getCell(1);
    lvCell.value = `▸  ${level}`;
    lvCell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE } };
    lvCell.fill = hdrFill(NAVY_MID);
    lvCell.alignment = leftAlign(false);
    lvRow.height = 22;
    rowNum++;

    for (const [room, roomItems] of roomMap) {
      const rmRow = ws.getRow(rowNum);
      ws.mergeCells(rowNum, 1, rowNum, TOTAL_COLS);
      const rmCell = rmRow.getCell(1);
      rmCell.value = `    ${room}`;
      rmCell.font = { name: "Arial", size: 10, bold: true, italic: true, color: { argb: "FF" + NAVY } };
      rmCell.fill = hdrFill(CREAM);
      rmCell.alignment = leftAlign(false);
      rmRow.height = 20;
      rowNum++;

      let roomQty = 0;
      for (const item of roomItems) {
        lineNum++;
        const confidence = item.confidence || "Medium";
        const cc = confColor(confidence);
        const bg = lineNum % 2 === 0 ? LGRAY : WHITE;

        const row = ws.getRow(rowNum);
        const vals: any[] = [
          lineNum,
          item.item_name,
          item.description || "",
          item.category,
          item.width_inches || "",
          item.height_inches || "",
          item.depth_inches || "",
          item.quantity,
          item.unit,
          item.material,
          item.finish,
          item.complexity,
          confidence,
          item.fabrication_type || "Unknown",
          item.sheet_ref || "—",
          item.awi_grade_tag || "",
          item.notes || "",
          "",
        ];
        vals.forEach((v, i) => {
          const c = row.getCell(i + 1);
          c.value = v;
          c.border = thinBorder();

          const centerCols = [0, 4, 5, 6, 7, 8, 11, 12, 14, 15];
          c.alignment = centerCols.includes(i) ? centerAlign(false) : leftAlign(i === 2 || i === 16);

          if (i === 11) {
            const clr = v === "Simple" ? GREEN_FG : v === "Medium" ? ORANGE_FG : RED_FG;
            c.font = { name: "Arial", size: 8, bold: true, color: { argb: "FF" + clr } };
            c.fill = hdrFill(bg);
          } else if (i === 12) {
            c.font = { name: "Arial", size: 8, bold: true, color: { argb: "FF" + cc.fg } };
            c.fill = hdrFill(cc.bg);
          } else if (i === 17) {
            c.font = normalFont(8);
            c.fill = hdrFill("FFFDE7");
            c.numFmt = '$#,##0.00';
          } else {
            c.font = normalFont(8);
            c.fill = hdrFill(item.revision_flag ? "FEF9E7" : bg);
          }
        });
        row.height = 16;
        roomQty += item.quantity;
        rowNum++;
      }

      const subRow = ws.getRow(rowNum);
      const subVals: any[] = [
        "", "", "", `${room} Subtotal`, "", "", "", roomQty, "", "", "", "", "", "", "", "", "", "",
      ];
      subVals.forEach((v, i) => {
        const c = subRow.getCell(i + 1);
        c.value = v;
        c.fill = hdrFill(MGRAY);
        c.font = navyBold(8);
        c.border = thinBorder();
        if (i === 3) c.alignment = { horizontal: "right", vertical: "middle" };
        if (i === 7) c.alignment = centerAlign(false);
      });
      subRow.height = 16;
      rowNum++;
    }
  }

  rowNum++;
  const totalRow = ws.getRow(rowNum);
  const grandQty = totalQty(items);
  const totVals: any[] = [
    "", "", "", "GRAND TOTAL", "", "", "", grandQty, "", "", "", "", "", "", "", "", `${items.length} items`, "",
  ];
  totVals.forEach((v, i) => {
    const c = totalRow.getCell(i + 1);
    c.value = v;
    c.fill = hdrFill(NAVY);
    c.font = i === 3 ? { name: "Arial", size: 10, bold: true, color: { argb: "FF" + GOLD } } : whiteBold(9);
    c.border = thinBorder();
    if (i === 3) c.alignment = { horizontal: "right", vertical: "middle" };
    if (i === 7) c.alignment = centerAlign(false);
  });
  totalRow.height = 22;
}

function buildHardwareSheet(
  wb: ExcelJS.Workbook,
  meta: TakeoffMeta
) {
  const schedule = meta.hardware_schedule || [];
  if (schedule.length === 0) return;

  const ws = wb.addWorksheet("Hardware Schedule");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells("A1:F1");
  const title = ws.getCell("A1");
  title.value = "HARDWARE SCHEDULE";
  title.font = whiteBold(12);
  title.fill = hdrFill(NAVY);
  title.alignment = centerAlign();
  ws.getRow(1).height = 22;

  const cols = [
    { header: "#",                  width: 6  },
    { header: "Hardware Item",      width: 28 },
    { header: "Associated Cabinet", width: 28 },
    { header: "Qty",                width: 8  },
    { header: "Type",               width: 14 },
    { header: "Notes",              width: 36 },
  ];
  ws.columns = cols.map(c => ({ width: c.width }));

  const hRow = ws.getRow(2);
  cols.forEach((col, i) => {
    const c = hRow.getCell(i + 1);
    c.value = col.header;
    c.font = whiteBold();
    c.fill = hdrFill(GOLD);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  hRow.height = 18;

  schedule.forEach((h, ri) => {
    const row = ws.getRow(3 + ri);
    const bg = ri % 2 === 0 ? WHITE : LGRAY;
    const vals: any[] = [ri + 1, h.item_name, h.associated_cabinet, h.quantity, h.type, h.notes];
    vals.forEach((v, i) => {
      const c = row.getCell(i + 1);
      c.value = v;
      c.font = normalFont(8);
      c.fill = hdrFill(bg);
      c.alignment = [0, 3, 4].includes(i) ? centerAlign(false) : leftAlign(i === 5);
      c.border = thinBorder();
    });
    row.height = 15;
  });

  const totalHw = schedule.reduce((s, h) => s + h.quantity, 0);
  const subRow = ws.getRow(3 + schedule.length);
  const sc = subRow.getCell(1);
  sc.value = "TOTAL";
  sc.font = navyBold();
  sc.fill = hdrFill(GOLD);
  sc.border = thinBorder();
  const sqc = subRow.getCell(4);
  sqc.value = totalHw;
  sqc.font = navyBold();
  sqc.fill = hdrFill(GOLD);
  sqc.alignment = centerAlign(false);
  sqc.border = thinBorder();
  subRow.height = 16;
}

function buildAssumptionsSheet(
  wb: ExcelJS.Workbook,
  meta: TakeoffMeta
) {
  const assumptions = meta.assumptions || [];
  if (assumptions.length === 0) return;

  const ws = wb.addWorksheet("Assumptions");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells("A1:D1");
  const title = ws.getCell("A1");
  title.value = "AI ASSUMPTIONS LOG";
  title.font = whiteBold(12);
  title.fill = hdrFill(NAVY);
  title.alignment = centerAlign();
  ws.getRow(1).height = 22;

  ws.mergeCells("A2:D2");
  const note = ws.getCell("A2");
  note.value = "Items below were estimated by the AI rather than read explicitly from the drawings. Verify these against the actual construction documents.";
  note.font = { name: "Arial", size: 8, italic: true, color: { argb: "FF888888" } };
  note.alignment = leftAlign();
  ws.getRow(2).height = 20;

  const cols = [
    { header: "#",                  width: 6  },
    { header: "Item Reference",     width: 30 },
    { header: "What Was Assumed",   width: 40 },
    { header: "Basis / Reasoning",  width: 40 },
  ];
  ws.columns = cols.map(c => ({ width: c.width }));

  const hRow = ws.getRow(3);
  cols.forEach((col, i) => {
    const c = hRow.getCell(i + 1);
    c.value = col.header;
    c.font = whiteBold();
    c.fill = hdrFill(BLUE_FG);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  hRow.height = 18;

  assumptions.forEach((a, ri) => {
    const row = ws.getRow(4 + ri);
    const bg = ri % 2 === 0 ? WHITE : LGRAY;
    const vals: any[] = [ri + 1, a.item_ref, a.what_was_assumed, a.basis];
    vals.forEach((v, i) => {
      const c = row.getCell(i + 1);
      c.value = v;
      c.font = normalFont(8);
      c.fill = hdrFill(bg);
      c.alignment = i === 0 ? centerAlign(false) : leftAlign();
      c.border = thinBorder();
    });
    row.height = 15;
  });
}

export async function generateTakeoffExcel(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
): Promise<Buffer> {
  const safeMeta: TakeoffMeta = {
    project_name: meta?.project_name || "",
    drawing_type: meta?.drawing_type || "Mixed",
    scale: meta?.scale || "Unknown",
    general_notes: meta?.general_notes || "",
    drawing_confidence: meta?.drawing_confidence || "Medium",
    sheets_analyzed: meta?.sheets_analyzed || 1,
    title_block: meta?.title_block || { project_name: "", architect: "", date: "", revision: "", sheet_numbers: [] },
    missing_info_alerts: meta?.missing_info_alerts || [],
    assumptions: meta?.assumptions || [],
    hardware_schedule: meta?.hardware_schedule || [],
  };

  const wb = new ExcelJS.Workbook();
  wb.creator = "Bidally AI — A2Z Millwork Design LLC";
  wb.created = new Date();

  buildSummarySheet(wb, items, safeMeta, projectInfo);
  buildBOMSheet(wb, items, safeMeta, projectInfo);
  buildHardwareSheet(wb, safeMeta);
  buildAssumptionsSheet(wb, safeMeta);

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
