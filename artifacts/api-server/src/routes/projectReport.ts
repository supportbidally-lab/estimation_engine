import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import type { ProjectReportResult, ProjectReportMeta } from "../services/projectReportTypes";

export const projectReportRouter = Router();

const tmpDir = path.join(os.tmpdir(), "report-uploads");
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({ dest: tmpDir, limits: { fileSize: 50 * 1024 * 1024 } });

const MAX_CONCURRENT = 3;

interface ReportJob {
  status: "pending" | "processing" | "complete" | "error";
  progress: number;
  currentStep: string;
  result: { report: ProjectReportResult; meta: ProjectReportMeta } | null;
  error: string;
  createdAt: number;
  projectInfo: Record<string, string>;
}

const jobs = new Map<string, ReportJob>();

setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (now - job.createdAt > 30 * 60 * 1000) jobs.delete(id);
  }
}, 60_000);

function makeJobId(): string {
  return `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanTmpFiles(files: Express.Multer.File[]) {
  for (const f of files) {
    try { fs.unlinkSync(f.path); } catch {}
  }
}

const REPORT_SYSTEM_PROMPT = `You are a senior millwork estimator, project intelligence analyst, and construction consultant at A2Z Millwork Design LLC (Bidally AI platform). You are performing a comprehensive project intelligence analysis of an architectural drawing set for a millwork subcontractor.

Your output will be used to generate a professional Project Intelligence Report — the kind of document that positions A2Z as a strategic partner to General Contractors, not just a drafting vendor.

=== ANALYSIS OBJECTIVES ===

Perform an exhaustive, section-by-section analysis covering all 10 sections described below. Be thorough, specific, and actionable. Reference exact sheet numbers, detail numbers, room names/numbers, and locations for every finding.

=== SECTION 1: PROJECT INTELLIGENCE SUMMARY ===

Extract all available project identity information from title blocks, cover sheets, and general notes:
- Project name, address, building type, architect, engineer, GC, owner/developer
- Issue date, revision history, building code, occupancy, total area, floors, zones, phase

Analyze the drawing set:
- Classify every sheet by discipline (Arch/Struct/MEP/ID/Civil)
- Detect missing sheets (referenced but not in set)
- Flag conflicting revision dates
- Generate a sheet index

=== SECTION 2: MILLWORK SCOPE INTELLIGENCE ===

Generate a comprehensive scope overview:
- Plain English scope summary
- Estimated casework linear footage, cabinet counts by type, countertop SF, trim LF, paneling SF
- Specialty items and hardware categories

Break down scope by zone/floor:
- Floor-by-floor millwork distribution
- Public vs back-of-house, wet vs dry areas
- Scope density assessment

Rate scope complexity:
- Overall rating (Simple/Medium/Complex/High Custom)
- Per-room complexity with reasons
- Custom fabrication items, CNC-suitable items, handcraft items
- Standard vs non-standard ratio

=== SECTION 3: DRAWING QUALITY REPORT ===

Completeness analysis — flag every instance of:
- Missing dimensions, details, elevations, sections
- Keynotes without legend, incomplete finish/hardware schedules
- Missing specifications (Division 06)

Consistency analysis:
- Dimension conflicts between plan and elevation
- Scale inconsistencies, material callout conflicts
- Room name inconsistencies, duplicate sheets, overlapping scope

Sheet clarity rating (per sheet with millwork):
- Readability rating (High/Medium/Low)
- Issues: blurry, crowded, illegible text, missing scale bar

=== SECTION 4: RISK & FLAG REPORT ===

Design risks: No spec items, insufficient custom details, wet area without moisture spec, ADA concerns, fire rating, seismic requirements

Coordination risks: MEP conflicts with millwork, cabinets over floor drains, sprinkler vs uppers, electrical outlets vs cabinets, HVAC diffusers, plumbing rough-ins, structural interference

Constructability risks: Oversized items, ceiling constraints, floor level changes, irregular walls, site access, lead time materials

Commercial risks: Scope gaps, scope creep areas, "as shown" callouts, by-others items, phased construction, "future" items

For each risk: category, description, severity (Critical/High/Medium/Low), sheet_ref, location, recommendation

=== SECTION 5: SPECIFICATION REVIEW ===

Division 06 analysis: AWI grade, materials, finishes, substrates, edge banding, hardware, installation reqs, testing

Finish schedule analysis: All finishes categorized, paint/stain/laminate/veneer breakdown, completeness rating, inconsistencies

Hardware analysis: Specified vs shown, missing callouts, proprietary items, long-lead items, special installation

=== SECTION 6: ROOM BY ROOM SUMMARY ===

For every room with millwork, provide a report card:
- Room name/number, function, scope summary
- Sheets covering room, elevation/detail availability
- Finish/hardware specification status (yes/no/partial)
- Complexity rating, risk flags, clarifications needed

=== SECTION 7: COORDINATION REPORT ===

Trade coordination: Mechanical, electrical, plumbing, low voltage, structural items affecting millwork
Shop drawing requirements: Architect approval items, engineer input, MEP coordination, mockup items
Site conditions: Field measure items, existing conditions, rough openings, substrate, ceiling heights

=== SECTION 8: TIMELINE & WORKLOAD INTELLIGENCE ===

Effort estimation: Total drafting hours, complexity breakdown, team size, drawing sequence, critical path items
Schedule: Construction sequence, phased areas, rough-in vs finish, submission dates, fabrication start, install sequence
Procurement: Long lead materials, custom hardware, special order items, standard stock, priority list with lead times

=== SECTION 9: QUESTIONS & CLARIFICATIONS ===

Auto-generated RFI list: Numbered questions directed to Architect or GC, tied to specific sheets/items, priority ranked
Information required: Missing drawings needed, owner decisions, approvals needed, site conditions to verify

=== SECTION 10: EXECUTIVE SUMMARY ===

One-page snapshot: Key stats, drawing completeness %, scope clarity %, risk level, top 5 flags, top 5 clarifications, recommended next steps

=== OUTPUT FORMAT ===

Return ONLY valid JSON matching this exact structure:
{
  "project_identity": {
    "project_name": "", "address": "", "building_type": "", "architect": "", "engineer": "",
    "gc_name": "", "project_number": "", "owner_developer": "", "issue_date": "", "revision_history": "",
    "building_code": "", "occupancy_classification": "", "total_area_sf": "", "num_floors": 0,
    "num_zones": 0, "project_phase": ""
  },
  "sheet_analysis": {
    "total_sheets": 0,
    "sheet_index": [{"sheet_number": "", "title": "", "discipline": "", "revision": "", "date": ""}],
    "missing_sheets": [], "incomplete_set_warning": "", "conflicting_revisions": [],
    "discipline_breakdown": {"Architectural": 0, "Structural": 0, "MEP": 0, "Interior Design": 0}
  },
  "scope_overview": {
    "summary": "", "estimated_casework_lf": "", "total_cabinet_count": "",
    "total_countertop_sf": "", "total_trim_lf": "", "total_paneling_sf": "",
    "specialty_items": [], "hardware_categories": []
  },
  "zone_scopes": [{"zone_name": "", "floor": "", "area_type": "", "scope_summary": "", "item_count": 0, "complexity": ""}],
  "scope_complexity": {
    "overall_rating": "Simple|Medium|Complex|High Custom",
    "per_room_ratings": [{"room": "", "complexity": "", "reason": ""}],
    "custom_fabrication_items": [], "standard_vs_custom_ratio": "",
    "cnc_suitable_items": [], "handcraft_items": []
  },
  "drawing_completeness": {
    "missing_dimensions": [], "missing_details": [], "missing_elevations": [],
    "missing_sections": [], "keynotes_without_legend": [],
    "finish_schedule_status": "", "hardware_schedule_status": "", "specifications_status": ""
  },
  "drawing_consistency": {
    "dimension_conflicts": [], "scale_inconsistencies": [], "material_conflicts": [],
    "room_name_inconsistencies": [], "duplicate_sheets": [], "overlapping_scope": []
  },
  "sheet_clarity": [{"sheet_number": "", "readability": "High|Medium|Low", "issues": []}],
  "design_risks": [{"category": "", "description": "", "severity": "Critical|High|Medium|Low", "sheet_ref": "", "location": "", "recommendation": ""}],
  "coordination_risks": [],
  "constructability_risks": [],
  "commercial_risks": [],
  "spec_review": {
    "awi_grade": "", "materials": [{"item": "", "material": "", "spec_section": ""}],
    "finish_systems": [{"item": "", "finish_type": "", "details": ""}],
    "substrate_requirements": [], "edge_banding": [],
    "hardware_specs": [{"item": "", "manufacturer": "", "model": "", "notes": ""}],
    "installation_requirements": [], "testing_inspection": []
  },
  "finish_analysis": {
    "finishes": [{"name": "", "type": "", "application": ""}],
    "paint_count": 0, "stain_count": 0, "laminate_count": 0, "veneer_count": 0,
    "completeness_rating": "", "inconsistencies": []
  },
  "hardware_analysis": {
    "specified_items": [], "missing_callouts": [], "proprietary_items": [],
    "long_lead_items": [], "special_installation": []
  },
  "room_reports": [{
    "room_name": "", "room_number": "", "function": "", "scope_summary": "",
    "sheets_covering": [], "elevation_status": "Available|Missing|Partial",
    "detail_status": "Available|Missing|Partial", "finish_specified": "Yes|No|Partial",
    "hardware_specified": "Yes|No|Partial", "complexity": "Simple|Medium|Complex|High Custom",
    "risk_flags": [], "clarifications": []
  }],
  "coordination_items": [{"trade": "", "description": "", "location": "", "sheet_ref": "", "action_required": ""}],
  "shop_drawing_reqs": [{"item": "", "approval_needed": "", "notes": ""}],
  "site_conditions": [{"item": "", "type": "", "location": ""}],
  "effort_estimation": {
    "total_drafting_hours": "", "complexity_breakdown": [{"category": "", "hours": ""}],
    "recommended_team_size": "", "drawing_sequence": [], "critical_path_items": []
  },
  "schedule_intelligence": {
    "construction_sequence": [], "phased_areas": [], "rough_in_vs_finish": "",
    "suggested_submission_dates": "", "fabrication_start": "", "installation_sequence": []
  },
  "procurement_intelligence": {
    "long_lead_materials": [], "custom_hardware": [], "special_order_items": [],
    "standard_stock_items": [], "priority_list": [{"item": "", "priority": "High|Medium|Low", "lead_time": ""}]
  },
  "clarifications": [{"id": "CLR-001", "question": "", "directed_to": "Architect|GC|Engineer|Owner", "sheet_ref": "", "item_ref": "", "priority": "Critical|High|Medium|Low"}],
  "info_required": {"missing_drawings": [], "owner_decisions": [], "approvals_needed": [], "site_conditions": []},
  "executive_summary": {
    "key_stats": "", "drawing_completeness_pct": 0, "scope_clarity_pct": 0,
    "risk_level": "Low|Medium|High|Critical",
    "top_flags": [], "top_clarifications": [], "recommended_next_steps": []
  }
}`;

function repairJSON(raw: string): any {
  let s = raw.trim().replace(/```json/g, "").replace(/```/g, "").trim();
  if (!s.startsWith("{")) {
    const idx = s.indexOf("{");
    if (idx >= 0) s = s.slice(idx);
  }
  const lastBrace = s.lastIndexOf("}");
  if (lastBrace > 0 && lastBrace < s.length - 1) s = s.slice(0, lastBrace + 1);

  let braces = 0, brackets = 0, inStr = false, esc = false;
  for (const ch of s) {
    if (esc) { esc = false; continue; }
    if (ch === "\\") { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === "{") braces++;
    if (ch === "}") braces--;
    if (ch === "[") brackets++;
    if (ch === "]") brackets--;
  }
  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }

  try { return JSON.parse(s); } catch {
    s = s.replace(/,\s*([}\]])/g, "$1");
    try { return JSON.parse(s); } catch { return {}; }
  }
}

function ensureArray(val: any): any[] {
  return Array.isArray(val) ? val : [];
}

function ensureStr(val: any, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

function parseReport(data: any): ProjectReportResult {
  const pi = data.project_identity || {};
  const sa = data.sheet_analysis || {};
  const so = data.scope_overview || {};
  const sc = data.scope_complexity || {};
  const dc = data.drawing_completeness || {};
  const dcon = data.drawing_consistency || {};
  const sr = data.spec_review || {};
  const fa = data.finish_analysis || {};
  const ha = data.hardware_analysis || {};
  const ee = data.effort_estimation || {};
  const si = data.schedule_intelligence || {};
  const pri = data.procurement_intelligence || {};
  const ir = data.info_required || {};
  const es = data.executive_summary || {};

  return {
    project_identity: {
      project_name: ensureStr(pi.project_name),
      address: ensureStr(pi.address),
      building_type: ensureStr(pi.building_type),
      architect: ensureStr(pi.architect),
      engineer: ensureStr(pi.engineer),
      gc_name: ensureStr(pi.gc_name),
      project_number: ensureStr(pi.project_number),
      owner_developer: ensureStr(pi.owner_developer),
      issue_date: ensureStr(pi.issue_date),
      revision_history: ensureStr(pi.revision_history),
      building_code: ensureStr(pi.building_code),
      occupancy_classification: ensureStr(pi.occupancy_classification),
      total_area_sf: ensureStr(pi.total_area_sf),
      num_floors: Number(pi.num_floors) || 0,
      num_zones: Number(pi.num_zones) || 0,
      project_phase: ensureStr(pi.project_phase),
    },
    sheet_analysis: {
      total_sheets: Number(sa.total_sheets) || 0,
      sheet_index: ensureArray(sa.sheet_index).map((s: any) => ({
        sheet_number: ensureStr(s.sheet_number), title: ensureStr(s.title),
        discipline: ensureStr(s.discipline), revision: ensureStr(s.revision), date: ensureStr(s.date),
      })),
      missing_sheets: ensureArray(sa.missing_sheets).map(String),
      incomplete_set_warning: ensureStr(sa.incomplete_set_warning),
      conflicting_revisions: ensureArray(sa.conflicting_revisions).map(String),
      discipline_breakdown: sa.discipline_breakdown || {},
    },
    scope_overview: {
      summary: ensureStr(so.summary),
      estimated_casework_lf: ensureStr(so.estimated_casework_lf),
      total_cabinet_count: ensureStr(so.total_cabinet_count),
      total_countertop_sf: ensureStr(so.total_countertop_sf),
      total_trim_lf: ensureStr(so.total_trim_lf),
      total_paneling_sf: ensureStr(so.total_paneling_sf),
      specialty_items: ensureArray(so.specialty_items).map(String),
      hardware_categories: ensureArray(so.hardware_categories).map(String),
    },
    zone_scopes: ensureArray(data.zone_scopes).map((z: any) => ({
      zone_name: ensureStr(z.zone_name), floor: ensureStr(z.floor),
      area_type: ensureStr(z.area_type), scope_summary: ensureStr(z.scope_summary),
      item_count: Number(z.item_count) || 0, complexity: ensureStr(z.complexity),
    })),
    scope_complexity: {
      overall_rating: ensureStr(sc.overall_rating, "Medium"),
      per_room_ratings: ensureArray(sc.per_room_ratings).map((r: any) => ({
        room: ensureStr(r.room), complexity: ensureStr(r.complexity), reason: ensureStr(r.reason),
      })),
      custom_fabrication_items: ensureArray(sc.custom_fabrication_items).map(String),
      standard_vs_custom_ratio: ensureStr(sc.standard_vs_custom_ratio),
      cnc_suitable_items: ensureArray(sc.cnc_suitable_items).map(String),
      handcraft_items: ensureArray(sc.handcraft_items).map(String),
    },
    drawing_completeness: {
      missing_dimensions: ensureArray(dc.missing_dimensions).map(String),
      missing_details: ensureArray(dc.missing_details).map(String),
      missing_elevations: ensureArray(dc.missing_elevations).map(String),
      missing_sections: ensureArray(dc.missing_sections).map(String),
      keynotes_without_legend: ensureArray(dc.keynotes_without_legend).map(String),
      finish_schedule_status: ensureStr(dc.finish_schedule_status),
      hardware_schedule_status: ensureStr(dc.hardware_schedule_status),
      specifications_status: ensureStr(dc.specifications_status),
    },
    drawing_consistency: {
      dimension_conflicts: ensureArray(dcon.dimension_conflicts).map(String),
      scale_inconsistencies: ensureArray(dcon.scale_inconsistencies).map(String),
      material_conflicts: ensureArray(dcon.material_conflicts).map(String),
      room_name_inconsistencies: ensureArray(dcon.room_name_inconsistencies).map(String),
      duplicate_sheets: ensureArray(dcon.duplicate_sheets).map(String),
      overlapping_scope: ensureArray(dcon.overlapping_scope).map(String),
    },
    sheet_clarity: ensureArray(data.sheet_clarity).map((s: any) => ({
      sheet_number: ensureStr(s.sheet_number), readability: ensureStr(s.readability, "Medium"),
      issues: ensureArray(s.issues).map(String),
    })),
    design_risks: ensureArray(data.design_risks).map((r: any) => ({
      category: ensureStr(r.category), description: ensureStr(r.description),
      severity: ensureStr(r.severity, "Medium"), sheet_ref: ensureStr(r.sheet_ref),
      location: ensureStr(r.location), recommendation: ensureStr(r.recommendation),
    })),
    coordination_risks: ensureArray(data.coordination_risks).map((r: any) => ({
      category: ensureStr(r.category), description: ensureStr(r.description),
      severity: ensureStr(r.severity, "Medium"), sheet_ref: ensureStr(r.sheet_ref),
      location: ensureStr(r.location), recommendation: ensureStr(r.recommendation),
    })),
    constructability_risks: ensureArray(data.constructability_risks).map((r: any) => ({
      category: ensureStr(r.category), description: ensureStr(r.description),
      severity: ensureStr(r.severity, "Medium"), sheet_ref: ensureStr(r.sheet_ref),
      location: ensureStr(r.location), recommendation: ensureStr(r.recommendation),
    })),
    commercial_risks: ensureArray(data.commercial_risks).map((r: any) => ({
      category: ensureStr(r.category), description: ensureStr(r.description),
      severity: ensureStr(r.severity, "Medium"), sheet_ref: ensureStr(r.sheet_ref),
      location: ensureStr(r.location), recommendation: ensureStr(r.recommendation),
    })),
    spec_review: {
      awi_grade: ensureStr(sr.awi_grade),
      materials: ensureArray(sr.materials).map((m: any) => ({
        item: ensureStr(m.item), material: ensureStr(m.material), spec_section: ensureStr(m.spec_section),
      })),
      finish_systems: ensureArray(sr.finish_systems).map((f: any) => ({
        item: ensureStr(f.item), finish_type: ensureStr(f.finish_type), details: ensureStr(f.details),
      })),
      substrate_requirements: ensureArray(sr.substrate_requirements).map(String),
      edge_banding: ensureArray(sr.edge_banding).map(String),
      hardware_specs: ensureArray(sr.hardware_specs).map((h: any) => ({
        item: ensureStr(h.item), manufacturer: ensureStr(h.manufacturer),
        model: ensureStr(h.model), notes: ensureStr(h.notes),
      })),
      installation_requirements: ensureArray(sr.installation_requirements).map(String),
      testing_inspection: ensureArray(sr.testing_inspection).map(String),
    },
    finish_analysis: {
      finishes: ensureArray(fa.finishes).map((f: any) => ({
        name: ensureStr(f.name), type: ensureStr(f.type), application: ensureStr(f.application),
      })),
      paint_count: Number(fa.paint_count) || 0,
      stain_count: Number(fa.stain_count) || 0,
      laminate_count: Number(fa.laminate_count) || 0,
      veneer_count: Number(fa.veneer_count) || 0,
      completeness_rating: ensureStr(fa.completeness_rating),
      inconsistencies: ensureArray(fa.inconsistencies).map(String),
    },
    hardware_analysis: {
      specified_items: ensureArray(ha.specified_items).map(String),
      missing_callouts: ensureArray(ha.missing_callouts).map(String),
      proprietary_items: ensureArray(ha.proprietary_items).map(String),
      long_lead_items: ensureArray(ha.long_lead_items).map(String),
      special_installation: ensureArray(ha.special_installation).map(String),
    },
    room_reports: ensureArray(data.room_reports).map((r: any) => ({
      room_name: ensureStr(r.room_name), room_number: ensureStr(r.room_number),
      function: ensureStr(r.function), scope_summary: ensureStr(r.scope_summary),
      sheets_covering: ensureArray(r.sheets_covering).map(String),
      elevation_status: ensureStr(r.elevation_status, "Missing"),
      detail_status: ensureStr(r.detail_status, "Missing"),
      finish_specified: ensureStr(r.finish_specified, "No"),
      hardware_specified: ensureStr(r.hardware_specified, "No"),
      complexity: ensureStr(r.complexity, "Medium"),
      risk_flags: ensureArray(r.risk_flags).map(String),
      clarifications: ensureArray(r.clarifications).map(String),
    })),
    coordination_items: ensureArray(data.coordination_items).map((c: any) => ({
      trade: ensureStr(c.trade), description: ensureStr(c.description),
      location: ensureStr(c.location), sheet_ref: ensureStr(c.sheet_ref),
      action_required: ensureStr(c.action_required),
    })),
    shop_drawing_reqs: ensureArray(data.shop_drawing_reqs).map((s: any) => ({
      item: ensureStr(s.item), approval_needed: ensureStr(s.approval_needed), notes: ensureStr(s.notes),
    })),
    site_conditions: ensureArray(data.site_conditions).map((s: any) => ({
      item: ensureStr(s.item), type: ensureStr(s.type), location: ensureStr(s.location),
    })),
    effort_estimation: {
      total_drafting_hours: ensureStr(ee.total_drafting_hours),
      complexity_breakdown: ensureArray(ee.complexity_breakdown).map((c: any) => ({
        category: ensureStr(c.category), hours: ensureStr(c.hours),
      })),
      recommended_team_size: ensureStr(ee.recommended_team_size),
      drawing_sequence: ensureArray(ee.drawing_sequence).map(String),
      critical_path_items: ensureArray(ee.critical_path_items).map(String),
    },
    schedule_intelligence: {
      construction_sequence: ensureArray(si.construction_sequence).map(String),
      phased_areas: ensureArray(si.phased_areas).map(String),
      rough_in_vs_finish: ensureStr(si.rough_in_vs_finish),
      suggested_submission_dates: ensureStr(si.suggested_submission_dates),
      fabrication_start: ensureStr(si.fabrication_start),
      installation_sequence: ensureArray(si.installation_sequence).map(String),
    },
    procurement_intelligence: {
      long_lead_materials: ensureArray(pri.long_lead_materials).map(String),
      custom_hardware: ensureArray(pri.custom_hardware).map(String),
      special_order_items: ensureArray(pri.special_order_items).map(String),
      standard_stock_items: ensureArray(pri.standard_stock_items).map(String),
      priority_list: ensureArray(pri.priority_list).map((p: any) => ({
        item: ensureStr(p.item), priority: ensureStr(p.priority), lead_time: ensureStr(p.lead_time),
      })),
    },
    clarifications: ensureArray(data.clarifications).map((c: any, idx: number) => ({
      id: ensureStr(c.id, `CLR-${String(idx + 1).padStart(3, "0")}`),
      question: ensureStr(c.question), directed_to: ensureStr(c.directed_to, "Architect"),
      sheet_ref: ensureStr(c.sheet_ref), item_ref: ensureStr(c.item_ref),
      priority: ensureStr(c.priority, "Medium"),
    })),
    info_required: {
      missing_drawings: ensureArray(ir.missing_drawings).map(String),
      owner_decisions: ensureArray(ir.owner_decisions).map(String),
      approvals_needed: ensureArray(ir.approvals_needed).map(String),
      site_conditions: ensureArray(ir.site_conditions).map(String),
    },
    executive_summary: {
      key_stats: ensureStr(es.key_stats),
      drawing_completeness_pct: Number(es.drawing_completeness_pct) || 0,
      scope_clarity_pct: Number(es.scope_clarity_pct) || 0,
      risk_level: ensureStr(es.risk_level, "Medium"),
      top_flags: ensureArray(es.top_flags).map(String),
      top_clarifications: ensureArray(es.top_clarifications).map(String),
      recommended_next_steps: ensureArray(es.recommended_next_steps).map(String),
    },
  };
}

function buildMeta(report: ProjectReportResult, projectInfo: Record<string, string>): ProjectReportMeta {
  const allRisks = [
    ...report.design_risks, ...report.coordination_risks,
    ...report.constructability_risks, ...report.commercial_risks,
  ];
  return {
    project_name: report.project_identity.project_name || projectInfo.project_name || "",
    architect: report.project_identity.architect || projectInfo.architect_name || "",
    gc_name: report.project_identity.gc_name || projectInfo.general_contractor || "",
    date_prepared: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    total_sheets: report.sheet_analysis.total_sheets,
    total_rooms: report.room_reports.length,
    total_risks: allRisks.length,
    total_clarifications: report.clarifications.length,
    drawing_completeness_pct: report.executive_summary.drawing_completeness_pct,
    scope_clarity_pct: report.executive_summary.scope_clarity_pct,
    risk_level: report.executive_summary.risk_level,
    complexity: report.scope_complexity.overall_rating,
  };
}

projectReportRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) return res.status(400).json({ error: "No PDF files uploaded" });

      const activeJobs = [...jobs.values()].filter(j => j.status === "pending" || j.status === "processing").length;
      if (activeJobs >= MAX_CONCURRENT) {
        cleanTmpFiles(files);
        return res.status(429).json({ error: "Too many concurrent analyses. Please try again later." });
      }

      const projectInfo: Record<string, string> = {
        project_name: req.body.project_name || "",
        client_name: req.body.client_name || "",
        awi_grade: req.body.awi_grade || "",
        project_type: req.body.project_type || "",
        building_type: req.body.building_type || "",
        architect_name: req.body.architect_name || "",
        general_contractor: req.body.general_contractor || "",
        bid_date: req.body.bid_date || "",
        project_address: req.body.project_address || "",
        square_footage: req.body.square_footage || "",
        num_floors: req.body.num_floors || "",
        drawing_scale: req.body.drawing_scale || "",
        scope_exclusions: req.body.scope_exclusions || "",
        notes: req.body.notes || "",
      };

      let scopeInclusions: string[] = [];
      try { const raw = req.body.scope_inclusions; if (raw) scopeInclusions = JSON.parse(raw); } catch {}

      const contextParts: string[] = [];
      if (projectInfo.project_name) contextParts.push(`Project: ${projectInfo.project_name}`);
      if (projectInfo.client_name) contextParts.push(`Client: ${projectInfo.client_name}`);
      if (projectInfo.project_type) contextParts.push(`Project Type: ${projectInfo.project_type}`);
      if (projectInfo.building_type) contextParts.push(`Building Type: ${projectInfo.building_type}`);
      if (projectInfo.awi_grade && projectInfo.awi_grade !== "None") contextParts.push(`AWI Grade: ${projectInfo.awi_grade}`);
      if (projectInfo.architect_name) contextParts.push(`Architect: ${projectInfo.architect_name}`);
      if (projectInfo.general_contractor) contextParts.push(`General Contractor: ${projectInfo.general_contractor}`);
      if (projectInfo.square_footage) contextParts.push(`Square Footage: ${projectInfo.square_footage}`);
      if (projectInfo.num_floors) contextParts.push(`Number of Floors: ${projectInfo.num_floors}`);
      if (scopeInclusions.length > 0) contextParts.push(`Scope Inclusions: ${scopeInclusions.join(", ")}`);
      if (projectInfo.scope_exclusions) contextParts.push(`Scope Exclusions: ${projectInfo.scope_exclusions}`);
      if (projectInfo.notes) contextParts.push(`Notes: ${projectInfo.notes}`);
      const projectContext = contextParts.join("\n");

      const jobId = makeJobId();
      jobs.set(jobId, {
        status: "pending", progress: 0, currentStep: "Queued...",
        result: null, error: "", createdAt: Date.now(), projectInfo,
      });

      res.json({ jobId });

      (async () => {
        const job = jobs.get(jobId)!;
        job.status = "processing";

        try {
          const client = new Anthropic({
            baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
            apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
          });

          const pdfBuffers: { name: string; buffer: Buffer }[] = [];
          for (const file of files) {
            pdfBuffers.push({ name: file.originalname, buffer: fs.readFileSync(file.path) });
          }

          job.progress = 10;
          job.currentStep = "Uploading drawings to AI engine...";

          const contentBlocks: any[] = [];
          for (const pdf of pdfBuffers) {
            contentBlocks.push({
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: pdf.buffer.toString("base64") },
            });
          }
          contentBlocks.push({
            type: "text",
            text: `${projectContext ? `=== PROJECT CONTEXT ===\n${projectContext}\n\n` : ""}Perform a comprehensive 10-section Project Intelligence Report analysis of all pages in the uploaded architectural PDF${pdfBuffers.length > 1 ? "s" : ""}. Analyze every sheet, room, detail, specification, and coordination aspect. Be thorough and specific — reference exact sheet numbers, detail numbers, room names, and locations. Return only valid JSON.`,
          });

          job.progress = 20;
          job.currentStep = "AI analyzing all sections...";

          const response = await client.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 16384,
            system: REPORT_SYSTEM_PROMPT,
            messages: [{ role: "user", content: contentBlocks }],
          });

          job.progress = 85;
          job.currentStep = "Parsing report data...";

          const raw = response.content.filter(b => b.type === "text").map(b => (b as any).text).join("");
          const data = repairJSON(raw);
          const report = parseReport(data);
          const meta = buildMeta(report, projectInfo);

          job.progress = 95;
          job.currentStep = "Finalizing report...";

          job.result = { report, meta };
          job.status = "complete";
          job.progress = 100;
          job.currentStep = "Complete";
        } catch (err: any) {
          job.status = "error";
          job.error = err.message || "Analysis failed";
        } finally {
          cleanTmpFiles(files);
        }
      })();
    } catch (err: any) {
      cleanTmpFiles(files);
      return res.status(500).json({ error: err.message });
    }
  }
);

projectReportRouter.get("/status/:jobId", (req: Request, res: Response) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "Job not found" });

  res.json({
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    report: job.status === "complete" ? job.result?.report : undefined,
    meta: job.status === "complete" ? job.result?.meta : undefined,
    error: job.error || undefined,
  });
});

projectReportRouter.post("/download-pdf", async (req: Request, res: Response) => {
  try {
    const { report, meta, projectInfo } = req.body;
    if (!report) return res.status(400).json({ error: "No report data" });

    const { generateProjectReportPdf } = await import("../services/projectReportPdf");
    const pdfBuffer = await generateProjectReportPdf(report, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Project_Intelligence_Report_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

projectReportRouter.post("/download-excel", async (req: Request, res: Response) => {
  try {
    const { report, meta, projectInfo } = req.body;
    if (!report) return res.status(400).json({ error: "No report data" });

    const { generateProjectReportExcel } = await import("../services/projectReportExcel");
    const buffer = await generateProjectReportExcel(report, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="Project_Intelligence_Report_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
