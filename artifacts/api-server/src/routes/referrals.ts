import { Router, type Request, type Response } from "express";
import crypto from "crypto";
import { db, pool, referralCodesTable, referralUsagesTable, specialOffersTable, offerRedemptionsTable } from "@workspace/db";
import { eq, and, desc, sql, gte, lte, or, isNull } from "drizzle-orm";
import { addCredits, type TierSlug, getUserTier } from "../services/tierService";

export const referralsRouter = Router();

function generateReferralCode(userId: string): string {
  const hash = crypto.createHash("sha256").update(userId + Date.now().toString()).digest("hex");
  return "BID-" + hash.substring(0, 8).toUpperCase();
}

referralsRouter.get("/my-code", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const userId = req.user.id;

    let [existing] = await db
      .select()
      .from(referralCodesTable)
      .where(and(eq(referralCodesTable.userId, userId), eq(referralCodesTable.active, true)));

    if (!existing) {
      const code = generateReferralCode(userId);
      try {
        [existing] = await db.insert(referralCodesTable).values({
          userId,
          code,
          rewardType: "credits",
          rewardAmount: 2,
          refereeRewardType: "credits",
          refereeRewardAmount: 3,
        }).returning();
      } catch (insertErr: any) {
        if (insertErr.code === "23505") {
          const retryCode = generateReferralCode(userId + "-retry");
          [existing] = await db.insert(referralCodesTable).values({
            userId,
            code: retryCode,
            rewardType: "credits",
            rewardAmount: 2,
            refereeRewardType: "credits",
            refereeRewardAmount: 3,
          }).returning();
        } else {
          throw insertErr;
        }
      }
    }

    const usages = await db
      .select()
      .from(referralUsagesTable)
      .where(eq(referralUsagesTable.referrerId, userId))
      .orderBy(desc(referralUsagesTable.createdAt));

    res.json({
      code: existing.code,
      rewardAmount: existing.rewardAmount,
      refereeRewardAmount: existing.refereeRewardAmount,
      totalReferrals: existing.usesCount,
      totalCreditsEarned: existing.usesCount * existing.rewardAmount,
      referrals: usages.map((u) => ({
        id: u.id,
        referrerRewardGiven: u.referrerRewardGiven,
        refereeRewardGiven: u.refereeRewardGiven,
        createdAt: u.createdAt,
      })),
    });
  } catch (err: any) {
    console.error("Referral code error:", err);
    res.status(500).json({ error: "Failed to load referral data" });
  }
});

referralsRouter.post("/redeem", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { code } = req.body;

    if (!code || typeof code !== "string") {
      res.status(400).json({ error: "Referral code is required" });
      client.release();
      return;
    }

    const normalizedCode = code.trim().toUpperCase();

    const [referralCode] = await db
      .select()
      .from(referralCodesTable)
      .where(and(eq(referralCodesTable.code, normalizedCode), eq(referralCodesTable.active, true)));

    if (!referralCode) {
      res.status(404).json({ error: "Invalid referral code" });
      client.release();
      return;
    }

    if (referralCode.userId === userId) {
      res.status(400).json({ error: "You cannot use your own referral code" });
      client.release();
      return;
    }

    if (referralCode.maxUses && referralCode.usesCount >= referralCode.maxUses) {
      res.status(400).json({ error: "This referral code has reached its maximum uses" });
      client.release();
      return;
    }

    await client.query("BEGIN");

    try {
      await client.query(
        `INSERT INTO referral_usages (referral_code_id, referrer_id, referee_id, referrer_reward_given, referee_reward_given)
         VALUES ($1, $2, $3, false, false)`,
        [referralCode.id, referralCode.userId, userId]
      );
    } catch (insertErr: any) {
      await client.query("ROLLBACK");
      if (insertErr.code === "23505") {
        res.status(400).json({ error: "You have already used a referral code" });
      } else {
        throw insertErr;
      }
      client.release();
      return;
    }

    await client.query(
      `UPDATE referral_codes SET uses_count = uses_count + 1 WHERE id = $1`,
      [referralCode.id]
    );

    await addCredits(referralCode.userId, "fast_track", referralCode.rewardAmount, {
      description: `Referral bonus — friend joined with your code`,
    });

    await addCredits(userId, "fast_track", referralCode.refereeRewardAmount, {
      description: `Welcome bonus — joined via referral code ${normalizedCode}`,
    });

    await client.query(
      `UPDATE referral_usages SET referrer_reward_given = true, referee_reward_given = true
       WHERE referrer_id = $1 AND referee_id = $2`,
      [referralCode.userId, userId]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      creditsEarned: referralCode.refereeRewardAmount,
      message: `You earned ${referralCode.refereeRewardAmount} free Fast Track credits!`,
    });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Referral redeem error:", err);
    res.status(500).json({ error: "Failed to redeem referral code" });
  } finally {
    client.release();
  }
});

referralsRouter.get("/offers", async (req: Request, res: Response) => {
  try {
    const now = new Date();

    const offers = await db
      .select()
      .from(specialOffersTable)
      .where(
        and(
          eq(specialOffersTable.active, true),
          or(isNull(specialOffersTable.startsAt), lte(specialOffersTable.startsAt, now)),
          or(isNull(specialOffersTable.expiresAt), gte(specialOffersTable.expiresAt, now)),
        ),
      )
      .orderBy(desc(specialOffersTable.createdAt));

    res.json({
      offers: offers.map((o) => ({
        id: o.id,
        name: o.name,
        description: o.description,
        offerType: o.offerType,
        discountPercent: o.discountPercent,
        bonusCredits: o.bonusCredits,
        promoCode: o.promoCode,
        tierRestriction: o.tierRestriction,
        expiresAt: o.expiresAt,
      })),
    });
  } catch (err: any) {
    console.error("Offers error:", err);
    res.status(500).json({ error: "Failed to load offers" });
  }
});

referralsRouter.post("/redeem-offer", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { promoCode } = req.body;

    if (!promoCode || typeof promoCode !== "string") {
      res.status(400).json({ error: "Promo code is required" });
      client.release();
      return;
    }

    const normalizedCode = promoCode.trim().toUpperCase();
    const now = new Date();

    const [offer] = await db
      .select()
      .from(specialOffersTable)
      .where(
        and(
          eq(specialOffersTable.promoCode, normalizedCode),
          eq(specialOffersTable.active, true),
        ),
      );

    if (!offer) {
      res.status(404).json({ error: "Invalid promo code" });
      client.release();
      return;
    }

    if (offer.startsAt && new Date(offer.startsAt) > now) {
      res.status(400).json({ error: "This offer is not yet available" });
      client.release();
      return;
    }

    if (offer.expiresAt && new Date(offer.expiresAt) < now) {
      res.status(400).json({ error: "This offer has expired" });
      client.release();
      return;
    }

    if (offer.maxRedemptions && offer.redemptionCount >= offer.maxRedemptions) {
      res.status(400).json({ error: "This offer has reached its redemption limit" });
      client.release();
      return;
    }

    if (offer.tierRestriction) {
      const userTier = await getUserTier(userId);
      if (userTier !== offer.tierRestriction) {
        res.status(403).json({ error: `This offer is only available for ${offer.tierRestriction.replace("_", " ")} members` });
        client.release();
        return;
      }
    }

    await client.query("BEGIN");

    try {
      await client.query(
        `INSERT INTO offer_redemptions (offer_id, user_id) VALUES ($1, $2)`,
        [offer.id, userId]
      );
    } catch (insertErr: any) {
      await client.query("ROLLBACK");
      if (insertErr.code === "23505") {
        res.status(400).json({ error: "You have already redeemed this offer" });
      } else {
        throw insertErr;
      }
      client.release();
      return;
    }

    await client.query(
      `UPDATE special_offers SET redemption_count = redemption_count + 1 WHERE id = $1`,
      [offer.id]
    );

    if (offer.bonusCredits && offer.bonusCredits > 0) {
      await addCredits(userId, "fast_track", offer.bonusCredits, {
        description: `Promo: ${offer.name} (${normalizedCode})`,
      });
    }

    await client.query("COMMIT");

    res.json({
      success: true,
      bonusCredits: offer.bonusCredits || 0,
      message: `${offer.name} redeemed successfully!${offer.bonusCredits ? ` You earned ${offer.bonusCredits} credits.` : ""}`,
    });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Offer redeem error:", err);
    res.status(500).json({ error: "Failed to redeem offer" });
  } finally {
    client.release();
  }
});
