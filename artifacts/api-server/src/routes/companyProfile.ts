import { Router, type IRouter, type Request, type Response } from 'express';
import { storage } from '../lib/storage';
import { db, companyProfilesTable } from '@workspace/db';
import { eq } from 'drizzle-orm';

export const companyProfileRouter: IRouter = Router();

const VALID_STEPS = ['company', 'specialties', 'operations', 'software', 'pricing', 'history'] as const;

const ALLOWED_FIELDS_PER_STEP: Record<string, string[]> = {
  company: [
    'companyName', 'companyWebsite', 'yearsInBusiness', 'employeeCount',
    'annualRevenue', 'companyAddress', 'companyCity', 'companyState',
    'companyZip', 'contactPhone', 'contactEmail', 'experienceLevel',
  ],
  specialties: [
    'millworkSpecialties', 'primaryFocus', 'projectTypes',
    'typicalProjectSize', 'annualProjectVolume',
  ],
  operations: [
    'installationMethod', 'submittalsMethod', 'cncCapability',
    'deliveryMethod', 'finishingCapability', 'warehouseSpace', 'unionShop',
  ],
  software: [
    'estimatingSoftware', 'cadSoftware', 'projectMgmtSoftware',
    'accountingSoftware', 'otherSoftware',
  ],
  pricing: [
    'laborRateLow', 'laborRateHigh', 'markupPercent',
    'overheadPercent', 'profitPercent',
  ],
  history: ['pastProjects', 'pastProjectFiles'],
};

function pickAllowedFields(step: string, data: Record<string, any>): Record<string, any> {
  const allowed = ALLOWED_FIELDS_PER_STEP[step];
  if (!allowed) return {};
  const result: Record<string, any> = {};
  for (const key of allowed) {
    if (data[key] !== undefined) result[key] = data[key];
  }
  return result;
}

companyProfileRouter.get('/company-profile', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const profile = await storage.getCompanyProfile(req.user.id);
  res.json({ data: profile });
});

companyProfileRouter.put('/company-profile', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const { step, data } = req.body;
    if (!step || !data || typeof data !== 'object') {
      res.status(400).json({ error: 'Missing step or data' });
      return;
    }

    if (!VALID_STEPS.includes(step)) {
      res.status(400).json({ error: 'Invalid step' });
      return;
    }

    const sanitizedData = pickAllowedFields(step, data);

    const existing = await storage.getCompanyProfile(req.user.id);
    const currentSteps: string[] = (existing?.completedSteps as string[]) || [];
    const updatedSteps = currentSteps.includes(step) ? currentSteps : [...currentSteps, step];

    const setupComplete = VALID_STEPS.every(s => updatedSteps.includes(s));

    const profile = await storage.upsertCompanyProfile(req.user.id, {
      ...sanitizedData,
      completedSteps: updatedSteps,
      setupComplete,
    });

    res.json({ data: profile, setupComplete });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Company profile save failed');
    res.status(500).json({ error: 'Failed to save profile' });
  }
});

companyProfileRouter.get('/company-profile/branding', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const profile = await storage.getCompanyProfile(req.user.id);
  if (!profile) {
    res.json({ data: null });
    return;
  }

  res.json({
    data: {
      companyName: profile.companyName,
      companyWebsite: profile.companyWebsite,
      logoData: (profile as any).logoData || null,
      logoFileName: (profile as any).logoFileName || null,
      brandPrimaryColor: (profile as any).brandPrimaryColor || null,
      brandAccentColor: (profile as any).brandAccentColor || null,
      brandFont: (profile as any).brandFont || null,
      brandTagline: (profile as any).brandTagline || null,
    },
  });
});

companyProfileRouter.put('/company-profile/branding', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
  const {
    logoData, logoFileName, brandPrimaryColor, brandAccentColor,
    brandFont, brandTagline,
  } = req.body;

  if (logoData && typeof logoData === 'string' && logoData.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Logo data too large (max 2MB)' });
    return;
  }
  const VALID_FONTS = ['inter','roboto','playfair','montserrat','lato','open-sans','merriweather','poppins','georgia','arial'];
  if (brandFont && !VALID_FONTS.includes(brandFont)) {
    res.status(400).json({ error: 'Invalid font selection' });
    return;
  }
  const colorRegex = /^#[0-9a-fA-F]{3,8}$/;
  if (brandPrimaryColor && !colorRegex.test(brandPrimaryColor)) {
    res.status(400).json({ error: 'Invalid primary color format' });
    return;
  }
  if (brandAccentColor && !colorRegex.test(brandAccentColor)) {
    res.status(400).json({ error: 'Invalid accent color format' });
    return;
  }
  if (brandTagline && typeof brandTagline === 'string' && brandTagline.length > 200) {
    res.status(400).json({ error: 'Tagline too long (max 200 characters)' });
    return;
  }

  const existing = await storage.getCompanyProfile(req.user.id);
  if (!existing) {
    res.status(404).json({ error: 'Company profile not found. Complete company setup first.' });
    return;
  }

  const updateData: Record<string, any> = {};
  if (logoData !== undefined) updateData.logoData = logoData;
  if (logoFileName !== undefined) updateData.logoFileName = logoFileName;
  if (brandPrimaryColor !== undefined) updateData.brandPrimaryColor = brandPrimaryColor;
  if (brandAccentColor !== undefined) updateData.brandAccentColor = brandAccentColor;
  if (brandFont !== undefined) updateData.brandFont = brandFont;
  if (brandTagline !== undefined) updateData.brandTagline = brandTagline;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: 'No valid fields provided' });
    return;
  }

  const [updated] = await db
    .update(companyProfilesTable)
    .set(updateData)
    .where(eq(companyProfilesTable.userId, req.user.id))
    .returning();

  res.json({
    data: {
      companyName: updated.companyName,
      companyWebsite: updated.companyWebsite,
      logoData: (updated as any).logoData,
      logoFileName: (updated as any).logoFileName,
      brandPrimaryColor: (updated as any).brandPrimaryColor,
      brandAccentColor: (updated as any).brandAccentColor,
      brandFont: (updated as any).brandFont,
      brandTagline: (updated as any).brandTagline,
    },
  });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Branding save failed');
    res.status(500).json({ error: 'Failed to save branding' });
  }
});

companyProfileRouter.post('/company-profile/fetch-website', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { url } = req.body;
  if (!url || typeof url !== 'string' || url.length > 500) {
    res.status(400).json({ error: 'A valid URL is required' });
    return;
  }

  try {
    let fetchUrl = url.trim();
    if (!fetchUrl.startsWith('http')) fetchUrl = 'https://' + fetchUrl;

    let parsed: URL;
    try { parsed = new URL(fetchUrl); } catch { res.status(400).json({ error: 'Invalid URL format' }); return; }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      res.status(400).json({ error: 'Only http/https URLs are allowed' });
      return;
    }

    const hostname = parsed.hostname.toLowerCase();
    const blockedPatterns = [
      /^localhost$/i, /^127\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./,
      /^0\./, /^169\.254\./, /^\[::1\]$/, /^\[fc/, /^\[fd/, /^\[fe80/,
      /\.internal$/, /\.local$/, /^metadata\.google\./,
    ];
    if (blockedPatterns.some(p => p.test(hostname))) {
      res.status(400).json({ error: 'This URL is not allowed' });
      return;
    }

    const response = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'Bidally-Bot/1.0' },
      signal: AbortSignal.timeout(10000),
    });

    const html = await response.text();

    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() || null;

    const description = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1]?.trim()
      || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i)?.[1]?.trim()
      || null;

    const ogImage = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i)?.[1]
      || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["']/i)?.[1]
      || null;

    const favicon = html.match(/<link[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*href=["']([^"']*)["']/i)?.[1] || null;

    const themeColor = html.match(/<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']*)["']/i)?.[1]
      || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']theme-color["']/i)?.[1]
      || null;

    let logoUrl = ogImage || favicon;
    if (logoUrl && !logoUrl.startsWith('http')) {
      const baseOrigin = new URL(fetchUrl).origin;
      logoUrl = logoUrl.startsWith('/') ? baseOrigin + logoUrl : baseOrigin + '/' + logoUrl;
    }

    res.json({
      data: {
        title,
        description,
        logoUrl,
        themeColor,
        favicon: favicon ? (favicon.startsWith('http') ? favicon : new URL(fetchUrl).origin + (favicon.startsWith('/') ? '' : '/') + favicon) : null,
      },
    });
  } catch (err: any) {
    res.status(400).json({ error: 'Could not fetch website. Check the URL and try again.' });
  }
});
