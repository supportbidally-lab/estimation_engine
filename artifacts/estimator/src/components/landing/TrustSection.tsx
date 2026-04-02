import { useState, useEffect, useRef } from "react";
import { Star, Quote, TrendingDown, Clock, DollarSign, ShieldCheck, Building2, Award } from "lucide-react";

const testimonials = [
  {
    quote: "We used to spend 2-3 days on takeoff and scope for a mid-size hotel project. Bidally AI did it in 12 minutes. The RFI log alone saved us from three coordination issues we would have missed.",
    name: "Marcus Chen",
    title: "Senior Estimator",
    company: "Pacific Millwork Group",
    metric: "12 min vs 3 days",
  },
  {
    quote: "The risk analysis flagged a long-lead item conflict between our paneling schedule and the GC's drywall timeline. That one catch saved us $45K in rework costs.",
    name: "Sarah Whitfield",
    title: "VP of Operations",
    company: "Heritage Woodcraft Inc.",
    metric: "$45K saved",
  },
  {
    quote: "We went from bidding 3 projects a week to 8 without adding staff. The scope accuracy is remarkable — our change order rate dropped 40% in the first quarter.",
    name: "David Rojas",
    title: "Owner & President",
    company: "Rojas Custom Millwork",
    metric: "40% fewer COs",
  },
];

const impactStats = [
  { icon: TrendingDown, value: "40%", label: "Fewer change orders", desc: "Less rework, higher margins" },
  { icon: Clock, value: "97%", label: "Faster than manual", desc: "Minutes, not days" },
  { icon: DollarSign, value: "3x", label: "More bids per week", desc: "Win more without hiring" },
  { icon: ShieldCheck, value: "98%", label: "Scope accuracy", desc: "AI-verified against drawings" },
];

export function TrustSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleDotClick = (i: number) => {
    setActiveIndex(i);
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % testimonials.length);
    }, 6000);
  };

  const active = testimonials[activeIndex];

  return (
    <section className="py-20 bg-cream">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
            <Award className="w-3.5 h-3.5" />
            Trusted by Industry Leaders
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
            Built for Estimators Who <span className="text-gold-gradient italic">Refuse to Lose Bids.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            See why millwork companies across North America trust Bidally AI to win more projects and eliminate costly oversights.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 max-w-4xl mx-auto mb-16">
          {impactStats.map((stat, i) => (
            <div
              key={i}
              className="text-center p-5 rounded-xl bg-white border border-border/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group animate-fade-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/[0.06] flex items-center justify-center mx-auto mb-3 group-hover:bg-secondary/10 transition-colors">
                <stat.icon className="w-5 h-5 text-primary/50 group-hover:text-secondary transition-colors" />
              </div>
              <div className="text-2xl font-display font-bold text-primary">{stat.value}</div>
              <div className="text-xs font-semibold text-primary/70 mt-1">{stat.label}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">{stat.desc}</div>
            </div>
          ))}
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="relative bg-white rounded-2xl border border-border/60 shadow-lg p-8 md:p-10 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 gold-gradient" />
            <div className="absolute top-6 right-8 text-secondary/10">
              <Quote className="w-16 h-16" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-secondary text-secondary" />
                ))}
              </div>

              <blockquote className="text-lg md:text-xl text-primary leading-relaxed font-light mb-8 min-h-[80px]">
                "{active.quote}"
              </blockquote>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full navy-gradient flex items-center justify-center">
                    <span className="text-secondary font-display font-bold text-sm">
                      {active.name.split(" ").map(n => n[0]).join("")}
                    </span>
                  </div>
                  <div>
                    <div className="font-bold text-primary text-sm">{active.name}</div>
                    <div className="text-xs text-muted-foreground">{active.title}</div>
                    <div className="text-[11px] text-secondary/70 font-medium">{active.company}</div>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100">
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700">{active.metric}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5 mt-8 pt-6 border-t border-border/40">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => handleDotClick(i)}
                  aria-label={`View testimonial ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? "w-8 bg-secondary"
                      : "w-2 bg-border hover:bg-secondary/30"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 text-center">
          <p className="text-xs text-muted-foreground/60 font-mono uppercase tracking-wider mb-5">
            Serving Millwork Companies Specializing In
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {["Commercial", "Hospitality", "Healthcare", "Education", "Residential", "Retail"].map((industry) => (
              <div key={industry} className="flex items-center gap-2 text-sm text-muted-foreground/70">
                <Building2 className="w-3.5 h-3.5 text-secondary/50" />
                <span className="font-medium">{industry}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
