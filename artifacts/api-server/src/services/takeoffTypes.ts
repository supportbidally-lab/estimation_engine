export const TAKEOFF_CATEGORIES = [
  "Base Cabinets",
  "Upper Cabinets",
  "Tall Cabinets / Pantry",
  "Vanity Cabinets",
  "Shelving / Bookcases",
  "Reception / Casework",
  "Millwork Trim / Moulding",
  "Doors / Frames",
  "Countertops",
  "Paneling / Wainscoting",
  "Window Stools / Sills",
  "Specialty Millwork",
  "Hardware",
  "Other",
] as const;

export type TakeoffCategory = (typeof TAKEOFF_CATEGORIES)[number];

export interface TakeoffItem {
  item_name: string;
  category: TakeoffCategory | string;
  location: string;
  width_inches: number;
  height_inches: number;
  depth_inches: number;
  quantity: number;
  unit: "EA" | "LF" | "SF" | "SET";
  material: string;
  finish: string;
  notes: string;
  sheet_ref: string;
  complexity: "Simple" | "Medium" | "Complex";
}

export interface TakeoffMeta {
  project_name: string;
  drawing_type: string;
  scale: string;
  general_notes: string;
  drawing_confidence: "High" | "Medium" | "Low";
}

export interface ProjectInfo {
  client_name: string;
  project_name: string;
  awi_grade: string;
  notes: string;
}

export function groupByCategory(
  items: TakeoffItem[]
): Record<string, TakeoffItem[]> {
  const grouped: Record<string, TakeoffItem[]> = {};
  for (const item of items) {
    const cat = item.category || "Other";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }
  return grouped;
}

export function dimStr(item: TakeoffItem): string {
  const parts: string[] = [];
  if (item.width_inches) parts.push(`W${item.width_inches}"`);
  if (item.height_inches) parts.push(`H${item.height_inches}"`);
  if (item.depth_inches) parts.push(`D${item.depth_inches}"`);
  return parts.join(" × ") || "—";
}

export function totalQty(items: TakeoffItem[]): number {
  return items.reduce((sum, i) => sum + (i.quantity || 1), 0);
}
