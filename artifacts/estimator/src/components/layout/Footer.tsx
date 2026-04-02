import { Link } from "wouter";
import { Phone, Mail, MapPin, ExternalLink, Shield, Award } from "lucide-react";
import { Disclaimer } from "@/components/ui/Disclaimer";

export function Footer() {
  return (
    <footer className="w-full mt-16">
      <div className="divider-gold" />
      <div className="navy-gradient py-14">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
            <div className="md:col-span-1 space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg gold-gradient font-display font-bold text-primary text-base shadow-lg shadow-secondary/20">
                  B
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-white">
                    Bid<span className="text-secondary">ally</span> <span className="text-secondary font-normal italic">AI</span>
                  </div>
                  <div className="text-[9px] tracking-[0.25em] text-white/50 font-mono uppercase">
                    Your Ally in Bidding
                  </div>
                </div>
              </div>
              <p className="text-xs text-white/45 leading-relaxed max-w-xs">
                AI-powered estimating platform built by millwork professionals, for millwork professionals. Upload drawings, get complete project intelligence in minutes.
              </p>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/10 border border-secondary/20">
                  <Award className="w-3 h-3 text-secondary" />
                  <span className="text-[9px] font-mono uppercase tracking-wider text-secondary/80 font-medium">AWI Gold Partner</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                  <Shield className="w-3 h-3 text-white/50" />
                  <span className="text-[9px] font-mono uppercase tracking-wider text-white/40 font-medium">SOC 2</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium">Products</h4>
              <div className="space-y-2.5">
                {[
                  { label: "Online Takeoff", href: "/takeoff" },
                  { label: "Scope of Work", href: "/scope-of-work" },
                  { label: "RFI Generation", href: "/rfi-log" },
                  { label: "Project Report", href: "/project-report" },
                  { label: "Bid Creator", href: "/bid-creator" },
                  { label: "Risk Analysis", href: "/risk-analysis" },
                ].map((item) => (
                  <Link key={item.href} href={item.href} className="block text-sm text-white/50 hover:text-secondary transition-colors">
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium">Contact</h4>
              <div className="space-y-3">
                <a href="tel:+15125476984" className="flex items-center gap-3 text-white/55 hover:text-secondary transition-colors text-sm group">
                  <Phone className="w-4 h-4 text-secondary/50 group-hover:text-secondary" />
                  +1 (512) 547-6984
                </a>
                <a href="mailto:estimate@a2zmillwork.com" className="flex items-center gap-3 text-white/55 hover:text-secondary transition-colors text-sm group">
                  <Mail className="w-4 h-4 text-secondary/50 group-hover:text-secondary" />
                  estimate@a2zmillwork.com
                </a>
                <a href="https://www.a2zmillwork.com" target="_blank" rel="noreferrer" className="flex items-center gap-3 text-white/55 hover:text-secondary transition-colors text-sm group">
                  <ExternalLink className="w-4 h-4 text-secondary/50 group-hover:text-secondary" />
                  www.a2zmillwork.com
                </a>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium">Locations</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-white/55 text-sm">
                  <MapPin className="w-4 h-4 text-secondary/50 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white/65 font-medium">Austin, TX</div>
                    <div className="text-xs text-white/35">3800 N Lamar Blvd #200, 78756</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-white/55 text-sm">
                  <MapPin className="w-4 h-4 text-secondary/50 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white/65 font-medium">Windsor, ON</div>
                    <div className="text-xs text-white/35">Canada Office</div>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium mb-3">Resources</h4>
                <div className="space-y-2.5">
                  <Link href="/learn" className="block text-sm text-white/50 hover:text-secondary transition-colors">
                    Learning Center
                  </Link>
                  <Link href="/pricing" className="block text-sm text-white/50 hover:text-secondary transition-colors">
                    Pricing
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/[0.06] space-y-6">
            <Disclaimer variant="footer" />

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded gold-gradient font-display font-bold text-primary text-[10px]">
                  A2Z
                </div>
                <p className="text-[11px] text-white/35 font-mono">
                  &copy; {new Date().getFullYear()} A2Z Millwork Design LLC. All rights reserved.
                </p>
              </div>
              <p className="text-[11px] text-white/30 font-mono text-center md:text-right">
                Bidally AI &middot; Your Ally in Bidding &middot; An initiative by A2Z Millwork Design LLC
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
