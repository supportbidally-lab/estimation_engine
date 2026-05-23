import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Card, CardContent } from "@/components/ui";
import {
  Play, Clock, BookOpen, ChevronRight, ArrowRight, CheckCircle2,
  Upload, Layers, FileText, BarChart3, DollarSign, Shield,
  Zap, Lightbulb, HelpCircle, Rocket, Brain,
  FileSpreadsheet, Package, Star,
  Building2, Ruler, Wrench, PenTool, Eye, ChevronDown
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";

interface TutorialVideo {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: "getting-started" | "tools" | "advanced" | "workflows";
  thumbnail: string;
}

const tutorials: TutorialVideo[] = [
  {
    id: "vid-1",
    title: "Getting Started with Bidally AI",
    description: "A complete walkthrough of the estimation wizard — from uploading your first set of architectural drawings to receiving your complete project intelligence package.",
    duration: "4:30",
    category: "getting-started",
    thumbnail: "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=640&q=80",
  },
  {
    id: "vid-2",
    title: "How AI Reads Your Floor Plans",
    description: "See how our AI engine identifies building levels, rooms, and individual millwork items from your uploaded PDFs — just like a senior estimator would.",
    duration: "3:15",
    category: "getting-started",
    thumbnail: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=640&q=80",
  },
  {
    id: "vid-3",
    title: "Online Scope of Work — Level → Room → Item",
    description: "Learn how the structured scope extraction works: each building level is broken down into rooms, and every millwork item is catalogued with quantity, unit, and base hours.",
    duration: "5:00",
    category: "tools",
    thumbnail: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=640&q=80",
  },
  {
    id: "vid-4",
    title: "Online Takeoff — Understanding Drawing Types",
    description: "How the engine processes Floor Plans, RCPs (Reflected Ceiling Plans), Elevations, and Finish Schedules to build a comprehensive millwork takeoff.",
    duration: "4:00",
    category: "tools",
    thumbnail: "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=640&q=80",
  },
  {
    id: "vid-5",
    title: "RFI Generation & Risk Analysis",
    description: "Understand how the AI identifies missing info, ambiguous details, and coordination gaps — and generates targeted RFIs and risk flags before you even start bidding.",
    duration: "3:45",
    category: "tools",
    thumbnail: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=640&q=80",
  },
  {
    id: "vid-6",
    title: "Online Bid Creator — Pricing with Confidence",
    description: "Master the bid creator: AI scope extraction, cost buildup by complexity, professional bid packages — letter, detailed estimate, scope summary, and hardware schedule.",
    duration: "5:30",
    category: "tools",
    thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=640&q=80",
  },
  {
    id: "vid-7",
    title: "Setting Up Your Company Profile",
    description: "Configure your labor rates, markups, specialties, and company details so every AI estimate is calibrated to your actual costs — not generic defaults.",
    duration: "3:00",
    category: "getting-started",
    thumbnail: "https://images.unsplash.com/photo-1553877522-43269d4ea984?w=640&q=80",
  },
  {
    id: "vid-8",
    title: "Project Intelligence Report Deep Dive",
    description: "Navigate the 10-section executive analysis: project crux summary, complexity rating, scope breakdown, drawing coverage matrix, and aggregate quality scores.",
    duration: "4:15",
    category: "advanced",
    thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=640&q=80",
  },
  {
    id: "vid-9",
    title: "Multi-Page PDF Processing",
    description: "Tips for uploading multi-page PDFs with floor plans, elevations, sections, and detail sheets — and how the AI cross-references between drawing types for the most complete takeoff.",
    duration: "2:45",
    category: "advanced",
    thumbnail: "https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?w=640&q=80",
  },
  {
    id: "vid-10",
    title: "From Ballpark to Binding Quote — The A2Z Process",
    description: "What happens after the AI estimate: how A2Z's estimating team manually reviews your drawings and delivers a binding revised proposal within 24 hours.",
    duration: "3:00",
    category: "workflows",
    thumbnail: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=640&q=80",
  },
  {
    id: "vid-11",
    title: "Tier Comparison: Community vs Fast Track vs Elite",
    description: "Understand the differences between processing tiers — queue priority, bid credits, turnaround time, and when to upgrade for time-sensitive deadlines.",
    duration: "2:30",
    category: "workflows",
    thumbnail: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=640&q=80",
  },
  {
    id: "vid-12",
    title: "Excel Workbook & CSV Exports",
    description: "A guide to your generated outputs — understanding the takeoff Excel, BOM CSV, scope PDF, and bid packages and how to customize them for your bidding process.",
    duration: "4:00",
    category: "advanced",
    thumbnail: "https://images.unsplash.com/photo-1543286386-713bdd548da4?w=640&q=80",
  },
];

const videoCategories = [
  { key: "all", label: "All Tutorials" },
  { key: "getting-started", label: "Getting Started" },
  { key: "tools", label: "AI Tools" },
  { key: "advanced", label: "Advanced" },
  { key: "workflows", label: "Workflows" },
];

const categoryColors: Record<string, string> = {
  "getting-started": "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  tools: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  advanced: "bg-amber-500/10 text-amber-700 border-amber-200",
  workflows: "bg-violet-500/10 text-violet-700 border-violet-200",
};

const categoryLabels: Record<string, string> = {
  "getting-started": "Getting Started",
  tools: "AI Tools",
  advanced: "Advanced",
  workflows: "Workflows",
};

const aiTools = [
  {
    icon: Package,
    title: "Online Takeoff",
    tagline: "Never miss a line item again",
    description: "AI-powered quantity extraction from your uploaded drawings — floor plans, RCPs, elevations, and finish schedules. Every millwork item identified, measured, and categorised with confidence scores.",
    features: ["PDF takeoff report", "Excel BOM + CSV export", "Confidence scoring per item", "Hardware schedule", "Missing info alerts"],
    link: "/takeoff",
    color: "from-emerald-500/10 to-emerald-500/5",
    iconColor: "text-emerald-600",
  },
  {
    icon: Layers,
    title: "Scope of Work Analysis",
    tagline: "Airtight scope in minutes",
    description: "Structured Floor → Room → Cabinet breakdown with categories, quantities, dimensions (L/W/H), and base shop hours. Know exactly what gets built, what's excluded, and where conflicts hide.",
    features: ["Hierarchical scope tree", "Room-by-room breakdown", "Base hour estimates", "Inclusion/exclusion clarity", "Conflict detection"],
    link: "/scope-of-work",
    color: "from-emerald-500/10 to-emerald-500/5",
    iconColor: "text-emerald-600",
  },
  {
    icon: FileText,
    title: "RFI Generation",
    tagline: "Ask the right questions first",
    description: "Automatic identification of missing information, ambiguous details, and coordination gaps — each RFI directed to the right consultant with priority and issue type.",
    features: ["Auto-generated RFIs", "Priority classification", "Consultant routing", "Issue categorisation", "Exportable RFI log"],
    link: "/rfi-log",
    color: "from-orange-500/10 to-orange-500/5",
    iconColor: "text-orange-600",
  },
  {
    icon: BarChart3,
    title: "Project Intelligence Report",
    tagline: "See the full picture before you bid",
    description: "10-section executive analysis: project crux summary, complexity rating, scope breakdown, drawing coverage matrix, and aggregate quality scores.",
    features: ["Executive summary", "Complexity rating", "Drawing coverage matrix", "Quality scores", "Risk indicators"],
    link: "/project-report",
    color: "from-violet-500/10 to-violet-500/5",
    iconColor: "text-violet-600",
  },
  {
    icon: DollarSign,
    title: "Online Bid Creator",
    tagline: "Price with confidence",
    description: "AI scope extraction with pricing engine, cost buildup by complexity, and professional bid package — letter, detailed estimate, scope summary, and hardware schedule.",
    features: ["Professional bid letter", "Detailed cost breakdown", "Scope summary", "Hardware schedule", "Multiple pricing scenarios"],
    link: "/bid-creator",
    color: "from-amber-500/10 to-amber-500/5",
    iconColor: "text-amber-600",
  },
  {
    icon: Shield,
    title: "Risk Analysis Report",
    tagline: "Catch problems before they cost you",
    description: "Proactive risk flags for coordination issues, material risks, long-lead items, MEP conflicts, and constructability concerns — with mitigation strategies for each.",
    features: ["Risk classification", "Severity scoring", "Mitigation strategies", "MEP coordination flags", "Long-lead item alerts"],
    link: "/risk-analysis",
    color: "from-red-500/10 to-red-500/5",
    iconColor: "text-red-600",
  },
];

const quickStartSteps = [
  {
    step: "01",
    title: "Create Your Free Account",
    description: "Sign up in seconds — no credit card required. You get 3 free estimates per week on the Community Queue tier.",
    icon: Rocket,
  },
  {
    step: "02",
    title: "Set Up Your Company Profile",
    description: "Enter your labour rates, markups, specialties, and company details so every estimate is calibrated to your actual costs.",
    icon: Building2,
  },
  {
    step: "03",
    title: "Upload Architectural Drawings",
    description: "Drop your PDFs — floor plans, RCPs, elevations, detail sheets. Multi-page documents are fully supported. Any standard construction document format.",
    icon: Upload,
  },
  {
    step: "04",
    title: "AI Analyses Your Drawings",
    description: "Our AI engine reads every sheet like a senior estimator — extracting levels, rooms, millwork items, quantities, and cross-referencing between drawings to flag gaps.",
    icon: Brain,
  },
  {
    step: "05",
    title: "Download Your Intelligence Package",
    description: "Receive your complete package: Takeoff PDF, Scope Analysis, RFI Log, Risk Report, Project Intelligence Report, and Bid Package — ready to send or present.",
    icon: FileSpreadsheet,
  },
];

const bestPractices = [
  {
    icon: Upload,
    title: "Upload Complete Drawing Sets",
    tip: "Include floor plans, RCPs, elevations, sections, AND detail sheets. The more drawing types you provide, the more comprehensive your takeoff will be.",
  },
  {
    icon: Ruler,
    title: "Ensure Drawings Are to Scale",
    tip: "AI works best with scaled drawings. If your PDFs are not to scale, include a scale reference or dimension callouts on the sheets.",
  },
  {
    icon: Eye,
    title: "Use High-Resolution PDFs",
    tip: "Clear, high-resolution PDFs produce significantly better results. Avoid scanning printed copies — use native digital PDFs from your CAD software when possible.",
  },
  {
    icon: Building2,
    title: "Set Up Your Profile First",
    tip: "Your labour rates, markups, and specialties directly affect estimate accuracy. Complete your company profile before running your first analysis.",
  },
  {
    icon: PenTool,
    title: "Include Finish Schedules",
    tip: "Finish schedules help the AI determine material types, AWI grades, and finish requirements — producing more accurate cost estimates.",
  },
  {
    icon: Wrench,
    title: "Review RFIs Before Bidding",
    tip: "The generated RFI log highlights missing information that could impact your bid. Address these gaps before submitting to avoid costly assumptions.",
  },
];

const faqItems = [
  {
    q: "What file formats does Bidally AI accept?",
    a: "Bidally AI accepts PDF, JPG, PNG, and TIFF files. PDF is the recommended format for best results. Multi-page PDFs are fully supported — upload a single file containing all your drawing sheets.",
  },
  {
    q: "How accurate is the AI takeoff?",
    a: "Each extracted item includes a confidence score (High, Medium, or Low) so you know exactly how reliable each measurement is. The AI achieves approximately 98% scope accuracy on clear, scaled architectural PDFs. Complex or hand-drawn documents may have lower confidence on specific items.",
  },
  {
    q: "Can I use Bidally AI for residential projects?",
    a: "Yes. Bidally AI works with both commercial and residential millwork projects. The AI recognises standard residential items like kitchen cabinets, bathroom vanities, closet systems, crown moulding, and built-ins.",
  },
  {
    q: "How long does analysis take?",
    a: "Most projects are analysed in under 15 minutes. Complex multi-page drawing sets with 50+ sheets may take slightly longer. Community Queue tier projects are processed in order; Fast Track and Elite Club tiers receive priority processing.",
  },
  {
    q: "What's the difference between the tiers?",
    a: "Community Queue (free, 3/week) processes in order with standard turnaround. Fast Track ($9.99/bid or $499/mo) gets priority processing and faster results. Elite Club ($17.99/bid or $999/mo) gets highest priority, premium support, and advanced features.",
  },
  {
    q: "Can I edit the AI-generated takeoff?",
    a: "The takeoff, scope, and bid outputs are generated as downloadable PDFs and Excel files that you can edit freely in your own software. This gives you full control to adjust quantities, add items, or modify pricing before submitting to your client.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. All uploads are encrypted in transit and at rest with enterprise-grade encryption. Your drawings and project data are never shared with other users or used to train AI models. Files are automatically purged after 30 days unless you choose to retain them.",
  },
  {
    q: "What types of drawings does the AI understand?",
    a: "The AI processes Floor Plans, Reflected Ceiling Plans (RCPs), Interior Elevations, Building Sections, Detail Sheets, Finish Schedules, and Door/Window Schedules. It cross-references between drawing types to build a comprehensive understanding of your project.",
  },
  {
    q: "Can I use the outputs for bidding directly?",
    a: "The AI estimates are intended as a professional starting point. For formal bidding, we recommend reviewing the outputs and adjusting based on your local market conditions. The Bid Creator produces professional bid packages ready for presentation, but quantities and pricing should be verified.",
  },
  {
    q: "What is A2Z Millwork Design's role?",
    a: "A2Z Millwork Design LLC is the company behind Bidally AI. Beyond the AI platform, A2Z offers strategic collaboration plans where their experienced estimating team can manually review your AI-generated estimates and deliver binding proposals within 24 hours.",
  },
];

const glossaryTerms = [
  { term: "Takeoff", definition: "The process of measuring and counting all materials and items needed for a construction project from architectural drawings." },
  { term: "BOM", definition: "Bill of Materials — a comprehensive list of all items, quantities, and materials required for a project." },
  { term: "RCP", definition: "Reflected Ceiling Plan — an architectural drawing showing the layout of items on the ceiling as if viewed from above through a mirror." },
  { term: "RFI", definition: "Request for Information — a formal document used to clarify ambiguous, missing, or conflicting information in construction documents." },
  { term: "AWI Grade", definition: "Architectural Woodwork Institute quality grades (Economy, Custom, Premium) that define the level of craftsmanship and finish quality for millwork." },
  { term: "Scope of Work", definition: "A detailed description of all work, materials, and deliverables included in a project — defining what's in and what's out of a bid." },
  { term: "Base Hours", definition: "The estimated labour hours for fabrication and installation of a millwork item at standard complexity, before any multipliers are applied." },
  { term: "Confidence Score", definition: "A rating (High, Medium, Low) assigned by the AI to each extracted item, indicating how reliably the item was identified from the drawings." },
  { term: "Shop Drawings", definition: "Detailed drawings produced by the millwork fabricator showing exact dimensions, joinery, materials, and hardware for manufacturing." },
  { term: "Complexity Multiplier", definition: "A factor applied to base hours that accounts for the difficulty of fabrication — Simple (1.0×), Medium (1.3×), Complex (1.7×)." },
  { term: "MEP Coordination", definition: "Mechanical, Electrical, and Plumbing coordination — ensuring millwork installations don't conflict with building systems like ductwork, wiring, or plumbing." },
  { term: "Long-Lead Items", definition: "Materials or components with extended procurement times that must be ordered early to avoid project delays." },
];

function FAQItem({ q, a, id }: { q: string; a: string; id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border/50 last:border-0">
      <h3>
        <button
          id={`faq-btn-${id}`}
          aria-expanded={open}
          aria-controls={`faq-panel-${id}`}
          onClick={() => setOpen(!open)}
          className="w-full flex items-start gap-3 py-4 text-left group"
        >
          <ChevronDown className={`w-4 h-4 text-secondary shrink-0 mt-1 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          <span className="font-semibold text-sm text-primary group-hover:text-secondary transition-colors">{q}</span>
        </button>
      </h3>
      {open && (
        <div id={`faq-panel-${id}`} role="region" aria-labelledby={`faq-btn-${id}`} className="pl-7 pb-4 text-sm text-muted-foreground leading-relaxed animate-fade-up">
          {a}
        </div>
      )}
    </div>
  );
}

export default function Learn() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [showAllGlossary, setShowAllGlossary] = useState(false);

  const scrollToHash = useCallback(() => {
    const hash = window.location.hash;
    if (hash) {
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    setTimeout(scrollToHash, 100);
  }, [scrollToHash]);

  const handleNavClick = (anchor: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.querySelector(anchor);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", anchor);
    }
  };

  const filteredVideos = activeCategory === "all"
    ? tutorials
    : tutorials.filter(v => v.category === activeCategory);

  const displayedGlossary = showAllGlossary ? glossaryTerms : glossaryTerms.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="Learning Center — Master AI-Powered Millwork Estimation"
        description="Learn how to use Bidally AI for millwork estimating. Comprehensive guides, video tutorials, best practices, and FAQs for AI-powered takeoff, scope analysis, RFI generation, bid creation, and risk analysis."
        canonical="/learn"
      />
      <Header />

      <div className="navy-gradient py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(44_54%_54%/0.04),transparent_60%)]" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-6">
            <BookOpen className="w-3.5 h-3.5 text-secondary" />
            Learning Center
          </div>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-5">
            Learn the A2Z's of<br />
            <span className="text-gold-gradient italic">AI-Powered Estimation</span>
          </h1>
          <p className="text-base md:text-lg text-white/50 max-w-2xl mx-auto leading-relaxed mb-8">
            Everything you need to master millwork estimating with AI — from your first upload
            to delivering winning bids. Guides, tutorials, best practices, and expert tips.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              { label: "Quick Start Guide", anchor: "#quick-start" },
              { label: "AI Tools", anchor: "#ai-tools" },
              { label: "Video Tutorials", anchor: "#tutorials" },
              { label: "Best Practices", anchor: "#best-practices" },
              { label: "FAQ", anchor: "#faq" },
              { label: "Glossary", anchor: "#glossary" },
            ].map(nav => (
              <a key={nav.anchor} href={nav.anchor} onClick={handleNavClick(nav.anchor)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/15 text-white/70 hover:text-white hover:border-secondary/50 hover:bg-secondary/10 transition-all duration-300">
                {nav.label}
              </a>
            ))}
          </div>
        </div>
        <div className="h-1 w-full gold-gradient absolute bottom-0 left-0" />
      </div>

      <main className="flex-1">

        <section id="quick-start" className="py-16 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <Rocket className="w-3.5 h-3.5" />
                Quick Start
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                From Zero to Estimate in <span className="text-gold-gradient italic">Five Steps</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                No training required. No software to install. Upload and go.
              </p>
            </div>

            <div className="max-w-4xl mx-auto space-y-0">
              {quickStartSteps.map((step, i) => (
                <div key={step.step} className="flex gap-6 group">
                  <div className="flex flex-col items-center">
                    <div className="w-14 h-14 rounded-2xl gold-gradient flex items-center justify-center shadow-lg shadow-secondary/20 shrink-0 group-hover:scale-110 transition-transform">
                      <step.icon className="w-6 h-6 text-primary" />
                    </div>
                    {i < quickStartSteps.length - 1 && (
                      <div className="w-0.5 flex-1 bg-gradient-to-b from-secondary/30 to-secondary/5 my-2" />
                    )}
                  </div>
                  <div className="pb-10">
                    <div className="text-xs font-mono text-secondary font-bold tracking-wider mb-1">STEP {step.step}</div>
                    <h3 className="text-lg font-display font-bold text-primary mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-lg">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-4">
              <Link href="/" className="inline-flex items-center gap-2 gold-gradient text-primary font-bold px-8 py-3 rounded-xl hover:opacity-90 transition-opacity text-sm">
                Start Your First Estimate <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section id="ai-tools" className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <Zap className="w-3.5 h-3.5" />
                Platform Capabilities
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                Six AI Tools. <span className="text-gold-gradient italic">One Upload.</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Upload your architectural drawings once and receive a complete project intelligence package. Each tool eliminates a blind spot that costs you bids.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {aiTools.map((tool, index) => (
                <Card key={tool.title} className="card-hover border-border/60 overflow-hidden group animate-fade-up" style={{ animationDelay: `${index * 80}ms` }}>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${tool.color}`} />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center shrink-0`}>
                        <tool.icon className={`w-5 h-5 ${tool.iconColor}`} />
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-primary text-base group-hover:text-secondary transition-colors">{tool.title}</h3>
                        <p className="text-xs text-secondary font-semibold italic">{tool.tagline}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4">{tool.description}</p>
                    <ul className="space-y-1.5 mb-5">
                      {tool.features.map(f => (
                        <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <CheckCircle2 className="w-3 h-3 text-secondary shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link href={tool.link}>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-secondary/80 transition-colors cursor-pointer">
                        Try {tool.title} <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section id="tutorials" className="py-16 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <Play className="w-3.5 h-3.5" />
                Video Tutorials
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                Watch & <span className="text-gold-gradient italic">Learn</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Step-by-step video walkthroughs for every feature and workflow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-8">
              {videoCategories.map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all duration-300 ${
                    activeCategory === cat.key
                      ? "border-primary navy-gradient text-white shadow-md"
                      : "border-border bg-white hover:border-primary/30 text-foreground"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
              <span className="text-sm text-muted-foreground font-mono ml-auto">
                {filteredVideos.length} video{filteredVideos.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredVideos.map((video, index) => (
                <Card
                  key={video.id}
                  className="card-hover overflow-hidden border-border/60 group animate-fade-up"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-primary/40 group-hover:bg-primary/20 transition-colors duration-300 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full gold-gradient flex items-center justify-center shadow-xl shadow-secondary/30 group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 text-primary fill-primary ml-0.5" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-primary/80 backdrop-blur-sm text-white text-[10px] font-mono flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {video.duration}
                    </div>
                  </div>
                  <CardContent className="p-4 space-y-2">
                    <span className={`inline-block text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border font-bold ${categoryColors[video.category]}`}>
                      {categoryLabels[video.category]}
                    </span>
                    <h3 className="font-display font-bold text-primary text-sm leading-snug group-hover:text-secondary transition-colors">
                      {video.title}
                    </h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3">
                      {video.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section id="best-practices" className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <Lightbulb className="w-3.5 h-3.5" />
                Best Practices
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                Get Better Results <span className="text-gold-gradient italic">Every Time</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Expert tips from seasoned estimators to maximise AI accuracy and save time.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {bestPractices.map((bp, index) => (
                <div key={bp.title} className="flex gap-4 animate-fade-up" style={{ animationDelay: `${index * 60}ms` }}>
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                    <bp.icon className="w-5 h-5 text-secondary" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-primary text-sm mb-1">{bp.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{bp.tip}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section id="faq" className="py-16 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <HelpCircle className="w-3.5 h-3.5" />
                Frequently Asked Questions
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                Common <span className="text-gold-gradient italic">Questions</span>
              </h2>
            </div>

            <div className="max-w-3xl mx-auto">
              <Card className="border-border/60 overflow-hidden">
                <CardContent className="p-6 md:p-8">
                  {faqItems.map((item, i) => (
                    <FAQItem key={i} id={String(i)} q={item.q} a={item.a} />
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section id="glossary" className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-mono tracking-widest uppercase mb-4">
                <BookOpen className="w-3.5 h-3.5" />
                Glossary
              </div>
              <h2 className="text-2xl md:text-4xl font-display font-bold text-primary mb-3">
                Estimation <span className="text-gold-gradient italic">Terminology</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Key terms you'll encounter in millwork estimation and the Bidally AI platform.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {displayedGlossary.map((item, index) => (
                <Card key={item.term} className="border-border/40 animate-fade-up" style={{ animationDelay: `${index * 50}ms` }}>
                  <CardContent className="p-4">
                    <h3 className="font-display font-bold text-primary text-sm mb-1.5 flex items-center gap-2">
                      <Star className="w-3 h-3 text-secondary shrink-0" />
                      {item.term}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.definition}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {glossaryTerms.length > 6 && (
              <div className="text-center mt-6">
                <button
                  onClick={() => setShowAllGlossary(!showAllGlossary)}
                  className="text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors inline-flex items-center gap-1.5"
                >
                  {showAllGlossary ? "Show Less" : `Show All ${glossaryTerms.length} Terms`}
                  <ChevronDown className={`w-4 h-4 transition-transform ${showAllGlossary ? "rotate-180" : ""}`} />
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <section className="py-16 navy-gradient relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(44_54%_54%/0.05),transparent_60%)]" />
          <div className="container mx-auto px-4 relative z-10 text-center">
            <h2 className="text-2xl md:text-3xl font-display font-bold text-white mb-4">
              Ready to Try <span className="text-gold-gradient italic">AI Estimation?</span>
            </h2>
            <p className="text-white/50 max-w-lg mx-auto mb-8 text-sm leading-relaxed">
              Upload your first set of architectural drawings and see what the AI can do.
              No credit card required. 3 free estimates per week.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/" className="inline-flex items-center gap-2 gold-gradient text-primary font-bold px-8 py-3 rounded-xl text-sm hover:opacity-90 transition-opacity">
                Analyse My Drawings Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 border border-white/20 text-white hover:bg-white/10 px-6 py-3 rounded-xl text-sm font-semibold transition-colors">
                View Pricing <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
