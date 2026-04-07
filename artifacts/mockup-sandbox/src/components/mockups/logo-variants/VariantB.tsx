export function VariantB() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant B — Hexagon Blueprint</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="b-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="b-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill="url(#b-bg)" stroke="url(#b-gold)" strokeWidth="2" />
              <polygon points="50,10 87,31 87,69 50,90 13,69 13,31" fill="none" stroke="url(#b-gold)" strokeWidth="0.5" opacity="0.2" />
              <text x="50" y="58" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="40" fill="url(#b-gold)">B</text>
              <line x1="30" y1="66" x2="70" y2="66" stroke="#C9A84C" strokeWidth="0.8" opacity="0.3" />
              <line x1="30" y1="68.5" x2="70" y2="68.5" stroke="#C9A84C" strokeWidth="0.4" opacity="0.15" />
              <g opacity="0.12">
                <line x1="15" y1="50" x2="22" y2="50" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="78" y1="50" x2="85" y2="50" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="18.5" y1="47" x2="18.5" y2="53" stroke="#C9A84C" strokeWidth="0.3" />
                <line x1="81.5" y1="47" x2="81.5" y2="53" stroke="#C9A84C" strokeWidth="0.3" />
              </g>
              <text x="50" y="80" textAnchor="middle" fontFamily="monospace" fontSize="8" fill="#C9A84C" opacity="0.5" letterSpacing="2">BIDALLY</text>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="b2-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="b2-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill="url(#b2-bg)" stroke="url(#b2-gold)" strokeWidth="2" />
              <text x="50" y="58" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="40" fill="url(#b2-gold)">B</text>
              <line x1="30" y1="66" x2="70" y2="66" stroke="#C9A84C" strokeWidth="0.8" opacity="0.3" />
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
            Hexagon represents precision engineering & structural integrity. Blueprint measurement marks on the sides reinforce the construction/estimating theme. Modern & technical feel.
          </p>
        </div>
      </div>
    </div>
  );
}
