export function VariantD() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant D — Crown Molding Profile</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="d-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="d-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#d-bg)" stroke="url(#d-gold)" strokeWidth="2.5" />

              {/* Crown molding profile at top — elegant S-curve */}
              <g opacity="0.5">
                <path d="M12 14 Q20 10 30 14 Q40 18 50 12 Q60 6 70 12 Q80 18 90 14 Q100 10 108 14" fill="none" stroke="url(#d-gold)" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M12 20 Q20 16 30 20 Q40 24 50 18 Q60 12 70 18 Q80 24 90 20 Q100 16 108 20" fill="none" stroke="url(#d-gold)" strokeWidth="0.8" strokeLinecap="round" />
              </g>

              {/* Base molding at bottom */}
              <g opacity="0.5">
                <line x1="12" y1="104" x2="108" y2="104" stroke="url(#d-gold)" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="108" x2="108" y2="108" stroke="url(#d-gold)" strokeWidth="0.8" strokeLinecap="round" />
              </g>

              {/* B letter */}
              <text x="60" y="72" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="52" fill="url(#d-gold)">B</text>

              {/* Small calculation annotation */}
              <g opacity="0.45">
                <text x="100" y="55" textAnchor="end" fontFamily="monospace" fontSize="7" fill="#C9A84C">LF×$</text>
                <line x1="82" y1="58" x2="100" y2="58" stroke="#C9A84C" strokeWidth="0.5" />
                <text x="100" y="65" textAnchor="end" fontFamily="monospace" fontSize="7" fill="#C9A84C">= BID</text>
              </g>

              {/* Vertical dimension on right */}
              <g opacity="0.35">
                <line x1="112" y1="22" x2="112" y2="102" stroke="#C9A84C" strokeWidth="0.6" />
                <line x1="109" y1="22" x2="115" y2="22" stroke="#C9A84C" strokeWidth="0.6" />
                <line x1="109" y1="102" x2="115" y2="102" stroke="#C9A84C" strokeWidth="0.6" />
              </g>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="d2-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="d2-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="114" height="114" rx="20" fill="url(#d2-bg)" stroke="url(#d2-gold)" strokeWidth="2.5" />
              <g opacity="0.5">
                <path d="M12 14 Q20 10 30 14 Q40 18 50 12 Q60 6 70 12 Q80 18 90 14 Q100 10 108 14" fill="none" stroke="url(#d2-gold)" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M12 20 Q20 16 30 20 Q40 24 50 18 Q60 12 70 18 Q80 24 90 20 Q100 16 108 20" fill="none" stroke="url(#d2-gold)" strokeWidth="0.8" strokeLinecap="round" />
              </g>
              <g opacity="0.5">
                <line x1="12" y1="104" x2="108" y2="104" stroke="url(#d2-gold)" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="108" x2="108" y2="108" stroke="url(#d2-gold)" strokeWidth="0.8" strokeLinecap="round" />
              </g>
              <text x="60" y="72" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="52" fill="url(#d2-gold)">B</text>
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
            Crown molding S-curve profile at top, base molding line at bottom — real millwork profiles framing the "B." A small "LF × $ = BID" calculation annotation on the right. Vertical dimension line on the edge. Unmistakably millwork + estimation.
          </p>
        </div>
      </div>
    </div>
  );
}
