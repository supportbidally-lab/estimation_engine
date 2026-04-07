export function VariantE() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant E — Circle Seal</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="e-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="e-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="46" fill="url(#e-bg)" stroke="url(#e-gold)" strokeWidth="2" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="url(#e-gold)" strokeWidth="0.5" opacity="0.25" />
              <circle cx="50" cy="50" r="42" fill="none" stroke="url(#e-gold)" strokeWidth="0.3" opacity="0.15" />
              
              <text x="50" y="54" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="38" fill="url(#e-gold)">B</text>
              
              <path d="M20 72 Q50 82 80 72" fill="none" stroke="url(#e-gold)" strokeWidth="0.8" opacity="0.4" />
              
              <g opacity="0.5">
                <text textAnchor="middle" fontFamily="monospace" fontSize="5.5" fill="#C9A84C" letterSpacing="1">
                  <textPath href="#e-top-arc">BIDALLY • AI</textPath>
                </text>
              </g>
              <path id="e-top-arc" d="M18 38 Q50 8 82 38" fill="none" />
              <text textAnchor="middle" fontFamily="monospace" fontSize="5.5" fill="#C9A84C" letterSpacing="1" opacity="0.5">
                <textPath href="#e-top-arc" startOffset="50%">BIDALLY · AI</textPath>
              </text>

              <path id="e-bot-arc" d="M22 68 Q50 90 78 68" fill="none" />
              <text textAnchor="middle" fontFamily="monospace" fontSize="4.5" fill="#C9A84C" letterSpacing="1" opacity="0.4">
                <textPath href="#e-bot-arc" startOffset="50%">EST. 2024</textPath>
              </text>
              
              <circle cx="22" cy="50" r="1.2" fill="#C9A84C" opacity="0.5" />
              <circle cx="78" cy="50" r="1.2" fill="#C9A84C" opacity="0.5" />
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="e2-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="e2-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="46" fill="url(#e2-bg)" stroke="url(#e2-gold)" strokeWidth="2" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="url(#e2-gold)" strokeWidth="0.5" opacity="0.25" />
              <text x="50" y="56" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="40" fill="url(#e2-gold)">B</text>
              <circle cx="22" cy="50" r="1.2" fill="#C9A84C" opacity="0.5" />
              <circle cx="78" cy="50" r="1.2" fill="#C9A84C" opacity="0.5" />
            </svg>
            <div className="flex flex-col">
              <span style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 28, fontWeight: 700, color: "white", lineHeight: 1 }}>
                Bid<span style={{ color: "#C9A84C" }}>ally</span>{" "}
                <span style={{ color: "#C9A84C", fontWeight: 400, fontStyle: "italic" }}>AI</span>
              </span>
              <span style={{ fontFamily: "monospace", fontSize: 9, color: "rgba(255,255,255,0.5)", letterSpacing: "0.25em", marginTop: 6, textTransform: "uppercase" as const }}>
                Your Ally in Bidding
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white/[0.03] rounded-xl border border-white/[0.08] p-6 max-w-md">
          <p className="text-white/40 text-xs leading-relaxed text-center">
            Classic circular seal with text wrapping the perimeter. Timeless, authoritative feel — like a professional certification mark or notary seal. Double ring border adds gravitas.
          </p>
        </div>
      </div>
    </div>
  );
}
