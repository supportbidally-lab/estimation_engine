export function VariantA() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant A — Shield Monogram</h2>
        
        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="a-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="a-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <path d="M50 4 L92 22 L92 52 Q92 78 50 96 Q8 78 8 52 L8 22 Z" fill="url(#a-bg)" stroke="url(#a-gold)" strokeWidth="2" />
              <path d="M50 10 L86 26 L86 52 Q86 74 50 90 Q14 74 14 52 L14 26 Z" fill="none" stroke="url(#a-gold)" strokeWidth="0.5" opacity="0.3" />
              <text x="50" y="62" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="42" fill="url(#a-gold)">B</text>
              <line x1="28" y1="72" x2="72" y2="72" stroke="url(#a-gold)" strokeWidth="1" opacity="0.4" />
              <text x="50" y="82" textAnchor="middle" fontFamily="monospace" fontSize="7" fill="#C9A84C" opacity="0.6" letterSpacing="3">AI</text>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="56" height="56" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="a2-gold" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="a2-bg" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#162816" />
                  <stop offset="100%" stopColor="#0a1a0a" />
                </linearGradient>
              </defs>
              <path d="M50 4 L92 22 L92 52 Q92 78 50 96 Q8 78 8 52 L8 22 Z" fill="url(#a2-bg)" stroke="url(#a2-gold)" strokeWidth="2" />
              <text x="50" y="62" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="42" fill="url(#a2-gold)">B</text>
              <line x1="28" y1="72" x2="72" y2="72" stroke="url(#a2-gold)" strokeWidth="1" opacity="0.4" />
              <text x="50" y="82" textAnchor="middle" fontFamily="monospace" fontSize="7" fill="#C9A84C" opacity="0.6" letterSpacing="3">AI</text>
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
            Shield shape conveys trust, protection & reliability. Classic serif "B" centered with a subtle "AI" marker below. Works well as a favicon and app icon.
          </p>
        </div>
      </div>
    </div>
  );
}
