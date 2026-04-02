export interface BidProjectInfo {
  project_name: string;
  project_address: string;
  project_type: string;
  building_type: string;
  gc_name: string;
  gc_contact: string;
  architect_name: string;
  architect_contact: string;
  bid_date: string;
  bid_number: string;
  bid_validity_days: number;
  bond_required: boolean;
  bond_rate: number;
  prevailing_wage: boolean;
  prevailing_wage_multiplier: number;
  union_labor: boolean;
  union_labor_multiplier: number;
  union_benefits_pct: number;
  project_location_city: string;
  project_location_state: string;
  construction_start_date: string;
  installation_date: string;
  liquidated_damages: boolean;
  liquidated_damages_per_day: number;
  liquidated_damages_days: number;
  dbe_mbe_wbe: string;
  client_name: string;
  client_email: string;
}

export interface BidSettings {
  awi_grade: "Economy" | "Premium" | "Custom";
  primary_material: string;
  primary_finish: string;
  hardware_tier: "Builder Grade" | "Mid-Grade" | "Premium" | "Specified";

  labor_rate_shop: number;
  labor_rate_field: number;
  labor_rate_finish: number;
  labor_burden_pct: number;
  overtime_multiplier: number;

  overhead_pct: number;
  profit_pct: number;
  escalation_pct: number;
  waste_factor_pct: number;
  contingency_pct: number;
  delivery_pct: number;
  insurance_pct: number;

  sales_tax_pct: number;
  small_tools_pct: number;
  supervision_pct: number;
  permit_fees_pct: number;
  design_fee_pct: number;
  fuel_surcharge_pct: number;
}

export const DEFAULT_BID_SETTINGS: BidSettings = {
  awi_grade: "Premium",
  primary_material: "Maple Plywood",
  primary_finish: "Paint",
  hardware_tier: "Mid-Grade",

  labor_rate_shop: 48,
  labor_rate_field: 55,
  labor_rate_finish: 42,
  labor_burden_pct: 32,
  overtime_multiplier: 1.5,

  overhead_pct: 15,
  profit_pct: 10,
  escalation_pct: 0,
  waste_factor_pct: 10,
  contingency_pct: 5,
  delivery_pct: 3,
  insurance_pct: 4,

  sales_tax_pct: 0,
  small_tools_pct: 2,
  supervision_pct: 5,
  permit_fees_pct: 0,
  design_fee_pct: 0,
  fuel_surcharge_pct: 0,
};

export type ScopeCategory =
  | "Standing & Running Trim"
  | "Paneling & Wall Treatment"
  | "Doors & Frames"
  | "Specialty Architectural"
  | "Base Cabinets"
  | "Upper Cabinets"
  | "Tall Cabinets"
  | "Vanity Cabinets"
  | "Reception & Custom Casework"
  | "Shelving & Storage"
  | "Countertops & Surfaces"
  | "Plumbing Fixtures"
  | "Cabinet Hardware"
  | "Specialty Hardware"
  | "Door Hardware"
  | "General";

export const SCOPE_CATEGORY_GROUP: Record<ScopeCategory, string> = {
  "Standing & Running Trim": "Architectural Millwork",
  "Paneling & Wall Treatment": "Architectural Millwork",
  "Doors & Frames": "Architectural Millwork",
  "Specialty Architectural": "Architectural Millwork",
  "Base Cabinets": "Casework & Cabinetry",
  "Upper Cabinets": "Casework & Cabinetry",
  "Tall Cabinets": "Casework & Cabinetry",
  "Vanity Cabinets": "Casework & Cabinetry",
  "Reception & Custom Casework": "Casework & Cabinetry",
  "Shelving & Storage": "Casework & Cabinetry",
  "Countertops & Surfaces": "Casework & Cabinetry",
  "Plumbing Fixtures": "Plumbing Fixtures",
  "Cabinet Hardware": "Hardware",
  "Specialty Hardware": "Hardware",
  "Door Hardware": "Hardware",
  "General": "General",
};

export const SCOPE_CATEGORY_COLORS: Record<string, string> = {
  "Architectural Millwork": "#0D2B45",
  "Casework & Cabinetry": "#2563EB",
  "Plumbing Fixtures": "#0D9488",
  "Hardware": "#7C3AED",
  "General": "#6B7280",
};

export type ItemUnit = "EA" | "LF" | "SF" | "BF" | "SET";

export type ComplexityLevel = "Standard" | "Moderate" | "High" | "Custom" | "Curved" | "Carved";

export const COMPLEXITY_MULTIPLIERS: Record<ComplexityLevel, number> = {
  Standard: 1.0,
  Moderate: 1.25,
  High: 1.5,
  Custom: 2.0,
  Curved: 2.5,
  Carved: 3.0,
};

export interface BidLineItem {
  id: string;
  item_name: string;
  item_type: string;
  category: ScopeCategory;
  location_room: string;
  location_floor: string;
  description: string;
  quantity: number;
  unit: ItemUnit;
  complexity: ComplexityLevel;
  material_spec: string;
  finish_spec: string;
  hardware_notes: string;
  sheet_ref: string;
  inclusion_status: "included" | "excluded" | "by_others" | "allowance" | "alternate";
  alternate_group: string;
  notes: string;
  dimensions: string;

  material_unit_cost: number;
  material_waste_qty: number;
  material_extended: number;

  shop_hours_per_unit: number;
  shop_hours_total: number;
  finish_hours_per_unit: number;
  finish_hours_total: number;
  install_hours_per_unit: number;
  install_hours_total: number;

  hardware_items: HardwareItem[];
  hardware_cost: number;

  subcontract_cost: number;
  subcontract_desc: string;

  line_total_material: number;
  line_total_labor: number;
  line_total_hardware: number;
  line_total_subcontract: number;
  line_total: number;
}

export interface HardwareItem {
  name: string;
  manufacturer: string;
  model: string;
  finish: string;
  quantity: number;
  unit_cost: number;
  extended_cost: number;
  lead_time: string;
  notes: string;
}

export interface CostBuildup {
  direct_material: number;
  direct_hardware: number;
  direct_subcontract: number;
  direct_shop_labor: number;
  direct_finish_labor: number;
  direct_field_labor: number;
  direct_delivery: number;
  total_direct: number;

  indirect_overhead: number;
  indirect_insurance: number;
  indirect_bond: number;
  indirect_prevailing_wage: number;
  indirect_union_labor: number;
  indirect_union_benefits: number;
  indirect_liquidated_damages: number;
  indirect_labor_burden: number;
  indirect_sales_tax: number;
  indirect_small_tools: number;
  indirect_supervision: number;
  indirect_permit_fees: number;
  indirect_design_fee: number;
  indirect_fuel_surcharge: number;
  total_indirect: number;

  subtotal_before_markup: number;
  markup_profit: number;
  markup_escalation: number;
  markup_contingency: number;
  total_markup: number;

  base_bid: number;
  alternates_total: number;
  allowances_total: number;
  grand_total: number;
}

export interface BidAlternate {
  id: string;
  type: "add" | "deduct";
  description: string;
  amount: number;
  items: string[];
}

export interface BidAllowance {
  id: string;
  description: string;
  amount: number;
  notes: string;
}

export interface BidExclusion {
  id: string;
  description: string;
  reason: string;
}

export interface BidClarification {
  id: string;
  description: string;
  assumption: string;
  sheet_ref: string;
}

export interface BidScopeSummary {
  total_items: number;
  included_items: number;
  excluded_items: number;
  allowance_items: number;
  alternate_items: number;
  by_others_items: number;
  total_shop_hours: number;
  total_finish_hours: number;
  total_install_hours: number;
  total_hardware_items: number;
  categories_summary: { category: string; group: string; count: number; total: number }[];
  rooms_summary: { room: string; floor: string; count: number; total: number }[];
}

export interface BidResult {
  line_items: BidLineItem[];
  hardware_schedule: HardwareItem[];
  cost_buildup: CostBuildup;
  scope_summary: BidScopeSummary;
  alternates: BidAlternate[];
  allowances: BidAllowance[];
  exclusions: BidExclusion[];
  clarifications: BidClarification[];
  risk_score: string;
  risk_factors: string[];
  drawing_refs: string[];
  spec_sections: string[];
}

export interface BidMeta {
  project_name: string;
  gc_name: string;
  architect_name: string;
  bid_date: string;
  bid_number: string;
  bid_amount: string;
  total_line_items: number;
  total_rooms: number;
  total_shop_hours: number;
  total_install_hours: number;
  awi_grade: string;
  risk_score: string;
  date_prepared: string;
}

export interface AIExtractedScope {
  items: AIExtractedItem[];
  hardware: AIExtractedHardware[];
  exclusions: { description: string; reason: string }[];
  clarifications: { description: string; assumption: string; sheet_ref: string }[];
  alternates: { description: string; type: "add" | "deduct"; items: string[] }[];
  allowances: { description: string; notes: string }[];
  drawing_refs: string[];
  spec_sections: string[];
  risk_factors: string[];
  risk_score: string;
}

export interface AIExtractedItem {
  id: string;
  item_name: string;
  item_type: string;
  category: string;
  location_room: string;
  location_floor: string;
  description: string;
  quantity: number;
  unit: string;
  complexity: string;
  material_spec: string;
  finish_spec: string;
  hardware_notes: string;
  sheet_ref: string;
  inclusion_status: string;
  alternate_group: string;
  notes: string;
  dimensions: string;
  material_unit_cost_estimate: number;
  shop_hours_per_unit: number;
  finish_hours_per_unit: number;
  install_hours_per_unit: number;
  subcontract_cost: number;
  subcontract_desc: string;
}

export interface AIExtractedHardware {
  name: string;
  manufacturer: string;
  model: string;
  finish: string;
  quantity: number;
  unit_cost_estimate: number;
  lead_time: string;
  associated_item: string;
  notes: string;
}
