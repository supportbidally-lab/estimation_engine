import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui";
import { ClipboardList, Ruler, MessageSquareWarning, BarChart3, ShieldAlert, ArrowRight, DollarSign } from "lucide-react";

const services = [
  {
    icon: <Ruler className="w-7 h-7" />,
    title: "Online Takeoff",
    outcome: "Never miss a line item again",
    description: "AI-powered quantity extraction from your uploaded drawings — floor plans, RCPs, elevations, and finish schedules. Every millwork item identified, measured, and categorized with confidence scores.",
    color: "bg-emerald-500/10 text-emerald-600",
    accent: "bg-emerald-500",
    href: "/takeoff",
  },
  {
    icon: <ClipboardList className="w-7 h-7" />,
    title: "Scope of Work Analysis",
    outcome: "Airtight scope in minutes",
    description: "Structured Floor → Room → Cabinet breakdown with categories, quantities, dimensions (L/W/H), and base shop hours. Know exactly what gets built, what's excluded, and where conflicts hide.",
    color: "bg-emerald-500/10 text-emerald-600",
    accent: "bg-emerald-500",
    href: "/scope-of-work",
  },
  {
    icon: <MessageSquareWarning className="w-7 h-7" />,
    title: "RFI Generation",
    outcome: "Ask the right questions first",
    description: "Automatic identification of missing information, ambiguous details, and coordination gaps — each RFI directed to the right consultant with priority and issue type.",
    color: "bg-violet-500/10 text-violet-600",
    accent: "bg-violet-500",
    href: "/rfi-log",
  },
  {
    icon: <BarChart3 className="w-7 h-7" />,
    title: "Detailed Project Report",
    outcome: "See the full picture before you bid",
    description: "10-section executive analysis: project crux summary, complexity rating, scope breakdown, drawing coverage matrix, and aggregate quality scores.",
    color: "bg-amber-500/10 text-amber-600",
    accent: "bg-amber-500",
    href: "/project-report",
  },
  {
    icon: <DollarSign className="w-7 h-7" />,
    title: "Online Bid Creator",
    outcome: "Price with confidence",
    description: "AI scope extraction with pricing engine, cost buildup by complexity, and professional bid package — letter, detailed estimate, scope summary, and hardware schedule.",
    color: "bg-yellow-500/10 text-yellow-600",
    accent: "bg-yellow-500",
    href: "/bid-creator",
  },
  {
    icon: <ShieldAlert className="w-7 h-7" />,
    title: "Risk Analysis Report",
    outcome: "Catch problems before they cost you",
    description: "Proactive flags for coordination issues, material risks, long-lead items, MEP conflicts, and constructability concerns — with mitigation strategies for each.",
    color: "bg-emerald-500/10 text-emerald-600",
    accent: "bg-emerald-500",
    href: "/risk-analysis",
  },
];

export function ServicesSection() {
  return (
    <section className="py-20 bg-cream">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
            Platform Capabilities
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
            Six AI Tools. <span className="text-gold-gradient italic">One Upload.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Upload your architectural drawings once and receive a complete project intelligence package. Each tool is designed to eliminate the blind spots that cost you bids.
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
                  <div className="flex items-start justify-between">
                    <div className={`w-14 h-14 rounded-2xl ${svc.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                      {svc.icon}
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-secondary group-hover:translate-x-1 transition-all mt-2" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-primary">{svc.title}</h3>
                    <p className="text-xs font-semibold text-secondary mt-0.5">{svc.outcome}</p>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{svc.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
