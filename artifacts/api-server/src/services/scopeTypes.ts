export const SCOPE_CATEGORIES = [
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
] as const;

export type ScopeCategory = (typeof SCOPE_CATEGORIES)[number];

export const CATEGORY_COLORS: Record<ScopeCategory, { hex: string; label: string }> = {
  "Base Cabinets":              { hex: "#2563EB", label: "Blue" },
  "Upper Cabinets":             { hex: "#60A5FA", label: "Light Blue" },
  "Tall / Pantry Cabinets":     { hex: "#1E3A5F", label: "Navy" },
  "Vanity Cabinets":            { hex: "#7C3AED", label: "Purple" },
  "Countertops":                { hex: "#EA580C", label: "Orange" },
  "Millwork Trim / Moulding":   { hex: "#CA8A04", label: "Yellow" },
  "Paneling / Wainscoting":     { hex: "#16A34A", label: "Green" },
  "Reception / Custom Casework":{ hex: "#DC2626", label: "Red" },
  "Shelving / Bookcases":       { hex: "#0D9488", label: "Teal" },
  "Doors / Frames":             { hex: "#78350F", label: "Brown" },
  "Specialty Millwork":          { hex: "#EC4899", label: "Pink" },
  "Hardware":                    { hex: "#6B7280", label: "Gray" },
};

export type InclusionStatus = "included" | "excluded" | "by_others" | "needs_clarification";

export interface ScopeItem {
  id: string;
  item_name: string;
  category: ScopeCategory | string;
  location_room: string;
  location_level: string;
  description: string;
  material: string;
  finish: string;
  awi_grade: string;
  quantity: number;
  unit: string;
  sheet_ref_plan: string;
  sheet_ref_elevation: string;
  inclusion_status: InclusionStatus;
  notes: string;
  special_conditions: string;
}

export interface ScopeConflict {
  type: string;
  description: string;
  severity: "Critical" | "Warning" | "Info";
  sheet_ref: string;
  item_refs: string[];
}

export interface ClarificationItem {
  id: string;
  question: string;
  context: string;
  sheet_ref: string;
  item_ref: string;
  priority: "High" | "Medium" | "Low";
}

export interface SheetInfo {
  sheet_number: string;
  sheet_title: string;
  has_millwork: boolean;
  drawing_type: string;
}

export interface ScopeMeta {
  project_name: string;
  architect: string;
  date: string;
  revision: string;
  total_items: number;
  included_count: number;
  excluded_count: number;
  clarification_count: number;
  sheets: SheetInfo[];
  conflicts: ScopeConflict[];
  clarifications: ClarificationItem[];
}

export interface ScopeResult {
  items: ScopeItem[];
  meta: ScopeMeta;
}

export function groupScopeByRoom(items: ScopeItem[]): Record<string, ScopeItem[]> {
  const grouped: Record<string, ScopeItem[]> = {};
  for (const item of items) {
    const key = `${item.location_level} — ${item.location_room}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  }
  return grouped;
}

export function groupScopeByCategory(items: ScopeItem[]): Record<string, ScopeItem[]> {
  const grouped: Record<string, ScopeItem[]> = {};
  for (const item of items) {
    const cat = item.category || "Other";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }
  return grouped;
}

export function countByStatus(items: ScopeItem[]) {
  return items.reduce(
    (acc, i) => {
      acc[i.inclusion_status] = (acc[i.inclusion_status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );
}
