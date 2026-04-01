import ExcelJS from "exceljs";
import type { BidResult, BidMeta, BidSettings } from "./bidTypes";
import { SCOPE_CATEGORY_GROUP } from "./bidTypes";

const NAVY = "0D2B45";
const GOLD = "C9A84C";

function hdrStyle(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 9 };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}

export async function generateBidTakeoffExcel(
  result: BidResult,
  meta: BidMeta,
  settings: BidSettings,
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

  const wsItems = wb.addWorksheet("Quantity Takeoff");
  wsItems.columns = [
    { header: "Item #", key: "id", width: 12 },
    { header: "Item Name", key: "item_name", width: 30 },
    { header: "Type", key: "item_type", width: 18 },
    { header: "Category", key: "category", width: 22 },
    { header: "Group", key: "group", width: 20 },
    { header: "Room", key: "location_room", width: 18 },
    { header: "Floor", key: "location_floor", width: 10 },
    { header: "Qty", key: "quantity", width: 8 },
    { header: "Unit", key: "unit", width: 6 },
    { header: "Complexity", key: "complexity", width: 12 },
    { header: "Material", key: "material_spec", width: 18 },
    { header: "Finish", key: "finish_spec", width: 14 },
    { header: "Dimensions", key: "dimensions", width: 16 },
    { header: "Waste Qty", key: "material_waste_qty", width: 10 },
    { header: "Mat $/Unit", key: "material_unit_cost", width: 12 },
    { header: "Mat Extended", key: "material_extended", width: 14 },
    { header: "Shop Hrs/Unit", key: "shop_hours_per_unit", width: 12 },
    { header: "Shop Hrs Total", key: "shop_hours_total", width: 13 },
    { header: "Finish Hrs/Unit", key: "finish_hours_per_unit", width: 13 },
    { header: "Finish Hrs Total", key: "finish_hours_total", width: 13 },
    { header: "Install Hrs/Unit", key: "install_hours_per_unit", width: 14 },
    { header: "Install Hrs Total", key: "install_hours_total", width: 14 },
    { header: "Hardware Cost", key: "hardware_cost", width: 13 },
    { header: "Subcontract", key: "subcontract_cost", width: 12 },
    { header: "Line Total", key: "line_total", width: 14 },
    { header: "Status", key: "inclusion_status", width: 12 },
    { header: "Sheet Ref", key: "sheet_ref", width: 10 },
    { header: "Notes", key: "notes", width: 30 },
  ];
  hdrStyle(wsItems);

  for (const item of result.line_items) {
    const group = SCOPE_CATEGORY_GROUP[item.category] || "General";
    const row = wsItems.addRow({ ...item, group });
    row.alignment = { vertical: "top", wrapText: true };

    const moneyColumns = ["material_unit_cost", "material_extended", "hardware_cost", "subcontract_cost", "line_total"];
    for (const col of moneyColumns) {
      const cell = row.getCell(col);
      cell.numFmt = "$#,##0.00";
    }

    if (item.inclusion_status === "excluded") {
      row.eachCell(cell => { cell.font = { color: { argb: "999999" }, strike: true, size: 9 }; });
    } else if (item.inclusion_status === "alternate") {
      row.eachCell(cell => { cell.font = { color: { argb: "7C3AED" }, italic: true, size: 9 }; });
    } else if (item.inclusion_status === "allowance") {
      row.eachCell(cell => { cell.font = { color: { argb: "CA8A04" }, size: 9 }; });
    }

    const compColors: Record<string, string> = { Standard: "16A34A", Moderate: "CA8A04", High: "EA580C", Custom: "DC2626", Curved: "7C3AED", Carved: "DC2626" };
    const compCell = row.getCell("complexity");
    const cc = compColors[item.complexity];
    if (cc) {
      compCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cc } };
      compCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
    }
  }

  const wsSummary = wb.addWorksheet("Summary");
  wsSummary.columns = [
    { header: "Category", key: "category", width: 30 },
    { header: "Group", key: "group", width: 22 },
    { header: "Item Count", key: "count", width: 12 },
    { header: "Total Cost", key: "total", width: 16 },
  ];
  hdrStyle(wsSummary);
  for (const cs of result.scope_summary.categories_summary) {
    const row = wsSummary.addRow(cs);
    row.getCell("total").numFmt = "$#,##0.00";
  }
  wsSummary.addRow({});
  const totRow = wsSummary.addRow({
    category: "GRAND TOTAL", group: "", count: result.scope_summary.included_items,
    total: result.line_items.filter(i => i.inclusion_status === "included").reduce((s, i) => s + i.line_total, 0),
  });
  totRow.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
  });
  totRow.getCell("total").numFmt = "$#,##0.00";

  const wsRooms = wb.addWorksheet("By Room");
  wsRooms.columns = [
    { header: "Room", key: "room", width: 25 },
    { header: "Floor", key: "floor", width: 12 },
    { header: "Item Count", key: "count", width: 12 },
    { header: "Total Cost", key: "total", width: 16 },
  ];
  hdrStyle(wsRooms);
  for (const rs of result.scope_summary.rooms_summary) {
    const row = wsRooms.addRow(rs);
    row.getCell("total").numFmt = "$#,##0.00";
  }

  const wsCost = wb.addWorksheet("Cost Buildup");
  wsCost.columns = [
    { header: "Cost Category", key: "category", width: 40 },
    { header: "Amount", key: "amount", width: 18 },
  ];
  hdrStyle(wsCost);
  const cb = result.cost_buildup;
  const costRows: [string, number][] = [
    ["DIRECT COSTS", 0],
    ["  Material Cost (with waste)", cb.direct_material],
    ["  Hardware Cost", cb.direct_hardware],
    ["  Subcontract Costs", cb.direct_subcontract],
    ["  Shop Labor (fabrication)", cb.direct_shop_labor],
    ["  Finish Labor", cb.direct_finish_labor],
    ["  Field Labor (installation)", cb.direct_field_labor],
    ["  Delivery & Freight", cb.direct_delivery],
    ["TOTAL DIRECT COSTS", cb.total_direct],
    ["", 0],
    ["INDIRECT COSTS", 0],
    ["  Overhead", cb.indirect_overhead],
    ["  Insurance", cb.indirect_insurance],
    ["  Bond", cb.indirect_bond],
    ["TOTAL INDIRECT COSTS", cb.total_indirect],
    ["", 0],
    ["SUBTOTAL BEFORE MARKUP", cb.subtotal_before_markup],
    ["", 0],
    ["MARKUP", 0],
    ["  Profit", cb.markup_profit],
    ["  Escalation", cb.markup_escalation],
    ["  Contingency", cb.markup_contingency],
    ["TOTAL MARKUP", cb.total_markup],
    ["", 0],
    ["BASE BID AMOUNT", cb.base_bid],
    ["Allowances", cb.allowances_total],
    ["GRAND TOTAL", cb.grand_total],
  ];
  for (const [cat, amt] of costRows) {
    const row = wsCost.addRow({ category: cat, amount: amt || "" });
    row.getCell("amount").numFmt = "$#,##0.00";
    if (cat.startsWith("TOTAL") || cat === "BASE BID AMOUNT" || cat === "GRAND TOTAL" || cat === "SUBTOTAL BEFORE MARKUP") {
      row.eachCell(cell => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cat === "BASE BID AMOUNT" || cat === "GRAND TOTAL" ? NAVY : "F0F0F0" } };
        cell.font = { bold: true, color: { argb: cat === "BASE BID AMOUNT" || cat === "GRAND TOTAL" ? "FFFFFF" : NAVY }, size: 10 };
      });
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
