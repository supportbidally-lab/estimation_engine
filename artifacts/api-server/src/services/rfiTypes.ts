export const RFI_SCOPE_CATEGORIES = [
  "Base Cabinets",
  "Upper Cabinets",
  "Tall / Pantry Cabinets",
  "Vanity Cabinets",
  "Countertops",
  "Millwork Trim / Moulding",
  "Paneling / Wainscoting",
  "Reception / Custom Casework",
  "Shelving / Bookcases",
  "Doors / Frames",
  "Specialty Millwork",
  "Hardware",
  "General / Cross-Discipline",
] as const;

export type RfiScopeCategory = (typeof RFI_SCOPE_CATEGORIES)[number];

export type RfiPriority = "Critical" | "High" | "Medium" | "Low";
export type RfiDirectedTo = "Architect" | "General Contractor" | "Engineer" | "Owner" | "Design Team";
export type RfiIssueType =
  | "Missing View / Detail"
  | "Dimension Conflict"
  | "Material / Finish Unspecified"
  | "Scope Ambiguity"
  | "Coordination Gap"
  | "Code / Compliance"
  | "Hardware / Accessory"
  | "Structural / Blocking"
  | "MEP Conflict"
  | "Specification vs Drawing"
  | "Missing Information";

export interface RfiItem {
  id: string;
  scope_category: RfiScopeCategory | string;
  issue_type: RfiIssueType | string;
  subject: string;
  description: string;
  suggested_question: string;
  directed_to: RfiDirectedTo | string;
  why_directed_to: string;
  priority: RfiPriority;
  impact_if_unresolved: string;
  sheet_ref: string;
  detail_ref: string;
  location: string;
  related_spec_section: string;
}

export interface RfiMeta {
  project_name: string;
  architect: string;
  date: string;
  total_rfis: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  by_scope: Record<string, number>;
  by_directed_to: Record<string, number>;
  sheets_reviewed: string[];
}

export interface RfiResult {
  items: RfiItem[];
  meta: RfiMeta;
}

export function groupRfiByScope(items: RfiItem[]): Record<string, RfiItem[]> {
  const grouped: Record<string, RfiItem[]> = {};
  for (const item of items) {
    const key = item.scope_category || "General / Cross-Discipline";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  }
  return grouped;
}

export function groupRfiByDirectedTo(items: RfiItem[]): Record<string, RfiItem[]> {
  const grouped: Record<string, RfiItem[]> = {};
  for (const item of items) {
    const key = item.directed_to || "Architect";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  }
  return grouped;
}

export const PRIORITY_ORDER: Record<RfiPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function sortByPriority(items: RfiItem[]): RfiItem[] {
  return [...items].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3));
}

export const SCOPE_CATEGORY_COLORS: Record<string, string> = {
  "Base Cabinets": "#2563EB",
  "Upper Cabinets": "#60A5FA",
  "Tall / Pantry Cabinets": "#1E3A5F",
  "Vanity Cabinets": "#7C3AED",
  "Countertops": "#EA580C",
  "Millwork Trim / Moulding": "#CA8A04",
  "Paneling / Wainscoting": "#16A34A",
  "Reception / Custom Casework": "#DC2626",
  "Shelving / Bookcases": "#0D9488",
  "Doors / Frames": "#78350F",
  "Specialty Millwork": "#EC4899",
  "Hardware": "#6B7280",
  "General / Cross-Discipline": "#374151",
};
