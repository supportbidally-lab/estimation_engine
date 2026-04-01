import { db, usersTable, projectsTable, companyProfilesTable, customParametersTable, type InsertProject, type InsertCompanyProfile, type InsertCustomParameter } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";

export class Storage {
  async getProduct(productId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.products WHERE id = ${productId}`
    );
    return result.rows[0] || null;
  }

  async listProducts(active = true, limit = 20, offset = 0) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.products WHERE active = ${active} LIMIT ${limit} OFFSET ${offset}`
    );
    return result.rows;
  }

  async listProductsWithPrices(active = true, limit = 20, offset = 0) {
    const result = await db.execute(
      sql`
        WITH paginated_products AS (
          SELECT id, name, description, metadata, active
          FROM stripe.products
          WHERE active = ${active}
          ORDER BY id
          LIMIT ${limit} OFFSET ${offset}
        )
        SELECT 
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.active as product_active,
          p.metadata as product_metadata,
          pr.id as price_id,
          pr.unit_amount,
          pr.currency,
          pr.recurring,
          pr.active as price_active,
          pr.metadata as price_metadata
        FROM paginated_products p
        LEFT JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
        ORDER BY p.id, pr.unit_amount
      `
    );
    return result.rows;
  }

  async getPrice(priceId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.prices WHERE id = ${priceId}`
    );
    return result.rows[0] || null;
  }

  async listPrices(active = true, limit = 20, offset = 0) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.prices WHERE active = ${active} LIMIT ${limit} OFFSET ${offset}`
    );
    return result.rows;
  }

  async getPricesForProduct(productId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.prices WHERE product = ${productId} AND active = true`
    );
    return result.rows;
  }

  async getSubscription(subscriptionId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.subscriptions WHERE id = ${subscriptionId}`
    );
    return result.rows[0] || null;
  }

  async getUser(id: string) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
    return user;
  }

  async updateUserStripeInfo(userId: string, stripeInfo: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }) {
    const [user] = await db.update(usersTable).set(stripeInfo).where(eq(usersTable.id, userId)).returning();
    return user;
  }

  async createProject(data: InsertProject) {
    const [project] = await db.insert(projectsTable).values(data).returning();
    return project;
  }

  async getUserProjects(userId: string, limit = 50) {
    return db.select({
      id: projectsTable.id,
      userId: projectsTable.userId,
      projectName: projectsTable.projectName,
      clientEmail: projectsTable.clientEmail,
      clientCompany: projectsTable.clientCompany,
      uploadedFiles: projectsTable.uploadedFiles,
      totalItems: projectsTable.totalItems,
      totalBaseHours: projectsTable.totalBaseHours,
      priceLow: projectsTable.priceLow,
      priceHigh: projectsTable.priceHigh,
      emailSent: projectsTable.emailSent,
      refNum: projectsTable.refNum,
      status: projectsTable.status,
      createdAt: projectsTable.createdAt,
      hasScopeData: sql<boolean>`scope_data IS NOT NULL`.as("has_scope_data"),
    }).from(projectsTable)
      .where(eq(projectsTable.userId, userId))
      .orderBy(desc(projectsTable.createdAt))
      .limit(limit);
  }

  async getProjectById(projectId: number) {
    const [project] = await db.select().from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    return project || null;
  }

  async getCompanyProfile(userId: string) {
    const [profile] = await db.select().from(companyProfilesTable)
      .where(eq(companyProfilesTable.userId, userId));
    return profile || null;
  }

  async upsertCompanyProfile(userId: string, data: Partial<Omit<InsertCompanyProfile, "id" | "userId" | "createdAt" | "updatedAt">>) {
    const existing = await this.getCompanyProfile(userId);
    if (existing) {
      const [updated] = await db.update(companyProfilesTable)
        .set(data)
        .where(eq(companyProfilesTable.userId, userId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(companyProfilesTable)
      .values({ userId, ...data })
      .returning();
    return created;
  }

  async getUserCustomParameters(userId: string) {
    return db.select().from(customParametersTable)
      .where(eq(customParametersTable.userId, userId))
      .orderBy(desc(customParametersTable.createdAt));
  }

  async getCustomParameterById(id: number) {
    const [param] = await db.select().from(customParametersTable)
      .where(eq(customParametersTable.id, id));
    return param || null;
  }

  async createCustomParameter(data: InsertCustomParameter) {
    const [param] = await db.insert(customParametersTable).values(data).returning();
    return param;
  }

  async updateCustomParameter(id: number, userId: string, data: Partial<Omit<InsertCustomParameter, "id" | "userId" | "createdAt" | "updatedAt">>) {
    const [updated] = await db.update(customParametersTable)
      .set(data)
      .where(and(eq(customParametersTable.id, id), eq(customParametersTable.userId, userId)))
      .returning();
    return updated || null;
  }

  async deleteCustomParameter(id: number, userId: string) {
    const [deleted] = await db.delete(customParametersTable)
      .where(and(eq(customParametersTable.id, id), eq(customParametersTable.userId, userId)))
      .returning();
    return deleted || null;
  }

  async updateProjectEmail(projectId: number, emailId: string, refNum: string) {
    const [project] = await db.update(projectsTable).set({
      emailSent: true,
      emailId,
      refNum,
    }).where(eq(projectsTable.id, projectId)).returning();
    return project;
  }
}

export const storage = new Storage();
