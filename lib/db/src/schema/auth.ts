import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, varchar, integer, boolean, uniqueIndex } from "drizzle-orm/pg-core";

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
  tier: varchar("tier").notNull().default("community"),
  freeBidsUsedThisWeek: integer("free_bids_used_this_week").notNull().default(0),
  freeBidsWeekStart: timestamp("free_bids_week_start", { withTimezone: true }),
  emailVerified: boolean("email_verified").notNull().default(false),
  phoneNumber: varchar("phone_number"),
  phoneVerified: boolean("phone_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const verificationCodesTable = pgTable("verification_codes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").notNull().references(() => usersTable.id),
  type: varchar("type").notNull(),
  target: varchar("target").notNull(),
  code: varchar("code").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  verified: boolean("verified").notNull().default(false),
  attempts: integer("attempts").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_verification_codes_user").on(table.userId),
  index("idx_verification_codes_target").on(table.target),
]);

export const userCreditsTable = pgTable("user_credits", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").notNull().references(() => usersTable.id),
  tier: varchar("tier").notNull(),
  creditsRemaining: integer("credits_remaining").notNull().default(0),
  creditsTotal: integer("credits_total").notNull().default(0),
  subscriptionType: varchar("subscription_type"),
  billingCycle: varchar("billing_cycle"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  periodStart: timestamp("period_start", { withTimezone: true }),
  periodEnd: timestamp("period_end", { withTimezone: true }),
  carryOver: boolean("carry_over").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_user_credits_user").on(table.userId),
  index("idx_user_credits_active").on(table.active),
]);

export const creditTransactionsTable = pgTable("credit_transactions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").notNull().references(() => usersTable.id),
  type: varchar("type").notNull(),
  amount: integer("amount").notNull(),
  tier: varchar("tier").notNull(),
  balanceAfter: integer("balance_after"),
  stripePaymentId: varchar("stripe_payment_id"),
  description: text("description"),
  jobId: varchar("job_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_credit_tx_user").on(table.userId),
  index("idx_credit_tx_created").on(table.createdAt),
]);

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

export const companyProfilesTable = pgTable("company_profiles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull().unique(),
  completedSteps: jsonb("completed_steps").$type<string[]>().default([]),
  setupComplete: boolean("setup_complete").default(false),

  companyName: varchar("company_name"),
  companyWebsite: varchar("company_website"),
  yearsInBusiness: integer("years_in_business"),
  employeeCount: varchar("employee_count"),
  annualRevenue: varchar("annual_revenue"),
  companyAddress: text("company_address"),
  companyCity: varchar("company_city"),
  companyState: varchar("company_state"),
  companyZip: varchar("company_zip"),
  experienceLevel: varchar("experience_level"),
  contactPhone: varchar("contact_phone"),
  contactEmail: varchar("contact_email"),

  millworkSpecialties: jsonb("millwork_specialties").$type<string[]>().default([]),
  primaryFocus: varchar("primary_focus"),
  projectTypes: jsonb("project_types").$type<string[]>().default([]),
  typicalProjectSize: varchar("typical_project_size"),
  annualProjectVolume: varchar("annual_project_volume"),

  installationMethod: varchar("installation_method"),
  submittalsMethod: varchar("submittals_method"),
  cncCapability: varchar("cnc_capability"),
  deliveryMethod: varchar("delivery_method"),
  finishingCapability: varchar("finishing_capability"),
  warehouseSpace: boolean("warehouse_space"),
  unionShop: boolean("union_shop"),

  estimatingSoftware: jsonb("estimating_software").$type<string[]>().default([]),
  cadSoftware: jsonb("cad_software").$type<string[]>().default([]),
  projectMgmtSoftware: jsonb("project_mgmt_software").$type<string[]>().default([]),
  accountingSoftware: varchar("accounting_software"),
  otherSoftware: text("other_software"),

  pricingData: jsonb("pricing_data"),
  laborRateLow: integer("labor_rate_low"),
  laborRateHigh: integer("labor_rate_high"),
  markupPercent: integer("markup_percent"),
  overheadPercent: integer("overhead_percent"),
  profitPercent: integer("profit_percent"),

  logoData: text("logo_data"),
  logoFileName: varchar("logo_file_name"),
  brandPrimaryColor: varchar("brand_primary_color"),
  brandAccentColor: varchar("brand_accent_color"),
  brandFont: varchar("brand_font"),
  brandTagline: varchar("brand_tagline"),

  pastProjects: jsonb("past_projects").$type<Array<{
    name: string;
    value: number;
    year: number;
    type: string;
    description?: string;
  }>>().default([]),
  pastProjectFiles: jsonb("past_project_files").$type<Array<{
    name: string;
    type: string;
    sizeKb: number;
    uploadedAt: string;
  }>>().default([]),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const customParametersTable = pgTable("custom_parameters", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  parameterName: varchar("parameter_name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(),
  dataType: varchar("data_type").notNull().default("text"),
  options: jsonb("options").$type<string[]>(),
  defaultValue: text("default_value"),
  currentValue: text("current_value"),
  unit: varchar("unit"),
  status: varchar("status").notNull().default("requested"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const analysisJobsTable = pgTable(
  "analysis_jobs",
  {
    id: varchar("id").primaryKey(),
    serviceType: varchar("service_type").notNull(),
    status: varchar("status").notNull().default("queued"),
    progress: integer("progress").notNull().default(0),
    currentStep: varchar("current_step").default("Queued..."),
    resultData: jsonb("result_data"),
    errorMessage: text("error_message"),
    inputMeta: jsonb("input_meta"),
    userId: varchar("user_id"),
    priority: integer("priority").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_jobs_status").on(table.status),
    index("idx_jobs_service_type").on(table.serviceType),
    index("idx_jobs_created_at").on(table.createdAt),
  ],
);

export const userDropboxTokensTable = pgTable(
  "user_dropbox_tokens",
  {
    userId: varchar("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token"),
    accountId: varchar("account_id"),
    accountEmail: varchar("account_email"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    scope: text("scope"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
);

export type UserDropboxToken = typeof userDropboxTokensTable.$inferSelect;
export type InsertUserDropboxToken = typeof userDropboxTokensTable.$inferInsert;

export const downloadTokensTable = pgTable(
  "download_tokens",
  {
    token: varchar("token").primaryKey(),
    fileData: text("file_data").notNull(),
    contentType: varchar("content_type").notNull(),
    filename: varchar("filename").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_dl_created_at").on(table.createdAt)],
);

export const pricingScenariosTable = pgTable("pricing_scenarios", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  isDefault: boolean("is_default").notNull().default(false),
  formulas: jsonb("formulas").$type<{
    laborRate: number | null;
    laborBurden: number | null;
    materialMarkup: number | null;
    overheadPercent: number | null;
    profitPercent: number | null;
    contingency: number | null;
    rushMultiplier: number | null;
    complexityFactor: number | null;
    customFormulas: Array<{
      name: string;
      field: string;
      operator: string;
      value: number;
      description?: string;
    }>;
  }>().notNull(),
  conditions: jsonb("conditions").$type<{
    rushJob: boolean;
    unionRates: boolean;
    prevailingWage: boolean;
    weekendWork: boolean;
    nightShift: boolean;
    customConditions: Array<{
      name: string;
      enabled: boolean;
      multiplier: number;
    }>;
  }>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_pricing_scenarios_user").on(table.userId),
]);

export const flowTemplatesTable = pgTable("flow_templates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  steps: jsonb("steps").$type<Array<{
    order: number;
    serviceType: string;
    label: string;
    enabled: boolean;
    config: {
      pricingSource?: "builtin" | "custom" | "both";
      scenarioIds?: number[];
      compareScenarios?: boolean;
      [key: string]: any;
    };
  }>>().notNull(),
  scenarioIds: jsonb("scenario_ids").$type<number[]>().default([]),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_flow_templates_user").on(table.userId),
]);

export const pricingDatabasesTable = pgTable("pricing_databases", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  items: jsonb("items").$type<Array<{
    id: string;
    category: string;
    item: string;
    unit: string;
    unitCost: number;
    laborHours: number | null;
    materialCost: number | null;
    notes: string | null;
  }>>().notNull().default([]),
  sourceFileName: varchar("source_file_name"),
  itemCount: integer("item_count").notNull().default(0),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_pricing_databases_user").on(table.userId),
]);

export const bidTemplatesTable = pgTable("bid_templates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  theme: varchar("theme").notNull().default("professional"),
  sections: jsonb("sections").$type<Array<{
    id: string;
    title: string;
    enabled: boolean;
    order: number;
    content: string;
    type: "cover" | "executive-summary" | "pricing-table" | "scope" | "terms" | "exclusions" | "timeline" | "qualifications" | "custom";
  }>>().notNull(),
  isUploaded: boolean("is_uploaded").notNull().default(false),
  uploadedFileName: varchar("uploaded_file_name"),
  uploadedFileData: text("uploaded_file_data"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_bid_templates_user").on(table.userId),
]);

export const serviceTemplatesTable = pgTable("service_templates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  serviceType: varchar("service_type").notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  theme: varchar("theme").notNull().default("professional"),
  sections: jsonb("sections").$type<Array<{
    id: string;
    title: string;
    enabled: boolean;
    order: number;
    content: string;
    type: string;
  }>>().notNull(),
  visibility: jsonb("visibility").$type<{
    showCompanyLogo: boolean;
    showCompanyName: boolean;
    showProjectName: boolean;
    showDate: boolean;
    showRefNumber: boolean;
    showClientInfo: boolean;
    showPageNumbers: boolean;
    showWatermark: boolean;
    showConfidentialNotice: boolean;
    customVisibility: Array<{ key: string; label: string; enabled: boolean }>;
  }>().notNull(),
  isUploaded: boolean("is_uploaded").notNull().default(false),
  uploadedFileName: varchar("uploaded_file_name"),
  uploadedFileData: text("uploaded_file_data"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_service_templates_user").on(table.userId),
  index("idx_service_templates_type").on(table.serviceType),
]);

export const referralCodesTable = pgTable("referral_codes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  code: varchar("code").notNull().unique(),
  rewardType: varchar("reward_type").notNull().default("credits"),
  rewardAmount: integer("reward_amount").notNull().default(2),
  refereeRewardType: varchar("referee_reward_type").notNull().default("credits"),
  refereeRewardAmount: integer("referee_reward_amount").notNull().default(3),
  maxUses: integer("max_uses"),
  usesCount: integer("uses_count").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_referral_codes_user").on(table.userId),
  index("idx_referral_codes_code").on(table.code),
]);

export const referralUsagesTable = pgTable("referral_usages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  referralCodeId: integer("referral_code_id").references(() => referralCodesTable.id).notNull(),
  referrerId: varchar("referrer_id").references(() => usersTable.id).notNull(),
  refereeId: varchar("referee_id").references(() => usersTable.id).notNull(),
  referrerRewardGiven: boolean("referrer_reward_given").notNull().default(false),
  refereeRewardGiven: boolean("referee_reward_given").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_referral_usages_referrer").on(table.referrerId),
  index("idx_referral_usages_referee").on(table.refereeId),
]);

export const specialOffersTable = pgTable("special_offers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name").notNull(),
  description: text("description"),
  offerType: varchar("offer_type").notNull(),
  discountPercent: integer("discount_percent"),
  bonusCredits: integer("bonus_credits"),
  promoCode: varchar("promo_code").unique(),
  tierRestriction: varchar("tier_restriction"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  maxRedemptions: integer("max_redemptions"),
  redemptionCount: integer("redemption_count").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const offerRedemptionsTable = pgTable("offer_redemptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  offerId: integer("offer_id").references(() => specialOffersTable.id).notNull(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_offer_redemptions_user").on(table.userId),
  index("idx_offer_redemptions_offer").on(table.offerId),
]);

export const teamsTable = pgTable("teams", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name").notNull(),
  slug: varchar("slug").unique().notNull(),
  ownerId: varchar("owner_id").references(() => usersTable.id).notNull(),
  logoUrl: varchar("logo_url"),
  description: text("description"),
  maxMembers: integer("max_members").notNull().default(5),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_teams_owner").on(table.ownerId),
]);

export const teamMembersTable = pgTable("team_members", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  teamId: integer("team_id").references(() => teamsTable.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => usersTable.id).notNull(),
  role: varchar("role").notNull().default("viewer"),
  permissions: jsonb("permissions").$type<Record<string, boolean>>().notNull().default({}),
  addedBy: varchar("added_by").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("idx_team_members_unique").on(table.teamId, table.userId),
  index("idx_team_members_user").on(table.userId),
]);

export const teamInvitationsTable = pgTable("team_invitations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  teamId: integer("team_id").references(() => teamsTable.id, { onDelete: "cascade" }).notNull(),
  email: varchar("email").notNull(),
  role: varchar("role").notNull().default("viewer"),
  token: varchar("token").unique().notNull(),
  invitedBy: varchar("invited_by").references(() => usersTable.id).notNull(),
  status: varchar("status").notNull().default("pending"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_team_invitations_team").on(table.teamId),
  index("idx_team_invitations_email").on(table.email),
  index("idx_team_invitations_token").on(table.token),
]);

export type UpsertUser = typeof usersTable.$inferInsert;
export type User = typeof usersTable.$inferSelect;
export type InsertProject = typeof projectsTable.$inferInsert;
export type Project = typeof projectsTable.$inferSelect;
export type InsertCompanyProfile = typeof companyProfilesTable.$inferInsert;
export type CompanyProfile = typeof companyProfilesTable.$inferSelect;
export type InsertCustomParameter = typeof customParametersTable.$inferInsert;
export type CustomParameter = typeof customParametersTable.$inferSelect;
export type AnalysisJob = typeof analysisJobsTable.$inferSelect;
export type DownloadToken = typeof downloadTokensTable.$inferSelect;
export type UserCredits = typeof userCreditsTable.$inferSelect;
export type InsertUserCredits = typeof userCreditsTable.$inferInsert;
export type CreditTransaction = typeof creditTransactionsTable.$inferSelect;
export type InsertCreditTransaction = typeof creditTransactionsTable.$inferInsert;
export type PricingScenario = typeof pricingScenariosTable.$inferSelect;
export type InsertPricingScenario = typeof pricingScenariosTable.$inferInsert;
export type FlowTemplate = typeof flowTemplatesTable.$inferSelect;
export type InsertFlowTemplate = typeof flowTemplatesTable.$inferInsert;
export type PricingDatabase = typeof pricingDatabasesTable.$inferSelect;
export type InsertPricingDatabase = typeof pricingDatabasesTable.$inferInsert;
export type BidTemplate = typeof bidTemplatesTable.$inferSelect;
export type InsertBidTemplate = typeof bidTemplatesTable.$inferInsert;
export type ServiceTemplate = typeof serviceTemplatesTable.$inferSelect;
export type InsertServiceTemplate = typeof serviceTemplatesTable.$inferInsert;
export type VerificationCode = typeof verificationCodesTable.$inferSelect;
export type InsertVerificationCode = typeof verificationCodesTable.$inferInsert;
export type Team = typeof teamsTable.$inferSelect;
export type InsertTeam = typeof teamsTable.$inferInsert;
export type TeamMember = typeof teamMembersTable.$inferSelect;
export type InsertTeamMember = typeof teamMembersTable.$inferInsert;
export type TeamInvitation = typeof teamInvitationsTable.$inferSelect;
export type InsertTeamInvitation = typeof teamInvitationsTable.$inferInsert;

export const estimatorProfilesTable = pgTable("estimator_profiles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id").references(() => usersTable.id, { onDelete: "cascade" }).notNull().unique(),
  displayName: varchar("display_name").notNull(),
  headline: varchar("headline"),
  bio: text("bio"),
  avatarUrl: varchar("avatar_url"),
  city: varchar("city"),
  state: varchar("state"),
  country: varchar("country").default("US"),
  hourlyRate: integer("hourly_rate"),
  yearsExperience: integer("years_experience"),
  availability: varchar("availability").notNull().default("available"),
  specialties: jsonb("specialties").$type<string[]>().default([]),
  certifications: jsonb("certifications").$type<string[]>().default([]),
  software: jsonb("software").$type<string[]>().default([]),
  projectTypes: jsonb("project_types").$type<string[]>().default([]),
  languages: jsonb("languages").$type<string[]>().default(["English"]),
  linkedinUrl: varchar("linkedin_url"),
  websiteUrl: varchar("website_url"),
  totalJobsCompleted: integer("total_jobs_completed").notNull().default(0),
  avgRating: integer("avg_rating"),
  profileComplete: boolean("profile_complete").notNull().default(false),
  approved: boolean("approved").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_estimator_profiles_user").on(table.userId),
  index("idx_estimator_profiles_approved").on(table.approved),
  index("idx_estimator_profiles_availability").on(table.availability),
]);

export const portfolioItemsTable = pgTable("portfolio_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  estimatorProfileId: integer("estimator_profile_id").references(() => estimatorProfilesTable.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title").notNull(),
  description: text("description"),
  projectType: varchar("project_type"),
  projectValue: integer("project_value"),
  completionYear: integer("completion_year"),
  clientName: varchar("client_name"),
  location: varchar("location"),
  role: varchar("role"),
  duration: varchar("duration"),
  imageUrls: jsonb("image_urls").$type<string[]>().default([]),
  tags: jsonb("tags").$type<string[]>().default([]),
  featured: boolean("featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_portfolio_items_profile").on(table.estimatorProfileId),
]);

export const estimatorJobsTable = pgTable("estimator_jobs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  projectType: varchar("project_type"),
  estimatedValue: varchar("estimated_value"),
  location: varchar("location"),
  deadline: timestamp("deadline", { withTimezone: true }),
  requiredSpecialties: jsonb("required_specialties").$type<string[]>().default([]),
  requiredExperience: integer("required_experience"),
  budgetRange: varchar("budget_range"),
  status: varchar("status").notNull().default("open"),
  assignedTo: integer("assigned_to").references(() => estimatorProfilesTable.id),
  postedBy: varchar("posted_by").default("bidally_team"),
  applicantCount: integer("applicant_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_estimator_jobs_status").on(table.status),
  index("idx_estimator_jobs_assigned").on(table.assignedTo),
]);

export const jobApplicationsTable = pgTable("job_applications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  jobId: integer("job_id").references(() => estimatorJobsTable.id, { onDelete: "cascade" }).notNull(),
  estimatorProfileId: integer("estimator_profile_id").references(() => estimatorProfilesTable.id, { onDelete: "cascade" }).notNull(),
  coverLetter: text("cover_letter"),
  proposedRate: integer("proposed_rate"),
  proposedTimeline: varchar("proposed_timeline"),
  status: varchar("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("idx_job_applications_unique").on(table.jobId, table.estimatorProfileId),
  index("idx_job_applications_job").on(table.jobId),
  index("idx_job_applications_profile").on(table.estimatorProfileId),
]);

export const trainingSamplesTable = pgTable(
  "training_samples",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: varchar("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    serviceType: varchar("service_type", { length: 32 }).notNull(),
    projectName: varchar("project_name", { length: 255 }),
    originalResult: jsonb("original_result"),
    refinedResult: jsonb("refined_result"),
    refinedFileUrl: varchar("refined_file_url", { length: 1024 }),
    refinedFileName: varchar("refined_file_name", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_training_user_service").on(table.userId, table.serviceType),
  ],
);

export type TrainingSample = typeof trainingSamplesTable.$inferSelect;
export type InsertTrainingSample = typeof trainingSamplesTable.$inferInsert;
export type EstimatorProfile = typeof estimatorProfilesTable.$inferSelect;
export type InsertEstimatorProfile = typeof estimatorProfilesTable.$inferInsert;
export type PortfolioItem = typeof portfolioItemsTable.$inferSelect;
export type InsertPortfolioItem = typeof portfolioItemsTable.$inferInsert;
export type EstimatorJob = typeof estimatorJobsTable.$inferSelect;
export type InsertEstimatorJob = typeof estimatorJobsTable.$inferInsert;
export type JobApplication = typeof jobApplicationsTable.$inferSelect;
export type InsertJobApplication = typeof jobApplicationsTable.$inferInsert;
