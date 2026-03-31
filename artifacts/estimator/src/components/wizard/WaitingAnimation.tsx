import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const scenes = [
  {
    emoji: "☕",
    illustration: (
      <svg viewBox="0 0 200 160" className="w-full h-full">
        <rect x="60" y="50" width="50" height="60" rx="6" fill="#C9A84C" opacity="0.9" />
        <rect x="110" y="65" width="20" height="15" rx="7" fill="none" stroke="#C9A84C" strokeWidth="3" opacity="0.7" />
        <ellipse cx="85" cy="50" rx="28" ry="4" fill="#b8940f" opacity="0.3" />
        <path d="M72 40 Q75 28 78 40" stroke="rgba(255,255,255,0.3)" strokeWidth="2" fill="none">
          <animate attributeName="d" values="M72 40 Q75 28 78 40;M72 38 Q75 24 78 38;M72 40 Q75 28 78 40" dur="2s" repeatCount="indefinite" />
        </path>
        <path d="M82 38 Q85 24 88 38" stroke="rgba(255,255,255,0.25)" strokeWidth="2" fill="none">
          <animate attributeName="d" values="M82 38 Q85 24 88 38;M82 35 Q85 20 88 35;M82 38 Q85 24 88 38" dur="2.5s" repeatCount="indefinite" />
        </path>
        <path d="M92 40 Q95 28 98 40" stroke="rgba(255,255,255,0.2)" strokeWidth="2" fill="none">
          <animate attributeName="d" values="M92 40 Q95 28 98 40;M92 36 Q95 22 98 36;M92 40 Q95 28 98 40" dur="1.8s" repeatCount="indefinite" />
        </path>
        <rect x="40" y="110" width="90" height="6" rx="3" fill="rgba(255,255,255,0.06)" />
      </svg>
    ),
    title: "Grab a coffee",
    subtitle: "Our AI is reading every sheet, elevation, and schedule in your drawings.",
  },
  {
    emoji: "👨‍👩‍👧‍👦",
    illustration: (
      <svg viewBox="0 0 200 160" className="w-full h-full">
        <circle cx="70" cy="55" r="14" fill="#C9A84C" opacity="0.8" />
        <rect x="60" y="72" width="20" height="30" rx="6" fill="#C9A84C" opacity="0.6" />
        <circle cx="100" cy="52" r="16" fill="rgba(255,255,255,0.15)" />
        <rect x="88" y="70" width="24" height="34" rx="7" fill="rgba(255,255,255,0.1)" />
        <circle cx="130" cy="60" r="12" fill="#C9A84C" opacity="0.5" />
        <rect x="122" y="74" width="16" height="24" rx="5" fill="#C9A84C" opacity="0.35" />
        <circle cx="55" cy="65" r="10" fill="rgba(255,255,255,0.12)" />
        <rect x="48" y="77" width="14" height="20" rx="4" fill="rgba(255,255,255,0.08)" />
        <path d="M50 120 Q100 105 150 120" stroke="rgba(255,255,255,0.06)" strokeWidth="3" fill="none" />
        <circle cx="85" cy="42" r="3" fill="#C9A84C" opacity="0.4">
          <animate attributeName="cy" values="42;38;42" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0.7;0.4" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle cx="115" cy="40" r="2.5" fill="#C9A84C" opacity="0.3">
          <animate attributeName="cy" values="40;35;40" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0.6;0.3" dur="2.4s" repeatCount="indefinite" />
        </circle>
      </svg>
    ),
    title: "Spend time with family",
    subtitle: "Level by level, room by room — we're extracting every millwork item.",
  },
  {
    emoji: "🧺",
    illustration: (
      <svg viewBox="0 0 200 160" className="w-full h-full">
        <rect x="55" y="55" width="70" height="55" rx="8" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
        <ellipse cx="90" cy="55" rx="38" ry="8" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <circle cx="90" cy="82" r="18" fill="none" stroke="#C9A84C" strokeWidth="2.5" opacity="0.7">
          <animateTransform attributeName="transform" type="rotate" values="0 90 82;360 90 82" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx="90" cy="82" r="6" fill="#C9A84C" opacity="0.4">
          <animateTransform attributeName="transform" type="rotate" values="0 90 82;-360 90 82" dur="2s" repeatCount="indefinite" />
        </circle>
        <rect x="55" y="115" width="70" height="8" rx="4" fill="rgba(255,255,255,0.06)" />
        <rect x="135" y="70" width="16" height="10" rx="3" fill="#C9A84C" opacity="0.5" />
        <circle cx="143" cy="75" r="2" fill="rgba(255,255,255,0.3)">
          <animate attributeName="opacity" values="0.3;0.8;0.3" dur="1.5s" repeatCount="indefinite" />
        </circle>
      </svg>
    ),
    title: "Do a load of laundry",
    subtitle: "Scope categories, base hours, and drawing references — all being catalogued.",
  },
  {
    emoji: "🏃",
    illustration: (
      <svg viewBox="0 0 200 160" className="w-full h-full">
        <circle cx="100" cy="40" r="12" fill="#C9A84C" opacity="0.8" />
        <line x1="100" y1="52" x2="100" y2="85" stroke="#C9A84C" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <line x1="100" y1="60" x2="80" y2="75" stroke="#C9A84C" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
          <animate attributeName="x2" values="80;75;80" dur="0.6s" repeatCount="indefinite" />
          <animate attributeName="y2" values="75;70;75" dur="0.6s" repeatCount="indefinite" />
        </line>
        <line x1="100" y1="60" x2="120" y2="75" stroke="#C9A84C" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
          <animate attributeName="x2" values="120;125;120" dur="0.6s" repeatCount="indefinite" />
          <animate attributeName="y2" values="75;70;75" dur="0.6s" repeatCount="indefinite" />
        </line>
        <line x1="100" y1="85" x2="82" y2="110" stroke="#C9A84C" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
          <animate attributeName="x2" values="82;78;82" dur="0.6s" repeatCount="indefinite" />
        </line>
        <line x1="100" y1="85" x2="118" y2="110" stroke="#C9A84C" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
          <animate attributeName="x2" values="118;122;118" dur="0.6s" repeatCount="indefinite" />
        </line>
        <path d="M40 120 Q100 112 160 120" stroke="rgba(255,255,255,0.06)" strokeWidth="2" fill="none" />
      </svg>
    ),
    title: "Go for a quick walk",
    subtitle: "Almost there — building your structured scope-of-work matrix.",
  },
  {
    emoji: "📖",
    illustration: (
      <svg viewBox="0 0 200 160" className="w-full h-full">
        <path d="M55 45 L100 55 L100 120 L55 110 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <path d="M145 45 L100 55 L100 120 L145 110 Z" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <line x1="65" y1="62" x2="92" y2="67" stroke="#C9A84C" strokeWidth="1.5" opacity="0.4" />
        <line x1="65" y1="72" x2="92" y2="77" stroke="#C9A84C" strokeWidth="1.5" opacity="0.3" />
        <line x1="65" y1="82" x2="88" y2="87" stroke="#C9A84C" strokeWidth="1.5" opacity="0.25" />
        <line x1="65" y1="92" x2="85" y2="96" stroke="#C9A84C" strokeWidth="1.5" opacity="0.2" />
        <line x1="108" y1="67" x2="135" y2="62" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
        <line x1="108" y1="77" x2="135" y2="72" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <line x1="108" y1="87" x2="132" y2="82" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <path d="M100 55 L100 120" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <ellipse cx="100" cy="48" rx="48" ry="6" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1">
          <animate attributeName="ry" values="6;4;6" dur="3s" repeatCount="indefinite" />
        </ellipse>
      </svg>
    ),
    title: "Read a chapter",
    subtitle: "Your AI-powered scope report and estimate are being finalized.",
  },
];

export function WaitingAnimation() {
  const [currentScene, setCurrentScene] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentScene((prev) => (prev + 1) % scenes.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const scene = scenes[currentScene];

  return (
    <div className="flex flex-col items-center py-4">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScene}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center text-center"
        >
          <div className="w-36 h-28 mb-5">
            {scene.illustration}
          </div>
          <h4 className="text-white font-display text-lg font-bold mb-2">
            {scene.title}
          </h4>
          <p className="text-white/50 text-sm max-w-xs leading-relaxed">
            {scene.subtitle}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-2 mt-6">
        {scenes.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === currentScene
                ? "w-8 gold-gradient"
                : "w-1.5 bg-white/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
