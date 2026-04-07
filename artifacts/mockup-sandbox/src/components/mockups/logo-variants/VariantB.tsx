export function VariantB() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant B — Carpenter's Square</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="b-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="b-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#b-bg)" stroke="url(#b-gold)" strokeWidth="2.5" />

              {/* Carpenter's L-square behind the B */}
              <g opacity="0.35">
                <path d="M22 18 L22 98 L102 98" fill="none" stroke="url(#b-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                {/* Horizontal tick marks */}
                <line x1="32" y1="95" x2="32" y2="98" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="42" y1="93" x2="42" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="52" y1="95" x2="52" y2="98" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="62" y1="93" x2="62" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="72" y1="95" x2="72" y2="98" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="82" y1="93" x2="82" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="92" y1="95" x2="92" y2="98" stroke="#C9A84C" strokeWidth="0.8" />
                {/* Vertical tick marks */}
                <line x1="22" y1="28" x2="25" y2="28" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="22" y1="38" x2="27" y2="38" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="48" x2="25" y2="48" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="22" y1="58" x2="27" y2="58" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="68" x2="25" y2="68" stroke="#C9A84C" strokeWidth="0.8" />
                <line x1="22" y1="78" x2="27" y2="78" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="88" x2="25" y2="88" stroke="#C9A84C" strokeWidth="0.8" />
              </g>

              {/* "B" letter */}
              <text x="64" y="74" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="54" fill="url(#b-gold)">B</text>

              {/* Small "AI" sparkle */}
              <g opacity="0.7">
                <text x="96" y="28" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fill="#C9A84C" fontStyle="italic">ai</text>
                <circle cx="86" cy="20" r="1" fill="#C9A84C" opacity="0.6" />
                <line x1="84" y1="18" x2="88" y2="22" stroke="#C9A84C" strokeWidth="0.4" opacity="0.4" />
                <line x1="88" y1="18" x2="84" y2="22" stroke="#C9A84C" strokeWidth="0.4" opacity="0.4" />
              </g>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="b2-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="b2-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#b2-bg)" stroke="url(#b2-gold)" strokeWidth="2.5" />
              <g opacity="0.35">
                <path d="M22 18 L22 98 L102 98" fill="none" stroke="url(#b2-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="42" y1="93" x2="42" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="62" y1="93" x2="62" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="82" y1="93" x2="82" y2="98" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="38" x2="27" y2="38" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="58" x2="27" y2="58" stroke="#C9A84C" strokeWidth="1" />
                <line x1="22" y1="78" x2="27" y2="78" stroke="#C9A84C" strokeWidth="1" />
              </g>
              <text x="64" y="74" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="54" fill="url(#b2-gold)">B</text>
              <text x="96" y="28" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fill="#C9A84C" fontStyle="italic" opacity="0.7">ai</text>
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
            A carpenter's L-square frames the "B" — the most iconic millwork tool. Ruler graduations on both axes. The "ai" sits in the upper-right like a precision annotation. Immediately reads as "construction measurement."
          </p>
        </div>
      </div>
    </div>
  );
}
