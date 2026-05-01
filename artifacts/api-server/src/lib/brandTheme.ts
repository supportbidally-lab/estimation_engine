import type { BrandingInput } from "./pdf-builder";

export const DEFAULT_NAVY = "#0D2B45";
export const DEFAULT_GOLD = "#C9A84C";
export const CREAM = "#FAF3E0";
export const LGRAY = "#F4F3EF";
export const WHITE = "#FFFFFF";
export const DARK = "#1a1a18";
export const MID = "#4a4a46";
export const LIGHT_TEXT = "#8a8880";

export const DEFAULT_COMPANY_NAME = "A2Z Millwork Design LLC";
export const DEFAULT_COMPANY_TAGLINE = "AWI Gold Partner";
export const DEFAULT_CONTACT_EMAIL = "support@bidally.ai";
export const DEFAULT_CONTACT_PHONE = "+1 (512) 547-6984";
export const DEFAULT_ADDRESS_LINE = "3800 N Lamar Blvd #200, Austin TX 78756";

export const PLATFORM_NAME = "Bidally AI";
export const PLATFORM_DOMAIN = "bidally.ai";

export interface BrandTheme {
  navy: string;
  gold: string;
  navyHexNoHash: string;
  goldHexNoHash: string;
  companyName: string;
  companyTagline: string;
  contactEmail: string;
  contactPhone: string;
  addressLine: string;
  website: string;
  logoData: string | null;
  refPrefix: string;
}

function normalizeHex(input: string | undefined | null, fallback: string): string {
  const v = (input || "").trim();
  if (!v) return fallback;
  const s = v.startsWith("#") ? v : `#${v}`;
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

function refNumPrefix(name: string): string {
  const cleaned = name.replace(/[^A-Za-z]/g, "").toUpperCase();
  if (!cleaned) return "BID";
  return cleaned.slice(0, 3);
}

export function getThemeForProfile(branding?: BrandingInput | null): BrandTheme {
  const navy = normalizeHex(branding?.primaryColor, DEFAULT_NAVY);
  const gold = normalizeHex(branding?.accentColor, DEFAULT_GOLD);
  const companyName = (branding?.companyName || "").trim() || DEFAULT_COMPANY_NAME;
  return {
    navy,
    gold,
    navyHexNoHash: navy.replace("#", ""),
    goldHexNoHash: gold.replace("#", ""),
    companyName,
    companyTagline: (branding?.companyTagline || "").trim() || DEFAULT_COMPANY_TAGLINE,
    contactEmail: (branding?.contactEmail || "").trim() || DEFAULT_CONTACT_EMAIL,
    contactPhone: (branding?.contactPhone || "").trim() || DEFAULT_CONTACT_PHONE,
    addressLine: (branding?.addressLine || "").trim() || DEFAULT_ADDRESS_LINE,
    website: (branding?.website || "").trim() || PLATFORM_DOMAIN,
    logoData: branding?.logoData || null,
    refPrefix: refNumPrefix(companyName),
  };
}
