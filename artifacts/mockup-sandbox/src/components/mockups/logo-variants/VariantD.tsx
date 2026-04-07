export function VariantD() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant D — Diamond Crest</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="d-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="d-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3018" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <path d="M50 4 L96 50 L50 96 L4 50 Z" fill="url(#d-bg)" stroke="url(#d-gold)" strokeWidth="2" strokeLinejoin="round" />
              <path d="M50 12 L88 50 L50 88 L12 50 Z" fill="none" stroke="url(#d-gold)" strokeWidth="0.5" opacity="0.2" strokeLinejoin="round" />
              
              <text x="50" y="56" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="36" fill="url(#d-gold)">B</text>
              
              <line x1="35" y1="63" x2="65" y2="63" stroke="#C9A84C" strokeWidth="1" opacity="0.4" strokeLinecap="round" />
              
              <circle cx="50" cy="4" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="96" cy="50" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="50" cy="96" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="4" cy="50" r="2" fill="#C9A84C" opacity="0.6" />
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="d2-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="d2-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3018" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <path d="M50 4 L96 50 L50 96 L4 50 Z" fill="url(#d2-bg)" stroke="url(#d2-gold)" strokeWidth="2" strokeLinejoin="round" />
              <text x="50" y="56" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="36" fill="url(#d2-gold)">B</text>
              <line x1="35" y1="63" x2="65" y2="63" stroke="#C9A84C" strokeWidth="1" opacity="0.4" />
              <circle cx="50" cy="4" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="96" cy="50" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="50" cy="96" r="2" fill="#C9A84C" opacity="0.6" />
              <circle cx="4" cy="50" r="2" fill="#C9A84C" opacity="0.6" />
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
            Diamond/rhombus shape evokes luxury, premium quality & jewel-like precision. Gold accent dots at each vertex. Feels high-end and distinctive — stands out from typical square/circle logos.
          </p>
        </div>
      </div>
    </div>
  );
}
