import { db, usersTable, userCreditsTable, creditTransactionsTable } from "@workspace/db";
import { eq, and, sql, gt } from "drizzle-orm";

export type TierSlug = "community" | "fast_track" | "elite" | "ai_human";

export interface TierDefinition {
  slug: TierSlug;
  name: string;
  tagline: string;
  priority: number;
  perBidPrice: number | null;
  monthlyPrice: number | null;
  monthlyCredits: number | null;
  annualPrice: number | null;
  annualCredits: number | null;
  freeBidsPerWeek: number;
  estimatedTurnaround: string;
  features: string[];
}

export const TIERS: Record<TierSlug, TierDefinition> = {
  community: {
    slug: "community",
    name: "Community Queue",
    tagline: "Try the platform — zero risk, zero cost",
    priority: 100,
    perBidPrice: null,
    monthlyPrice: null,
    monthlyCredits: null,
    annualPrice: null,
    annualCredits: null,
    freeBidsPerWeek: 3,
    estimatedTurnaround: "3-5 hours",
    features: [
      "3 free estimates per week",
      "AI-powered takeoff & scope",
      "Basic PDF report",
      "Queue-based (3-5 hrs typical)",
      "Bidally AI branding on PDFs",
    ],
  },
  fast_track: {
    slug: "fast_track",
    name: "Fast Track",
    tagline: "Priority processing for serious estimators",
    priority: 50,
    perBidPrice: 9.99,
    monthlyPrice: 499,
    monthlyCredits: 60,
    annualPrice: 4990,
    annualCredits: 720,
    freeBidsPerWeek: 0,
    estimatedTurnaround: "15-45 minutes",
    features: [
      "Everything in Community, plus:",
      "Priority queue — 15-45 min turnaround",
      "Full report suite (PDF + Excel + CSV)",
      "RFI log & risk analysis included",
      "Project intelligence report",
      "Email delivery of reports",
      "No Bidally branding on PDFs",
      "Unlimited project history",
    ],
  },
  elite: {
    slug: "elite",
    name: "Elite Club",
    tagline: "White-glove service for high-volume shops",
    priority: 10,
    perBidPrice: 17.99,
    monthlyPrice: 999,
    monthlyCredits: 120,
    annualPrice: 9990,
    annualCredits: 1440,
    freeBidsPerWeek: 0,
    estimatedTurnaround: "15-30 minutes",
    features: [
      "Everything in Fast Track, plus:",
      "VIP queue — 15-30 min guaranteed",
      "Premium PDF formatting & layouts",
      "Custom company branding on reports",
      "Multi-project batch uploads",
      "Dedicated account manager",
      "Priority phone & email support",
      "API access for integrations",
    ],
  },
  ai_human: {
    slug: "ai_human",
    name: "AI + Human Estimator",
    tagline: "A real human estimator preparing your bid-ready estimates",
    priority: 1,
    perBidPrice: null,
    monthlyPrice: 3500,
    monthlyCredits: null,
    annualPrice: 35000,
    annualCredits: null,
    freeBidsPerWeek: 0,
    estimatedTurnaround: "Managed by your estimator",
    features: [
      "Everything in Elite Club, plus:",
      "Dedicated human estimator assigned to you",
      "Pre-project consultation meeting",
      "Custom margin & wastage analysis",
      "Refined, bid-ready estimates",
      "Estimator reviews every bid before delivery",
      "Unlimited revisions per project",
      "Direct phone/email line to your estimator",
    ],
  },
};

export function getTierPriority(tier: TierSlug): number {
  return TIERS[tier]?.priority ?? 100;
}

function getWeekStart(): Date {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = now.getUTCDate() - day + (day === 0 ? -6 : 1);
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), diff, 0, 0, 0));
  return weekStart;
}

export async function getFreeBidsRemaining(userId: string): Promise<number> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return 0;

  const weekStart = getWeekStart();
  if (!user.freeBidsWeekStart || new Date(user.freeBidsWeekStart) < weekStart) {
    await db.update(usersTable).set({
      freeBidsUsedThisWeek: 0,
      freeBidsWeekStart: weekStart,
    }).where(eq(usersTable.id, userId));
    return TIERS.community.freeBidsPerWeek;
  }

  return Math.max(0, TIERS.community.freeBidsPerWeek - (user.freeBidsUsedThisWeek || 0));
}

export async function consumeFreeBid(userId: string): Promise<boolean> {
  const remaining = await getFreeBidsRemaining(userId);
  if (remaining <= 0) return false;

  await db.update(usersTable).set({
    freeBidsUsedThisWeek: sql`${usersTable.freeBidsUsedThisWeek} + 1`,
  }).where(eq(usersTable.id, userId));

  return true;
}

export async function getUserCredits(userId: string): Promise<{
  tier: TierSlug;
  credits: number;
  subscription: { type: string; billingCycle: string; periodEnd: Date | null; carryOver: boolean } | null;
  freeBidsRemaining: number;
}> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return { tier: "community", credits: 0, subscription: null, freeBidsRemaining: 3 };

  const tier = (user.tier as TierSlug) || "community";
  const freeBidsRemaining = tier === "community" ? await getFreeBidsRemaining(userId) : 0;

  const activeCredits = await db
    .select()
    .from(userCreditsTable)
    .where(
      and(
        eq(userCreditsTable.userId, userId),
        eq(userCreditsTable.active, true),
      ),
    );

  let totalCredits = 0;
  let subscription: { type: string; billingCycle: string; periodEnd: Date | null; carryOver: boolean } | null = null;

  for (const credit of activeCredits) {
    if (credit.periodEnd && new Date(credit.periodEnd) < new Date()) {
      if (!credit.carryOver) {
        await db.update(userCreditsTable).set({ active: false }).where(eq(userCreditsTable.id, credit.id));
        continue;
      }
    }
    totalCredits += credit.creditsRemaining;
    if (credit.subscriptionType && !subscription) {
      subscription = {
        type: credit.subscriptionType,
        billingCycle: credit.billingCycle || "monthly",
        periodEnd: credit.periodEnd,
        carryOver: credit.carryOver,
      };
    }
  }

  return { tier, credits: totalCredits, subscription, freeBidsRemaining };
}

export async function consumeCredit(userId: string, tier: TierSlug, jobId?: string): Promise<boolean> {
  const activeCredits = await db
    .select()
    .from(userCreditsTable)
    .where(
      and(
        eq(userCreditsTable.userId, userId),
        eq(userCreditsTable.tier, tier),
        eq(userCreditsTable.active, true),
        gt(userCreditsTable.creditsRemaining, 0),
      ),
    )
    .orderBy(userCreditsTable.periodEnd)
    .limit(1);

  if (activeCredits.length === 0) return false;

  const credit = activeCredits[0];
  const newBalance = credit.creditsRemaining - 1;

  await db.update(userCreditsTable).set({
    creditsRemaining: newBalance,
  }).where(eq(userCreditsTable.id, credit.id));

  if (newBalance <= 0 && !credit.subscriptionType) {
    await db.update(userCreditsTable).set({ active: false }).where(eq(userCreditsTable.id, credit.id));
  }

  await db.insert(creditTransactionsTable).values({
    userId,
    type: "usage",
    amount: -1,
    tier,
    balanceAfter: newBalance,
    description: `Bid estimate — ${TIERS[tier].name}`,
    jobId,
  });

  return true;
}

export async function addCredits(
  userId: string,
  tier: TierSlug,
  amount: number,
  opts?: {
    subscriptionType?: string;
    billingCycle?: string;
    stripeSubscriptionId?: string;
    periodStart?: Date;
    periodEnd?: Date;
    carryOver?: boolean;
    stripePaymentId?: string;
    description?: string;
  },
): Promise<void> {
  if (opts?.subscriptionType) {
    const existing = await db
      .select()
      .from(userCreditsTable)
      .where(
        and(
          eq(userCreditsTable.userId, userId),
          eq(userCreditsTable.tier, tier),
          eq(userCreditsTable.active, true),
          eq(userCreditsTable.subscriptionType, opts.subscriptionType),
        ),
      );

    if (existing.length > 0 && opts.billingCycle === "monthly" && !opts.carryOver) {
      await db.update(userCreditsTable).set({
        creditsRemaining: amount,
        creditsTotal: amount,
        periodStart: opts.periodStart,
        periodEnd: opts.periodEnd,
      }).where(eq(userCreditsTable.id, existing[0].id));
    } else if (existing.length > 0 && opts.carryOver) {
      await db.update(userCreditsTable).set({
        creditsRemaining: sql`${userCreditsTable.creditsRemaining} + ${amount}`,
        creditsTotal: sql`${userCreditsTable.creditsTotal} + ${amount}`,
        periodEnd: opts.periodEnd,
      }).where(eq(userCreditsTable.id, existing[0].id));
    } else {
      await db.insert(userCreditsTable).values({
        userId,
        tier,
        creditsRemaining: amount,
        creditsTotal: amount,
        subscriptionType: opts.subscriptionType,
        billingCycle: opts.billingCycle,
        stripeSubscriptionId: opts.stripeSubscriptionId,
        periodStart: opts.periodStart,
        periodEnd: opts.periodEnd,
        carryOver: opts.carryOver ?? false,
        active: true,
      });
    }
  } else {
    await db.insert(userCreditsTable).values({
      userId,
      tier,
      creditsRemaining: amount,
      creditsTotal: amount,
      active: true,
    });
  }

  await db.update(usersTable).set({ tier }).where(eq(usersTable.id, userId));

  const allCredits = await db
    .select({ sum: sql<number>`COALESCE(SUM(credits_remaining), 0)` })
    .from(userCreditsTable)
    .where(and(eq(userCreditsTable.userId, userId), eq(userCreditsTable.active, true)));

  await db.insert(creditTransactionsTable).values({
    userId,
    type: "purchase",
    amount,
    tier,
    balanceAfter: Number(allCredits[0]?.sum || amount),
    stripePaymentId: opts?.stripePaymentId,
    description: opts?.description || `Purchased ${amount} ${TIERS[tier].name} credits`,
  });
}

export async function canProcessBid(userId: string, requestedTier: TierSlug): Promise<{
  allowed: boolean;
  reason?: string;
  tier: TierSlug;
  priority: number;
}> {
  if (requestedTier === "community") {
    const freeBids = await getFreeBidsRemaining(userId);
    if (freeBids > 0) {
      return { allowed: true, tier: "community", priority: TIERS.community.priority };
    }
    return {
      allowed: false,
      reason: "You've used all 3 free bids this week. Upgrade to Fast Track or Elite Club, or wait until next week.",
      tier: "community",
      priority: TIERS.community.priority,
    };
  }

  const userCredits = await getUserCredits(userId);
  if (userCredits.credits > 0) {
    return { allowed: true, tier: requestedTier, priority: TIERS[requestedTier].priority };
  }

  return {
    allowed: false,
    reason: `No ${TIERS[requestedTier].name} credits remaining. Purchase more credits or switch to Community Queue.`,
    tier: requestedTier,
    priority: TIERS[requestedTier].priority,
  };
}

export async function estimateWaitTime(tier: TierSlug): Promise<{
  estimatedMinutes: number;
  queueDepth: number;
  displayText: string;
}> {
  const priority = TIERS[tier].priority;

  const queueResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(
      sql`analysis_jobs`
    )
    .where(
      and(
        sql`status = 'queued'`,
        sql`priority >= ${priority}`,
      ),
    );

  const queueDepth = Number(queueResult[0]?.count || 0);

  let estimatedMinutes: number;
  let displayText: string;

  if (tier === "elite") {
    estimatedMinutes = Math.max(15, queueDepth * 5 + 15);
    displayText = estimatedMinutes <= 30 ? "15-30 minutes" : `~${estimatedMinutes} minutes`;
  } else if (tier === "fast_track") {
    estimatedMinutes = Math.max(15, queueDepth * 8 + 15);
    displayText = estimatedMinutes <= 45 ? "15-45 minutes" : `~${estimatedMinutes} minutes`;
  } else {
    const processingResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(sql`analysis_jobs`)
      .where(sql`status IN ('queued', 'processing')`);

    const totalInQueue = Number(processingResult[0]?.count || 0);
    estimatedMinutes = Math.max(30, totalInQueue * 15 + 60);
    const hours = Math.ceil(estimatedMinutes / 60);
    displayText = hours <= 1 ? "~1 hour" : hours >= 5 ? "3-5 hours" : `~${hours} hours`;
  }

  return { estimatedMinutes, queueDepth, displayText };
}

export async function getUserTier(userId: string): Promise<TierSlug> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return (user?.tier as TierSlug) || "community";
}

export function getTiersPublic() {
  return Object.values(TIERS).map(t => ({
    slug: t.slug,
    name: t.name,
    tagline: t.tagline,
    perBidPrice: t.perBidPrice,
    monthlyPrice: t.monthlyPrice,
    monthlyCredits: t.monthlyCredits,
    annualPrice: t.annualPrice,
    annualCredits: t.annualCredits,
    freeBidsPerWeek: t.freeBidsPerWeek,
    estimatedTurnaround: t.estimatedTurnaround,
    features: t.features,
  }));
}
