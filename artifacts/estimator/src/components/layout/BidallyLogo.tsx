export function BidallyLogoMark({ size = 44, className = "" }: { size?: number; className?: string }) {
  const uid = `bl-${Math.random().toString(36).slice(2, 8)}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8D48B" />
          <stop offset="40%" stopColor="#C9A84C" />
          <stop offset="100%" stopColor="#8B6914" />
        </linearGradient>
        <linearGradient id={`${uid}-bg`} x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1a3219" />
          <stop offset="100%" stopColor="#0c1c0c" />
        </linearGradient>
        <pattern id={`${uid}-wood`} x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
          <line x1="0" y1="18" x2="120" y2="20" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
          <line x1="0" y1="30" x2="120" y2="31" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
          <line x1="0" y1="45" x2="120" y2="44" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
          <line x1="0" y1="56" x2="120" y2="57" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
          <line x1="0" y1="72" x2="120" y2="71" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
          <line x1="0" y1="85" x2="120" y2="86" stroke="#C9A84C" strokeWidth="0.2" opacity="0.04" />
          <line x1="0" y1="100" x2="120" y2="99" stroke="#C9A84C" strokeWidth="0.3" opacity="0.06" />
        </pattern>
      </defs>

      <rect x="3" y="3" width="114" height="114" rx="20" fill={`url(#${uid}-bg)`} />
      <rect x="3" y="3" width="114" height="114" rx="20" fill={`url(#${uid}-wood)`} />
      <rect x="3" y="3" width="114" height="114" rx="20" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2.5" />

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

      <text x="62" y="72" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="bold" fontSize="56" fill={`url(#${uid}-gold)`}>B</text>

      <g opacity="0.6">
        <line x1="30" y1="92" x2="94" y2="92" stroke="#C9A84C" strokeWidth="1" />
        <line x1="30" y1="88" x2="30" y2="96" stroke="#C9A84C" strokeWidth="1" />
        <line x1="94" y1="88" x2="94" y2="96" stroke="#C9A84C" strokeWidth="1" />
        <text x="62" y="104" textAnchor="middle" fontFamily="monospace" fontSize="8" fill="#C9A84C" opacity="0.7">BIDALLY</text>
      </g>
    </svg>
  );
}

export function BidallyLogoFull({ height = 44, className = "" }: { height?: number; className?: string }) {
  const scale = height / 44;
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <BidallyLogoMark size={height} />
      <div className="flex flex-col">
        <span className="font-display font-bold text-white leading-none tracking-wide" style={{ fontSize: `${17 * scale}px` }}>
          Bid<span className="text-secondary">ally</span>{" "}
          <span className="text-secondary font-normal italic">AI</span>
        </span>
        <span
          className="tracking-[0.25em] text-white/60 font-mono uppercase"
          style={{ fontSize: `${10 * scale}px`, marginTop: `${6 * scale}px` }}
        >
          Your Ally in Bidding
        </span>
      </div>
    </div>
  );
}
