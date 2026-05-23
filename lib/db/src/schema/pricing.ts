import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const cabinetLibraryTable = pgTable(
  "cabinet_library",
  {
    productId: varchar("product_id").primaryKey(),
    description: text("description").notNull(),
    category: varchar("category").notNull(),
    subCategory: varchar("sub_category"),
    cabinetClass: varchar("cabinet_class").notNull(),
    doorStyle: varchar("door_style").notNull(),
    construction: varchar("construction"),
    overlay: varchar("overlay"),
    materialClass: varchar("material_class").notNull(),
    styleEra: varchar("style_era"),
    doors: integer("doors").notNull().default(0),
    drawers: integer("drawers").notNull().default(0),
    drawerType: varchar("drawer_type"),
    widthMm: integer("width_mm").notNull().default(0),
    heightMm: integer("height_mm").notNull().default(0),
    depthMm: integer("depth_mm").notNull().default(0),
    sheetAreaSqm: numeric("sheet_area_sqm", { precision: 10, scale: 4 }).notNull().default("0"),
    edgeLengthM: numeric("edge_length_m", { precision: 10, scale: 4 }).notNull().default("0"),
    pulls: integer("pulls").notNull().default(0),
    shelfPins: integer("shelf_pins").notNull().default(0),
    prodHrs: numeric("prod_hrs", { precision: 8, scale: 3 }).notNull().default("0"),
    installHrs: numeric("install_hrs", { precision: 8, scale: 3 }).notNull().default("0"),
    awiGrade: varchar("awi_grade").notNull().default("Custom"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("idx_cab_category").on(t.category),
    index("idx_cab_subcategory").on(t.subCategory),
    index("idx_cab_class").on(t.cabinetClass),
    index("idx_cab_door_style").on(t.doorStyle),
    index("idx_cab_material").on(t.materialClass),
    index("idx_cab_awi").on(t.awiGrade),
  ],
);

export const materialRatesTable = pgTable("material_rates", {
  materialClass: varchar("material_class").primaryKey(),
  boxPricePerSheet: numeric("box_price_per_sheet", { precision: 10, scale: 2 }).notNull(),
  doorPricePerSheet: numeric("door_price_per_sheet", { precision: 10, scale: 2 }).notNull(),
  edgePricePerFt: numeric("edge_price_per_ft", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
});

export const hardwareRatesTable = pgTable("hardware_rates", {
  item: varchar("item").primaryKey(),
  economy: numeric("economy", { precision: 10, scale: 2 }).notNull(),
  custom: numeric("custom", { precision: 10, scale: 2 }).notNull(),
  premium: numeric("premium", { precision: 10, scale: 2 }).notNull(),
  architecturalPremium: numeric("architectural_premium", { precision: 10, scale: 2 }).notNull(),
});

export const doorStyleRatesTable = pgTable("door_style_rates", {
  doorStyle: varchar("door_style").primaryKey(),
  multiplier: numeric("multiplier", { precision: 6, scale: 3 }).notNull(),
});

export const awiGradeRulesTable = pgTable("awi_grade_rules", {
  awiGrade: varchar("awi_grade").primaryKey(),
  costMultiplier: numeric("cost_multiplier", { precision: 6, scale: 3 }).notNull(),
  finishPerSqmPlyVeneer: numeric("finish_per_sqm_ply_veneer", { precision: 10, scale: 2 }).notNull(),
  finishPerSqmSolidWood: numeric("finish_per_sqm_solid_wood", { precision: 10, scale: 2 }).notNull(),
  finishPerSqmMdf: numeric("finish_per_sqm_mdf", { precision: 10, scale: 2 }).notNull(),
  finishPerSqmLaminate: numeric("finish_per_sqm_laminate", { precision: 10, scale: 2 }).notNull(),
  finishPerSqmDefault: numeric("finish_per_sqm_default", { precision: 10, scale: 2 }).notNull(),
});

export const accessoriesRatesTable = pgTable("accessories_rates", {
  cabinetClass: varchar("cabinet_class").primaryKey(),
  standard: numeric("standard", { precision: 10, scale: 2 }).notNull(),
  premium: numeric("premium", { precision: 10, scale: 2 }).notNull(),
});

export const laborBaseRatesTable = pgTable("labor_base_rates", {
  role: varchar("role").primaryKey(),
  baseRatePerHr: numeric("base_rate_per_hr", { precision: 10, scale: 2 }).notNull(),
});

export const laborZoneMultipliersTable = pgTable("labor_zone_multipliers", {
  zone: varchar("zone").primaryKey(),
  multiplier: numeric("multiplier", { precision: 6, scale: 3 }).notNull(),
  notes: text("notes"),
});

export const rulesProjectsTable = pgTable(
  "rules_projects",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: varchar("user_id").notNull().references(() => usersTable.id),
    companyName: varchar("company_name"),
    projectName: varchar("project_name").notNull(),
    projectType: varchar("project_type").notNull(),
    addressCity: varchar("address_city"),
    addressState: varchar("address_state"),
    laborZone: varchar("labor_zone").notNull().default("Standard Midwest"),
    isUnion: boolean("is_union").notNull().default(false),
    isPrevailingWage: boolean("is_prevailing_wage").notNull().default(false),
    isRush: boolean("is_rush").notNull().default(false),
    awiGrade: varchar("awi_grade").notNull().default("Custom"),
    complexityMultiplier: numeric("complexity_multiplier", { precision: 6, scale: 3 }).notNull().default("1.000"),
    cabinetMarkupPct: numeric("cabinet_markup_pct", { precision: 6, scale: 3 }).notNull().default("0.400"),
    overheadPct: numeric("overhead_pct", { precision: 6, scale: 3 }).notNull().default("0.220"),
    profitMarginPct: numeric("profit_margin_pct", { precision: 6, scale: 3 }).notNull().default("0.180"),
    contingencyPct: numeric("contingency_pct", { precision: 6, scale: 3 }).notNull().default("0.050"),
    status: varchar("status").notNull().default("Draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("idx_rules_proj_user").on(t.userId),
    index("idx_rules_proj_status").on(t.status),
  ],
);

export const projectFloorsTable = pgTable(
  "project_floors",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    projectId: integer("project_id").notNull().references(() => rulesProjectsTable.id, { onDelete: "cascade" }),
    floorLabel: varchar("floor_label").notNull(),
    floorDescription: text("floor_description"),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (t) => [index("idx_floors_project").on(t.projectId)],
);

export const projectRoomsTable = pgTable(
  "project_rooms",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    floorId: integer("floor_id").notNull().references(() => projectFloorsTable.id, { onDelete: "cascade" }),
    roomCode: varchar("room_code"),
    roomName: varchar("room_name").notNull(),
    roomType: varchar("room_type"),
    displayOrder: integer("display_order").notNull().default(0),
    drawingSheetRef: varchar("drawing_sheet_ref"),
    specSection: varchar("spec_section"),
    issueRevision: varchar("issue_revision"),
  },
  (t) => [index("idx_rooms_floor").on(t.floorId)],
);

export const estimateLineItemsTable = pgTable(
  "estimate_line_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    roomId: integer("room_id").notNull().references(() => projectRoomsTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id").notNull(),
    description: text("description"),
    qty: integer("qty").notNull().default(1),
    widthMm: integer("width_mm"),
    heightMm: integer("height_mm"),
    depthMm: integer("depth_mm"),
    bodyMaterial: varchar("body_material"),
    doorMaterial: varchar("door_material"),
    drawingDetailRef: varchar("drawing_detail_ref"),
    elevationRef: varchar("elevation_ref"),
    awiGradeOverride: varchar("awi_grade_override"),
    issueRevision: varchar("issue_revision"),
    notes: text("notes"),
    matCostUsd: numeric("mat_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    hwCostUsd: numeric("hw_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    finishCostUsd: numeric("finish_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    accessoriesUsd: numeric("accessories_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    laborCostUsd: numeric("labor_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalCostUsd: numeric("total_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    sellPriceUsd: numeric("sell_price_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (t) => [
    index("idx_line_items_room").on(t.roomId),
    index("idx_line_items_product").on(t.productId),
  ],
);

export const buyoutItemsTable = pgTable(
  "buyout_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    projectId: integer("project_id").notNull().references(() => rulesProjectsTable.id, { onDelete: "cascade" }),
    category: varchar("category"),
    description: text("description"),
    qty: integer("qty").notNull().default(1),
    vendorCostUsd: numeric("vendor_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    markupPct: numeric("markup_pct", { precision: 6, scale: 3 }).notNull().default("0.150"),
    sellPriceUsd: numeric("sell_price_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
  },
  (t) => [index("idx_buyout_project").on(t.projectId)],
);

export const projectSnapshotsTable = pgTable(
  "project_snapshots",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    projectId: integer("project_id").notNull().references(() => rulesProjectsTable.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    label: varchar("label"),
    totalMaterialUsd: numeric("total_material_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalHardwareUsd: numeric("total_hardware_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalFinishUsd: numeric("total_finish_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalAccessoriesUsd: numeric("total_accessories_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalLaborUsd: numeric("total_labor_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalBuyoutUsd: numeric("total_buyout_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    totalDirectCostUsd: numeric("total_direct_cost_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    overheadUsd: numeric("overhead_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    contingencyUsd: numeric("contingency_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    profitUsd: numeric("profit_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    grandTotalUsd: numeric("grand_total_usd", { precision: 14, scale: 2 }).notNull().default("0"),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: varchar("created_by"),
  },
  (t) => [index("idx_snap_project").on(t.projectId)],
);

void sql;
