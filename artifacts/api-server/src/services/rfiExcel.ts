import ExcelJS from "exceljs";
import {
  SCOPE_CATEGORY_COLORS,
  type RfiItem,
  type RfiMeta,
  groupRfiByScope,
  groupRfiByDirectedTo,
  sortByPriority,
} from "./rfiTypes";

const NAVY = "0D2B45";
const GOLD = "C9A84C";

const PRIORITY_COLORS: Record<string, string> = {
  Critical: "DC2626",
  High: "EA580C",
  Medium: "CA8A04",
  Low: "2563EB",
};

const DIRECTED_COLORS: Record<string, string> = {
  Architect: "7C3AED",
  "General Contractor": "EA580C",
  Engineer: "2563EB",
  Owner: "16A34A",
  "Design Team": "EC4899",
};

export async function generateRfiExcel(
  items: RfiItem[],
  meta: RfiMeta,
  projectInfo: Record<string, string>
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Bidally AI";
  wb.created = new Date();

  const wsAll = wb.addWorksheet("RFI Log", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  wsAll.columns = [
    { header: "RFI #", key: "id", width: 10 },
    { header: "Subject", key: "subject", width: 35 },
    { header: "Scope Category", key: "scope_category", width: 22 },
    { header: "Issue Type", key: "issue_type", width: 22 },
    { header: "Priority", key: "priority", width: 12 },
    { header: "Directed To", key: "directed_to", width: 18 },
    { header: "Why Directed To", key: "why_directed_to", width: 30 },
    { header: "Description", key: "description", width: 45 },
    { header: "Suggested Question", key: "suggested_question", width: 45 },
    { header: "Impact if Unresolved", key: "impact_if_unresolved", width: 35 },
    { header: "Sheet Ref", key: "sheet_ref", width: 12 },
    { header: "Detail Ref", key: "detail_ref", width: 12 },
    { header: "Location", key: "location", width: 20 },
    { header: "Spec Section", key: "related_spec_section", width: 20 },
  ];

  const headerRow = wsAll.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
    cell.alignment = { vertical: "middle", wrapText: true };
  });

  const sorted = sortByPriority(items);
  for (const item of sorted) {
    const row = wsAll.addRow(item);
    row.alignment = { vertical: "top", wrapText: true };

    const priColor = PRIORITY_COLORS[item.priority];
    if (priColor) {
      const priCell = row.getCell("priority");
      priCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: priColor } };
      priCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
    }

    const dirColor = DIRECTED_COLORS[item.directed_to];
    if (dirColor) {
      const dirCell = row.getCell("directed_to");
      dirCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: dirColor } };
      dirCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
    }

    const scopeColor = SCOPE_CATEGORY_COLORS[item.scope_category];
    if (scopeColor) {
      const scopeCell = row.getCell("scope_category");
      scopeCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: scopeColor.replace("#", "") } };
      scopeCell.font = { color: { argb: "FFFFFF" }, size: 9 };
    }
  }

  const wsSummary = wb.addWorksheet("Summary");
  wsSummary.columns = [
    { header: "Metric", key: "metric", width: 30 },
    { header: "Count", key: "count", width: 14 },
  ];

  const sumHeader = wsSummary.getRow(1);
  sumHeader.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
  });

  wsSummary.addRow({ metric: "Total RFIs", count: meta.total_rfis });

  const totalRow = wsSummary.getRow(2);
  totalRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GOLD } };
  });

  wsSummary.addRow({ metric: "", count: "" });
  wsSummary.addRow({ metric: "PRIORITY BREAKDOWN", count: "" });
  wsSummary.addRow({ metric: "Critical", count: meta.critical_count });
  wsSummary.addRow({ metric: "High", count: meta.high_count });
  wsSummary.addRow({ metric: "Medium", count: meta.medium_count });
  wsSummary.addRow({ metric: "Low", count: meta.low_count });

  wsSummary.addRow({ metric: "", count: "" });
  wsSummary.addRow({ metric: "BY DIRECTED TO", count: "" });
  for (const [party, count] of Object.entries(meta.by_directed_to)) {
    wsSummary.addRow({ metric: party, count });
  }

  wsSummary.addRow({ metric: "", count: "" });
  wsSummary.addRow({ metric: "BY SCOPE CATEGORY", count: "" });
  for (const [scope, count] of Object.entries(meta.by_scope)) {
    wsSummary.addRow({ metric: scope, count });
  }

  const wsArch = wb.addWorksheet("To Architect");
  const wsGC = wb.addWorksheet("To General Contractor");

  for (const [ws, filterParty] of [[wsArch, "Architect"], [wsGC, "General Contractor"]] as const) {
    ws.columns = [
      { header: "RFI #", key: "id", width: 10 },
      { header: "Subject", key: "subject", width: 35 },
      { header: "Scope Category", key: "scope_category", width: 22 },
      { header: "Priority", key: "priority", width: 12 },
      { header: "Question", key: "suggested_question", width: 50 },
      { header: "Sheet Ref", key: "sheet_ref", width: 12 },
      { header: "Location", key: "location", width: 20 },
      { header: "Impact", key: "impact_if_unresolved", width: 35 },
    ];

    const hdr = ws.getRow(1);
    hdr.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
      cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
      cell.alignment = { wrapText: true };
    });

    const filtered = sortByPriority(items.filter(i => i.directed_to === filterParty));
    for (const item of filtered) {
      const row = ws.addRow(item);
      row.alignment = { vertical: "top", wrapText: true };
      const priColor = PRIORITY_COLORS[item.priority];
      if (priColor) {
        const priCell = row.getCell("priority");
        priCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: priColor } };
        priCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
      }
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
