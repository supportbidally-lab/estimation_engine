import ExcelJS from "exceljs";
import {
  CATEGORY_COLORS,
  type ScopeItem,
  type ScopeMeta,
  type ScopeCategory,
  groupScopeByRoom,
  groupScopeByCategory,
} from "./scopeTypes";

const NAVY = "0D2B45";
const GOLD = "C9A84C";

const STATUS_COLORS: Record<string, string> = {
  included: "16A34A",
  excluded: "DC2626",
  by_others: "EA580C",
  needs_clarification: "CA8A04",
};

const STATUS_LABELS: Record<string, string> = {
  included: "IN SCOPE",
  excluded: "EXCLUDED / NIC",
  by_others: "BY OTHERS",
  needs_clarification: "NEEDS CLARIFICATION",
};

export async function generateScopeExcel(
  items: ScopeItem[],
  meta: ScopeMeta,
  projectInfo: Record<string, string>
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Bidally AI";
  wb.created = new Date();

  const wsScope = wb.addWorksheet("Scope Items", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  wsScope.columns = [
    { header: "ID", key: "id", width: 10 },
    { header: "Item Name", key: "item_name", width: 28 },
    { header: "Category", key: "category", width: 22 },
    { header: "Level", key: "location_level", width: 12 },
    { header: "Room", key: "location_room", width: 22 },
    { header: "Description", key: "description", width: 40 },
    { header: "Qty", key: "quantity", width: 8 },
    { header: "Unit", key: "unit", width: 8 },
    { header: "Material", key: "material", width: 18 },
    { header: "Finish", key: "finish", width: 18 },
    { header: "AWI Grade", key: "awi_grade", width: 12 },
    { header: "Status", key: "inclusion_status", width: 18 },
    { header: "Plan Ref", key: "sheet_ref_plan", width: 12 },
    { header: "Elev Ref", key: "sheet_ref_elevation", width: 12 },
    { header: "Notes", key: "notes", width: 30 },
    { header: "Special Conditions", key: "special_conditions", width: 25 },
  ];

  const headerRow = wsScope.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
    cell.alignment = { vertical: "middle" };
  });

  for (const item of items) {
    const row = wsScope.addRow({
      ...item,
      inclusion_status: STATUS_LABELS[item.inclusion_status] || item.inclusion_status,
    });

    const catEntry = (CATEGORY_COLORS as any)[item.category] as { hex: string } | undefined;
    if (catEntry) {
      const catCell = row.getCell("category");
      catCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: catEntry.hex.replace("#", "") },
      };
      catCell.font = { color: { argb: "FFFFFF" }, size: 10 };
    }

    const statusColor = STATUS_COLORS[item.inclusion_status];
    if (statusColor) {
      const statusCell = row.getCell("inclusion_status");
      statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: statusColor } };
      statusCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
    }
  }

  const wsSummary = wb.addWorksheet("Summary");
  wsSummary.columns = [
    { header: "Category", key: "category", width: 30 },
    { header: "Color", key: "color", width: 12 },
    { header: "Total Items", key: "total", width: 14 },
    { header: "In Scope", key: "included", width: 14 },
    { header: "Excluded", key: "excluded", width: 14 },
    { header: "Clarification", key: "clarification", width: 14 },
  ];

  const sumHeader = wsSummary.getRow(1);
  sumHeader.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
  });

  const byCat = groupScopeByCategory(items);
  for (const [cat, catItems] of Object.entries(byCat)) {
    const catEntry = (CATEGORY_COLORS as any)[cat] as { hex: string; label: string } | undefined;
    const row = wsSummary.addRow({
      category: cat,
      color: catEntry?.label || "—",
      total: catItems.length,
      included: catItems.filter(i => i.inclusion_status === "included").length,
      excluded: catItems.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length,
      clarification: catItems.filter(i => i.inclusion_status === "needs_clarification").length,
    });
    if (catEntry) {
      row.getCell("color").fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: catEntry.hex.replace("#", "") },
      };
      row.getCell("color").font = { color: { argb: "FFFFFF" } };
    }
  }

  const totalRow = wsSummary.addRow({
    category: "TOTAL",
    color: "",
    total: items.length,
    included: items.filter(i => i.inclusion_status === "included").length,
    excluded: items.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length,
    clarification: items.filter(i => i.inclusion_status === "needs_clarification").length,
  });
  totalRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GOLD } };
  });

  const wsRoom = wb.addWorksheet("By Room");
  wsRoom.columns = [
    { header: "Room / Area", key: "room", width: 30 },
    { header: "Item Count", key: "count", width: 14 },
    { header: "In Scope", key: "included", width: 14 },
    { header: "Excluded", key: "excluded", width: 14 },
    { header: "Categories", key: "categories", width: 40 },
  ];

  const roomHeader = wsRoom.getRow(1);
  roomHeader.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
  });

  const byRoom = groupScopeByRoom(items);
  for (const [room, roomItems] of Object.entries(byRoom)) {
    const cats = [...new Set(roomItems.map(i => i.category))].join(", ");
    wsRoom.addRow({
      room,
      count: roomItems.length,
      included: roomItems.filter(i => i.inclusion_status === "included").length,
      excluded: roomItems.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length,
      categories: cats,
    });
  }

  if (meta.clarifications?.length > 0) {
    const wsClr = wb.addWorksheet("Clarifications");
    wsClr.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Question", key: "question", width: 50 },
      { header: "Context", key: "context", width: 35 },
      { header: "Sheet Ref", key: "sheet_ref", width: 14 },
      { header: "Item Ref", key: "item_ref", width: 14 },
      { header: "Priority", key: "priority", width: 12 },
    ];

    const clrHeader = wsClr.getRow(1);
    clrHeader.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
      cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
    });

    for (const clr of meta.clarifications) {
      wsClr.addRow(clr);
    }
  }

  if (meta.conflicts?.length > 0) {
    const wsCon = wb.addWorksheet("Conflicts");
    wsCon.columns = [
      { header: "Type", key: "type", width: 20 },
      { header: "Description", key: "description", width: 50 },
      { header: "Severity", key: "severity", width: 12 },
      { header: "Sheet Ref", key: "sheet_ref", width: 14 },
    ];

    const conHeader = wsCon.getRow(1);
    conHeader.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
      cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
    });

    for (const con of meta.conflicts) {
      wsCon.addRow({ ...con, item_refs: undefined });
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
