'use client';

export function SuryaLogo({ size = 'md', className = '' }) {
  const sizeClass =
    size === 'lg'
      ? 'sb-logo-lg'
      : size === 'sm'
      ? 'sb-logo-sm'
      : 'sb-logo-md';

  return (
    <svg
      viewBox="0 0 420 212"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`sb-logo-svg ${sizeClass} ${className}`}
      role="img"
      aria-label="Surya Boutique Sunrise Logo"
    >
      <defs>
        <linearGradient id="sbGold3d" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF6C4" />
          <stop offset="28%" stopColor="#FFD45C" />
          <stop offset="65%" stopColor="#D19B30" />
          <stop offset="100%" stopColor="#8B5E14" />
        </linearGradient>
        <linearGradient id="sbGoldText" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF8D6" />
          <stop offset="30%" stopColor="#FFE07D" />
          <stop offset="65%" stopColor="#D49E32" />
          <stop offset="100%" stopColor="#8E6012" />
        </linearGradient>
        <radialGradient id="sbSunOrb" cx="50%" cy="68%" r="52%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#FFF1A8" />
          <stop offset="68%" stopColor="#FFD45C" />
          <stop offset="100%" stopColor="#C99832" />
        </radialGradient>
        <linearGradient id="sbSwash" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFD45C" />
          <stop offset="50%" stopColor="#B02454" />
          <stop offset="100%" stopColor="#FFD45C" />
        </linearGradient>
        <filter id="sbEmboss" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E0009" floodOpacity="0.8" />
        </filter>
        <filter id="sbSunGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer Golden Halo Arch */}
      <path d="M98 110 A112 102 0 0 1 322 110" stroke="url(#sbGold3d)" strokeWidth="1.7" opacity="0.78" />
      <path d="M110 106 A100 90 0 0 1 310 106" stroke="url(#sbGold3d)" strokeWidth="0.8" opacity="0.45" />

      {/* Traditional Radiating Sun Rays */}
      <g fill="url(#sbGold3d)" filter="url(#sbEmboss)">
        <polygon points="210,14 213.5,47 206.5,47" />
        <polygon points="186,18 197,49 191,51" />
        <polygon points="234,18 229,51 223,49" />
        <polygon points="163,28 182,55 177,58" />
        <polygon points="257,28 243,58 238,55" />
        <polygon points="142,44 168,65 164,69" />
        <polygon points="278,44 256,69 252,65" />
        <polygon points="127,64 159,77 156,81" />
        <polygon points="293,64 264,81 261,77" />
        <polygon points="118,85 154,90 153,94" />
        <polygon points="302,85 267,94 266,90" />
      </g>

      {/* Rising Golden Sun */}
      <path d="M167 96 A43 43 0 0 1 253 96 Z" fill="url(#sbSunOrb)" filter="url(#sbSunGlow)" />

      {/* Curved Maroon & Gold Horizon */}
      <path d="M114 104 Q210 81 306 104 Q210 90 114 104 Z" fill="#4D001A" stroke="url(#sbGold3d)" strokeWidth="1.9" />
      <path d="M126 106 Q210 86 294 106" stroke="#FFE99B" strokeWidth="0.9" opacity="0.82" />

      {/* Metallic 3D SURYA Lettering */}
      <g filter="url(#sbEmboss)">
        <text
          x="210"
          y="154"
          textAnchor="middle"
          fill="url(#sbGoldText)"
          stroke="#6B440B"
          strokeWidth="0.9"
          style={{ fontFamily: 'var(--font-serif-display), Cinzel, Georgia, serif' }}
          fontWeight="700"
          fontSize="55"
          letterSpacing="6"
        >
          SURYA
        </text>
      </g>

      {/* Calligraphic Gold & Maroon Swash */}
      <path d="M108 162 Q188 178 282 152 Q212 172 114 159 Z" fill="url(#sbSwash)" stroke="#FFD45C" strokeWidth="0.7" />
      <circle cx="210" cy="164" r="2.6" fill="#FFD45C" />

      {/* Spaced BOUTIQUE Lettering with Ornamental Side Rules */}
      <g filter="url(#sbEmboss)">
        <line x1="88" y1="184" x2="138" y2="184" stroke="url(#sbGold3d)" strokeWidth="1.2" />
        <polygon points="84,184 88,181 92,184 88,187" fill="#FFD45C" />
        <text
          x="210"
          y="189"
          textAnchor="middle"
          fill="url(#sbGoldText)"
          style={{ fontFamily: 'var(--font-serif-display), Cinzel, Georgia, serif' }}
          fontWeight="600"
          fontSize="16"
          letterSpacing="8"
        >
          BOUTIQUE
        </text>
        <line x1="282" y1="184" x2="332" y2="184" stroke="url(#sbGold3d)" strokeWidth="1.2" />
        <polygon points="328,184 332,181 336,184 332,187" fill="#FFD45C" />
      </g>
    </svg>
  );
}
