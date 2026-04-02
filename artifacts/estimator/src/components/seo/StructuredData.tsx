import { Helmet } from "react-helmet-async";

const DOMAIN = "https://bidally.ai";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://bidally.ai/#organization",
  name: "Bidally AI",
  alternateName: ["Bidally", "Bidally Artificial Intelligence"],
  url: "https://bidally.ai",
  logo: `${DOMAIN}/favicon.svg`,
  description:
    "AI-powered millwork estimating platform. Upload architectural drawings and get complete project intelligence — takeoff, scope of work, RFIs, risk analysis, and bid documents — in minutes.",
  email: "support@bidally.ai",
  telephone: "+1-512-547-6984",
  address: [
    {
      "@type": "PostalAddress",
      streetAddress: "3800 N Lamar Blvd #200",
      addressLocality: "Austin",
      addressRegion: "TX",
      postalCode: "78756",
      addressCountry: "US",
    },
    {
      "@type": "PostalAddress",
      addressLocality: "Windsor",
      addressRegion: "ON",
      addressCountry: "CA",
    },
  ],
  foundingDate: "2020",
  numberOfEmployees: { "@type": "QuantitativeValue", minValue: 5, maxValue: 20 },
  sameAs: ["https://www.a2zmillwork.com"],
  parentOrganization: {
    "@type": "Organization",
    "@id": "https://www.a2zmillwork.com/#organization",
    name: "A2Z Millwork Design LLC",
    url: "https://www.a2zmillwork.com",
    description:
      "Full-service millwork design and estimation firm. AWI Gold Partner, specializing in commercial and architectural millwork across North America.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "3800 N Lamar Blvd #200",
      addressLocality: "Austin",
      addressRegion: "TX",
      postalCode: "78756",
      addressCountry: "US",
    },
  },
};

const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Bidally AI",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Construction Estimating Software",
  operatingSystem: "Web Browser",
  url: "https://bidally.ai",
  description:
    "AI-powered millwork estimating platform that generates quantity takeoffs, scope of work analyses, RFI logs, project intelligence reports, risk assessments, and bid documents from architectural PDF drawings.",
  offers: [
    {
      "@type": "Offer",
      name: "Community Queue",
      price: "0",
      priceCurrency: "USD",
      description: "3 free estimates per week with community priority queue",
    },
    {
      "@type": "Offer",
      name: "Fast Track",
      price: "9.99",
      priceCurrency: "USD",
      description: "Priority processing at $9.99 per bid or $499/month unlimited",
    },
    {
      "@type": "Offer",
      name: "Elite Club",
      price: "17.99",
      priceCurrency: "USD",
      description: "Highest priority with premium features at $17.99 per bid or $999/month unlimited",
    },
  ],
  featureList: [
    "AI-Powered Quantity Takeoff from PDF Drawings",
    "Automated Scope of Work Analysis",
    "RFI Log Generation",
    "Project Intelligence Report",
    "Risk Analysis Report",
    "Online Bid Creator",
    "Pricing Scenario Builder",
    "Custom Estimation Flow Templates",
    "Pricing Database Management",
    "Company Branding & White-Label Reports",
  ],
  screenshot: `${DOMAIN}/favicon.svg`,
  author: {
    "@type": "Organization",
    "@id": "https://www.a2zmillwork.com/#organization",
    name: "A2Z Millwork Design LLC",
  },
  provider: {
    "@type": "Organization",
    "@id": "https://bidally.ai/#organization",
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://bidally.ai/#website",
  name: "Bidally AI",
  alternateName: "Bidally AI Millwork Estimator",
  url: "https://bidally.ai",
  description:
    "AI-powered millwork estimating platform. Upload drawings, get takeoffs, scopes, RFIs, bids, and reports in minutes.",
  publisher: {
    "@type": "Organization",
    "@id": "https://bidally.ai/#organization",
  },
  inLanguage: "en-US",
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What is Bidally AI?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Bidally AI is an AI-powered millwork estimating platform developed by A2Z Millwork Design LLC. It automates quantity takeoffs, scope of work analysis, RFI generation, project intelligence reports, risk assessments, and bid document creation from architectural PDF drawings — delivering results in minutes instead of days.",
      },
    },
    {
      "@type": "Question",
      name: "How does AI-powered millwork estimating work?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Upload your architectural PDF drawings to Bidally AI. Our AI analyzes the drawings and extracts millwork items, dimensions, materials, and specifications. It then generates a complete project intelligence package including quantity takeoff, scope of work, RFI log, risk analysis, cost estimate, and bid-ready documents — all within minutes.",
      },
    },
    {
      "@type": "Question",
      name: "Is Bidally AI free to use?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, Bidally AI offers a free Community Queue tier with 3 estimates per week. For faster processing and premium features, paid tiers include Fast Track ($9.99/bid or $499/month) and Elite Club ($17.99/bid or $999/month).",
      },
    },
    {
      "@type": "Question",
      name: "What types of reports does Bidally AI generate?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Bidally AI generates six types of AI-powered reports: Quantity Takeoff (detailed item counts and measurements), Scope of Work Analysis (comprehensive scope breakdown), RFI Log (request for information items), Project Intelligence Report (executive summary with insights), Risk Analysis Report (risk identification and mitigation), and Online Bid Documents (professional bid proposals).",
      },
    },
    {
      "@type": "Question",
      name: "Who created Bidally AI?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Bidally AI is developed by A2Z Millwork Design LLC, an AWI Gold Partner firm based in Austin, Texas with offices in Windsor, Ontario, Canada. A2Z Millwork Design specializes in commercial and architectural millwork estimation and design.",
      },
    },
    {
      "@type": "Question",
      name: "What file formats does Bidally AI accept?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Bidally AI accepts architectural drawings in PDF format. Simply upload your PDF files and the AI will analyze them to extract millwork-relevant information for estimation.",
      },
    },
  ],
};

const breadcrumbSchema = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export function GlobalStructuredData() {
  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(organizationSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(softwareSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(websiteSchema)}
      </script>
    </Helmet>
  );
}

export function HomeFAQStructuredData() {
  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(faqSchema)}
      </script>
    </Helmet>
  );
}

export function PageBreadcrumbs({
  items,
}: {
  items: { name: string; url: string }[];
}) {
  const fullItems = [{ name: "Home", url: "https://bidally.ai/" }, ...items];
  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(breadcrumbSchema(fullItems))}
      </script>
    </Helmet>
  );
}
