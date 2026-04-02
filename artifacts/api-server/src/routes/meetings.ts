import { Router, type Request, type Response } from "express";
import { Resend } from "resend";

export const meetingsRouter = Router();

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const VALID_MEETING_TYPES = new Set(["video", "phone", "consultation"]);
const VALID_TOPICS = new Set([
  "General Questions",
  "Platform Demo & Walkthrough",
  "Pricing & Plans",
  "Enterprise Solutions",
  "AI Takeoff & Estimating Tools",
  "Team & Account Setup",
  "Custom Integration Needs",
  "Partnership Opportunities",
  "Technical Support",
  "Other",
]);
const VALID_TIMES = new Set([
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
  "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
  "5:00 PM",
]);

const recentRequests = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 3;

function isRateLimited(email: string): boolean {
  const now = Date.now();
  const key = email.toLowerCase();
  const timestamps = recentRequests.get(key) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  recentRequests.set(key, recent);
  if (recent.length >= RATE_LIMIT_MAX) return true;
  recent.push(now);
  recentRequests.set(key, recent);
  return false;
}

meetingsRouter.post("/schedule", async (req: Request, res: Response) => {
  const {
    firstName, lastName, email, phone, company,
    topic, meetingType, preferredDate, preferredTime, message,
  } = req.body;

  if (!firstName || !email || !topic || !preferredDate || !preferredTime) {
    res.status(400).json({ error: "Missing required fields: firstName, email, topic, preferredDate, preferredTime" });
    return;
  }

  if (typeof firstName !== "string" || firstName.length > 100) {
    res.status(400).json({ error: "Invalid first name" });
    return;
  }
  if (lastName && (typeof lastName !== "string" || lastName.length > 100)) {
    res.status(400).json({ error: "Invalid last name" });
    return;
  }
  if (phone && (typeof phone !== "string" || phone.length > 30)) {
    res.status(400).json({ error: "Invalid phone number" });
    return;
  }
  if (company && (typeof company !== "string" || company.length > 200)) {
    res.status(400).json({ error: "Invalid company name" });
    return;
  }
  if (message && (typeof message !== "string" || message.length > 2000)) {
    res.status(400).json({ error: "Message too long (max 2000 characters)" });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (typeof email !== "string" || email.length > 254 || !emailRegex.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }

  if (!VALID_MEETING_TYPES.has(meetingType)) {
    res.status(400).json({ error: "Invalid meeting type" });
    return;
  }
  if (!VALID_TOPICS.has(topic)) {
    res.status(400).json({ error: "Invalid meeting topic" });
    return;
  }
  if (!VALID_TIMES.has(preferredTime)) {
    res.status(400).json({ error: "Invalid preferred time" });
    return;
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(preferredDate)) {
    res.status(400).json({ error: "Invalid date format" });
    return;
  }
  const parsedDate = new Date(preferredDate + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  if (isNaN(parsedDate.getTime()) || parsedDate <= now) {
    res.status(400).json({ error: "Preferred date must be in the future" });
    return;
  }
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 90);
  if (parsedDate > maxDate) {
    res.status(400).json({ error: "Preferred date must be within 90 days" });
    return;
  }

  if (isRateLimited(email)) {
    res.status(429).json({ error: "Too many meeting requests. Please try again later." });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Email service not configured" });
    return;
  }

  const resend = new Resend(apiKey);

  const safeName = escapeHtml([firstName, lastName].filter(Boolean).join(" "));
  const safeFirstName = escapeHtml(firstName);
  const safeEmail = escapeHtml(email);
  const safePhone = phone ? escapeHtml(phone) : "";
  const safeCompany = company ? escapeHtml(company) : "";
  const safeTopic = escapeHtml(topic);
  const safeDate = escapeHtml(preferredDate);
  const safeTime = escapeHtml(preferredTime);
  const safeMessage = message ? escapeHtml(message) : "";

  const meetingTypeLabel =
    meetingType === "phone" ? "Phone Call (15 min)" :
    meetingType === "consultation" ? "In-Depth Consultation (60 min)" :
    "Video Call (30 min)";

  const internalHtml = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 24px; background: #faf8f5;">
      <div style="text-align: center; margin-bottom: 32px;">
        <div style="display: inline-block; width: 48px; height: 48px; background: #1a365d; border-radius: 12px; line-height: 48px; color: #c8a951; font-size: 24px; font-weight: bold;">B</div>
        <h2 style="margin: 12px 0 0; color: #1a365d; font-size: 20px;">New Meeting Request</h2>
      </div>
      <div style="background: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #888; width: 140px;">Name</td><td style="padding: 8px 0; color: #333; font-weight: 600;">${safeName}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Email</td><td style="padding: 8px 0; color: #333;"><a href="mailto:${safeEmail}" style="color: #1a365d;">${safeEmail}</a></td></tr>
          ${safePhone ? `<tr><td style="padding: 8px 0; color: #888;">Phone</td><td style="padding: 8px 0; color: #333;">${safePhone}</td></tr>` : ""}
          ${safeCompany ? `<tr><td style="padding: 8px 0; color: #888;">Company</td><td style="padding: 8px 0; color: #333;">${safeCompany}</td></tr>` : ""}
          <tr><td style="padding: 8px 0; color: #888;">Meeting Type</td><td style="padding: 8px 0; color: #333;">${meetingTypeLabel}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Topic</td><td style="padding: 8px 0; color: #333; font-weight: 600;">${safeTopic}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Preferred Date</td><td style="padding: 8px 0; color: #333;">${safeDate}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Preferred Time</td><td style="padding: 8px 0; color: #333;">${safeTime} CST</td></tr>
        </table>
        ${safeMessage ? `<div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #eee;"><p style="color: #888; font-size: 12px; margin: 0 0 8px;">Additional Details:</p><p style="color: #333; font-size: 14px; margin: 0; white-space: pre-wrap;">${safeMessage}</p></div>` : ""}
      </div>
      <p style="color: #999; font-size: 11px; text-align: center; margin-top: 16px;">This request was submitted through bidally.ai</p>
    </div>
  `;

  const confirmationHtml = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #faf8f5;">
      <div style="text-align: center; margin-bottom: 32px;">
        <div style="display: inline-block; width: 48px; height: 48px; background: #1a365d; border-radius: 12px; line-height: 48px; color: #c8a951; font-size: 24px; font-weight: bold;">B</div>
        <h2 style="margin: 12px 0 0; color: #1a365d; font-size: 20px;">Bidally <span style="color: #c8a951;">AI</span></h2>
      </div>
      <div style="background: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
        <h3 style="color: #1a365d; margin: 0 0 12px; font-size: 18px;">Meeting Request Received!</h3>
        <p style="color: #555; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
          Hi ${safeFirstName}, thanks for reaching out! We've received your meeting request and will confirm a time within one business day.
        </p>
        <div style="background: #f4f1ec; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
          <p style="margin: 0 0 6px; font-size: 13px; color: #888;">Your Request Summary</p>
          <p style="margin: 4px 0; font-size: 14px; color: #333;"><strong>Topic:</strong> ${safeTopic}</p>
          <p style="margin: 4px 0; font-size: 14px; color: #333;"><strong>Type:</strong> ${meetingTypeLabel}</p>
          <p style="margin: 4px 0; font-size: 14px; color: #333;"><strong>Preferred:</strong> ${safeDate} at ${safeTime} CST</p>
        </div>
        <p style="color: #888; font-size: 12px; margin: 0;">
          In the meantime, feel free to explore our <a href="https://bidally.ai/learn" style="color: #1a365d;">Learning Center</a> or reply to this email with any additional questions.
        </p>
      </div>
      <div style="text-align: center; margin-top: 24px;">
        <p style="color: #aaa; font-size: 11px; margin: 0;">A2Z Millwork Design LLC — Austin, TX &amp; Windsor, ON</p>
        <p style="color: #aaa; font-size: 11px; margin: 4px 0;">
          <a href="https://bidally.ai" style="color: #c8a951;">bidally.ai</a> · <a href="tel:+15125476984" style="color: #888;">+1 (512) 547-6984</a>
        </p>
      </div>
    </div>
  `;

  try {
    await Promise.all([
      resend.emails.send({
        from: "Bidally AI <noreply@bidally.ai>",
        to: ["support@bidally.ai"],
        subject: `Meeting Request: ${safeTopic} — ${safeName}`,
        html: internalHtml,
        replyTo: email,
      }),
      resend.emails.send({
        from: "Bidally AI <noreply@bidally.ai>",
        to: [email],
        subject: "Meeting Request Received — Bidally AI",
        html: confirmationHtml,
      }),
    ]);

    res.json({ message: "Meeting scheduled successfully" });
  } catch (err: any) {
    console.error("Meeting email error:", err);
    res.status(500).json({ error: "Failed to send meeting request. Please try again." });
  }
});
