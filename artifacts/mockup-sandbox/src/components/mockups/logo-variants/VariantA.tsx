export function VariantA() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant A — Ruler & Wood Grain</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="a-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="a-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
                <pattern id="a-woodgrain" x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="18" x2="120" y2="20" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
                  <line x1="0" y1="30" x2="120" y2="31" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
                  <line x1="0" y1="45" x2="120" y2="44" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
                  <line x1="0" y1="56" x2="120" y2="57" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
                  <line x1="0" y1="72" x2="120" y2="71" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
                  <line x1="0" y1="85" x2="120" y2="86" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
                  <line x1="0" y1="100" x2="120" y2="99" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
                </pattern>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#a-bg)" />
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#a-woodgrain)" />
              <rect x="3" y="3" width="114" height="114" rx="20" fill="none" stroke="url(#a-gold)" strokeWidth="2.5" />

              {/* Ruler marks along left edge */}
              <g opacity="0.5">
                <line x1="8" y1="20" x2="18" y2="20" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="30" x2="14" y2="30" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="8" y1="40" x2="18" y2="40" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="50" x2="14" y2="50" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="8" y1="60" x2="18" y2="60" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="70" x2="14" y2="70" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="8" y1="80" x2="18" y2="80" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="90" x2="14" y2="90" stroke="#C9A84C" strokeWidth="0.5" />
                <line x1="8" y1="100" x2="18" y2="100" stroke="#C9A84C" strokeWidth="0.8" />
              </g>

              {/* "B" letter */}
              <text x="62" y="72" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="56" fill="url(#a-gold)">B</text>

              {/* Dimension line below B */}
              <g opacity="0.6">
                <line x1="30" y1="92" x2="94" y2="92" stroke="#C9A84C" strokeWidth="1" />
                <line x1="30" y1="88" x2="30" y2="96" stroke="#C9A84C" strokeWidth="1" />
                <line x1="94" y1="88" x2="94" y2="96" stroke="#C9A84C" strokeWidth="1" />
                <text x="62" y="104" textAnchor="middle" fontFamily="monospace" fontSize="8" fill="#C9A84C" opacity="0.7">BIDALLY</text>
              </g>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="a2-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="a2-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#a2-bg)" stroke="url(#a2-gold)" strokeWidth="2.5" />
              <g opacity="0.5">
                <line x1="8" y1="20" x2="18" y2="20" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="40" x2="18" y2="40" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="60" x2="18" y2="60" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="80" x2="18" y2="80" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="8" y1="100" x2="18" y2="100" stroke="#C9A84C" strokeWidth="0.8" />
              </g>
              <text x="62" y="72" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="56" fill="url(#a2-gold)">B</text>
              <line x1="30" y1="92" x2="94" y2="92" stroke="#C9A84C" strokeWidth="1" opacity="0.6" />
              <line x1="30" y1="88" x2="30" y2="96" stroke="#C9A84C" strokeWidth="1" opacity="0.6" />
              <line x1="94" y1="88" x2="94" y2="96" stroke="#C9A84C" strokeWidth="1" opacity="0.6" />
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
            Ruler tick marks along the left edge for measurement. Subtle wood grain texture in the background. Architectural dimension line below the "B" with endpoint markers. Directly says "millwork estimation."
          </p>
        </div>
      </div>
    </div>
  );
}
