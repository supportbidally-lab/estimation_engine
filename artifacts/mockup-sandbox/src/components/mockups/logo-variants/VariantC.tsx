export function VariantC() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant C — Blueprint Grid + Calculator</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="c-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="c-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
                <pattern id="c-grid" x="3" y="3" width="19" height="19" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="0" x2="19" y2="0" stroke="#C9A84C" strokeWidth="0.3" opacity="0.08" />
                  <line x1="0" y1="0" x2="0" y2="19" stroke="#C9A84C" strokeWidth="0.3" opacity="0.08" />
                </pattern>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#c-bg)" />
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#c-grid)" />
              <rect x="3" y="3" width="114" height="114" rx="20" fill="none" stroke="url(#c-gold)" strokeWidth="2.5" />

              {/* B letter */}
              <text x="60" y="68" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="52" fill="url(#c-gold)">B</text>

              {/* Calculation symbols scattered subtly */}
              <g opacity="0.3" fontFamily="monospace" fill="#C9A84C">
                <text x="16" y="25" fontSize="10">+</text>
                <text x="98" y="25" fontSize="10">=</text>
                <text x="14" y="108" fontSize="10">$</text>
                <text x="98" y="108" fontSize="10">%</text>
              </g>

              {/* Dimension callout */}
              <g opacity="0.55">
                <line x1="22" y1="84" x2="98" y2="84" stroke="#C9A84C" strokeWidth="0.8" strokeDasharray="2 2" />
                <polygon points="22,82 22,86 18,84" fill="#C9A84C" />
                <polygon points="98,82 98,86 102,84" fill="#C9A84C" />
              </g>

              {/* "ai" subscript */}
              <text x="60" y="100" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#C9A84C" opacity="0.6" letterSpacing="4">ESTIMATE</text>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="c2-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="c2-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#c2-bg)" stroke="url(#c2-gold)" strokeWidth="2.5" />
              <text x="60" y="68" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="52" fill="url(#c2-gold)">B</text>
              <g opacity="0.3" fontFamily="monospace" fill="#C9A84C">
                <text x="16" y="25" fontSize="10">+</text>
                <text x="98" y="25" fontSize="10">=</text>
                <text x="14" y="108" fontSize="10">$</text>
                <text x="98" y="108" fontSize="10">%</text>
              </g>
              <g opacity="0.55">
                <line x1="22" y1="84" x2="98" y2="84" stroke="#C9A84C" strokeWidth="0.8" strokeDasharray="2 2" />
                <polygon points="22,82 22,86 18,84" fill="#C9A84C" />
                <polygon points="98,82 98,86 102,84" fill="#C9A84C" />
              </g>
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
            Blueprint grid background with calculation symbols (+, =, $, %) in the corners. Dashed dimension line with arrow markers below the B. Merges architectural drawing with cost estimation. The word "ESTIMATE" at the bottom anchors the purpose.
          </p>
        </div>
      </div>
    </div>
  );
}
