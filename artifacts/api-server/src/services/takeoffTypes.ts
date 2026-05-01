import { z } from "zod";

export const TakeoffItemSchema = z.object({
  item_number: z.union([z.number(), z.string()]).optional(),
  item_name: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  scope_of_work: z.string().optional(),
  level: z.string().optional(),
  location: z.string().optional(),
  room_number: z.union([z.string(), z.number()]).optional(),
  width_inches: z.union([z.number(), z.string()]).optional(),
  height_inches: z.union([z.number(), z.string()]).optional(),
  depth_inches: z.union([z.number(), z.string()]).optional(),
  quantity: z.union([z.number(), z.string()]).optional(),
  unit: z.string().optional(),
  material: z.string().optional(),
  finish: z.string().optional(),
  hardware: z.string().optional(),
  notes: z.string().optional(),
  sheet_ref: z.string().optional(),
  drawing_scale: z.string().optional(),
  section_detail_ref: z.string().optional(),
  complexity: z.string().optional(),
  confidence: z.string().optional(),
  confidence_reason: z.string().optional(),
  fabrication_type: z.string().optional(),
  awi_grade_tag: z.string().optional(),
  revision_flag: z.union([z.boolean(), z.string()]).optional(),
}).passthrough();

export const TakeoffResponseSchema = z.object({
  items: z.array(TakeoffItemSchema).optional().default([]),
  hardware_schedule: z.array(z.any()).optional().default([]),
  material_specs: z.array(z.any()).optional().default([]),
  room_finish_schedule: z.array(z.any()).optional().default([]),
  drawing_index: z.array(z.any()).optional().default([]),
  missing_info_alerts: z.array(z.any()).optional().default([]),
  assumptions: z.array(z.any()).optional().default([]),
  title_block: z.any().optional(),
  project_name: z.string().optional(),
  drawing_type: z.string().optional(),
  scale: z.string().optional(),
  general_notes: z.string().optional(),
  executive_summary: z.string().optional(),
  general_millwork_notes: z.string().optional(),
  drawing_confidence: z.string().optional(),
  sheets_analyzed: z.union([z.number(), z.string()]).optional(),
}).passthrough();

export type TakeoffResponse = z.infer<typeof TakeoffResponseSchema>;

export function validateTakeoffResponse(raw: unknown): TakeoffResponse {
  const parsed = TakeoffResponseSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.join(".") || "(root)";
    throw new Error(`Takeoff AI response failed schema validation at "${path}": ${issue?.message || "unknown"}`);
  }
  return parsed.data;
}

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
  "Blocking / Solid Components",
  "Island",
  "Display Wall",
  "Soffit / Fascia",
  "Exterior Cladding",
  "Column / Post",
  "Partition",
  "Other",
] as const;

export type TakeoffCategory = (typeof TAKEOFF_CATEGORIES)[number];

export const VALID_UNITS = ["EA", "LF", "SF", "CF", "SET", "LS"] as const;
export type TakeoffUnit = (typeof VALID_UNITS)[number];

export type ConfidenceLevel = "High" | "Medium" | "Low";
export type FabricationType = "Custom Fabrication" | "Off-the-Shelf" | "Modified Standard" | "Unknown";

export interface TakeoffItem {
  item_number: number;
  item_name: string;
  description: string;
  category: TakeoffCategory | string;
  scope_of_work: string;
  level: string;
  location: string;
  room_number: string;
  width_inches: number;
  height_inches: number;
  depth_inches: number;
  quantity: number;
  unit: TakeoffUnit | string;
  material: string;
  finish: string;
  hardware: string;
  notes: string;
  sheet_ref: string;
  drawing_scale: string;
  section_detail_ref: string;
  complexity: "Simple" | "Medium" | "Complex";
  confidence: ConfidenceLevel;
  confidence_reason: string;
  fabrication_type: FabricationType;
  awi_grade_tag: string;
  revision_flag: boolean;
}

export interface MissingInfoAlert {
  type: string;
  description: string;
  severity: "Critical" | "Warning" | "Info";
  sheet_ref: string;
}

export interface Assumption {
  item_ref: string;
  what_was_assumed: string;
  basis: string;
}

export interface TitleBlock {
  project_name: string;
  project_code: string;
  project_address: string;
  building_area: string;
  occupancy_type: string;
  architect: string;
  architect_address: string;
  architect_phone: string;
  client_name: string;
  client_address: string;
  date: string;
  revision: string;
  sheet_numbers: string[];
  applicable_standards: string;
}

export interface HardwareScheduleItem {
  item_name: string;
  manufacturer: string;
  model_number: string;
  finish: string;
  size_spec: string;
  application: string;
  where_used: string;
  quantity: number;
  notes: string;
}

export interface MaterialSpecItem {
  material_code: string;
  material_category: string;
  manufacturer: string;
  product_name: string;
  description: string;
  specification: string;
  where_used: string;
  estimated_quantity: string;
  lead_time_notes: string;
  substitution_notes: string;
}

export interface RoomFinishItem {
  room_number: string;
  room_name: string;
  base: string;
  floor: string;
  wall_n: string;
  wall_e: string;
  wall_s: string;
  wall_w: string;
  ceiling: string;
  ceiling_height: string;
  comments: string;
}

export interface DrawingIndexItem {
  page_number: number;
  sheet_number: string;
  sheet_title: string;
  drawing_scale: string;
  category: string;
  contains_millwork: boolean;
  millwork_type: string;
}

export interface TakeoffMeta {
  project_name: string;
  drawing_type: string;
  scale: string;
  general_notes: string;
  executive_summary: string;
  general_millwork_notes: string;
  drawing_confidence: ConfidenceLevel;
  sheets_analyzed: number;
  title_block: TitleBlock;
  missing_info_alerts: MissingInfoAlert[];
  assumptions: Assumption[];
  hardware_schedule: HardwareScheduleItem[];
  material_specs: MaterialSpecItem[];
  room_finish_schedule: RoomFinishItem[];
  drawing_index: DrawingIndexItem[];
}

export interface ProjectInfo {
  client_name: string;
  project_name: string;
  awi_grade: string;
  notes: string;
  project_type: string;
  building_type: string;
  scope_inclusions: string[];
  scope_exclusions: string;
  architect_name: string;
  general_contractor: string;
  bid_date: string;
  project_address: string;
  square_footage: string;
  num_floors: string;
  drawing_scale: string;
  linked_project_id: number | null;
  user_prompt: string;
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

export function groupByRoom(items: TakeoffItem[]): Record<string, TakeoffItem[]> {
  const grouped: Record<string, TakeoffItem[]> = {};
  for (const item of items) {
    const room = item.location || "Unspecified";
    if (!grouped[room]) grouped[room] = [];
    grouped[room].push(item);
  }
  return grouped;
}

export function groupByLevelThenRoom(items: TakeoffItem[]): Map<string, Map<string, TakeoffItem[]>> {
  const levelMap = new Map<string, Map<string, TakeoffItem[]>>();
  for (const item of items) {
    const level = item.level || "Level 1";
    const room = item.location || "Unspecified";
    if (!levelMap.has(level)) levelMap.set(level, new Map());
    const roomMap = levelMap.get(level)!;
    if (!roomMap.has(room)) roomMap.set(room, []);
    roomMap.get(room)!.push(item);
  }
  return levelMap;
}

export function confidenceStats(items: TakeoffItem[]): { high: number; medium: number; low: number } {
  return items.reduce(
    (acc, i) => {
      const c = i.confidence || "Medium";
      if (c === "High") acc.high++;
      else if (c === "Medium") acc.medium++;
      else acc.low++;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );
}

export function generateCSV(items: TakeoffItem[], meta: TakeoffMeta, projectInfo: ProjectInfo): string {
  const headers = [
    "Item #", "Level", "Room / Area", "Room #", "Scope of Work", "Category",
    "Item Description", "Description", "Material/Substrate", "Finish", "Hardware",
    "Width (in)", "Height (in)", "Depth (in)", "Quantity", "Unit",
    "Drawing Ref", "Scale", "Section/Detail Ref",
    "Complexity", "Confidence", "Confidence Reason",
    "Fabrication Type", "AWI Grade", "Revision Flag",
    "Notes",
  ];

  const escape = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const rows = items.map((item, i) => [
    String(item.item_number || i + 1),
    escape(item.level || "Level 1"),
    escape(item.location),
    escape(item.room_number || ""),
    escape(item.scope_of_work || ""),
    escape(item.category),
    escape(item.item_name),
    escape(item.description || ""),
    escape(item.material),
    escape(item.finish),
    escape(item.hardware || ""),
    String(item.width_inches || ""),
    String(item.height_inches || ""),
    String(item.depth_inches || ""),
    String(item.quantity),
    item.unit,
    escape(item.sheet_ref || ""),
    escape(item.drawing_scale || ""),
    escape(item.section_detail_ref || ""),
    item.complexity,
    item.confidence || "Medium",
    escape(item.confidence_reason || ""),
    escape(item.fabrication_type || "Unknown"),
    escape(item.awi_grade_tag || ""),
    item.revision_flag ? "YES" : "",
    escape(item.notes || ""),
  ].join(","));

  const metaLines = [
    `# Project: ${projectInfo.project_name || meta.project_name || ""}`,
    `# Client: ${projectInfo.client_name || ""}`,
    `# AWI Grade: ${projectInfo.awi_grade || "Premium"}`,
    `# Generated: ${new Date().toISOString()}`,
    `# AI Confidence: ${meta.drawing_confidence}`,
    `# Total Items: ${items.length}`,
    "",
  ];

  return [...metaLines, headers.join(","), ...rows].join("\n");
}
