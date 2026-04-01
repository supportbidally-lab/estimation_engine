export interface ProjectIdentity {
  project_name: string;
  address: string;
  building_type: string;
  architect: string;
  engineer: string;
  gc_name: string;
  project_number: string;
  owner_developer: string;
  issue_date: string;
  revision_history: string;
  building_code: string;
  occupancy_classification: string;
  total_area_sf: string;
  num_floors: number;
  num_zones: number;
  project_phase: string;
}

export interface SheetAnalysis {
  total_sheets: number;
  sheet_index: { sheet_number: string; title: string; discipline: string; revision: string; date: string }[];
  missing_sheets: string[];
  incomplete_set_warning: string;
  conflicting_revisions: string[];
  discipline_breakdown: Record<string, number>;
}

export interface ScopeOverview {
  summary: string;
  estimated_casework_lf: string;
  total_cabinet_count: string;
  total_countertop_sf: string;
  total_trim_lf: string;
  total_paneling_sf: string;
  specialty_items: string[];
  hardware_categories: string[];
}

export interface ZoneScope {
  zone_name: string;
  floor: string;
  area_type: string;
  scope_summary: string;
  item_count: number;
  complexity: string;
}

export interface ScopeComplexity {
  overall_rating: string;
  per_room_ratings: { room: string; complexity: string; reason: string }[];
  custom_fabrication_items: string[];
  standard_vs_custom_ratio: string;
  cnc_suitable_items: string[];
  handcraft_items: string[];
}

export interface DrawingCompleteness {
  missing_dimensions: string[];
  missing_details: string[];
  missing_elevations: string[];
  missing_sections: string[];
  keynotes_without_legend: string[];
  finish_schedule_status: string;
  hardware_schedule_status: string;
  specifications_status: string;
}

export interface DrawingConsistency {
  dimension_conflicts: string[];
  scale_inconsistencies: string[];
  material_conflicts: string[];
  room_name_inconsistencies: string[];
  duplicate_sheets: string[];
  overlapping_scope: string[];
}

export interface SheetClarity {
  sheet_number: string;
  readability: string;
  issues: string[];
}

export interface RiskFlag {
  category: string;
  description: string;
  severity: string;
  sheet_ref: string;
  location: string;
  recommendation: string;
}

export interface SpecReview {
  awi_grade: string;
  materials: { item: string; material: string; spec_section: string }[];
  finish_systems: { item: string; finish_type: string; details: string }[];
  substrate_requirements: string[];
  edge_banding: string[];
  hardware_specs: { item: string; manufacturer: string; model: string; notes: string }[];
  installation_requirements: string[];
  testing_inspection: string[];
}

export interface FinishAnalysis {
  finishes: { name: string; type: string; application: string }[];
  paint_count: number;
  stain_count: number;
  laminate_count: number;
  veneer_count: number;
  completeness_rating: string;
  inconsistencies: string[];
}

export interface HardwareAnalysis {
  specified_items: string[];
  missing_callouts: string[];
  proprietary_items: string[];
  long_lead_items: string[];
  special_installation: string[];
}

export interface RoomReport {
  room_name: string;
  room_number: string;
  function: string;
  scope_summary: string;
  sheets_covering: string[];
  elevation_status: string;
  detail_status: string;
  finish_specified: string;
  hardware_specified: string;
  complexity: string;
  risk_flags: string[];
  clarifications: string[];
}

export interface CoordinationItem {
  trade: string;
  description: string;
  location: string;
  sheet_ref: string;
  action_required: string;
}

export interface ShopDrawingReq {
  item: string;
  approval_needed: string;
  notes: string;
}

export interface SiteCondition {
  item: string;
  type: string;
  location: string;
}

export interface EffortEstimation {
  total_drafting_hours: string;
  complexity_breakdown: { category: string; hours: string }[];
  recommended_team_size: string;
  drawing_sequence: string[];
  critical_path_items: string[];
}

export interface ScheduleIntelligence {
  construction_sequence: string[];
  phased_areas: string[];
  rough_in_vs_finish: string;
  suggested_submission_dates: string;
  fabrication_start: string;
  installation_sequence: string[];
}

export interface ProcurementIntelligence {
  long_lead_materials: string[];
  custom_hardware: string[];
  special_order_items: string[];
  standard_stock_items: string[];
  priority_list: { item: string; priority: string; lead_time: string }[];
}

export interface ClarificationItem {
  id: string;
  question: string;
  directed_to: string;
  sheet_ref: string;
  item_ref: string;
  priority: string;
}

export interface InfoRequired {
  missing_drawings: string[];
  owner_decisions: string[];
  approvals_needed: string[];
  site_conditions: string[];
}

export interface ExecutiveSummary {
  key_stats: string;
  drawing_completeness_pct: number;
  scope_clarity_pct: number;
  risk_level: string;
  top_flags: string[];
  top_clarifications: string[];
  recommended_next_steps: string[];
}

export interface ProjectReportResult {
  project_identity: ProjectIdentity;
  sheet_analysis: SheetAnalysis;
  scope_overview: ScopeOverview;
  zone_scopes: ZoneScope[];
  scope_complexity: ScopeComplexity;
  drawing_completeness: DrawingCompleteness;
  drawing_consistency: DrawingConsistency;
  sheet_clarity: SheetClarity[];
  design_risks: RiskFlag[];
  coordination_risks: RiskFlag[];
  constructability_risks: RiskFlag[];
  commercial_risks: RiskFlag[];
  spec_review: SpecReview;
  finish_analysis: FinishAnalysis;
  hardware_analysis: HardwareAnalysis;
  room_reports: RoomReport[];
  coordination_items: CoordinationItem[];
  shop_drawing_reqs: ShopDrawingReq[];
  site_conditions: SiteCondition[];
  effort_estimation: EffortEstimation;
  schedule_intelligence: ScheduleIntelligence;
  procurement_intelligence: ProcurementIntelligence;
  clarifications: ClarificationItem[];
  info_required: InfoRequired;
  executive_summary: ExecutiveSummary;
}

export interface ProjectReportMeta {
  project_name: string;
  architect: string;
  gc_name: string;
  date_prepared: string;
  total_sheets: number;
  total_rooms: number;
  total_risks: number;
  total_clarifications: number;
  drawing_completeness_pct: number;
  scope_clarity_pct: number;
  risk_level: string;
  complexity: string;
}

export const SECTION_NAMES = [
  "Project Intelligence Summary",
  "Millwork Scope Intelligence",
  "Drawing Quality Report",
  "Risk & Flag Report",
  "Specification Review",
  "Room by Room Summary",
  "Coordination Report",
  "Timeline & Workload Intelligence",
  "Questions & Clarifications",
  "Executive Summary",
] as const;

export const RISK_SEVERITY_COLORS: Record<string, string> = {
  Critical: "#DC2626",
  High: "#EA580C",
  Medium: "#CA8A04",
  Low: "#2563EB",
  Info: "#6B7280",
};

export const SECTION_COLORS: Record<string, string> = {
  "Project Intelligence Summary": "#0D2B45",
  "Millwork Scope Intelligence": "#2563EB",
  "Drawing Quality Report": "#7C3AED",
  "Risk & Flag Report": "#DC2626",
  "Specification Review": "#16A34A",
  "Room by Room Summary": "#EA580C",
  "Coordination Report": "#0D9488",
  "Timeline & Workload Intelligence": "#CA8A04",
  "Questions & Clarifications": "#EC4899",
  "Executive Summary": "#C9A84C",
};
