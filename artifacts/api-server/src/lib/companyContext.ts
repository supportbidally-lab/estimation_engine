import { storage } from "./storage";

export interface CompanyProfileSnapshot {
  raw: any;

  pricing: {
    laborRateLow?: number;
    laborRateHigh?: number;
    markupPercent?: number;
    overheadPercent?: number;
    profitPercent?: number;
  };

  branding: {
    companyName: string;
    companyTagline: string;
    primaryColor: string;
    accentColor: string;
    logoData: string | null;
    logoFileName: string | null;
    contactEmail: string;
    contactPhone: string;
    website: string;
    addressLine: string;
  };

  promptContext: string;
}

const FALLBACK_BRANDING = {
  companyName: "A2Z Millwork Design LLC",
  companyTagline: "AWI Gold Partner",
  primaryColor: "#0D2B45",
  accentColor: "#C9A84C",
  contactEmail: "support@bidally.ai",
  contactPhone: "+1 (512) 547-6984",
  website: "bidally.ai",
};

function toNumber(v: any): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function buildAddressLine(p: any): string {
  if (!p) return "";
  const parts = [p.companyAddress, p.companyCity, p.companyState, p.companyZip]
    .filter(Boolean)
    .map(String);
  return parts.join(", ");
}

function formatList(v: any): string {
  if (!v) return "";
  if (Array.isArray(v)) return v.filter(Boolean).join(", ");
  if (typeof v === "string") return v;
  return "";
}

function formatPastProjects(projects: any): string {
  if (!Array.isArray(projects) || projects.length === 0) return "";
  const lines: string[] = [];
  const top = projects.slice(0, 5);
  for (const p of top) {
    if (!p || typeof p !== "object") continue;
    const bits: string[] = [];
    if (p.name || p.projectName) bits.push(String(p.name || p.projectName));
    if (p.type || p.projectType) bits.push(String(p.type || p.projectType));
    if (p.value || p.contractValue) bits.push(`value: $${p.value || p.contractValue}`);
    if (p.year) bits.push(String(p.year));
    if (p.notes) bits.push(String(p.notes).slice(0, 120));
    if (bits.length) lines.push(`- ${bits.join(" — ")}`);
  }
  return lines.join("\n");
}

function buildPromptContext(p: any): string {
  if (!p) return "";

  const lines: string[] = [];
  lines.push("## SHOP PROFILE (calibrate your output to this manufacturer)");

  if (p.companyName) lines.push(`- Company: ${p.companyName}`);
  if (p.experienceLevel) lines.push(`- Experience tier: ${p.experienceLevel}`);
  if (p.yearsInBusiness) lines.push(`- Years in business: ${p.yearsInBusiness}`);
  if (p.employeeCount) lines.push(`- Team size: ${p.employeeCount}`);
  if (p.annualRevenue) lines.push(`- Annual revenue tier: ${p.annualRevenue}`);

  const specialties = formatList(p.millworkSpecialties);
  if (specialties) lines.push(`- Specialties: ${specialties}`);
  if (p.primaryFocus) lines.push(`- Primary focus: ${p.primaryFocus}`);
  const projectTypes = formatList(p.projectTypes);
  if (projectTypes) lines.push(`- Project types: ${projectTypes}`);
  if (p.typicalProjectSize) lines.push(`- Typical project size: ${p.typicalProjectSize}`);
  if (p.annualProjectVolume) lines.push(`- Annual project volume: ${p.annualProjectVolume}`);

  const opsBits: string[] = [];
  if (p.installationMethod) opsBits.push(`installation ${p.installationMethod}`);
  if (p.cncCapability) opsBits.push(`CNC ${p.cncCapability}`);
  if (p.finishingCapability) opsBits.push(`finishing ${p.finishingCapability}`);
  if (p.deliveryMethod) opsBits.push(`delivery ${p.deliveryMethod}`);
  if (p.unionShop) opsBits.push("union shop");
  if (opsBits.length) lines.push(`- Shop operations: ${opsBits.join(", ")}`);

  const pricingBits: string[] = [];
  const labLow = toNumber(p.laborRateLow);
  const labHigh = toNumber(p.laborRateHigh);
  if (labLow !== undefined && labHigh !== undefined) {
    pricingBits.push(`labor $${labLow}–$${labHigh}/hr`);
  } else if (labLow !== undefined) {
    pricingBits.push(`labor from $${labLow}/hr`);
  }
  const markup = toNumber(p.markupPercent);
  const overhead = toNumber(p.overheadPercent);
  const profit = toNumber(p.profitPercent);
  if (markup !== undefined) pricingBits.push(`markup ${markup}%`);
  if (overhead !== undefined) pricingBits.push(`overhead ${overhead}%`);
  if (profit !== undefined) pricingBits.push(`profit ${profit}%`);
  if (pricingBits.length) lines.push(`- Shop pricing inputs: ${pricingBits.join(", ")}`);

  const past = formatPastProjects(p.pastProjects);
  if (past) {
    lines.push("- Recent comparable projects (use as reference for scope, complexity, pricing patterns):");
    lines.push(past);
  }

  lines.push("");
  lines.push("Use this profile to calibrate detail level, complexity assumptions, and pricing language. Reference the company name in summaries.");

  return lines.join("\n");
}

export function snapshotFromProfile(profile: any): CompanyProfileSnapshot {
  const pricing = {
    laborRateLow: toNumber(profile?.laborRateLow),
    laborRateHigh: toNumber(profile?.laborRateHigh),
    markupPercent: toNumber(profile?.markupPercent),
    overheadPercent: toNumber(profile?.overheadPercent),
    profitPercent: toNumber(profile?.profitPercent),
  };

  const branding = {
    companyName: profile?.companyName || FALLBACK_BRANDING.companyName,
    companyTagline: profile?.brandTagline || FALLBACK_BRANDING.companyTagline,
    primaryColor: profile?.brandPrimaryColor || FALLBACK_BRANDING.primaryColor,
    accentColor: profile?.brandAccentColor || FALLBACK_BRANDING.accentColor,
    logoData: profile?.logoData || null,
    logoFileName: profile?.logoFileName || null,
    contactEmail: profile?.contactEmail || FALLBACK_BRANDING.contactEmail,
    contactPhone: profile?.contactPhone || FALLBACK_BRANDING.contactPhone,
    website: profile?.companyWebsite || FALLBACK_BRANDING.website,
    addressLine: buildAddressLine(profile),
  };

  return {
    raw: profile,
    pricing,
    branding,
    promptContext: buildPromptContext(profile),
  };
}

export const FALLBACK_PROFILE_SNAPSHOT: CompanyProfileSnapshot = snapshotFromProfile(null);

export async function getCompanyProfileSnapshot(
  userId: string | undefined | null,
): Promise<CompanyProfileSnapshot> {
  if (!userId) return FALLBACK_PROFILE_SNAPSHOT;
  try {
    const profile = await storage.getCompanyProfile(userId);
    return snapshotFromProfile(profile);
  } catch {
    return FALLBACK_PROFILE_SNAPSHOT;
  }
}
