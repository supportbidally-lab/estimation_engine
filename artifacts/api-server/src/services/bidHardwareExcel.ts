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
  result = {
    line_items: [], hardware_schedule: [], alternates: [], allowances: [],
    exclusions: [], clarifications: [], drawing_refs: [], spec_sections: [],
    risk_factors: [], risk_score: "Medium",
    cost_buildup: { direct_material: 0, direct_hardware: 0, direct_subcontract: 0, direct_shop_labor: 0, direct_finish_labor: 0, direct_field_labor: 0, direct_delivery: 0, total_direct: 0, indirect_overhead: 0, indirect_insurance: 0, indirect_bond: 0, total_indirect: 0, subtotal_before_markup: 0, markup_profit: 0, markup_escalation: 0, markup_contingency: 0, total_markup: 0, base_bid: 0, alternates_total: 0, allowances_total: 0, grand_total: 0 } as any,
    scope_summary: { total_items: 0, included_items: 0, excluded_items: 0, allowance_items: 0, alternate_items: 0, by_others_items: 0, total_shop_hours: 0, total_finish_hours: 0, total_install_hours: 0, total_hardware_items: 0, categories_summary: [], rooms_summary: [] } as any,
    ...result,
  };
  meta = { project_name: "", gc_name: "", architect_name: "", bid_date: "", bid_number: "", bid_amount: "$0", total_line_items: 0, total_rooms: 0, total_shop_hours: 0, total_install_hours: 0, awi_grade: "", risk_score: "", date_prepared: "", ...meta };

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
