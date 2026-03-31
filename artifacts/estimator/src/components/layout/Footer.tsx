import { Phone, Mail, MapPin, ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full mt-16">
      <div className="divider-gold" />
      <div className="navy-gradient py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg gold-gradient font-display font-bold text-primary text-sm">
                  A2Z
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-white">
                    A2Z <span className="text-secondary font-normal italic">Millwork</span> Design LLC
                  </div>
                  <div className="text-[10px] tracking-[0.2em] text-white/55 font-mono uppercase">
                    AWI Gold Partner
                  </div>
                </div>
              </div>
              <p className="text-xs text-white/50 leading-relaxed max-w-xs">
                Premium architectural millwork drafting, estimation, and project coordination. Serving commercial, hospitality, and residential clients across North America.
              </p>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium">Contact</h4>
              <div className="space-y-3">
                <a href="tel:+15125476984" className="flex items-center gap-3 text-white/60 hover:text-secondary transition-colors text-sm group">
                  <Phone className="w-4 h-4 text-secondary/60 group-hover:text-secondary" />
                  +1 (512) 547-6984
                </a>
                <a href="mailto:estimate@a2zmillwork.com" className="flex items-center gap-3 text-white/60 hover:text-secondary transition-colors text-sm group">
                  <Mail className="w-4 h-4 text-secondary/60 group-hover:text-secondary" />
                  estimate@a2zmillwork.com
                </a>
                <a href="https://www.a2zmillwork.com" target="_blank" rel="noreferrer" className="flex items-center gap-3 text-white/60 hover:text-secondary transition-colors text-sm group">
                  <ExternalLink className="w-4 h-4 text-secondary/60 group-hover:text-secondary" />
                  www.a2zmillwork.com
                </a>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/80 font-medium">Locations</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-white/60 text-sm">
                  <MapPin className="w-4 h-4 text-secondary/60 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white/70 font-medium">Austin, TX</div>
                    <div className="text-xs text-white/40">3800 N Lamar Blvd #200, 78756</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-white/60 text-sm">
                  <MapPin className="w-4 h-4 text-secondary/60 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white/70 font-medium">Windsor, ON</div>
                    <div className="text-xs text-white/40">Canada Office</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/8 flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-[11px] text-white/45 font-mono">
              &copy; {new Date().getFullYear()} A2Z Millwork Design LLC. All rights reserved
            </p>
            <p className="text-[11px] text-white/45 font-mono">
              Bidally AI &middot; Your Ally in Bidding &middot; An initiative by A2Z Millwork Design LLC
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
