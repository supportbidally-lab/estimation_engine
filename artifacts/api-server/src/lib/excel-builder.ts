import ExcelJS from "exceljs";
import type { EstimateResult } from "./estimate";
import type { CostLineItem, CostSummary } from "../services/costEngine";
import type { BrandingInput } from "./pdf-builder";
import { getThemeForProfile } from "./brandTheme";

const NAVY_HEX = getThemeForProfile().navyHexNoHash;
const GOLD_HEX = getThemeForProfile().goldHexNoHash;
const LGRAY_HEX = "F4F3EF";
const MGRAY_HEX = "E8E6E0";
const WHITE_HEX = "FFFFFF";
const NAVY_MID_HEX = "163855";
const CREAM_HEX = "FAF3E0";
const GREEN_HEX = "1B5E20";
const AMBER_HEX = "E65100";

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
function greenFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + GREEN_HEX } };
}
function amberFill(): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + AMBER_HEX } };
}

function thinBorder(): Partial<ExcelJS.Borders> {
  const s: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFD0CEC6" } };
  return { top: s, bottom: s, left: s, right: s };
}

function dollarFmt(cell: ExcelJS.Cell) {
  cell.numFmt = "$#,##0";
  cell.alignment = { horizontal: "right", vertical: "middle" };
}

function hourFmt(cell: ExcelJS.Cell) {
  cell.numFmt = "#,##0.0";
  cell.alignment = { horizontal: "center", vertical: "middle" };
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
  levels: any[];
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

const TOTAL_COLS = 14;

export async function buildExcel(
  scope: ScopeData,
  pi: ProjectInfo,
  params: Params,
  est: EstimateResult,
  branding?: BrandingInput,
): Promise<string> {
  const wb = new ExcelJS.Workbook();

  const theme = getThemeForProfile(branding);
  const navyHex = theme.navyHexNoHash;
  const goldHex = theme.goldHexNoHash;
  const COMPANY_NAME = theme.companyName.toUpperCase();

  const navyFill = (): ExcelJS.Fill => ({
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF" + navyHex },
  });
  const goldFill = (): ExcelJS.Fill => ({
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF" + goldHex },
  });

  const projName = pi.projectName || "Project";
  const company = pi.company || "";
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const awiGrade = params.awiGrade || "Custom";

  const lineItems: CostLineItem[] = est.lineItems || [];
  const cb = est.costBreakdown;

  const levelMap = new Map<string, Map<string, CostLineItem[]>>();
  for (const item of lineItems) {
    const level = item.level || "Level 1";
    const roomKey = item.roomNumber ? `${item.roomNumber} — ${item.room}` : item.room || "General";
    if (!levelMap.has(level)) levelMap.set(level, new Map());
    const roomMap = levelMap.get(level)!;
    if (!roomMap.has(roomKey)) roomMap.set(roomKey, []);
    roomMap.get(roomKey)!.push(item);
  }

  const ws = wb.addWorksheet("Manufacturing Estimate");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells(`A1:N1`);
  const titleCell = ws.getCell("A1");
  titleCell.value = `${COMPANY_NAME} — MANUFACTURING COST ESTIMATE`;
  titleCell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  titleCell.fill = navyFill();
  titleCell.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(1).height = 28;

  ws.mergeCells(`A2:N2`);
  const subCell = ws.getCell("A2");
  subCell.value = `Project: ${projName}   |   Client: ${company}   |   Date: ${today}   |   AWI: ${awiGrade}   |   Manufacturer's Estimate`;
  subCell.font = { name: "Arial", size: 10, color: { argb: "FF" + navyHex } };
  subCell.fill = creamFill();
  subCell.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(2).height = 20;

  ws.addRow([]);

  const headers = [
    "#",
    "Millwork Item",
    "Material Spec",
    "Unit",
    "Qty",
    "Materials ($)",
    "Hardware ($)",
    "Finishes ($)",
    "CNC ($)",
    "Shop Hrs",
    "Finish Hrs",
    "Install Hrs",
    "Labor ($)",
    "Line Total ($)",
  ];
  const headerRow = ws.addRow(headers);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + WHITE_HEX } };
    cell.fill = navyFill();
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = thinBorder();
  });

  let itemNum = 0;
  let grandMaterial = 0;
  let grandHardware = 0;
  let grandFinish = 0;
  let grandCnc = 0;
  let grandLabor = 0;
  let grandTotal = 0;
  let grandShopHrs = 0;
  let grandFinishHrs = 0;
  let grandInstallHrs = 0;

  for (const [level, roomMap] of levelMap) {
    const lvRow = ws.addRow([`▸  ${level}`]);
    ws.mergeCells(lvRow.number, 1, lvRow.number, TOTAL_COLS);
    const lvCell = ws.getCell(lvRow.number, 1);
    lvCell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    lvCell.fill = navyMidFill();
    lvCell.alignment = { horizontal: "left", vertical: "middle" };
    lvRow.height = 22;

    for (const [roomKey, items] of roomMap) {
      const rmRow = ws.addRow([`    ${roomKey}`]);
      ws.mergeCells(rmRow.number, 1, rmRow.number, TOTAL_COLS);
      const rmCell = ws.getCell(rmRow.number, 1);
      rmCell.font = { name: "Arial", size: 10, bold: true, italic: true, color: { argb: "FF" + navyHex } };
      rmCell.fill = creamFill();
      rmCell.alignment = { horizontal: "left", vertical: "middle" };
      rmRow.height = 20;

      let roomMaterial = 0;
      let roomHardware = 0;
      let roomFinish = 0;
      let roomCnc = 0;
      let roomLabor = 0;
      let roomLineTotal = 0;
      let roomShopHrs = 0;
      let roomFinishHrs = 0;
      let roomInstallHrs = 0;

      for (const item of items) {
        itemNum++;
        const alt = itemNum % 2 === 0 ? lgrayFill() : whiteFill();
        const dataRow = ws.addRow([
          itemNum,
          item.itemName,
          item.materialSpec || "",
          item.unit,
          item.quantity,
          item.materialCostTotal,
          item.hardwareCost || 0,
          item.finishMaterialCost || 0,
          item.cncCost || 0,
          item.shopLaborHours,
          item.finishLaborHours,
          item.fieldLaborHours,
          item.totalLaborCost,
          item.lineTotalCost,
        ]);
        dataRow.height = 20;
        dataRow.eachCell((cell, colNumber) => {
          cell.fill = alt;
          cell.font = { name: "Arial", size: 9 };
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle", wrapText: colNumber <= 3 };
          if (colNumber === 1) cell.alignment = { horizontal: "center", vertical: "middle" };
          if (colNumber >= 4 && colNumber <= 5) cell.alignment = { horizontal: "center", vertical: "middle" };
          if (colNumber >= 6 && colNumber <= 9) dollarFmt(cell);
          if (colNumber >= 10 && colNumber <= 12) hourFmt(cell);
          if (colNumber === 13) dollarFmt(cell);
          if (colNumber === 14) {
            dollarFmt(cell);
            cell.font = { name: "Arial", size: 9, bold: true };
          }
        });

        roomMaterial += item.materialCostTotal;
        roomHardware += (item.hardwareCost || 0);
        roomFinish += (item.finishMaterialCost || 0);
        roomCnc += (item.cncCost || 0);
        roomLabor += item.totalLaborCost;
        roomLineTotal += item.lineTotalCost;
        roomShopHrs += item.shopLaborHours;
        roomFinishHrs += item.finishLaborHours;
        roomInstallHrs += item.fieldLaborHours;
      }

      const roomTotalRow = ws.addRow([
        "", "", "", "", `${roomKey} Total:`,
        Math.round(roomMaterial),
        Math.round(roomHardware),
        Math.round(roomFinish),
        Math.round(roomCnc),
        Math.round(roomShopHrs * 10) / 10,
        Math.round(roomFinishHrs * 10) / 10,
        Math.round(roomInstallHrs * 10) / 10,
        Math.round(roomLabor),
        Math.round(roomLineTotal),
      ]);
      roomTotalRow.height = 20;
      roomTotalRow.eachCell((cell, colNumber) => {
        cell.fill = mgrayFill();
        cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + navyHex } };
        cell.border = thinBorder();
        if (colNumber === 5) cell.alignment = { horizontal: "right", vertical: "middle" };
        if (colNumber >= 6 && colNumber <= 9) dollarFmt(cell);
        if (colNumber >= 10 && colNumber <= 12) hourFmt(cell);
        if (colNumber === 13) dollarFmt(cell);
        if (colNumber === 14) {
          dollarFmt(cell);
          cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + GREEN_HEX } };
        }
      });

      grandMaterial += roomMaterial;
      grandHardware += roomHardware;
      grandFinish += roomFinish;
      grandCnc += roomCnc;
      grandLabor += roomLabor;
      grandTotal += roomLineTotal;
      grandShopHrs += roomShopHrs;
      grandFinishHrs += roomFinishHrs;
      grandInstallHrs += roomInstallHrs;
    }
  }

  ws.addRow([]);

  const directRow = ws.addRow([
    "", "", "", "", "DIRECT COST TOTAL",
    Math.round(grandMaterial),
    Math.round(grandHardware),
    Math.round(grandFinish),
    Math.round(grandCnc),
    Math.round(grandShopHrs * 10) / 10,
    Math.round(grandFinishHrs * 10) / 10,
    Math.round(grandInstallHrs * 10) / 10,
    Math.round(grandLabor),
    Math.round(grandTotal),
  ]);
  directRow.height = 24;
  directRow.eachCell((cell, colNumber) => {
    cell.fill = navyFill();
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + WHITE_HEX } };
    cell.border = thinBorder();
    cell.alignment = { horizontal: "center", vertical: "middle" };
    if (colNumber === 5) {
      cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + goldHex } };
      cell.alignment = { horizontal: "right", vertical: "middle" };
    }
    if (colNumber >= 6 && colNumber <= 9) dollarFmt(cell);
    if (colNumber >= 10 && colNumber <= 12) hourFmt(cell);
    if (colNumber === 13 || colNumber === 14) dollarFmt(cell);
  });

  ws.addRow([]);

  if (cb) {
    const indirectTitle = ws.addRow(["INDIRECT COSTS & MARKUPS"]);
    ws.mergeCells(indirectTitle.number, 1, indirectTitle.number, TOTAL_COLS);
    const itCell = ws.getCell(indirectTitle.number, 1);
    itCell.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    itCell.fill = navyMidFill();
    itCell.alignment = { horizontal: "left", vertical: "middle" };
    indirectTitle.height = 22;

    const indirectHeader = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", "Item", "Rate / Basis", "Cost ($)"]);
    indirectHeader.eachCell((cell, col) => {
      cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + navyHex } };
      cell.fill = creamFill();
      cell.border = thinBorder();
      cell.alignment = { horizontal: "center", vertical: "middle" };
    });

    if (cb.indirectCostItems) {
      let idxRow = 0;
      for (const ic of cb.indirectCostItems) {
        idxRow++;
        const alt = idxRow % 2 === 0 ? lgrayFill() : whiteFill();
        const icRow = ws.addRow([
          "", "", "", "", "", "", "", "", "", "", "",
          ic.label,
          ic.rate > 0 ? `${ic.rate}% ${ic.basisLabel}` : ic.basisLabel,
          ic.cost,
        ]);
        icRow.eachCell((cell, col) => {
          cell.fill = alt;
          cell.font = { name: "Arial", size: 9 };
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle" };
          if (col === 12) cell.alignment = { horizontal: "left", vertical: "middle" };
          if (col === 13) cell.alignment = { horizontal: "center", vertical: "middle" };
          if (col === 14) dollarFmt(cell);
        });
      }
    }

    const indTotalRow = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", "Total Indirect Costs", "", cb.totalIndirectCost]);
    indTotalRow.eachCell((cell, col) => {
      cell.fill = mgrayFill();
      cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + navyHex } };
      cell.border = thinBorder();
      if (col === 14) dollarFmt(cell);
    });

    ws.addRow([]);

    const markups = [
      { label: `Overhead (${cb.overheadPct}%)`, value: cb.overheadCost },
      { label: `Profit (${cb.profitPct}%)`, value: cb.profitCost },
      { label: `Contingency (${cb.contingencyPct}%)`, value: cb.contingencyCost },
    ];
    const wasteRow = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", "Waste & Scrap Allowance", "", cb.totalWasteCost]);
    wasteRow.eachCell((cell, col) => {
      cell.fill = lgrayFill();
      cell.font = { name: "Arial", size: 9 };
      cell.border = thinBorder();
      if (col === 14) dollarFmt(cell);
    });
    for (const mk of markups) {
      const mkRow = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", mk.label, "", mk.value]);
      mkRow.eachCell((cell, col) => {
        cell.fill = lgrayFill();
        cell.font = { name: "Arial", size: 9 };
        cell.border = thinBorder();
        if (col === 14) dollarFmt(cell);
      });
    }

    ws.addRow([]);

    const gtRow = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", "GRAND TOTAL", "", cb.grandTotal]);
    gtRow.height = 26;
    gtRow.eachCell((cell, col) => {
      cell.fill = navyFill();
      cell.font = { name: "Arial", size: 12, bold: true, color: { argb: "FF" + WHITE_HEX } };
      cell.border = thinBorder();
      cell.alignment = { vertical: "middle" };
      if (col === 12) {
        cell.font = { name: "Arial", size: 12, bold: true, color: { argb: "FF" + goldHex } };
        cell.alignment = { horizontal: "right", vertical: "middle" };
      }
      if (col === 14) {
        dollarFmt(cell);
        cell.font = { name: "Arial", size: 12, bold: true, color: { argb: "FF" + goldHex } };
      }
    });

    const rangeRow = ws.addRow(["", "", "", "", "", "", "", "", "", "", "", "Bid Range", "", `$${cb.priceLow.toLocaleString()} — $${cb.priceHigh.toLocaleString()}`]);
    rangeRow.eachCell((cell, col) => {
      cell.fill = creamFill();
      cell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF" + navyHex } };
      cell.border = thinBorder();
      if (col === 12) cell.alignment = { horizontal: "right", vertical: "middle" };
      if (col === 14) cell.alignment = { horizontal: "right", vertical: "middle" };
    });
  }

  ws.addRow([]);
  const discRow = ws.addRow([]);
  ws.mergeCells(discRow.number, 1, discRow.number, TOTAL_COLS);
  const discCell = ws.getCell(discRow.number, 1);
  discCell.value = "Manufacturer's estimate based on RS Means-calibrated cost database. Includes materials, hardware, finishes, CNC, and labor. Binding quote provided within 24 business hours after manual review.";
  discCell.font = { name: "Arial", size: 9, italic: true, color: { argb: "FF8a8880" } };
  discCell.fill = creamFill();
  discCell.alignment = { wrapText: true };
  discRow.height = 28;

  const colWidths = [4, 36, 24, 6, 6, 12, 12, 12, 10, 9, 9, 9, 12, 14];
  colWidths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  const ws2 = wb.addWorksheet("Cost Summary");
  ws2.views = [{ showGridLines: false }];

  ws2.mergeCells("A1:F1");
  const t2Cell = ws2.getCell("A1");
  t2Cell.value = `${COMPANY_NAME} — COST SUMMARY BY AREA`;
  t2Cell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  t2Cell.fill = navyFill();
  t2Cell.alignment = { horizontal: "left", vertical: "middle" };
  ws2.getRow(1).height = 28;

  ws2.mergeCells("A2:F2");
  const s2Cell = ws2.getCell("A2");
  s2Cell.value = `Project: ${projName}   |   ${today}`;
  s2Cell.font = { name: "Arial", size: 10, color: { argb: "FF" + navyHex } };
  s2Cell.fill = creamFill();
  ws2.getRow(2).height = 18;

  ws2.addRow([]);

  if (cb) {
    const mfgTitle = ws2.addRow(["Manufacturing Cost Breakdown"]);
    ws2.mergeCells(mfgTitle.number, 1, mfgTitle.number, 6);
    ws2.getCell(mfgTitle.number, 1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    ws2.getCell(mfgTitle.number, 1).fill = navyMidFill();
    mfgTitle.height = 22;

    const mfgItems = [
      ["Raw Materials & Substrate", cb.totalMaterialCost],
      ["Hardware (hinges, slides, pulls, locks)", cb.totalHardwareCost || 0],
      ["Finish Materials (paint, stain, lacquer)", cb.totalFinishMaterialCost || 0],
      ["CNC Machine Time", cb.totalCncCost || 0],
      ["Labor (Shop + Finish + CNC + Install)", cb.totalLaborCost],
      ["Waste & Scrap Allowance", cb.totalWasteCost],
    ];
    let mi = 0;
    for (const [label, val] of mfgItems) {
      mi++;
      const r = ws2.addRow([label, "", "", "", "", val]);
      r.getCell(1).font = { name: "Arial", size: 10, color: { argb: "FF" + navyHex } };
      r.getCell(6).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + navyHex } };
      r.getCell(1).fill = mi % 2 === 0 ? lgrayFill() : whiteFill();
      r.getCell(6).fill = mi % 2 === 0 ? lgrayFill() : whiteFill();
      r.getCell(1).border = thinBorder();
      r.getCell(6).border = thinBorder();
      dollarFmt(r.getCell(6));
    }
    const subRow = ws2.addRow(["Direct Cost Subtotal", "", "", "", "", cb.subtotal]);
    subRow.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + WHITE_HEX } };
    subRow.getCell(6).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + goldHex } };
    subRow.getCell(1).fill = navyFill();
    subRow.getCell(6).fill = navyFill();
    subRow.getCell(1).border = thinBorder();
    subRow.getCell(6).border = thinBorder();
    dollarFmt(subRow.getCell(6));
    subRow.height = 22;

    ws2.addRow([]);

    const lhTitle = ws2.addRow(["Labor Hours Breakdown"]);
    ws2.mergeCells(lhTitle.number, 1, lhTitle.number, 6);
    ws2.getCell(lhTitle.number, 1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    ws2.getCell(lhTitle.number, 1).fill = navyMidFill();
    lhTitle.height = 22;

    const laborRows = [
      ["Shop / Fabrication Hours", cb.totalShopHours],
      ["Finishing Hours", cb.totalFinishHours],
      ["CNC Machine Hours", cb.totalCncHours || 0],
      ["Field Installation Hours", cb.totalFieldHours],
      ["Total Labor Hours", cb.totalLaborHours],
    ];
    let li = 0;
    for (const [label, val] of laborRows) {
      li++;
      const isTotal = label === "Total Labor Hours";
      const r = ws2.addRow([label, "", "", "", "", val]);
      r.getCell(1).font = { name: "Arial", size: 10, bold: isTotal, color: { argb: isTotal ? "FF" + WHITE_HEX : "FF" + navyHex } };
      r.getCell(6).font = { name: "Arial", size: 10, bold: isTotal, color: { argb: isTotal ? "FF" + goldHex : "FF" + navyHex } };
      r.getCell(1).fill = isTotal ? navyFill() : (li % 2 === 0 ? lgrayFill() : whiteFill());
      r.getCell(6).fill = isTotal ? navyFill() : (li % 2 === 0 ? lgrayFill() : whiteFill());
      r.getCell(1).border = thinBorder();
      r.getCell(6).border = thinBorder();
      r.getCell(6).numFmt = "#,##0.0";
      r.getCell(6).alignment = { horizontal: "right", vertical: "middle" };
      if (isTotal) r.height = 22;
    }

    ws2.addRow([]);

    if (cb.roomBreakdown && cb.roomBreakdown.length > 0) {
      const rbTitle = ws2.addRow(["Cost by Area / Room"]);
      ws2.mergeCells(rbTitle.number, 1, rbTitle.number, 6);
      ws2.getCell(rbTitle.number, 1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
      ws2.getCell(rbTitle.number, 1).fill = navyMidFill();
      rbTitle.height = 22;

      const rbHeader = ws2.addRow(["Room / Area", "Level", "Items", "Material + Hdw + Fin + CNC", "Labor", "Total"]);
      rbHeader.eachCell((cell) => {
        cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + WHITE_HEX } };
        cell.fill = navyFill();
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = thinBorder();
      });

      let ri = 0;
      for (const rm of cb.roomBreakdown) {
        ri++;
        const alt = ri % 2 === 0 ? lgrayFill() : whiteFill();
        const label = rm.roomNumber ? `${rm.roomNumber} — ${rm.room}` : rm.room;
        const matHdwFinCnc = (rm.materialCost || 0) + (rm.hardwareCost || 0) + (rm.finishMaterialCost || 0) + (rm.cncCost || 0);
        const rr = ws2.addRow([label, rm.level, rm.itemCount, matHdwFinCnc, rm.laborCost, rm.totalCost]);
        rr.eachCell((cell, col) => {
          cell.fill = alt;
          cell.font = { name: "Arial", size: 10 };
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle" };
          if (col === 3) cell.alignment = { horizontal: "center", vertical: "middle" };
          if (col >= 4) dollarFmt(cell);
        });
      }
    }

    ws2.addRow([]);

    const gtTitle = ws2.addRow(["GRAND TOTAL", "", "", "", "", cb.grandTotal]);
    gtTitle.height = 26;
    gtTitle.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF" + goldHex } };
    gtTitle.getCell(6).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF" + goldHex } };
    gtTitle.getCell(1).fill = navyFill();
    gtTitle.getCell(6).fill = navyFill();
    gtTitle.getCell(1).border = thinBorder();
    gtTitle.getCell(6).border = thinBorder();
    dollarFmt(gtTitle.getCell(6));
    gtTitle.getCell(1).alignment = { horizontal: "left", vertical: "middle" };

    const bidRow = ws2.addRow([`Bid Range: $${cb.priceLow.toLocaleString()} — $${cb.priceHigh.toLocaleString()}`, "", "", "", "", ""]);
    ws2.mergeCells(bidRow.number, 1, bidRow.number, 6);
    ws2.getCell(bidRow.number, 1).font = { name: "Arial", size: 10, italic: true, color: { argb: "FF" + navyHex } };
    ws2.getCell(bidRow.number, 1).fill = creamFill();
    ws2.getCell(bidRow.number, 1).alignment = { horizontal: "center", vertical: "middle" };
  }

  ws2.getColumn(1).width = 40;
  ws2.getColumn(2).width = 16;
  ws2.getColumn(3).width = 10;
  ws2.getColumn(4).width = 28;
  ws2.getColumn(5).width = 14;
  ws2.getColumn(6).width = 16;

  const ws3 = wb.addWorksheet("Project Info");
  ws3.views = [{ showGridLines: false }];

  ws3.mergeCells("A1:D1");
  const t3Cell = ws3.getCell("A1");
  t3Cell.value = `${COMPANY_NAME} — PROJECT INFORMATION`;
  t3Cell.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF" + WHITE_HEX } };
  t3Cell.fill = navyFill();
  t3Cell.alignment = { horizontal: "left", vertical: "middle" };
  ws3.getRow(1).height = 28;

  function addSection(sheet: ExcelJS.Worksheet, title: string, color = navyHex) {
    sheet.addRow([]);
    const r = sheet.addRow([title]);
    sheet.mergeCells(r.number, 1, r.number, 4);
    const c = sheet.getCell(r.number, 1);
    c.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF" + WHITE_HEX } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + color } };
    c.alignment = { horizontal: "left", vertical: "middle" };
    r.height = 22;
  }

  function addKV(sheet: ExcelJS.Worksheet, key: string, val: string, alternate = false) {
    const r = sheet.addRow([key, val, "", ""]);
    const fill = alternate ? lgrayFill() : whiteFill();
    r.getCell(1).font = { name: "Arial", size: 10, color: { argb: "FF4a4a46" } };
    r.getCell(2).font = { name: "Arial", size: 10, bold: true, color: { argb: "FF" + navyHex } };
    r.getCell(1).fill = fill;
    r.getCell(2).fill = fill;
    r.getCell(1).border = thinBorder();
    r.getCell(2).border = thinBorder();
    r.height = 18;
  }

  addSection(ws3, "PROJECT DETAILS");
  addKV(ws3, "Project Name", pi.projectName || "", true);
  addKV(ws3, "Client / Company", pi.company || "");
  addKV(ws3, "Contact Email", pi.email || "", true);
  addKV(ws3, "Project Type", scope.projectType || "");
  addKV(ws3, "Building Levels", String(scope.buildingLevels || ""), true);
  addKV(ws3, "Drawing Types Found", (scope.drawingTypesFound || []).join(", "));
  addKV(ws3, "AWI Grade", awiGrade, true);
  addKV(ws3, "Report Date", today);

  if (cb) {
    addSection(ws3, "ESTIMATE SUMMARY", NAVY_MID_HEX);
    addKV(ws3, "Total Items Costed", String(cb.totalItems || 0), true);
    addKV(ws3, "Total Labor Hours", `${cb.totalLaborHours} hrs`);
    addKV(ws3, "Direct Cost Subtotal", `$${cb.subtotal.toLocaleString()}`, true);
    addKV(ws3, "Total Indirect Costs", `$${cb.totalIndirectCost.toLocaleString()}`);
    addKV(ws3, "Overhead + Profit + Contingency", `$${(cb.overheadCost + cb.profitCost + cb.contingencyCost).toLocaleString()}`, true);
    addKV(ws3, "GRAND TOTAL", `$${cb.grandTotal.toLocaleString()}`);
    addKV(ws3, "Bid Range", `$${cb.priceLow.toLocaleString()} — $${cb.priceHigh.toLocaleString()}`, true);
  }

  if (scope.projectCrux) {
    addSection(ws3, "EXECUTIVE SUMMARY");
    const cruxRow = ws3.addRow([scope.projectCrux]);
    ws3.mergeCells(cruxRow.number, 1, cruxRow.number, 4);
    ws3.getCell(cruxRow.number, 1).font = { name: "Arial", size: 11, italic: true, color: { argb: "FF4a4a46" } };
    ws3.getCell(cruxRow.number, 1).fill = creamFill();
    ws3.getCell(cruxRow.number, 1).alignment = { wrapText: true };
    cruxRow.height = 60;
  }

  if (scope.keyRisks && scope.keyRisks.length > 0) {
    addSection(ws3, "FLAGS & RISKS", "b8302a");
    scope.keyRisks.forEach((risk, i) => {
      addKV(ws3, `Risk ${i + 1}`, risk, i % 2 === 0);
    });
  }

  ws3.addRow([]);
  const d3Row = ws3.addRow(["Manufacturer's estimate — binding quote within 24 business hours after manual review."]);
  ws3.mergeCells(d3Row.number, 1, d3Row.number, 4);
  ws3.getCell(d3Row.number, 1).font = { name: "Arial", size: 10, italic: true, color: { argb: "FF8a8880" } };
  ws3.getCell(d3Row.number, 1).fill = creamFill();
  d3Row.height = 24;

  ws3.getColumn(1).width = 32;
  ws3.getColumn(2).width = 40;
  ws3.getColumn(3).width = 10;
  ws3.getColumn(4).width = 10;

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer).toString("base64");
}
