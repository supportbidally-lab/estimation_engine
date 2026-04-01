import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, varchar, integer, boolean } from "drizzle-orm/pg-core";

export const sessionsTable = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const usersTable = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const projectsTable = pgTable("projects", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id),
  projectName: varchar("project_name").notNull(),
  clientEmail: varchar("client_email"),
  clientCompany: varchar("client_company"),
  uploadedFiles: jsonb("uploaded_files").$type<Array<{ name: string; type: string; sizeKb: number }>>().default([]),
  totalItems: integer("total_items"),
  totalBaseHours: integer("total_base_hours"),
  priceLow: integer("price_low"),
  priceHigh: integer("price_high"),
  emailSent: boolean("email_sent").default(false),
  emailId: varchar("email_id"),
  refNum: varchar("ref_num"),
  status: varchar("status").default("completed"),
  scopeData: jsonb("scope_data"),
  estimateParams: jsonb("estimate_params"),
  projectInfoData: jsonb("project_info_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UpsertUser = typeof usersTable.$inferInsert;
export type User = typeof usersTable.$inferSelect;
export type InsertProject = typeof projectsTable.$inferInsert;
export type Project = typeof projectsTable.$inferSelect;
