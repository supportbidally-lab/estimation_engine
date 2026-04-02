import PDFDocument from "pdfkit";
import { RISK_SEVERITY_COLORS, SECTION_COLORS, SECTION_NAMES } from "./projectReportTypes";
import type { ProjectReportResult, ProjectReportMeta, RiskFlag, RoomReport } from "./projectReportTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";

function hex(h: string): [number, number, number] {
  const c = h.replace("#", "");
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

export async function generateProjectReportPdf(
  report: ProjectReportResult,
  meta: ProjectReportMeta,
  projectInfo: Record<string, string>,
  opts?: { tier?: string },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 50, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pw = 612, ph = 792, m = 50, cw = pw - 2 * m;

    drawCover(doc, pw, ph, m, cw, report, meta);

    doc.addPage();
    drawTOC(doc, m, cw);

    doc.addPage();
    drawExecutiveSummary(doc, m, cw, report, meta);

    doc.addPage();
    drawSection1(doc, m, cw, ph, report);

    doc.addPage();
    drawSection2(doc, m, cw, ph, report);

    doc.addPage();
    drawSection3(doc, m, cw, ph, report);

    doc.addPage();
    drawSection4(doc, m, cw, ph, report);

    doc.addPage();
    drawSection5(doc, m, cw, ph, report);

    doc.addPage();
    drawSection6(doc, m, cw, ph, report);

    doc.addPage();
    drawSection7(doc, m, cw, ph, report);

    doc.addPage();
    drawSection8(doc, m, cw, ph, report);

    doc.addPage();
    drawSection9(doc, m, cw, ph, report);

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      if (i > 0) {
        doc.fontSize(7).fillColor("#999999")
          .text(`Bidally AI — Project Intelligence Report — ${meta.project_name || "Project"}`, m, ph - 30, { width: cw * 0.7, align: "left" })
          .text(`Page ${i + 1} of ${range.count}`, m, ph - 30, { width: cw, align: "right" });
      }
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}

function sectionHeader(doc: PDFKit.PDFDocument, m: number, cw: number, num: number, title: string) {
  const color = SECTION_COLORS[title] || NAVY;
  doc.rect(m, doc.y, cw, 30).fill(hex(color));
  doc.fontSize(12).fillColor(WHITE).text(`SECTION ${num} — ${title.toUpperCase()}`, m + 10, doc.y - 22, { width: cw - 20 });
  doc.moveDown(0.5);
}

function subHeader(doc: PDFKit.PDFDocument, m: number, text: string) {
  doc.fontSize(11).fillColor(NAVY).text(text, m);
  doc.moveTo(m, doc.y + 2).lineTo(m + 200, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
  doc.moveDown(0.5);
}

function bulletList(doc: PDFKit.PDFDocument, m: number, cw: number, items: string[], ph: number) {
  for (const item of items) {
    if (doc.y > ph - 80) { doc.addPage(); }
    doc.fontSize(8).fillColor("#333333").text(`  •  ${item}`, m + 10, doc.y, { width: cw - 30 });
    doc.moveDown(0.2);
  }
}

function kvRow(doc: PDFKit.PDFDocument, m: number, cw: number, label: string, value: string) {
  doc.fontSize(8).fillColor("#888888").text(label, m, doc.y, { width: 160, continued: false });
  doc.moveUp();
  doc.fontSize(8).fillColor(NAVY).text(value || "—", m + 165, doc.y, { width: cw - 175 });
  doc.moveDown(0.2);
}

function drawCover(doc: PDFKit.PDFDocument, pw: number, ph: number, m: number, cw: number, report: ProjectReportResult, meta: ProjectReportMeta) {
  doc.rect(0, 0, pw, ph).fill(NAVY);
  doc.rect(m, m, cw, 6).fill(GOLD);

  doc.fontSize(12).fillColor(GOLD).text("BIDALLY AI", m, m + 30);
  doc.fontSize(10).fillColor("#AAAAAA").text("by A2Z Millwork Design LLC", m, m + 48);

  doc.fontSize(36).fillColor(WHITE).text(meta.project_name || "Project Intelligence Report", m, ph * 0.25, { width: cw });
  doc.fontSize(16).fillColor(GOLD).text("Project Intelligence Report", m, doc.y + 10, { width: cw });

  let y = ph * 0.45;
  const details: [string, string][] = [];
  if (meta.architect) details.push(["Architect", meta.architect]);
  if (meta.gc_name) details.push(["General Contractor", meta.gc_name]);
  details.push(["Total Sheets", String(meta.total_sheets)]);
  details.push(["Total Rooms", String(meta.total_rooms)]);
  details.push(["Drawing Completeness", `${meta.drawing_completeness_pct}%`]);
  details.push(["Scope Clarity", `${meta.scope_clarity_pct}%`]);
  details.push(["Risk Level", meta.risk_level]);
  details.push(["Complexity", meta.complexity]);
  details.push(["Total Risks", String(meta.total_risks)]);
  details.push(["Total Clarifications", String(meta.total_clarifications)]);
  details.push(["Date Prepared", meta.date_prepared]);

  doc.fontSize(8).fillColor("#AAAAAA");
  for (const [label, value] of details) {
    doc.text(`${label}:`, m, y, { width: 150 });
    doc.fillColor(WHITE).text(value, m + 155, y);
    doc.fillColor("#AAAAAA");
    y += 16;
  }

  doc.rect(m, ph - m - 6, cw, 6).fill(GOLD);
  doc.fontSize(8).fillColor("#666666").text("CONFIDENTIAL — Prepared by Bidally AI — bidally.ai", m, ph - m - 20, { width: cw, align: "center" });
}

function drawTOC(doc: PDFKit.PDFDocument, m: number, cw: number) {
  doc.fontSize(20).fillColor(NAVY).text("Table of Contents", m, m);
  doc.moveTo(m, m + 28).lineTo(m + cw, m + 28).strokeColor(GOLD).lineWidth(2).stroke();
  doc.moveDown(1.5);

  const items = [
    "Executive Summary",
    ...SECTION_NAMES.map((name, i) => `Section ${i + 1} — ${name}`),
  ];

  for (let i = 0; i < items.length; i++) {
    const color = i === 0 ? GOLD : (SECTION_COLORS[SECTION_NAMES[i - 1]] || NAVY);
    doc.rect(m, doc.y, 6, 14).fill(hex(color));
    doc.fontSize(10).fillColor(NAVY).text(`  ${items[i]}`, m + 12, doc.y - 12, { width: cw - 20 });
    doc.moveDown(0.3);
  }
}

function drawExecutiveSummary(doc: PDFKit.PDFDocument, m: number, cw: number, report: ProjectReportResult, meta: ProjectReportMeta) {
  doc.rect(m, m, cw, 30).fill(hex(GOLD));
  doc.fontSize(13).fillColor(NAVY).text("EXECUTIVE SUMMARY — ONE-PAGE SNAPSHOT", m + 10, m + 8, { width: cw - 20 });

  let y = m + 50;

  const riskColor = RISK_SEVERITY_COLORS[meta.risk_level] || "#CA8A04";
  doc.rect(m, y, cw / 4 - 5, 50).fill(hex("#F0F0F0"));
  doc.fontSize(18).fillColor(NAVY).text(`${meta.drawing_completeness_pct}%`, m + 10, y + 8, { width: cw / 4 - 25, align: "center" });
  doc.fontSize(7).fillColor("#888888").text("Drawing Completeness", m + 10, y + 32, { width: cw / 4 - 25, align: "center" });

  doc.rect(m + cw / 4 + 2, y, cw / 4 - 5, 50).fill(hex("#F0F0F0"));
  doc.fontSize(18).fillColor(NAVY).text(`${meta.scope_clarity_pct}%`, m + cw / 4 + 12, y + 8, { width: cw / 4 - 25, align: "center" });
  doc.fontSize(7).fillColor("#888888").text("Scope Clarity", m + cw / 4 + 12, y + 32, { width: cw / 4 - 25, align: "center" });

  doc.rect(m + cw / 2 + 4, y, cw / 4 - 5, 50).fill(hex(riskColor));
  doc.fontSize(14).fillColor(WHITE).text(meta.risk_level, m + cw / 2 + 14, y + 12, { width: cw / 4 - 25, align: "center" });
  doc.fontSize(7).text("Risk Level", m + cw / 2 + 14, y + 32, { width: cw / 4 - 25, align: "center" });

  doc.rect(m + 3 * cw / 4 + 6, y, cw / 4 - 6, 50).fill(hex("#F0F0F0"));
  doc.fontSize(14).fillColor(NAVY).text(meta.complexity, m + 3 * cw / 4 + 16, y + 12, { width: cw / 4 - 25, align: "center" });
  doc.fontSize(7).fillColor("#888888").text("Complexity", m + 3 * cw / 4 + 16, y + 32, { width: cw / 4 - 25, align: "center" });

  y += 65;
  if (report.executive_summary.key_stats) {
    doc.fontSize(9).fillColor(NAVY).text(report.executive_summary.key_stats, m, y, { width: cw });
    y = doc.y + 10;
  }

  if (report.executive_summary.top_flags.length > 0) {
    doc.fontSize(10).fillColor("#DC2626").text("Top Flags Requiring Attention", m, y);
    y = doc.y + 5;
    for (const flag of report.executive_summary.top_flags.slice(0, 5)) {
      doc.fontSize(8).fillColor("#333333").text(`  ⚠  ${flag}`, m + 10, y, { width: cw - 30 });
      y = doc.y + 3;
    }
    y += 5;
  }

  if (report.executive_summary.top_clarifications.length > 0) {
    doc.fontSize(10).fillColor("#CA8A04").text("Top Clarifications Needed", m, y);
    y = doc.y + 5;
    for (const c of report.executive_summary.top_clarifications.slice(0, 5)) {
      doc.fontSize(8).fillColor("#333333").text(`  ❓  ${c}`, m + 10, y, { width: cw - 30 });
      y = doc.y + 3;
    }
    y += 5;
  }

  if (report.executive_summary.recommended_next_steps.length > 0) {
    doc.fontSize(10).fillColor("#16A34A").text("Recommended Next Steps", m, y);
    y = doc.y + 5;
    for (const s of report.executive_summary.recommended_next_steps) {
      doc.fontSize(8).fillColor("#333333").text(`  →  ${s}`, m + 10, y, { width: cw - 30 });
      y = doc.y + 3;
    }
  }
}

function drawSection1(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 1, SECTION_NAMES[0]);
  subHeader(doc, m, "Project Identity");
  const pi = r.project_identity;
  kvRow(doc, m, cw, "Project Name", pi.project_name);
  kvRow(doc, m, cw, "Address", pi.address);
  kvRow(doc, m, cw, "Building Type", pi.building_type);
  kvRow(doc, m, cw, "Architect", pi.architect);
  kvRow(doc, m, cw, "Engineer", pi.engineer);
  kvRow(doc, m, cw, "GC", pi.gc_name);
  kvRow(doc, m, cw, "Owner/Developer", pi.owner_developer);
  kvRow(doc, m, cw, "Issue Date", pi.issue_date);
  kvRow(doc, m, cw, "Total Area (SF)", pi.total_area_sf);
  kvRow(doc, m, cw, "Floors", String(pi.num_floors));
  kvRow(doc, m, cw, "Phase", pi.project_phase);
  kvRow(doc, m, cw, "Building Code", pi.building_code);
  kvRow(doc, m, cw, "Occupancy", pi.occupancy_classification);
  doc.moveDown(0.5);

  subHeader(doc, m, "Drawing Set Analysis");
  kvRow(doc, m, cw, "Total Sheets", String(r.sheet_analysis.total_sheets));
  if (r.sheet_analysis.incomplete_set_warning) {
    doc.fontSize(8).fillColor("#DC2626").text(`⚠ ${r.sheet_analysis.incomplete_set_warning}`, m, doc.y, { width: cw });
    doc.moveDown(0.3);
  }
  if (r.sheet_analysis.missing_sheets.length > 0) {
    doc.fontSize(8).fillColor("#DC2626").text("Missing Sheets:", m, doc.y);
    bulletList(doc, m, cw, r.sheet_analysis.missing_sheets, ph);
  }
  if (Object.keys(r.sheet_analysis.discipline_breakdown).length > 0) {
    doc.moveDown(0.3);
    doc.fontSize(8).fillColor(NAVY).text("Discipline Breakdown:", m, doc.y);
    for (const [disc, count] of Object.entries(r.sheet_analysis.discipline_breakdown)) {
      kvRow(doc, m, cw, `  ${disc}`, String(count));
    }
  }

  if (r.sheet_analysis.sheet_index.length > 0 && doc.y < ph - 200) {
    doc.moveDown(0.5);
    subHeader(doc, m, "Sheet Index");
    for (const s of r.sheet_analysis.sheet_index) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(7).fillColor(NAVY).text(`${s.sheet_number}  —  ${s.title}  [${s.discipline}]  Rev: ${s.revision}`, m + 10, doc.y, { width: cw - 30 });
      doc.moveDown(0.15);
    }
  }
}

function drawSection2(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 2, SECTION_NAMES[1]);

  subHeader(doc, m, "Scope Overview");
  if (r.scope_overview.summary) {
    doc.fontSize(9).fillColor("#333333").text(r.scope_overview.summary, m, doc.y, { width: cw });
    doc.moveDown(0.5);
  }
  kvRow(doc, m, cw, "Casework Linear Footage", r.scope_overview.estimated_casework_lf);
  kvRow(doc, m, cw, "Total Cabinet Count", r.scope_overview.total_cabinet_count);
  kvRow(doc, m, cw, "Countertop Area (SF)", r.scope_overview.total_countertop_sf);
  kvRow(doc, m, cw, "Trim/Moulding (LF)", r.scope_overview.total_trim_lf);
  kvRow(doc, m, cw, "Paneling Area (SF)", r.scope_overview.total_paneling_sf);

  if (r.scope_overview.specialty_items.length > 0) {
    doc.moveDown(0.3);
    doc.fontSize(8).fillColor(NAVY).text("Specialty Items:", m);
    bulletList(doc, m, cw, r.scope_overview.specialty_items, ph);
  }

  doc.moveDown(0.5);
  subHeader(doc, m, "Scope Complexity");
  kvRow(doc, m, cw, "Overall Rating", r.scope_complexity.overall_rating);
  kvRow(doc, m, cw, "Standard vs Custom Ratio", r.scope_complexity.standard_vs_custom_ratio);

  if (r.zone_scopes.length > 0) {
    doc.moveDown(0.5);
    subHeader(doc, m, "Scope by Zone / Floor");
    for (const z of r.zone_scopes) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(8).fillColor(NAVY).text(`${z.zone_name} (${z.floor}) — ${z.area_type}`, m, doc.y, { width: cw });
      doc.fontSize(7).fillColor("#555555").text(`${z.scope_summary} | Items: ${z.item_count} | Complexity: ${z.complexity}`, m + 10, doc.y, { width: cw - 20 });
      doc.moveDown(0.3);
    }
  }
}

function drawSection3(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 3, SECTION_NAMES[2]);

  subHeader(doc, m, "Drawing Completeness");
  kvRow(doc, m, cw, "Finish Schedule", r.drawing_completeness.finish_schedule_status);
  kvRow(doc, m, cw, "Hardware Schedule", r.drawing_completeness.hardware_schedule_status);
  kvRow(doc, m, cw, "Specifications", r.drawing_completeness.specifications_status);

  const lists: [string, string[]][] = [
    ["Missing Dimensions", r.drawing_completeness.missing_dimensions],
    ["Missing Details", r.drawing_completeness.missing_details],
    ["Missing Elevations", r.drawing_completeness.missing_elevations],
    ["Missing Sections", r.drawing_completeness.missing_sections],
  ];
  for (const [label, items] of lists) {
    if (items.length > 0) {
      doc.moveDown(0.3);
      doc.fontSize(8).fillColor("#DC2626").text(`${label}:`, m);
      bulletList(doc, m, cw, items, ph);
    }
  }

  doc.moveDown(0.5);
  subHeader(doc, m, "Drawing Consistency");
  const consistencyLists: [string, string[]][] = [
    ["Dimension Conflicts", r.drawing_consistency.dimension_conflicts],
    ["Scale Inconsistencies", r.drawing_consistency.scale_inconsistencies],
    ["Material Conflicts", r.drawing_consistency.material_conflicts],
    ["Overlapping Scope", r.drawing_consistency.overlapping_scope],
  ];
  for (const [label, items] of consistencyLists) {
    if (items.length > 0) {
      doc.fontSize(8).fillColor("#EA580C").text(`${label}:`, m);
      bulletList(doc, m, cw, items, ph);
    }
  }
}

function drawRiskTable(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, title: string, risks: RiskFlag[]) {
  if (risks.length === 0) return;
  doc.moveDown(0.5);
  subHeader(doc, m, title);
  for (const risk of risks) {
    if (doc.y > ph - 80) { doc.addPage(); }
    const sevColor = RISK_SEVERITY_COLORS[risk.severity] || "#CA8A04";
    doc.rect(m, doc.y, 4, 0).fill(hex(sevColor));
    const startY = doc.y;
    doc.fontSize(8).fillColor(NAVY).text(`[${risk.severity}] ${risk.description}`, m + 12, doc.y, { width: cw - 30 });
    doc.fontSize(7).fillColor("#888888").text(`Sheet: ${risk.sheet_ref || "—"} | Location: ${risk.location || "—"}`, m + 12, doc.y, { width: cw - 30 });
    if (risk.recommendation) {
      doc.fontSize(7).fillColor("#16A34A").text(`→ ${risk.recommendation}`, m + 12, doc.y, { width: cw - 30 });
    }
    const h = doc.y - startY;
    doc.rect(m, startY, 4, h + 2).fill(hex(sevColor));
    doc.moveDown(0.3);
  }
}

function drawSection4(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 4, SECTION_NAMES[3]);
  drawRiskTable(doc, m, cw, ph, "Design Risks", r.design_risks);
  drawRiskTable(doc, m, cw, ph, "Coordination Risks", r.coordination_risks);
  drawRiskTable(doc, m, cw, ph, "Constructability Risks", r.constructability_risks);
  drawRiskTable(doc, m, cw, ph, "Commercial Risks", r.commercial_risks);
}

function drawSection5(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 5, SECTION_NAMES[4]);

  subHeader(doc, m, "Division 06 Analysis");
  kvRow(doc, m, cw, "AWI Grade", r.spec_review.awi_grade);

  if (r.spec_review.materials.length > 0) {
    doc.fontSize(8).fillColor(NAVY).text("Materials:", m);
    for (const mat of r.spec_review.materials) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(7).fillColor("#333333").text(`  ${mat.item}: ${mat.material} (${mat.spec_section})`, m + 10, doc.y, { width: cw - 30 });
    }
    doc.moveDown(0.3);
  }

  doc.moveDown(0.3);
  subHeader(doc, m, "Finish Analysis");
  kvRow(doc, m, cw, "Paint Finishes", String(r.finish_analysis.paint_count));
  kvRow(doc, m, cw, "Stain Finishes", String(r.finish_analysis.stain_count));
  kvRow(doc, m, cw, "Laminate", String(r.finish_analysis.laminate_count));
  kvRow(doc, m, cw, "Veneer", String(r.finish_analysis.veneer_count));
  kvRow(doc, m, cw, "Completeness", r.finish_analysis.completeness_rating);
  if (r.finish_analysis.inconsistencies.length > 0) {
    bulletList(doc, m, cw, r.finish_analysis.inconsistencies, ph);
  }

  doc.moveDown(0.3);
  subHeader(doc, m, "Hardware Analysis");
  if (r.hardware_analysis.long_lead_items.length > 0) {
    doc.fontSize(8).fillColor("#EA580C").text("Long Lead Items:", m);
    bulletList(doc, m, cw, r.hardware_analysis.long_lead_items, ph);
  }
  if (r.hardware_analysis.missing_callouts.length > 0) {
    doc.fontSize(8).fillColor("#DC2626").text("Missing Callouts:", m);
    bulletList(doc, m, cw, r.hardware_analysis.missing_callouts, ph);
  }
}

function drawSection6(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 6, SECTION_NAMES[5]);

  for (const room of r.room_reports) {
    if (doc.y > ph - 120) { doc.addPage(); }

    doc.rect(m, doc.y, cw, 18).fill(hex("#F0F0F0"));
    doc.fontSize(9).fillColor(NAVY).text(`${room.room_name} ${room.room_number ? `(${room.room_number})` : ""} — ${room.function}`, m + 8, doc.y - 14, { width: cw - 16 });

    const compColor = room.complexity === "High Custom" ? "#DC2626" : room.complexity === "Complex" ? "#EA580C" : room.complexity === "Medium" ? "#CA8A04" : "#16A34A";
    doc.fontSize(7).fillColor(hex(compColor)).text(`Complexity: ${room.complexity}`, m + cw - 120, doc.y - 10, { width: 110, align: "right" });

    doc.moveDown(0.3);
    doc.fontSize(7).fillColor("#555555").text(room.scope_summary, m + 8, doc.y, { width: cw - 16 });
    doc.moveDown(0.2);

    const badges: string[] = [];
    badges.push(`Elev: ${room.elevation_status}`);
    badges.push(`Detail: ${room.detail_status}`);
    badges.push(`Finish: ${room.finish_specified}`);
    badges.push(`Hardware: ${room.hardware_specified}`);
    doc.fontSize(6).fillColor("#888888").text(badges.join("  |  "), m + 8, doc.y, { width: cw - 16 });

    if (room.risk_flags.length > 0) {
      doc.fontSize(7).fillColor("#DC2626").text(`Risks: ${room.risk_flags.join("; ")}`, m + 8, doc.y + 3, { width: cw - 16 });
    }
    if (room.clarifications.length > 0) {
      doc.fontSize(7).fillColor("#CA8A04").text(`Clarifications: ${room.clarifications.join("; ")}`, m + 8, doc.y + 2, { width: cw - 16 });
    }
    doc.moveDown(0.5);
  }
}

function drawSection7(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 7, SECTION_NAMES[6]);

  if (r.coordination_items.length > 0) {
    subHeader(doc, m, "Trade Coordination");
    for (const c of r.coordination_items) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(8).fillColor(NAVY).text(`[${c.trade}] ${c.description}`, m, doc.y, { width: cw });
      doc.fontSize(7).fillColor("#888888").text(`Location: ${c.location} | Sheet: ${c.sheet_ref} | Action: ${c.action_required}`, m + 10, doc.y, { width: cw - 20 });
      doc.moveDown(0.3);
    }
  }

  if (r.shop_drawing_reqs.length > 0) {
    doc.moveDown(0.3);
    subHeader(doc, m, "Shop Drawing Requirements");
    for (const s of r.shop_drawing_reqs) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(8).fillColor(NAVY).text(`${s.item} — ${s.approval_needed}`, m, doc.y, { width: cw });
      if (s.notes) doc.fontSize(7).fillColor("#888888").text(s.notes, m + 10, doc.y, { width: cw - 20 });
      doc.moveDown(0.2);
    }
  }

  if (r.site_conditions.length > 0) {
    doc.moveDown(0.3);
    subHeader(doc, m, "Site Conditions to Verify");
    for (const s of r.site_conditions) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(8).fillColor(NAVY).text(`${s.item} (${s.type}) — ${s.location}`, m, doc.y, { width: cw });
      doc.moveDown(0.2);
    }
  }
}

function drawSection8(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 8, SECTION_NAMES[7]);

  subHeader(doc, m, "Effort Estimation");
  kvRow(doc, m, cw, "Total Drafting Hours", r.effort_estimation.total_drafting_hours);
  kvRow(doc, m, cw, "Recommended Team Size", r.effort_estimation.recommended_team_size);

  if (r.effort_estimation.complexity_breakdown.length > 0) {
    doc.fontSize(8).fillColor(NAVY).text("Hours Breakdown:", m);
    for (const c of r.effort_estimation.complexity_breakdown) {
      kvRow(doc, m, cw, `  ${c.category}`, c.hours);
    }
  }

  if (r.effort_estimation.critical_path_items.length > 0) {
    doc.moveDown(0.3);
    doc.fontSize(8).fillColor("#DC2626").text("Critical Path Items:", m);
    bulletList(doc, m, cw, r.effort_estimation.critical_path_items, ph);
  }

  doc.moveDown(0.5);
  subHeader(doc, m, "Schedule Intelligence");
  kvRow(doc, m, cw, "Suggested Submission", r.schedule_intelligence.suggested_submission_dates);
  kvRow(doc, m, cw, "Fabrication Start", r.schedule_intelligence.fabrication_start);
  kvRow(doc, m, cw, "Rough-in vs Finish", r.schedule_intelligence.rough_in_vs_finish);

  if (r.schedule_intelligence.installation_sequence.length > 0) {
    doc.fontSize(8).fillColor(NAVY).text("Installation Sequence:", m);
    bulletList(doc, m, cw, r.schedule_intelligence.installation_sequence, ph);
  }

  doc.moveDown(0.5);
  subHeader(doc, m, "Procurement Intelligence");
  if (r.procurement_intelligence.long_lead_materials.length > 0) {
    doc.fontSize(8).fillColor("#EA580C").text("Long Lead Materials:", m);
    bulletList(doc, m, cw, r.procurement_intelligence.long_lead_materials, ph);
  }
  if (r.procurement_intelligence.priority_list.length > 0) {
    doc.moveDown(0.3);
    doc.fontSize(8).fillColor(NAVY).text("Procurement Priority:", m);
    for (const p of r.procurement_intelligence.priority_list) {
      if (doc.y > ph - 60) { doc.addPage(); }
      doc.fontSize(7).fillColor("#333333").text(`  [${p.priority}] ${p.item} — Lead: ${p.lead_time}`, m + 10, doc.y, { width: cw - 30 });
      doc.moveDown(0.15);
    }
  }
}

function drawSection9(doc: PDFKit.PDFDocument, m: number, cw: number, ph: number, r: ProjectReportResult) {
  sectionHeader(doc, m, cw, 9, SECTION_NAMES[8]);

  if (r.clarifications.length > 0) {
    subHeader(doc, m, "RFI-Ready Clarification List");
    for (const c of r.clarifications) {
      if (doc.y > ph - 80) { doc.addPage(); }
      const priColor = c.priority === "Critical" ? "#DC2626" : c.priority === "High" ? "#EA580C" : c.priority === "Medium" ? "#CA8A04" : "#2563EB";
      doc.rect(m, doc.y, 4, 0).fill(hex(priColor));
      const startY = doc.y;
      doc.fontSize(8).fillColor(NAVY).text(`${c.id} — [${c.directed_to}] ${c.question}`, m + 12, doc.y, { width: cw - 30 });
      doc.fontSize(7).fillColor("#888888").text(`Sheet: ${c.sheet_ref || "—"} | Item: ${c.item_ref || "—"} | Priority: ${c.priority}`, m + 12, doc.y, { width: cw - 30 });
      const h = doc.y - startY;
      doc.rect(m, startY, 4, h + 2).fill(hex(priColor));
      doc.moveDown(0.3);
    }
  }

  doc.moveDown(0.5);
  subHeader(doc, m, "Information Required Before Proceeding");
  const reqLists: [string, string[]][] = [
    ["Missing Drawings Needed", r.info_required.missing_drawings],
    ["Owner Decisions Required", r.info_required.owner_decisions],
    ["Approvals Needed", r.info_required.approvals_needed],
    ["Site Conditions to Verify", r.info_required.site_conditions],
  ];
  for (const [label, items] of reqLists) {
    if (items.length > 0) {
      doc.fontSize(8).fillColor(NAVY).text(`${label}:`, m);
      bulletList(doc, m, cw, items, ph);
      doc.moveDown(0.2);
    }
  }
}
