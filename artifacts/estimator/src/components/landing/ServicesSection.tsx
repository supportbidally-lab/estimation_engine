import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui";
import { ClipboardList, Ruler, MessageSquareWarning, BarChart3, Calculator, ShieldAlert, ArrowRight, DollarSign } from "lucide-react";

const services = [
  {
    icon: <Ruler className="w-7 h-7" />,
    title: "Online Takeoff",
    description: "AI-powered quantity extraction from your uploaded drawings — floor plans, RCPs, elevations, and finish schedules processed in minutes.",
    color: "bg-blue-500/10 text-blue-600",
    accent: "bg-blue-500",
    href: "/takeoff",
  },
  {
    icon: <ClipboardList className="w-7 h-7" />,
    title: "Scope of Work Analysis",
    description: "Structured Level → Room → Item breakdown with categories, quantities, units, and base drafting hours for every millwork element.",
    color: "bg-emerald-500/10 text-emerald-600",
    accent: "bg-emerald-500",
    href: "/scope-of-work",
  },
  {
    icon: <MessageSquareWarning className="w-7 h-7" />,
    title: "RFI Generation",
    description: "Automatic identification of missing information, ambiguous details, and coordination gaps — exported as a ready-to-send RFI log.",
    color: "bg-violet-500/10 text-violet-600",
    accent: "bg-violet-500",
    href: "/rfi-log",
  },
  {
    icon: <BarChart3 className="w-7 h-7" />,
    title: "Detailed Project Report",
    description: "Comprehensive analysis including project crux summary, scope categories, complexity assessment, and drawing coverage matrix.",
    color: "bg-amber-500/10 text-amber-600",
    accent: "bg-amber-500",
    href: "/project-report",
  },
  {
    icon: <Calculator className="w-7 h-7" />,
    title: "Online Estimation",
    description: "Ballpark cost range with adjustable multipliers for detailing level, AWI grade, urgency, and software preference — delivered as Excel + PDF.",
    color: "bg-rose-500/10 text-rose-600",
    accent: "bg-rose-500",
    href: "/estimation",
  },
  {
    icon: <ShieldAlert className="w-7 h-7" />,
    title: "Risk Analysis Report",
    description: "Flags coordination issues, material risks, long-lead items, MEP conflicts, and constructability concerns before you bid.",
    color: "bg-cyan-500/10 text-cyan-600",
    accent: "bg-cyan-500",
    href: "/risk-analysis",
  },
  {
    icon: <DollarSign className="w-7 h-7" />,
    title: "Online Bid Creator",
    description: "AI-powered scope extraction, quantity takeoff, pricing engine with cost buildup, and professional bid package — letter, estimate, scope, and hardware schedule.",
    color: "bg-yellow-500/10 text-yellow-600",
    accent: "bg-yellow-500",
    href: "/bid-creator",
  },
];

export function ServicesSection() {
  return (
    <section className="py-16 bg-cream">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
            Platform Capabilities
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
            Seven AI Tools. <span className="text-gold-gradient italic">One Upload.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Upload your architectural drawings once and receive a complete project intelligence package — takeoff, scope, RFIs, reports, estimate, and risk analysis.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {services.map((svc, i) => (
            <Link key={i} href={svc.href} className="block">
              <Card
                className="card-hover border-border/60 overflow-hidden group animate-fade-up cursor-pointer h-full"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className={`h-1 w-full ${svc.accent} opacity-40 group-hover:opacity-100 transition-opacity`} />
                <CardContent className="p-6 pt-6 space-y-4">
                  <div className={`w-14 h-14 rounded-2xl ${svc.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    {svc.icon}
                  </div>
                  <h3 className="font-display font-bold text-lg text-primary">{svc.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{svc.description}</p>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-secondary opacity-0 group-hover:opacity-100 transition-opacity pt-1">
                    Get Started <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
