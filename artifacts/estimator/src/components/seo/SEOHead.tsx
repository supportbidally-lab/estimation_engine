import { Helmet } from "react-helmet-async";

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonical?: string;
  type?: "website" | "article" | "product";
  image?: string;
  noindex?: boolean;
}

const SITE_NAME = "Bidally AI";
const DEFAULT_DESCRIPTION =
  "AI-powered millwork estimating platform by A2Z Millwork Design LLC. Upload architectural drawings and get complete project intelligence — takeoff, scope of work, RFIs, risk analysis, cost estimates, and bid documents — in minutes, not days.";
const DOMAIN = "https://bidally.ai";
const DEFAULT_IMAGE = `${DOMAIN}/favicon.svg`;

export function SEOHead({
  title,
  description = DEFAULT_DESCRIPTION,
  canonical,
  type = "website",
  image = DEFAULT_IMAGE,
  noindex = false,
}: SEOHeadProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — AI-Powered Millwork Estimating Platform`;
  const canonicalUrl = canonical ? `${DOMAIN}${canonical}` : undefined;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Bidally AI — AI-Powered Millwork Estimating Platform" />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:locale" content="en_US" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content="Bidally AI — AI-Powered Millwork Estimating Platform" />
    </Helmet>
  );
}
