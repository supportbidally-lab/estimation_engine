import ExcelJS from "exceljs";
import type { BidResult, BidMeta } from "./bidTypes";

const NAVY = "0D2B45";

function hdrStyle(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 9 };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}

export async function generateBidHardwareExcel(
  result: BidResult,
  meta: BidMeta,
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Bidally AI";
  wb.created = new Date();

  const ws = wb.addWorksheet("Hardware Schedule");
  ws.columns = [
    { header: "#", key: "num", width: 6 },
    { header: "Item Description", key: "name", width: 30 },
    { header: "Manufacturer", key: "manufacturer", width: 20 },
    { header: "Model / Part #", key: "model", width: 18 },
    { header: "Finish", key: "finish", width: 14 },
    { header: "Quantity", key: "quantity", width: 10 },
    { header: "Unit Cost", key: "unit_cost", width: 12 },
    { header: "Extended Cost", key: "extended_cost", width: 14 },
    { header: "Lead Time", key: "lead_time", width: 14 },
    { header: "Notes", key: "notes", width: 30 },
  ];
  hdrStyle(ws);

  let totalCost = 0;
  result.hardware_schedule.forEach((hw, i) => {
    const row = ws.addRow({
      num: i + 1,
      ...hw,
    });
    row.alignment = { vertical: "top", wrapText: true };
    row.getCell("unit_cost").numFmt = "$#,##0.00";
    row.getCell("extended_cost").numFmt = "$#,##0.00";
    totalCost += hw.extended_cost;

    if (hw.lead_time && (hw.lead_time.toLowerCase().includes("week") || hw.lead_time.toLowerCase().includes("long"))) {
      row.getCell("lead_time").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FEF3C7" } };
      row.getCell("lead_time").font = { color: { argb: "CA8A04" }, bold: true, size: 9 };
    }
  });

  ws.addRow({});
  const totRow = ws.addRow({
    num: "", name: "TOTAL HARDWARE COST", manufacturer: "", model: "", finish: "",
    quantity: "", unit_cost: "", extended_cost: totalCost, lead_time: "", notes: "",
  });
  totRow.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
  });
  totRow.getCell("extended_cost").numFmt = "$#,##0.00";

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
