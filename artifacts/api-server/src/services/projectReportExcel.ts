import ExcelJS from "exceljs";
import { RISK_SEVERITY_COLORS, SECTION_COLORS } from "./projectReportTypes";
import type { ProjectReportResult, ProjectReportMeta, RiskFlag } from "./projectReportTypes";

const NAVY = "0D2B45";
const GOLD = "C9A84C";

function sevArgb(sev: string): string {
  return (RISK_SEVERITY_COLORS[sev] || "#CA8A04").replace("#", "");
}

function hdrStyle(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: "FFFFFF" }, size: 10 };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}

export async function generateProjectReportExcel(
  report: ProjectReportResult,
  meta: ProjectReportMeta,
  projectInfo: Record<string, string>
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Bidally AI";
  wb.created = new Date();

  const wsSummary = wb.addWorksheet("Executive Summary");
  wsSummary.columns = [
    { header: "Metric", key: "metric", width: 35 },
    { header: "Value", key: "value", width: 40 },
  ];
  hdrStyle(wsSummary);

  const summaryData: [string, string][] = [
    ["Project Name", meta.project_name],
    ["Architect", meta.architect],
    ["General Contractor", meta.gc_name],
    ["Date Prepared", meta.date_prepared],
    ["", ""],
    ["SCORES", ""],
    ["Drawing Completeness", `${meta.drawing_completeness_pct}%`],
    ["Scope Clarity", `${meta.scope_clarity_pct}%`],
    ["Risk Level", meta.risk_level],
    ["Complexity", meta.complexity],
    ["", ""],
    ["COUNTS", ""],
    ["Total Sheets", String(meta.total_sheets)],
    ["Total Rooms", String(meta.total_rooms)],
    ["Total Risks", String(meta.total_risks)],
    ["Total Clarifications", String(meta.total_clarifications)],
    ["", ""],
    ["TOP FLAGS", ""],
    ...report.executive_summary.top_flags.map((f, i): [string, string] => [`Flag ${i + 1}`, f]),
    ["", ""],
    ["TOP CLARIFICATIONS", ""],
    ...report.executive_summary.top_clarifications.map((c, i): [string, string] => [`Clarification ${i + 1}`, c]),
    ["", ""],
    ["NEXT STEPS", ""],
    ...report.executive_summary.recommended_next_steps.map((s, i): [string, string] => [`Step ${i + 1}`, s]),
  ];
  for (const [metric, value] of summaryData) {
    const row = wsSummary.addRow({ metric, value });
    if (metric.match(/^(SCORES|COUNTS|TOP FLAGS|TOP CLARIFICATIONS|NEXT STEPS)$/)) {
      row.eachCell(cell => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GOLD } };
        cell.font = { bold: true, size: 10 };
      });
    }
  }

  const wsSheets = wb.addWorksheet("Sheet Index");
  wsSheets.columns = [
    { header: "Sheet #", key: "sheet_number", width: 12 },
    { header: "Title", key: "title", width: 35 },
    { header: "Discipline", key: "discipline", width: 18 },
    { header: "Revision", key: "revision", width: 10 },
    { header: "Date", key: "date", width: 14 },
  ];
  hdrStyle(wsSheets);
  for (const s of report.sheet_analysis.sheet_index) {
    wsSheets.addRow(s);
  }

  const wsRooms = wb.addWorksheet("Room Reports");
  wsRooms.columns = [
    { header: "Room", key: "room_name", width: 20 },
    { header: "Number", key: "room_number", width: 10 },
    { header: "Function", key: "function", width: 18 },
    { header: "Scope Summary", key: "scope_summary", width: 40 },
    { header: "Elevation", key: "elevation_status", width: 12 },
    { header: "Detail", key: "detail_status", width: 12 },
    { header: "Finish", key: "finish_specified", width: 10 },
    { header: "Hardware", key: "hardware_specified", width: 10 },
    { header: "Complexity", key: "complexity", width: 14 },
    { header: "Risk Flags", key: "risk_flags", width: 35 },
    { header: "Clarifications", key: "clarifications", width: 35 },
  ];
  hdrStyle(wsRooms);
  for (const r of report.room_reports) {
    const row = wsRooms.addRow({
      ...r,
      risk_flags: r.risk_flags.join("; "),
      clarifications: r.clarifications.join("; "),
    });
    row.alignment = { vertical: "top", wrapText: true };
    const compColor = r.complexity === "High Custom" ? "DC2626" : r.complexity === "Complex" ? "EA580C" : r.complexity === "Medium" ? "CA8A04" : "16A34A";
    const compCell = row.getCell("complexity");
    compCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: compColor } };
    compCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
  }

  function addRiskSheet(name: string, risks: RiskFlag[]) {
    if (risks.length === 0) return;
    const ws = wb.addWorksheet(name);
    ws.columns = [
      { header: "Category", key: "category", width: 20 },
      { header: "Severity", key: "severity", width: 12 },
      { header: "Description", key: "description", width: 45 },
      { header: "Sheet Ref", key: "sheet_ref", width: 12 },
      { header: "Location", key: "location", width: 20 },
      { header: "Recommendation", key: "recommendation", width: 40 },
    ];
    hdrStyle(ws);
    for (const r of risks) {
      const row = ws.addRow(r);
      row.alignment = { vertical: "top", wrapText: true };
      const sevCell = row.getCell("severity");
      sevCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: sevArgb(r.severity) } };
      sevCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
    }
  }

  addRiskSheet("Design Risks", report.design_risks);
  addRiskSheet("Coordination Risks", report.coordination_risks);
  addRiskSheet("Constructability Risks", report.constructability_risks);
  addRiskSheet("Commercial Risks", report.commercial_risks);

  const wsSpec = wb.addWorksheet("Specifications");
  wsSpec.columns = [
    { header: "Section", key: "section", width: 20 },
    { header: "Item", key: "item", width: 25 },
    { header: "Detail", key: "detail", width: 45 },
  ];
  hdrStyle(wsSpec);
  wsSpec.addRow({ section: "AWI Grade", item: report.spec_review.awi_grade, detail: "" });
  for (const m of report.spec_review.materials) {
    wsSpec.addRow({ section: "Material", item: m.item, detail: `${m.material} (${m.spec_section})` });
  }
  for (const f of report.spec_review.finish_systems) {
    wsSpec.addRow({ section: "Finish", item: f.item, detail: `${f.finish_type} — ${f.details}` });
  }
  for (const h of report.spec_review.hardware_specs) {
    wsSpec.addRow({ section: "Hardware", item: h.item, detail: `${h.manufacturer} ${h.model} — ${h.notes}` });
  }

  const wsClarifications = wb.addWorksheet("Clarifications");
  wsClarifications.columns = [
    { header: "ID", key: "id", width: 10 },
    { header: "Question", key: "question", width: 50 },
    { header: "Directed To", key: "directed_to", width: 16 },
    { header: "Sheet Ref", key: "sheet_ref", width: 12 },
    { header: "Item Ref", key: "item_ref", width: 14 },
    { header: "Priority", key: "priority", width: 12 },
  ];
  hdrStyle(wsClarifications);
  for (const c of report.clarifications) {
    const row = wsClarifications.addRow(c);
    row.alignment = { vertical: "top", wrapText: true };
    const priColor = c.priority === "Critical" ? "DC2626" : c.priority === "High" ? "EA580C" : c.priority === "Medium" ? "CA8A04" : "2563EB";
    const priCell = row.getCell("priority");
    priCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: priColor } };
    priCell.font = { color: { argb: "FFFFFF" }, bold: true, size: 9 };
  }

  const wsCoord = wb.addWorksheet("Coordination");
  wsCoord.columns = [
    { header: "Trade", key: "trade", width: 16 },
    { header: "Description", key: "description", width: 40 },
    { header: "Location", key: "location", width: 20 },
    { header: "Sheet Ref", key: "sheet_ref", width: 12 },
    { header: "Action Required", key: "action_required", width: 35 },
  ];
  hdrStyle(wsCoord);
  for (const c of report.coordination_items) {
    wsCoord.addRow(c).alignment = { vertical: "top", wrapText: true };
  }

  const wsTimeline = wb.addWorksheet("Timeline & Procurement");
  wsTimeline.columns = [
    { header: "Category", key: "category", width: 25 },
    { header: "Detail", key: "detail", width: 50 },
  ];
  hdrStyle(wsTimeline);
  wsTimeline.addRow({ category: "EFFORT ESTIMATION", detail: "" });
  wsTimeline.addRow({ category: "Total Drafting Hours", detail: report.effort_estimation.total_drafting_hours });
  wsTimeline.addRow({ category: "Recommended Team Size", detail: report.effort_estimation.recommended_team_size });
  for (const c of report.effort_estimation.complexity_breakdown) {
    wsTimeline.addRow({ category: `  ${c.category}`, detail: c.hours });
  }
  wsTimeline.addRow({ category: "", detail: "" });
  wsTimeline.addRow({ category: "SCHEDULE", detail: "" });
  wsTimeline.addRow({ category: "Submission Dates", detail: report.schedule_intelligence.suggested_submission_dates });
  wsTimeline.addRow({ category: "Fabrication Start", detail: report.schedule_intelligence.fabrication_start });
  wsTimeline.addRow({ category: "", detail: "" });
  wsTimeline.addRow({ category: "PROCUREMENT PRIORITY", detail: "" });
  for (const p of report.procurement_intelligence.priority_list) {
    wsTimeline.addRow({ category: `[${p.priority}] ${p.item}`, detail: `Lead: ${p.lead_time}` });
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
