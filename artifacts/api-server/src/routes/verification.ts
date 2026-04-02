import { Router, type Request, type Response } from "express";
import { db, usersTable, verificationCodesTable } from "@workspace/db";
import { eq, and, desc, gt, lt, sql } from "drizzle-orm";
import { Resend } from "resend";
import crypto from "crypto";

export const verificationRouter = Router();

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const MAX_ACTIVE_CODES = 3;
const RESEND_COOLDOWN_SECONDS = 60;
const HMAC_SECRET = process.env.SESSION_SECRET || "bidally-otp-hmac-key";

function generateOTP(): string {
  const digits = crypto.randomInt(0, Math.pow(10, OTP_LENGTH));
  return digits.toString().padStart(OTP_LENGTH, "0");
}

function hashOTP(code: string): string {
  return crypto.createHmac("sha256", HMAC_SECRET).update(code).digest("hex");
}

function verifyOTP(inputCode: string, storedHash: string): boolean {
  const inputHash = hashOTP(inputCode);
  const a = Buffer.from(inputHash, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const masked = local.length > 2
    ? local[0] + "*".repeat(local.length - 2) + local[local.length - 1]
    : local[0] + "*";
  return `${masked}@${domain}`;
}

function maskPhone(phone: string): string {
  if (phone.length < 4) return phone;
  return "*".repeat(phone.length - 4) + phone.slice(-4);
}

async function sendOTPEmail(to: string, code: string, type: "email" | "phone"): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const resend = new Resend(apiKey);
  const subject = type === "email"
    ? "Verify Your Email — Bidally AI"
    : "Verify Your Phone Number — Bidally AI";

  const typeLabel = type === "email" ? "email address" : "phone number";

  try {
    await resend.emails.send({
      from: "Bidally AI <noreply@bidally.ai>",
      to: [to],
      subject,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #faf8f5;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="display: inline-block; width: 48px; height: 48px; background: #1a365d; border-radius: 12px; line-height: 48px; color: #c8a951; font-size: 24px; font-weight: bold;">B</div>
            <h2 style="margin: 12px 0 0; color: #1a365d; font-size: 20px;">Bidally <span style="color: #c8a951;">AI</span></h2>
          </div>
          <div style="background: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
            <p style="color: #333; font-size: 15px; margin: 0 0 8px;">Verify your ${typeLabel}</p>
            <p style="color: #666; font-size: 13px; margin: 0 0 24px;">Enter the code below to complete verification. This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
            <div style="text-align: center; margin: 24px 0;">
              <div style="display: inline-block; padding: 16px 40px; background: #f0f4f8; border-radius: 12px; letter-spacing: 8px; font-size: 32px; font-weight: bold; color: #1a365d; font-family: monospace;">
                ${code}
              </div>
            </div>
            <p style="color: #999; font-size: 11px; text-align: center; margin: 24px 0 0;">If you didn't request this code, you can safely ignore this email.</p>
          </div>
          <p style="color: #aaa; font-size: 10px; text-align: center; margin-top: 24px;">A2Z Millwork Design LLC — Bidally AI</p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error("Failed to send OTP email:", err);
    return false;
  }
}

verificationRouter.get("/status", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const [user] = await db
      .select({
        email: usersTable.email,
        emailVerified: usersTable.emailVerified,
        phoneNumber: usersTable.phoneNumber,
        phoneVerified: usersTable.phoneVerified,
      })
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id));

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      data: {
        email: user.email ? maskEmail(user.email) : null,
        emailVerified: user.emailVerified,
        phoneNumber: user.phoneNumber ? maskPhone(user.phoneNumber) : null,
        phoneVerified: user.phoneVerified,
        hasEmail: !!user.email,
        hasPhone: !!user.phoneNumber,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to get verification status" });
  }
});

verificationRouter.post("/send", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { type, phoneNumber } = req.body;

    if (!type || !["email", "phone"].includes(type)) {
      res.status(400).json({ error: "Type must be 'email' or 'phone'" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id));

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    let target: string;

    if (type === "email") {
      if (!user.email) {
        res.status(400).json({ error: "No email address on file" });
        return;
      }
      if (user.emailVerified) {
        res.status(400).json({ error: "Email is already verified" });
        return;
      }
      target = user.email;
    } else {
      const phone = phoneNumber || user.phoneNumber;
      if (!phone) {
        res.status(400).json({ error: "Please provide a phone number" });
        return;
      }

      const cleanPhone = phone.replace(/[^\d+]/g, "");
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        res.status(400).json({ error: "Invalid phone number format" });
        return;
      }

      if (phoneNumber && phoneNumber !== user.phoneNumber) {
        await db.update(usersTable).set({
          phoneNumber: cleanPhone,
          phoneVerified: false,
        }).where(eq(usersTable.id, req.user.id));
      }

      if (user.phoneVerified && cleanPhone === user.phoneNumber) {
        res.status(400).json({ error: "Phone number is already verified" });
        return;
      }

      target = cleanPhone;
    }

    const recentCodes = await db
      .select()
      .from(verificationCodesTable)
      .where(and(
        eq(verificationCodesTable.userId, req.user.id),
        eq(verificationCodesTable.type, type),
        gt(verificationCodesTable.createdAt, new Date(Date.now() - RESEND_COOLDOWN_SECONDS * 1000))
      ))
      .orderBy(desc(verificationCodesTable.createdAt))
      .limit(1);

    if (recentCodes.length > 0) {
      const waitSeconds = Math.ceil(
        (recentCodes[0].createdAt.getTime() + RESEND_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000
      );
      res.status(429).json({
        error: `Please wait ${waitSeconds} seconds before requesting a new code`,
        retryAfter: waitSeconds,
      });
      return;
    }

    const activeCodes = await db
      .select()
      .from(verificationCodesTable)
      .where(and(
        eq(verificationCodesTable.userId, req.user.id),
        eq(verificationCodesTable.type, type),
        eq(verificationCodesTable.verified, false),
        gt(verificationCodesTable.expiresAt, new Date())
      ));

    if (activeCodes.length >= MAX_ACTIVE_CODES) {
      res.status(429).json({ error: "Too many active codes. Please wait for existing codes to expire." });
      return;
    }

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await db.insert(verificationCodesTable).values({
      userId: req.user.id,
      type,
      target,
      code: hashOTP(code),
      expiresAt,
    });

    const emailTarget = type === "email" ? target : user.email;
    if (!emailTarget) {
      res.status(400).json({ error: "No email available to send the code" });
      return;
    }

    const sent = await sendOTPEmail(emailTarget, code, type);
    if (!sent) {
      res.status(500).json({ error: "Failed to send verification code. Please try again." });
      return;
    }

    const maskedTarget = type === "email" ? maskEmail(target) : maskPhone(target);
    const deliveryNote = type === "phone"
      ? ` (SMS not yet configured — code sent to your email ${user.email ? maskEmail(user.email) : ""})`
      : "";

    res.json({
      data: {
        sent: true,
        target: maskedTarget,
        expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
        message: `Verification code sent to ${maskedTarget}${deliveryNote}`,
      },
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    res.status(500).json({ error: "Failed to send verification code" });
  }
});

verificationRouter.post("/check", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { type, code } = req.body;

    if (!type || !["email", "phone"].includes(type)) {
      res.status(400).json({ error: "Type must be 'email' or 'phone'" });
      return;
    }

    if (!code || typeof code !== "string" || code.length !== OTP_LENGTH) {
      res.status(400).json({ error: `Code must be ${OTP_LENGTH} digits` });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const currentTarget = type === "email" ? user.email : user.phoneNumber;

    const updated = await db
      .update(verificationCodesTable)
      .set({ attempts: sql`${verificationCodesTable.attempts} + 1` })
      .where(and(
        eq(verificationCodesTable.userId, req.user.id),
        eq(verificationCodesTable.type, type),
        eq(verificationCodesTable.verified, false),
        gt(verificationCodesTable.expiresAt, new Date()),
        lt(verificationCodesTable.attempts, MAX_ATTEMPTS)
      ))
      .returning();

    if (updated.length === 0) {
      const [exhausted] = await db
        .select()
        .from(verificationCodesTable)
        .where(and(
          eq(verificationCodesTable.userId, req.user.id),
          eq(verificationCodesTable.type, type),
          eq(verificationCodesTable.verified, false),
          gt(verificationCodesTable.expiresAt, new Date())
        ))
        .limit(1);

      if (exhausted && exhausted.attempts >= MAX_ATTEMPTS) {
        res.status(429).json({ error: "Too many attempts. Please request a new code." });
        return;
      }
      res.status(400).json({ error: "No active verification code found. Please request a new one." });
      return;
    }

    const latestCode = updated.reduce((a, b) =>
      new Date(a.createdAt) > new Date(b.createdAt) ? a : b
    );

    if (latestCode.target !== currentTarget) {
      res.status(400).json({ error: "Verification target has changed. Please request a new code." });
      return;
    }

    if (!verifyOTP(code, latestCode.code)) {
      const remaining = MAX_ATTEMPTS - latestCode.attempts;
      res.status(400).json({
        error: remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`
          : "Too many incorrect attempts. Please request a new code.",
        attemptsRemaining: remaining,
      });
      return;
    }

    await db
      .update(verificationCodesTable)
      .set({ verified: true })
      .where(eq(verificationCodesTable.id, latestCode.id));

    const verifiedField = type === "email" ? { emailVerified: true } : { phoneVerified: true };
    await db
      .update(usersTable)
      .set(verifiedField)
      .where(eq(usersTable.id, req.user.id));

    res.json({
      data: {
        verified: true,
        type,
        message: `${type === "email" ? "Email" : "Phone number"} verified successfully!`,
      },
    });
  } catch (err) {
    console.error("Check OTP error:", err);
    res.status(500).json({ error: "Failed to verify code" });
  }
});

verificationRouter.post("/update-phone", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber || typeof phoneNumber !== "string") {
      res.status(400).json({ error: "Phone number is required" });
      return;
    }

    const cleanPhone = phoneNumber.replace(/[^\d+]/g, "");
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      res.status(400).json({ error: "Invalid phone number format" });
      return;
    }

    await db.update(usersTable).set({
      phoneNumber: cleanPhone,
      phoneVerified: false,
    }).where(eq(usersTable.id, req.user.id));

    res.json({
      data: {
        phoneNumber: maskPhone(cleanPhone),
        phoneVerified: false,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to update phone number" });
  }
});
