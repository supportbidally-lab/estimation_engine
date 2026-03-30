import ExcelJS from "exceljs";
import type { EstimateResult } from "./estimate";

const RATE_LOW = 38;
const RATE_HIGH = 65;

const NAVY_HEX = "0D2B45";
const GOLD_HEX = "C9A84C";
const LGRAY_HEX = "F4F3EF";
const MGRAY_HEX = "E8E6E0";
const WHITE_HEX = "FFFFFF";
const NAVY_MID_HEX = "163855";
const CREAM_HEX = "FAF3E0";

function navyFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + NAVY_HEX } };
}
function goldFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + GOLD_HEX } };
}
function lgrayFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + LGRAY_HEX } };
}
function mgrayFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + MGRAY_HEX } };
}
function whiteFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + WHITE_HEX } };
}
function navyMidFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + NAVY_MID_HEX } };
}
function creamFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + CREAM_HEX } };
}

function thinBorder(): Partial<ExcelJS.Borders> {
  const s: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFD0CEC6" } };
  return { top: s, bottom: s, left: s, right: s };
}

interface ScopeItem {
  item: string;
  category?: string;
  unit: string;
  qty: number;
  baseHours: number;
  drawingRefs?: string[];
  notes?: string;
}

interface ScopeRoom {
  room: string;
  items: ScopeItem[];
}

interface ScopeLevel {
  level: string;
  rooms: ScopeRoom[];
}

interface ScopeData {
  projectType?: string;
  buildingLevels?: number;
  drawingTypesFound?: string[];
  detailingLevel?: string;
  totalItems?: number;
  totalBaseHours?: number;
  scopeSummary?: Record<string, { count: number; hours: number }>;
  projectCrux?: string;
  keyRisks?: string[];
  levels: ScopeLevel[];
}

interface ProjectInfo {
  projectName?: string;
  company?: string;
  email?: string;
}

interface Params {
  detailMult?: number;
  awiMult?: number;
  schedMult?: number;
  awiGrade?: string;
  software?: string;
}

export async function buildExcel(
  scope: ScopeData,
  pi: ProjectInfo,
  params: Params,
  est: EstimateResult
): Promise<string> {
  const wb = new ExcelJS.Workbook();

  const projName = pi.projectName || "Project";
  const company = pi.company || "";
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const detailMult = Number(params.detailMult || 1.35);
  const awiMult = Number(params.awiMult || 1.0);
  const awiGrade = params.awiGrade || "Custom";
  const software = params.software || "AutoCAD";

  const allItems: Array<
    ScopeItem & {
      level: string;
      room: string;
      adjHours: number;
      costLow: number;
      costHigh: number;
    }
  > = [];
  for (const lv of scope.levels || []) {
    for (const rm of lv.rooms || []) {
      for (const it of rm.items || []) {
        const adj = Math.round(it.baseHours * detailMult * awiMult * 100) / 100;
        allItems.push({
          ...it,
          level: lv.level,
          room: rm.room,
          adjHours: adj,
          costLow: Math.round(adj * RATE_LOW),
          costHigh: Math.round(adj * RATE_HIGH),
        });
      }
    }
  }

  const ws = wb.addWorksheet("Scope of Work");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells("A1:L1");
  const titleCell = ws.getCell("A1");
  titleCell.value = "A2Z MILLWORK DESIGN LLC — SCOPE OF WORK REPORT";
  titleCell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  titleCell.fill = navyFill();
  titleCell.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(1).height = 28;

  ws.mergeCells("A2:L2");
  const subCell = ws.getCell("A2");
  subCell.value = `Project: ${projName}   |   Client: ${company}   |   Date: ${today}   |   AWI: ${awiGrade}   |   Software: ${software}`;
  subCell.font = { name: "Arial", size: 10, color: { argb: "FF" + NAVY_HEX } };
  subCell.fill = creamFill();
  subCell.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(2).height = 20;

  ws.addRow([]);

  const headers = [
    "Level",
    "Room / Area",
    "Millwork Item",
    "Category",
    "Unit",
    "Qty",
    "Base Hrs",
    "Adj Hrs",
    "Cost Low",
    "Cost High",
    "Drawing Refs",
    "Notes",
  ];
  const headerRow = ws.addRow(headers);
  headerRow.height = 22;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: "Arial", size: 10, bold: false, color: { argb: "FF" + WHITE_HEX } };
    cell.fill = navyFill();
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = thinBorder();
  });

  let curLevel = "";
  let curRoom = "";
  let rowIdx = 0;

  for (const it of allItems) {
    if (it.level !== curLevel) {
      curLevel = it.level;
      const lvRow = ws.addRow([`  ▸  ${curLevel}`]);
      ws.mergeCells(lvRow.number, 1, lvRow.number, 12);
      const lvCell = ws.getCell(lvRow.number, 1);
      lvCell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + WHITE_HEX } };
      lvCell.fill = navyMidFill();
      lvCell.alignment = { horizontal: "left", vertical: "middle" };
      lvRow.height = 20;
      curRoom = "";
    }

    if (it.room !== curRoom) {
      curRoom = it.room;
      const rmRow = ws.addRow([`      ${curRoom}`]);
      ws.mergeCells(rmRow.number, 1, rmRow.number, 12);
      const rmCell = ws.getCell(rmRow.number, 1);
      rmCell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF" + NAVY_HEX } };
      rmCell.fill = creamFill();
      rmCell.alignment = { horizontal: "left", vertical: "middle" };
      rmRow.height = 18;
    }

    rowIdx++;
    const alt = rowIdx % 2 === 0 ? lgrayFill() : whiteFill();
    const dataRow = ws.addRow([
      it.level,
      it.room,
      it.item,
      it.category || "",
      it.unit,
      it.qty,
      it.baseHours,
      it.adjHours,
      it.costLow,
      it.costHigh,
      (it.drawingRefs || []).join(", "),
      it.notes || "",
    ]);
    dataRow.height = 18;
    dataRow.eachCell((cell, colNumber) => {
      cell.fill = alt;
      cell.font = { name: "Arial", size: 10 };
      cell.border = thinBorder();
      cell.alignment = { vertical: "middle" };
      if (colNumber >= 6 && colNumber <= 8) {
        cell.alignment = { horizontal: "center", vertical: "middle" };
      }
      if (colNumber === 9 || colNumber === 10) {
        cell.numFmt = "$#,##0";
        cell.alignment = { horizontal: "right", vertical: "middle" };
      }
      if (colNumber >= 11) {
        cell.alignment = { vertical: "middle", wrapText: true };
      }
    });
  }

  ws.addRow([]);
  const totalRow = ws.addRow([
    "",
    "",
    "TOTAL",
    "",
    "",
    "",
    allItems.reduce((s, i) => s + i.baseHours, 0),
    allItems.reduce((s, i) => s + i.adjHours, 0),
    allItems.reduce((s, i) => s + i.costLow, 0),
    allItems.reduce((s, i) => s + i.costHigh, 0),
    "",
    "",
  ]);
  totalRow.height = 22;
  totalRow.eachCell((cell, colNumber) => {
    cell.fill = navyFill();
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + WHITE_HEX } };
    cell.border = thinBorder();
    cell.alignment = { horizontal: "center", vertical: "middle" };
    if (colNumber === 9 || colNumber === 10) {
      cell.numFmt = "$#,##0";
    }
  });
  const totLabelCell = ws.getCell(totalRow.number, 3);
  totLabelCell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + GOLD_HEX } };

  const colWidths = [14, 28, 30, 13, 6, 6, 9, 9, 11, 11, 30, 36];
  colWidths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  const ws2 = wb.addWorksheet("Cost Estimation");
  ws2.views = [{ showGridLines: false }];

  ws2.mergeCells("A1:H1");
  const t2Cell = ws2.getCell("A1");
  t2Cell.value = "A2Z MILLWORK DESIGN LLC — COST ESTIMATION WORKBOOK";
  t2Cell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  t2Cell.fill = navyFill();
  t2Cell.alignment = { horizontal: "left", vertical: "middle" };
  ws2.getRow(1).height = 28;

  ws2.mergeCells("A2:H2");
  const s2Cell = ws2.getCell("A2");
  s2Cell.value = `Project: ${projName}   |   ${today}   |   Rate: $${RATE_LOW}–$${RATE_HIGH}/hr`;
  s2Cell.font = { name: "Arial", size: 10, color: { argb: "FF" + NAVY_HEX } };
  s2Cell.fill = creamFill();
  s2Cell.alignment = { horizontal: "left", vertical: "middle" };
  ws2.getRow(2).height = 18;

  ws2.addRow([]);

  const ph = ws2.addRow(["PARAMETER", "VALUE", "", "FORMULA KEY", "", "", "", ""]);
  ph.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + WHITE_HEX } };
    cell.fill = navyMidFill();
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = thinBorder();
  });

  const paramData = [
    ["Detailing Level Factor", detailMult],
    ["AWI Grade Factor", awiMult],
    ["Schedule / Urgency Factor", Number(params.schedMult || 1.0)],
    ["Rate — India Team ($/hr)", RATE_LOW],
    ["Rate — Senior Lead ($/hr)", RATE_HIGH],
    ["Coordination Overhead Low", "15%"],
    ["Coordination Overhead High", "20%"],
  ];
  for (const [label, val] of paramData) {
    const pr = ws2.addRow([label, val, "", "", "", "", "", ""]);
    pr.getCell(1).font = { name: "Arial", size: 10, color: { argb: "FF" + NAVY_HEX } };
    pr.getCell(2).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF0000FF" } };
    pr.getCell(1).fill = lgrayFill();
    pr.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEBF0FF" } };
    pr.getCell(1).border = thinBorder();
    pr.getCell(2).border = thinBorder();
  }

  ws2.addRow([]);

  const h2 = ws2.addRow([
    "Millwork Item",
    "Location",
    "Unit",
    "Qty",
    "Base Hrs",
    "Adj Hrs",
    "Cost Low ($)",
    "Cost High ($)",
  ]);
  h2.height = 20;
  h2.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: false, color: { argb: "FF" + WHITE_HEX } };
    cell.fill = navyFill();
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = thinBorder();
  });

  let ri = 0;
  for (const it of allItems) {
    ri++;
    const alt = ri % 2 === 0 ? lgrayFill() : whiteFill();
    const dr = ws2.addRow([
      it.item,
      it.room,
      it.unit,
      it.qty,
      it.baseHours,
      it.adjHours,
      it.costLow,
      it.costHigh,
    ]);
    dr.eachCell((cell, colNumber) => {
      cell.fill = alt;
      cell.font = { name: "Arial", size: 10 };
      cell.border = thinBorder();
      cell.alignment = { vertical: "middle" };
      if (colNumber >= 4 && colNumber <= 6) {
        cell.alignment = { horizontal: "center", vertical: "middle" };
      }
      if (colNumber >= 7) {
        cell.numFmt = "$#,##0";
        cell.alignment = { horizontal: "right", vertical: "middle" };
      }
    });
  }

  ws2.addRow([]);

  const sumHrs = allItems.reduce((s, i) => s + i.adjHours, 0);
  const sumCostLow = allItems.reduce((s, i) => s + i.costLow, 0);
  const sumCostHigh = allItems.reduce((s, i) => s + i.costHigh, 0);

  const summaryItems = [
    [
      "Drawing Hours Subtotal",
      sumHrs,
      sumCostLow,
      sumCostHigh,
    ],
    [
      "+ Coordination (15%)",
      Math.round(sumHrs * 0.15 * 10) / 10,
      Math.round(sumCostLow * 0.15),
      Math.round(sumCostHigh * 0.15),
    ],
    [
      "+ Coordination (20%)",
      Math.round(sumHrs * 0.2 * 10) / 10,
      Math.round(sumCostLow * 0.2),
      Math.round(sumCostHigh * 0.2),
    ],
  ];
  for (const si of summaryItems) {
    const sr = ws2.addRow([si[0], "", "", "", "", si[1], si[2], si[3]]);
    sr.eachCell((cell, colNumber) => {
      cell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF555550" } };
      cell.fill = mgrayFill();
      cell.border = thinBorder();
      if (colNumber >= 7) cell.numFmt = "$#,##0";
    });
  }

  const gtRow = ws2.addRow([
    "BALLPARK ESTIMATE RANGE",
    "",
    "",
    "",
    "",
    Math.round(sumHrs * 1.15),
    Math.round(sumCostLow * 1.15),
    Math.round(sumCostHigh * 1.2),
  ]);
  gtRow.height = 24;
  gtRow.eachCell((cell, colNumber) => {
    cell.fill = navyFill();
    cell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    cell.border = thinBorder();
    cell.alignment = { horizontal: "center", vertical: "middle" };
    if (colNumber === 1) {
      cell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + GOLD_HEX } };
      cell.alignment = { horizontal: "left", vertical: "middle" };
    }
    if (colNumber >= 7) cell.numFmt = "$#,##0";
  });

  ws2.addRow([]);
  ws2.mergeCells(ws2.lastRow!.number, 1, ws2.lastRow!.number, 8);
  const discRow = ws2.addRow([]);
  ws2.mergeCells(discRow.number, 1, discRow.number, 8);
  const discCell = ws2.getCell(discRow.number, 1);
  discCell.value =
    "Indicative estimate only. Revised binding quote within 24 business hours after manual file review.";
  discCell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF8a8880" } };
  discCell.fill = creamFill();

  const cw2 = [30, 26, 7, 7, 10, 10, 14, 14];
  cw2.forEach((w, i) => {
    ws2.getColumn(i + 1).width = w;
  });

  const ws3 = wb.addWorksheet("Project Summary");
  ws3.views = [{ showGridLines: false }];

  ws3.mergeCells("A1:D1");
  const t3Cell = ws3.getCell("A1");
  t3Cell.value = "A2Z MILLWORK DESIGN LLC — PROJECT CRUX REPORT";
  t3Cell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  t3Cell.fill = navyFill();
  t3Cell.alignment = { horizontal: "left", vertical: "middle" };
  ws3.getRow(1).height = 28;

  function addSection(sheet: ExcelJS.Worksheet, title: string, color = NAVY_HEX) {
    sheet.addRow([]);
    const r = sheet.addRow([title]);
    sheet.mergeCells(r.number, 1, r.number, 4);
    const c = sheet.getCell(r.number, 1);
    c.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + color } };
    c.alignment = { horizontal: "left", vertical: "middle" };
    r.height = 22;
  }

  function addKV(
    sheet: ExcelJS.Worksheet,
    key: string,
    val: string,
    alternate = false
  ) {
    const r = sheet.addRow([key, val, "", ""]);
    const fill = alternate ? lgrayFill() : whiteFill();
    r.getCell(1).font = { name: "Arial", size: 10, color: { argb: "FF4a4a46" } };
    r.getCell(2).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + NAVY_HEX } };
    r.getCell(1).fill = fill;
    r.getCell(2).fill = fill;
    r.getCell(1).border = thinBorder();
    r.getCell(2).border = thinBorder();
    r.height = 18;
  }

  addSection(ws3, "PROJECT INFORMATION");
  addKV(ws3, "Project Name", pi.projectName || "", true);
  addKV(ws3, "Client / Company", pi.company || "");
  addKV(ws3, "Contact Email", pi.email || "", true);
  addKV(ws3, "Project Type", scope.projectType || "");
  addKV(ws3, "Building Levels", String(scope.buildingLevels || ""), true);
  addKV(ws3, "Drawing Types Found", (scope.drawingTypesFound || []).join(", "));
  addKV(ws3, "Report Date", today, true);

  addSection(ws3, "SCOPE OVERVIEW", NAVY_MID_HEX);
  addKV(ws3, "Total Items Extracted", String(scope.totalItems || 0), true);
  addKV(ws3, "Total Base Hours", String(scope.totalBaseHours || 0));
  addKV(ws3, "Detailing Level", scope.detailingLevel || "Standard", true);
  addKV(ws3, "AWI Grade", awiGrade);
  addKV(ws3, "Preferred Software", software, true);

  const ss = scope.scopeSummary || {};
  const catLabels: Record<string, string> = {
    casework: "Casework & Cabinetry",
    millwork: "Architectural Millwork",
    trim: "Trim & Moulding",
    countertop: "Countertops",
    doors: "Doors & Frames",
    specialty: "Specialty Items",
  };
  addSection(ws3, "SCOPE BY CATEGORY");
  let catIdx = 0;
  for (const [cat, lbl] of Object.entries(catLabels)) {
    if (ss[cat]) {
      addKV(
        ws3,
        lbl,
        `${ss[cat].count} items · ${ss[cat].hours} hrs`,
        catIdx % 2 === 0
      );
      catIdx++;
    }
  }

  addSection(ws3, "ESTIMATE SUMMARY", NAVY_MID_HEX);
  addKV(ws3, "Drawing Hours (adjusted)", `${est.adjustedHours} hrs`, true);
  addKV(
    ws3,
    "Coordination Overhead",
    `+${est.coordHoursLow}–${est.coordHoursHigh} hrs (15–20%)`
  );
  addKV(
    ws3,
    "Total Hours Range",
    `${est.totalHoursLow}–${est.totalHoursHigh} hrs`,
    true
  );
  addKV(ws3, "Rate Range", `$${RATE_LOW}–$${RATE_HIGH}/hr`);
  addKV(
    ws3,
    "BALLPARK ESTIMATE (LOW)",
    `$${est.priceLow.toLocaleString("en-US")}`,
    true
  );
  addKV(
    ws3,
    "BALLPARK ESTIMATE (HIGH)",
    `$${est.priceHigh.toLocaleString("en-US")}`
  );

  if (scope.projectCrux) {
    addSection(ws3, "PROJECT CRUX / EXECUTIVE SUMMARY");
    const cruxRow = ws3.addRow([scope.projectCrux]);
    ws3.mergeCells(cruxRow.number, 1, cruxRow.number, 4);
    const cruxCell = ws3.getCell(cruxRow.number, 1);
    cruxCell.font = { name: "Arial", size: 11, italic: true, color: { argb: "FF4a4a46" } };
    cruxCell.fill = creamFill();
    cruxCell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    cruxRow.height = 60;
  }

  if (scope.keyRisks && scope.keyRisks.length > 0) {
    addSection(ws3, "FLAGS & RISKS", "b8302a");
    scope.keyRisks.forEach((risk, i) => {
      addKV(ws3, `Risk ${i + 1}`, risk, i % 2 === 0);
    });
  }

  ws3.addRow([]);
  const disclaimerRow = ws3.addRow([
    "This is an AI-generated ballpark estimate. Actual quote may vary after A2Z's manual file review within 24 business hours.",
  ]);
  ws3.mergeCells(disclaimerRow.number, 1, disclaimerRow.number, 4);
  const dCell = ws3.getCell(disclaimerRow.number, 1);
  dCell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF8a8880" } };
  dCell.fill = creamFill();
  dCell.alignment = { wrapText: true };
  disclaimerRow.height = 32;

  ws3.getColumn(1).width = 32;
  ws3.getColumn(2).width = 40;
  ws3.getColumn(3).width = 10;
  ws3.getColumn(4).width = 10;

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer).toString("base64");
}
