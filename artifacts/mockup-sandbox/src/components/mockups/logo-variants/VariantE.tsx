export function VariantE() {
  return (
    <div className="min-h-screen bg-[#0a1a0a] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-12">
        <h2 className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">Variant E — Saw Blade & Sum</h2>

        <div className="flex items-center gap-16">
          <div className="flex flex-col items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="e-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="e-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>

              {/* Circular saw blade outer ring */}
              <circle cx="60" cy="60" r="56" fill="url(#e-bg)" stroke="url(#e-gold)" strokeWidth="2" />

              {/* Saw teeth around the edge */}
              <g opacity="0.4">
                {[...Array(24)].map((_, i) => {
                  const angle = (i * 15 * Math.PI) / 180;
                  const r1 = 50;
                  const r2 = 56;
                  const x1 = 60 + r1 * Math.cos(angle);
                  const y1 = 60 + r1 * Math.sin(angle);
                  const x2 = 60 + r2 * Math.cos(angle + 0.08);
                  const y2 = 60 + r2 * Math.sin(angle + 0.08);
                  const x3 = 60 + r2 * Math.cos(angle - 0.08);
                  const y3 = 60 + r2 * Math.sin(angle - 0.08);
                  return <polygon key={i} points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`} fill="#C9A84C" />;
                })}
              </g>

              {/* Inner circle */}
              <circle cx="60" cy="60" r="42" fill="none" stroke="url(#e-gold)" strokeWidth="1" opacity="0.3" />
              <circle cx="60" cy="60" r="6" fill="none" stroke="url(#e-gold)" strokeWidth="1" opacity="0.4" />

              {/* B letter */}
              <text x="60" y="65" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="42" fill="url(#e-gold)">B</text>

              {/* Sigma symbol (sum) integrated subtly */}
              <g opacity="0.5">
                <text x="60" y="90" textAnchor="middle" fontFamily="serif" fontSize="14" fill="#C9A84C">Σ</text>
              </g>
            </svg>
            <span className="text-white/30 text-[10px] font-mono">Icon Mark</span>
          </div>

          <div className="flex items-center gap-5">
            <svg width="52" height="52" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="e2-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E8D48B" />
                  <stop offset="40%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
                <linearGradient id="e2-bg" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1a3219" />
                  <stop offset="100%" stopColor="#0c1c0c" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="56" fill="url(#e2-bg)" stroke="url(#e2-gold)" strokeWidth="2" />
              <g opacity="0.4">
                {[...Array(24)].map((_, i) => {
                  const angle = (i * 15 * Math.PI) / 180;
                  const r1 = 50;
                  const r2 = 56;
                  const x1 = 60 + r1 * Math.cos(angle);
                  const y1 = 60 + r1 * Math.sin(angle);
                  const x2 = 60 + r2 * Math.cos(angle + 0.08);
                  const y2 = 60 + r2 * Math.sin(angle + 0.08);
                  const x3 = 60 + r2 * Math.cos(angle - 0.08);
                  const y3 = 60 + r2 * Math.sin(angle - 0.08);
                  return <polygon key={i} points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`} fill="#C9A84C" />;
                })}
              </g>
              <circle cx="60" cy="60" r="42" fill="none" stroke="url(#e2-gold)" strokeWidth="1" opacity="0.3" />
              <circle cx="60" cy="60" r="6" fill="none" stroke="url(#e2-gold)" strokeWidth="1" opacity="0.4" />
              <text x="60" y="65" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="42" fill="url(#e2-gold)">B</text>
              <text x="60" y="90" textAnchor="middle" fontFamily="serif" fontSize="14" fill="#C9A84C" opacity="0.5">Σ</text>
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
            Circular saw blade silhouette — the quintessential woodworking tool. Teeth around the perimeter, center arbor hole, inner ring. The "Σ" (sigma/summation) symbol below the B represents calculation & estimation. Woodwork meets math.
          </p>
        </div>
      </div>
    </div>
  );
}
