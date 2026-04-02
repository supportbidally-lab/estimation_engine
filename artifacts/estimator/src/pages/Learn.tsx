import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Card, CardContent } from "@/components/ui";
import { Play, Clock, BookOpen } from "lucide-react";
import { useState } from "react";

interface TutorialVideo {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: "scope" | "takeoff" | "estimate";
  thumbnail: string;
}

const tutorials: TutorialVideo[] = [
  {
    id: "vid-1",
    title: "Getting Started with Bidally AI",
    description: "A complete walkthrough of the 5-step estimation wizard — from uploading your first set of architectural drawings to receiving your ballpark estimate and PDF scope report.",
    duration: "4:30",
    category: "scope",
    thumbnail: "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=640&q=80",
  },
  {
    id: "vid-2",
    title: "How AI Reads Your Floor Plans",
    description: "See how our AI engine identifies building levels, rooms, and individual millwork items from your uploaded PDFs — just like a human estimator would.",
    duration: "3:15",
    category: "scope",
    thumbnail: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=640&q=80",
  },
  {
    id: "vid-3",
    title: "Online Scope of Work — Level → Room → Item",
    description: "Learn how the structured scope extraction works: each building level is broken down into rooms, and every millwork item is catalogued with quantity, unit, and base hours.",
    duration: "5:00",
    category: "scope",
    thumbnail: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=640&q=80",
  },
  {
    id: "vid-4",
    title: "Online Takeoff — Understanding Drawing Types",
    description: "How the engine processes Floor Plans, RCPs (Reflected Ceiling Plans), Elevations, and Finish Schedules to build a comprehensive millwork takeoff.",
    duration: "4:00",
    category: "takeoff",
    thumbnail: "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=640&q=80",
  },
  {
    id: "vid-5",
    title: "Uploading Sample Shop Drawings for Better Accuracy",
    description: "Discover how uploading your previous shop drawings helps the AI calibrate detailing complexity and produce more accurate hour estimates.",
    duration: "2:45",
    category: "takeoff",
    thumbnail: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=640&q=80",
  },
  {
    id: "vid-6",
    title: "Online Estimate — Adjusting Parameters",
    description: "Master the parameter controls: detailing level multipliers, AWI grade selection, project urgency, and software preference — and how each affects your final estimate.",
    duration: "3:30",
    category: "estimate",
    thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=640&q=80",
  },
  {
    id: "vid-7",
    title: "Reading Your Estimation Workbook (Excel)",
    description: "A guide to the generated Excel workbook — understanding the sheets, columns, formulas, and how to customize the output for your own bidding process.",
    duration: "4:15",
    category: "estimate",
    thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=640&q=80",
  },
  {
    id: "vid-8",
    title: "From Ballpark to Binding Quote — The A2Z Process",
    description: "What happens after the AI estimate: how A2Z's estimating team manually reviews your drawings and delivers a binding revised proposal within 24 hours.",
    duration: "3:00",
    category: "estimate",
    thumbnail: "https://images.unsplash.com/photo-1553877522-43269d4ea984?w=640&q=80",
  },
];

const categories = [
  { key: "all", label: "All Tutorials" },
  { key: "scope", label: "Scope of Work" },
  { key: "takeoff", label: "Online Takeoff" },
  { key: "estimate", label: "Estimation" },
];

const categoryColors: Record<string, string> = {
  scope: "bg-blue-500/10 text-blue-700 border-blue-200",
  takeoff: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  estimate: "bg-amber-500/10 text-amber-700 border-amber-200",
};

const categoryLabels: Record<string, string> = {
  scope: "Scope of Work",
  takeoff: "Online Takeoff",
  estimate: "Estimation",
};

export default function Learn() {
  const [activeCategory, setActiveCategory] = useState("all");

  const filtered = activeCategory === "all"
    ? tutorials
    : tutorials.filter(v => v.category === activeCategory);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="Learning Center"
        description="Learn how to use Bidally AI for millwork estimating. Tutorials, guides, and best practices for AI-powered takeoff, scope analysis, RFI generation, and bid creation."
        canonical="/learn"
      />
      <Header />

      <div className="navy-gradient py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-6">
            <BookOpen className="w-3.5 h-3.5 text-secondary" />
            Video Tutorials
          </div>
          <h1 className="text-3xl md:text-5xl font-display font-bold text-white mb-4">
            Learn the A2Z <span className="text-gold-gradient italic">Estimation Engine</span>
          </h1>
          <p className="text-base text-white/50 max-w-2xl mx-auto leading-relaxed">
            Step-by-step video guides covering online scope extraction, digital takeoff, and AI-powered estimation — everything you need to get your millwork projects quoted in minutes.
          </p>
        </div>
        <div className="h-1 w-full gold-gradient absolute bottom-0 left-0" />
      </div>

      <main className="flex-1 container mx-auto px-4 py-10">
        <div className="flex flex-wrap items-center gap-3 mb-8">
          {categories.map(cat => (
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
            {filtered.length} video{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((video, index) => (
            <Card
              key={video.id}
              className="card-hover overflow-hidden border-border/60 group animate-fade-up"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <div className="relative aspect-video overflow-hidden bg-muted">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-primary/40 group-hover:bg-primary/20 transition-colors duration-300 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full gold-gradient flex items-center justify-center shadow-xl shadow-secondary/30 group-hover:scale-110 transition-transform">
                    <Play className="w-6 h-6 text-primary fill-primary ml-0.5" />
                  </div>
                </div>
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-primary/80 backdrop-blur-sm text-white text-xs font-mono flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  {video.duration}
                </div>
              </div>

              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border font-bold ${categoryColors[video.category]}`}>
                    {categoryLabels[video.category]}
                  </span>
                </div>
                <h3 className="font-display font-bold text-primary text-base leading-snug group-hover:text-secondary transition-colors">
                  {video.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {video.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Card className="border-secondary/20 shadow-lg shadow-secondary/[0.05] overflow-hidden inline-block">
            <div className="h-1 w-full gold-gradient" />
            <CardContent className="p-8 text-center max-w-lg">
              <h3 className="text-xl font-display font-bold text-primary mb-3">More tutorials coming soon</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We're actively building more guides covering advanced topics like AWI QCP compliance, multi-phase project handling, and custom Excel template configuration.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
