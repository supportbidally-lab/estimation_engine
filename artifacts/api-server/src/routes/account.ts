import { Router, type Request, type Response } from "express";
import crypto from "crypto";
import { db, usersTable, userCreditsTable, creditTransactionsTable, sessionsTable, projectsTable } from "@workspace/db";
import { eq, desc, and, sql, count, gte } from "drizzle-orm";
import { getUserCredits, TIERS, type TierSlug } from "../services/tierService";
import { getSessionId } from "../lib/auth";

export const accountRouter = Router();

function hashSid(sid: string): string {
  return crypto.createHash("sha256").update(sid).digest("hex").substring(0, 16);
}

accountRouter.get("/dashboard", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const credits = await getUserCredits(userId);
    const tier = (user.tier as TierSlug) || "community";
    const tierDef = TIERS[tier];

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [projectStats] = await db
      .select({
        total: count(),
        thisMonth: sql<number>`COUNT(*) FILTER (WHERE ${projectsTable.createdAt} >= ${monthStart})`,
      })
      .from(projectsTable)
      .where(eq(projectsTable.userId, userId));

    const recentTransactions = await db
      .select()
      .from(creditTransactionsTable)
      .where(eq(creditTransactionsTable.userId, userId))
      .orderBy(desc(creditTransactionsTable.createdAt))
      .limit(5);

    const [totalSpent] = await db
      .select({
        total: sql<number>`COALESCE(SUM(ABS(amount)), 0)`,
      })
      .from(creditTransactionsTable)
      .where(
        and(
          eq(creditTransactionsTable.userId, userId),
          eq(creditTransactionsTable.type, "usage"),
        ),
      );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        emailVerified: user.emailVerified,
        phoneNumber: user.phoneNumber,
        phoneVerified: user.phoneVerified,
        createdAt: user.createdAt,
      },
      tier: {
        slug: tier,
        name: tierDef.name,
        features: tierDef.features,
        perBidPrice: tierDef.perBidPrice,
        monthlyPrice: tierDef.monthlyPrice,
        estimatedTurnaround: tierDef.estimatedTurnaround,
      },
      credits: {
        remaining: credits.credits,
        freeBidsRemaining: credits.freeBidsRemaining,
        subscription: credits.subscription,
      },
      stats: {
        totalProjects: Number(projectStats?.total || 0),
        projectsThisMonth: Number(projectStats?.thisMonth || 0),
        totalCreditsUsed: Number(totalSpent?.total || 0),
      },
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        tier: t.tier,
        balanceAfter: t.balanceAfter,
        description: t.description,
        createdAt: t.createdAt,
      })),
      hasStripeCustomer: !!user.stripeCustomerId,
      hasSubscription: !!user.stripeSubscriptionId,
    });
  } catch (err: any) {
    console.error("Account dashboard error:", err);
    res.status(500).json({ error: "Failed to load account data" });
  }
});

accountRouter.get("/transactions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ total: count() })
      .from(creditTransactionsTable)
      .where(eq(creditTransactionsTable.userId, userId));

    const transactions = await db
      .select()
      .from(creditTransactionsTable)
      .where(eq(creditTransactionsTable.userId, userId))
      .orderBy(desc(creditTransactionsTable.createdAt))
      .limit(limit)
      .offset(offset);

    res.json({
      data: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        tier: t.tier,
        balanceAfter: t.balanceAfter,
        description: t.description,
        jobId: t.jobId,
        createdAt: t.createdAt,
      })),
      pagination: {
        page,
        limit,
        total: Number(countResult?.total || 0),
        totalPages: Math.ceil(Number(countResult?.total || 0) / limit),
      },
    });
  } catch (err: any) {
    console.error("Transactions error:", err);
    res.status(500).json({ error: "Failed to load transactions" });
  }
});

accountRouter.get("/usage-stats", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const now = new Date();

    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      last6Months.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      });
    }

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyUsage = await db
      .select({
        month: sql<string>`TO_CHAR(${creditTransactionsTable.createdAt}, 'YYYY-MM')`,
        purchases: sql<number>`COUNT(*) FILTER (WHERE ${creditTransactionsTable.type} = 'purchase')`,
        usages: sql<number>`COUNT(*) FILTER (WHERE ${creditTransactionsTable.type} = 'usage')`,
        totalSpent: sql<number>`COALESCE(SUM(ABS(${creditTransactionsTable.amount})) FILTER (WHERE ${creditTransactionsTable.type} = 'usage'), 0)`,
      })
      .from(creditTransactionsTable)
      .where(
        and(
          eq(creditTransactionsTable.userId, userId),
          gte(creditTransactionsTable.createdAt, sixMonthsAgo),
        ),
      )
      .groupBy(sql`TO_CHAR(${creditTransactionsTable.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${creditTransactionsTable.createdAt}, 'YYYY-MM')`);

    const monthlyProjects = await db
      .select({
        month: sql<string>`TO_CHAR(${projectsTable.createdAt}, 'YYYY-MM')`,
        count: count(),
      })
      .from(projectsTable)
      .where(
        and(
          eq(projectsTable.userId, userId),
          gte(projectsTable.createdAt, sixMonthsAgo),
        ),
      )
      .groupBy(sql`TO_CHAR(${projectsTable.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${projectsTable.createdAt}, 'YYYY-MM')`);

    const usageMap = new Map(monthlyUsage.map((u) => [u.month, u]));
    const projectMap = new Map(monthlyProjects.map((p) => [p.month, Number(p.count)]));

    const chartData = last6Months.map((m) => {
      const key = `${m.year}-${String(m.month + 1).padStart(2, "0")}`;
      const usage = usageMap.get(key);
      return {
        label: m.label,
        bids: Number(usage?.usages || 0),
        creditsUsed: Number(usage?.totalSpent || 0),
        projects: projectMap.get(key) || 0,
      };
    });

    res.json({ chartData });
  } catch (err: any) {
    console.error("Usage stats error:", err);
    res.status(500).json({ error: "Failed to load usage stats" });
  }
});

accountRouter.get("/active-sessions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const currentSid = getSessionId(req);

    const allSessions = await db
      .select()
      .from(sessionsTable)
      .where(gte(sessionsTable.expire, new Date()));

    const userSessions = allSessions
      .filter((s) => {
        try {
          const sess = typeof s.sess === "string" ? JSON.parse(s.sess) : s.sess;
          return sess?.user?.id === userId;
        } catch {
          return false;
        }
      })
      .map((s) => {
        const isCurrent = s.sid === currentSid;
        return {
          handle: hashSid(s.sid),
          isCurrent,
          expiresAt: s.expire,
        };
      })
      .sort((a, b) => (a.isCurrent ? -1 : b.isCurrent ? 1 : 0));

    res.json({ sessions: userSessions, total: userSessions.length });
  } catch (err: any) {
    console.error("Sessions error:", err);
    res.status(500).json({ error: "Failed to load sessions" });
  }
});

accountRouter.delete("/sessions/:handle", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const targetHandle = req.params.handle;
    const currentSid = getSessionId(req);

    const allSessions = await db
      .select()
      .from(sessionsTable)
      .where(gte(sessionsTable.expire, new Date()));

    let targetSid: string | null = null;
    for (const s of allSessions) {
      try {
        const sess = typeof s.sess === "string" ? JSON.parse(s.sess) : s.sess;
        if (sess?.user?.id === userId && hashSid(s.sid) === targetHandle) {
          targetSid = s.sid;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!targetSid) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    if (targetSid === currentSid) {
      res.status(400).json({ error: "Cannot revoke current session" });
      return;
    }

    await db.delete(sessionsTable).where(eq(sessionsTable.sid, targetSid));
    res.json({ success: true });
  } catch (err: any) {
    console.error("Session revoke error:", err);
    res.status(500).json({ error: "Failed to revoke session" });
  }
});

accountRouter.put("/profile", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;
    const { firstName, lastName } = req.body;

    const updates: Record<string, any> = {};
    if (typeof firstName === "string" && firstName.trim().length > 0 && firstName.trim().length <= 100) {
      updates.firstName = firstName.trim();
    }
    if (typeof lastName === "string" && lastName.trim().length > 0 && lastName.trim().length <= 100) {
      updates.lastName = lastName.trim();
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: "No valid fields to update" });
      return;
    }

    await db.update(usersTable).set(updates).where(eq(usersTable.id, userId));
    const [updated] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

    res.json({
      user: {
        id: updated.id,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        profileImageUrl: updated.profileImageUrl,
      },
    });
  } catch (err: any) {
    console.error("Profile update error:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});
