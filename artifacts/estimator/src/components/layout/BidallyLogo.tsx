export function BidallyLogoMark({ size = 44, className = "" }: { size?: number; className?: string }) {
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
        <linearGradient id="logo-gold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8D48B" />
          <stop offset="35%" stopColor="#C9A84C" />
          <stop offset="65%" stopColor="#B8943D" />
          <stop offset="100%" stopColor="#8B6914" />
        </linearGradient>
        <linearGradient id="logo-gold-light" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0E0A0" />
          <stop offset="50%" stopColor="#D4B65C" />
          <stop offset="100%" stopColor="#C9A84C" />
        </linearGradient>
        <linearGradient id="logo-green" x1="60" y1="0" x2="60" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1a3a1a" />
          <stop offset="100%" stopColor="#0d1f0d" />
        </linearGradient>
        <filter id="logo-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
          <feFlood floodColor="#C9A84C" floodOpacity="0.3" />
          <feComposite in2="blur" operator="in" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="2" y="2" width="116" height="116" rx="22" fill="url(#logo-green)" />

      <rect x="2" y="2" width="116" height="116" rx="22" fill="none" stroke="url(#logo-gold)" strokeWidth="2.5" />

      <rect x="6" y="6" width="108" height="108" rx="18" fill="none" stroke="url(#logo-gold-light)" strokeWidth="0.5" opacity="0.4" />

      <g filter="url(#logo-glow)">
        <path
          d="M38 30 L38 90 Q38 92 40 92 L58 92 Q74 92 82 84 Q88 78 88 68 Q88 58 80 52 Q84 48 84 40 Q84 32 76 28 Q70 24 58 24 L40 24 Q38 24 38 26 Z
          M52 38 L58 38 Q64 38 68 40 Q72 42 72 48 Q72 54 68 56 Q64 58 58 58 L52 58 Z
          M52 70 L60 70 Q68 70 72 72 Q76 76 76 80 Q76 84 72 86 Q68 88 60 88 L52 88 Z"
          fill="none"
          stroke="url(#logo-gold)"
          strokeWidth="1"
          opacity="0.15"
        />

        <path
          d="M42 30 L42 88 Q42 90 44 90 L60 90 Q73 90 80 83 Q86 77 86 68 Q86 60 80 55
          M42 30 L58 30 Q68 30 74 34 Q80 38 80 46 Q80 53 74 56 Q70 58 62 58 L42 58"
          fill="none"
          stroke="url(#logo-gold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M52 42 L58 42 Q63 42 66 44 Q69 46 69 50 Q69 54 66 55.5 Q63 57 58 57 L52 57"
          fill="url(#logo-gold)"
          opacity="0.12"
        />
        <path
          d="M52 65 L62 65 Q69 65 73 68 Q76 71 76 76 Q76 81 73 83.5 Q69 86 62 86 L52 86"
          fill="url(#logo-gold)"
          opacity="0.12"
        />

        <line x1="42" y1="58" x2="62" y2="58" stroke="url(#logo-gold)" strokeWidth="1" opacity="0.3" />
        <circle cx="86" cy="68" r="1.5" fill="#C9A84C" opacity="0.5" />
        <circle cx="80" cy="46" r="1.5" fill="#C9A84C" opacity="0.5" />
      </g>

      <line x1="30" y1="96" x2="90" y2="96" stroke="url(#logo-gold)" strokeWidth="1.5" opacity="0.25" strokeLinecap="round" />
      <line x1="34" y1="100" x2="86" y2="100" stroke="url(#logo-gold)" strokeWidth="0.8" opacity="0.15" strokeLinecap="round" />

      <g opacity="0.08">
        <line x1="95" y1="20" x2="95" y2="50" stroke="#C9A84C" strokeWidth="0.5" />
        <line x1="90" y1="25" x2="100" y2="25" stroke="#C9A84C" strokeWidth="0.5" />
        <line x1="90" y1="45" x2="100" y2="45" stroke="#C9A84C" strokeWidth="0.5" />
        <line x1="92" y1="35" x2="98" y2="35" stroke="#C9A84C" strokeWidth="0.3" />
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
