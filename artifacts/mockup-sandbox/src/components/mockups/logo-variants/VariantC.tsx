export function VariantC() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant C — Rounded Square + Corner Accents</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="c-gold" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="c-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#182e18" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width="92" height="92" rx="18" fill="url(#c-bg)" stroke="url(#c-gold)" strokeWidth="2.5" />

              <path d="M4 24 L4 18 Q4 4 18 4 L24 4" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M76 4 L82 4 Q96 4 96 18 L96 24" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M96 76 L96 82 Q96 96 82 96 L76 96" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M24 96 L18 96 Q4 96 4 82 L4 76" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />

              <text x="50" y="60" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="46" fill="url(#c-gold)">B</text>
              
              <line x1="28" y1="70" x2="72" y2="70" stroke="url(#c-gold)" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
              <circle cx="28" cy="70" r="1.5" fill="#C9A84C" opacity="0.5" />
              <circle cx="72" cy="70" r="1.5" fill="#C9A84C" opacity="0.5" />
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="c2-gold" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="c2-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#182e18" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width="92" height="92" rx="18" fill="url(#c2-bg)" stroke="url(#c2-gold)" strokeWidth="2.5" />
              <path d="M4 24 L4 18 Q4 4 18 4 L24 4" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M76 4 L82 4 Q96 4 96 18 L96 24" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M96 76 L96 82 Q96 96 82 96 L76 96" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <path d="M24 96 L18 96 Q4 96 4 82 L4 76" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
              <text x="50" y="60" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="46" fill="url(#c2-gold)">B</text>
              <line x1="28" y1="70" x2="72" y2="70" stroke="url(#c2-gold)" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
              <circle cx="28" cy="70" r="1.5" fill="#C9A84C" opacity="0.5" />
              <circle cx="72" cy="70" r="1.5" fill="#C9A84C" opacity="0.5" />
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
            Rounded square with bold golden corner brackets — evokes architectural blueprints and framing. The corner accents make it feel like a precision callout or dimension marker. Clean and bold.
          </p>
        </div>
      </div>
    </div>
  );
}
