import { Router, type Request, type Response } from "express";
import { storage } from "../lib/storage";
import { stripeService } from "../lib/stripeService";
import {
  getTiersPublic,
  getUserCredits,
  canProcessBid,
  consumeCredit,
  consumeFreeBid,
  estimateWaitTime,
  addCredits,
  TIERS,
  type TierSlug,
} from "../services/tierService";

export const pricingRouter = Router();

const VALID_TIERS: TierSlug[] = ["community", "fast_track", "elite", "ai_human"];

pricingRouter.get("/tiers", async (_req: Request, res: Response) => {
  try {
    const tiers = getTiersPublic();
    const waitTimes = await Promise.all(
      (["community", "fast_track", "elite"] as TierSlug[]).map(async (slug) => {
        const wait = await estimateWaitTime(slug);
        return { slug, ...wait };
      }),
    );

    res.json({
      tiers,
      currentWaitTimes: Object.fromEntries(waitTimes.map((w) => [w.slug, w])),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.get("/credits", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.json({
      tier: "community",
      credits: 0,
      freeBidsRemaining: 3,
      subscription: null,
      authenticated: false,
    });
    return;
  }

  try {
    const result = await getUserCredits(req.user.id);
    res.json({ ...result, authenticated: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.post("/check-bid", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    const wait = await estimateWaitTime("community");
    res.json({
      allowed: true,
      tier: "community",
      priority: TIERS.community.priority,
      estimatedWait: wait,
      anonymous: true,
    });
    return;
  }

  try {
    const requestedTier = VALID_TIERS.includes(req.body.tier) ? req.body.tier as TierSlug : "community";
    const result = await canProcessBid(req.user.id, requestedTier);
    const wait = await estimateWaitTime(result.tier);

    res.json({
      ...result,
      estimatedWait: wait,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.post("/consume-bid", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.json({ consumed: true, tier: "community", method: "anonymous" });
    return;
  }

  try {
    const tier = VALID_TIERS.includes(req.body.tier) ? req.body.tier as TierSlug : "community";
    const jobId = req.body.jobId;

    if (tier === "community") {
      const consumed = await consumeFreeBid(req.user.id);
      if (!consumed) {
        res.status(403).json({ error: "No free bids remaining this week" });
        return;
      }
      res.json({ consumed: true, tier: "community", method: "free_bid" });
    } else {
      const consumed = await consumeCredit(req.user.id, tier, jobId);
      if (!consumed) {
        res.status(403).json({ error: `No ${TIERS[tier].name} credits remaining` });
        return;
      }
      res.json({ consumed: true, tier, method: "credit" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.post("/purchase", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Please sign in to purchase credits" });
    return;
  }

  try {
    const { tier, plan } = req.body;
    if (!VALID_TIERS.includes(tier) || tier === "community") {
      res.status(400).json({ error: "Invalid tier" });
      return;
    }
    if (tier === "ai_human") {
      res.status(400).json({ error: "The AI + Human Estimator plan requires a consultation. Please schedule a meeting to get started." });
      return;
    }

    const tierDef = TIERS[tier as TierSlug];
    const user = await storage.getUser(req.user.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripeService.createCustomer(user.email || "", user.id);
      await storage.updateUserStripeInfo(user.id, { stripeCustomerId: customer.id });
      customerId = customer.id;
    }

    const proto = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers["host"] || "localhost";
    const origin = `${proto}://${host}`;

    let mode: "payment" | "subscription" = "payment";
    let lineItems: any[];
    let metadata: Record<string, string> = {
      userId: user.id,
      tier,
      plan: plan || "single",
    };

    if (plan === "single") {
      const amount = Math.round((tierDef.perBidPrice || 0) * 100);
      lineItems = [{
        price_data: {
          currency: "usd",
          product_data: {
            name: `${tierDef.name} — Single Estimate`,
            description: `One AI-powered millwork estimate with ${tierDef.name} priority`,
          },
          unit_amount: amount,
        },
        quantity: 1,
      }];
      metadata.credits = "1";
    } else if (plan === "monthly") {
      mode = "subscription";
      const amount = Math.round((tierDef.monthlyPrice || 0) * 100);
      lineItems = [{
        price_data: {
          currency: "usd",
          product_data: {
            name: `${tierDef.name} — Monthly Plan`,
            description: `${tierDef.monthlyCredits} estimates per month`,
          },
          unit_amount: amount,
          recurring: { interval: "month" as const },
        },
        quantity: 1,
      }];
      metadata.credits = String(tierDef.monthlyCredits || 0);
      metadata.billingCycle = "monthly";
    } else if (plan === "annual") {
      mode = "subscription";
      const amount = Math.round((tierDef.annualPrice || 0) * 100);
      lineItems = [{
        price_data: {
          currency: "usd",
          product_data: {
            name: `${tierDef.name} — Annual Plan`,
            description: `${tierDef.annualCredits} estimates per year, credits carry over monthly`,
          },
          unit_amount: amount,
          recurring: { interval: "year" as const },
        },
        quantity: 1,
      }];
      metadata.credits = String(tierDef.annualCredits || 0);
      metadata.billingCycle = "annual";
      metadata.carryOver = "true";
    } else {
      res.status(400).json({ error: "Invalid plan type. Use: single, monthly, or annual" });
      return;
    }

    const { getUncachableStripeClient } = await import("../lib/stripeClient");
    const stripe = await getUncachableStripeClient();

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: lineItems,
      mode,
      success_url: `${origin}/estimator/pricing?checkout=success&tier=${tier}&plan=${plan}`,
      cancel_url: `${origin}/estimator/pricing?checkout=cancel`,
      metadata,
    });

    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.post("/provision-credits", async (req: Request, res: Response) => {
  const internalSecret = req.headers["x-internal-secret"];
  if (internalSecret !== process.env.SESSION_SECRET) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  try {
    const { userId, tier, credits, plan, billingCycle, stripePaymentId, stripeSubscriptionId } = req.body;

    if (!userId || !tier || !credits) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const now = new Date();
    let periodEnd: Date;
    let carryOver = false;

    if (billingCycle === "annual") {
      periodEnd = new Date(now);
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      carryOver = true;
    } else if (billingCycle === "monthly") {
      periodEnd = new Date(now);
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    } else {
      periodEnd = new Date(now);
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    }

    await addCredits(userId, tier as TierSlug, Number(credits), {
      subscriptionType: plan || "one-time",
      billingCycle: billingCycle || "one-time",
      stripeSubscriptionId,
      periodStart: now,
      periodEnd,
      carryOver,
      stripePaymentId,
      description: `${plan || "one-time"} purchase — ${TIERS[tier as TierSlug]?.name || tier}`,
    });

    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.get("/wait-time/:tier", async (req: Request, res: Response) => {
  try {
    const tier = VALID_TIERS.includes(req.params.tier as TierSlug)
      ? (req.params.tier as TierSlug)
      : "community";
    const result = await estimateWaitTime(tier);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

pricingRouter.get("/transactions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { db, creditTransactionsTable } = await import("@workspace/db");
    const { eq, desc } = await import("drizzle-orm");

    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const transactions = await db
      .select()
      .from(creditTransactionsTable)
      .where(eq(creditTransactionsTable.userId, req.user.id))
      .orderBy(desc(creditTransactionsTable.createdAt))
      .limit(limit);

    res.json({ transactions });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
