'use client';

export function FloralCornerOrnament({ side = 'left', className = '' }) {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${side === 'right' ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ornGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF5BE" />
          <stop offset="45%" stopColor="#FFD45C" />
          <stop offset="100%" stopColor="#A97419" />
        </linearGradient>
        <linearGradient id="ornPetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE99A" />
          <stop offset="55%" stopColor="#D69F34" />
          <stop offset="100%" stopColor="#7C2141" />
        </linearGradient>
      </defs>
      {/* Sweeping vine stem */}
      <path d="M6 130 C44 106, 98 74, 186 24" stroke="url(#ornGold)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M22 134 C72 114, 128 94, 206 62" stroke="url(#ornGold)" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.8" />
      {/* Leaves along stem */}
      <path d="M98 76 C104 54, 124 44, 134 52 C126 66, 110 76, 98 76 Z" fill="url(#ornGold)" opacity="0.88" />
      <path d="M126 60 C134 40, 154 32, 162 40 C152 54, 138 62, 126 60 Z" fill="url(#ornGold)" opacity="0.82" />
      <path d="M154 42 C164 24, 182 18, 192 26 C180 40, 166 44, 154 42 Z" fill="url(#ornGold)" opacity="0.78" />
      <path d="M114 82 C132 82, 148 92, 144 102 C130 100, 118 92, 114 82 Z" fill="url(#ornGold)" opacity="0.72" />
      <path d="M148 68 C166 68, 182 78, 178 88 C164 86, 152 78, 148 68 Z" fill="url(#ornGold)" opacity="0.7" />
      {/* Main lotus bloom */}
      <g transform="translate(54, 96)">
        <path d="M0 -34 C10 -22, 12 -8, 0 2 C-12 -8, -10 -22, 0 -34 Z" fill="url(#ornPetal)" stroke="#FFF2AE" strokeWidth="0.9" />
        <path d="M-28 -22 C-12 -22, -2 -10, -2 2 C-16 -2, -26 -10, -28 -22 Z" fill="url(#ornPetal)" stroke="#FFF2AE" strokeWidth="0.8" />
        <path d="M28 -22 C12 -22, 2 -10, 2 2 C16 -2, 26 -10, 28 -22 Z" fill="url(#ornPetal)" stroke="#FFF2AE" strokeWidth="0.8" />
        <path d="M-34 2 C-20 -6, -8 -2, -2 6 C-16 10, -28 8, -34 2 Z" fill="url(#ornGold)" opacity="0.9" />
        <path d="M34 2 C20 -6, 8 -2, 2 6 C16 10, 28 8, 34 2 Z" fill="url(#ornGold)" opacity="0.9" />
        <circle cx="0" cy="-2" r="5.5" fill="#FFF2AE" stroke="#8C5D11" strokeWidth="1.2" />
      </g>
      {/* Secondary bud */}
      <g transform="translate(18, 118) rotate(-25)">
        <path d="M0 -18 C6 -10, 6 -2, 0 4 C-6 -2, -6 -10, 0 -18 Z" fill="url(#ornPetal)" stroke="#FFE99A" strokeWidth="0.8" />
      </g>
      {/* Tiny filigree dots */}
      <circle cx="196" cy="22" r="2.2" fill="#FFD45C" />
      <circle cx="176" cy="14" r="1.6" fill="#FFE99A" />
      <circle cx="208" cy="36" r="1.6" fill="#FFE99A" />
      <circle cx="88" cy="112" r="2.2" fill="#FFD45C" />
    </svg>
  );
}

export function LotusDividerOrnament({ side = 'left', className = '' }) {
  return (
    <svg
      viewBox="0 0 120 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${side === 'right' ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="divGold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D4A037" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#C99832" />
          <stop offset="100%" stopColor="#8E5F13" />
        </linearGradient>
      </defs>
      {/* Tapered gold line */}
      <path d="M4 19 H68" stroke="url(#divGold)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="18" cy="19" r="2" fill="#C99832" opacity="0.7" />
      <polygon points="36,19 40,16 44,19 40,22" fill="#C99832" opacity="0.85" />
      {/* Lotus bud on right end facing heading */}
      <g transform="translate(94, 19)">
        <path d="M-22 0 C-14 -7, -6 -7, 0 0 C-6 7, -14 7, -22 0 Z" fill="#E3B953" stroke="#9B6E18" strokeWidth="0.9" />
        <path d="M-10 -12 C-2 -11, 5 -6, 6 0 C-1 -1, -7 -5, -10 -12 Z" fill="#F0C860" stroke="#9B6E18" strokeWidth="0.9" />
        <path d="M-10 12 C-2 11, 5 6, 6 0 C-1 1, -7 5, -10 12 Z" fill="#F0C860" stroke="#9B6E18" strokeWidth="0.9" />
        <path d="M2 0 C8 -4, 14 -3, 18 0 C14 3, 8 4, 2 0 Z" fill="#C99832" />
      </g>
    </svg>
  );
}

export function DiamondFlourish({ className = '' }) {
  return (
    <svg viewBox="0 0 28 12" fill="none" className={className} aria-hidden="true">
      <path d="M2 6 H11 M17 6 H26" stroke="#FFD45C" strokeWidth="1.2" strokeLinecap="round" />
      <polygon points="14,1 18,6 14,11 10,6" fill="#FFD45C" />
    </svg>
  );
}

export function ServiceIcon({ type, className = 'w-8 h-8' }) {
  if (type === 'custom') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        {/* Needle & swirling silk thread */}
        <path d="M12 37 C17 31, 14 25, 21 21 C28 17, 23 11, 31 8" stroke="#8C5F16" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2.5 2.5" />
        <path d="M16 34 L36 10" stroke="#650022" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M35 11 L39 7" stroke="#650022" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="33" cy="13.5" rx="2.8" ry="1.4" transform="rotate(-50 33 13.5)" fill="#FFF4DF" stroke="#650022" strokeWidth="1.4" />
        <path d="M11 38 C16 42, 28 41, 34 35" stroke="#650022" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'stitching') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        {/* Vintage boutique sewing machine */}
        <rect x="8" y="34" width="32" height="5" rx="2" fill="#650022" />
        <path d="M33 34 V17 C33 14, 31 12, 27 12 H15 C12 12, 11 14, 11 17 V23 H17 V18 H26 V34" fill="#650022" />
        <line x1="14" y1="23" x2="14" y2="30" stroke="#650022" strokeWidth="2" strokeLinecap="round" />
        <circle cx="37" cy="20" r="4" stroke="#650022" strokeWidth="2.2" fill="#FFF4DF" />
        <rect x="20" y="7" width="4" height="5" rx="1" fill="#C99832" />
      </svg>
    );
  }
  if (type === 'quality') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        {/* Quality rosette ribbon badge */}
        <path d="M18 29 L15 41 L21 37 L24 42 L27 37 L33 41 L30 29" fill="#C99832" opacity="0.85" />
        <circle cx="24" cy="20" r="11" fill="#650022" stroke="#C99832" strokeWidth="2" />
        <polygon points="24,13 26.2,17.5 31.2,18.2 27.6,21.7 28.5,26.6 24,24.3 19.5,26.6 20.4,21.7 16.8,18.2 21.8,17.5" fill="#FFD45C" />
      </svg>
    );
  }
  // delivery
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="8" y="15" width="21" height="16" rx="2.5" stroke="#650022" strokeWidth="2.2" fill="#FFF4DF" />
      <path d="M29 19 H36 L40 24 V31 H29 V19 Z" stroke="#650022" strokeWidth="2.2" strokeLinejoin="round" fill="#FFF4DF" />
      <circle cx="15" cy="33" r="3.4" fill="#650022" stroke="#C99832" strokeWidth="1.5" />
      <circle cx="35" cy="33" r="3.4" fill="#650022" stroke="#C99832" strokeWidth="1.5" />
      <path d="M5 20 H12 M4 25 H10" stroke="#C99832" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 23 L19 26 L24 20" stroke="#650022" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CategoryIcon({ iconKey, className = 'w-6 h-6' }) {
  if (iconKey === 'computer') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <rect x="4" y="6" width="24" height="16" rx="2.5" stroke="#FFD45C" strokeWidth="1.8" />
        <path d="M12 22 L10 26 H22 L20 22" stroke="#FFD45C" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M16 10 C18 12, 18 16, 16 18 C14 16, 14 12, 16 10 Z" fill="#FFD45C" opacity="0.9" />
        <path d="M11 13 C13 13, 15 15, 15 17 C13 17, 11 15, 11 13 Z" fill="#FFD45C" opacity="0.7" />
        <path d="M21 13 C19 13, 17 15, 17 17 C19 17, 21 15, 21 13 Z" fill="#FFD45C" opacity="0.7" />
      </svg>
    );
  }
  if (iconKey === 'dresses') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M12 5 L14 11 H18 L20 5" stroke="#FFD45C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11 11 L7 26 C12 27.5, 20 27.5, 25 26 L21 11 Z" stroke="#FFD45C" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M11 14 H21" stroke="#FFD45C" strokeWidth="1.3" />
      </svg>
    );
  }
  if (iconKey === 'blouses') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M10 7 L5 11 L7 17 L10 15 V25 H22 V15 L25 17 L27 11 L22 7 C20 11, 12 11, 10 7 Z" stroke="#FFD45C" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13 8 C14.5 11, 17.5 11, 19 8" stroke="#FFD45C" strokeWidth="1.3" />
      </svg>
    );
  }
  // maggam lotus default
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M16 6 C19 11, 19 17, 16 21 C13 17, 13 11, 16 6 Z" stroke="#FFD45C" strokeWidth="1.7" />
      <path d="M9 11 C13 12, 15 16, 15 21 C11 20, 8 16, 9 11 Z" stroke="#FFD45C" strokeWidth="1.6" />
      <path d="M23 11 C19 12, 17 16, 17 21 C21 20, 24 16, 23 11 Z" stroke="#FFD45C" strokeWidth="1.6" />
      <path d="M6 19 C10 18, 13 20, 15 23 C11 24, 7 22, 6 19 Z" stroke="#FFD45C" strokeWidth="1.5" />
      <path d="M26 19 C22 18, 19 20, 17 23 C21 24, 25 22, 26 19 Z" stroke="#FFD45C" strokeWidth="1.5" />
      <path d="M10 25 H22" stroke="#FFD45C" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="35%" stopColor="#DD2A7B" />
          <stop offset="70%" stopColor="#8134AF" />
          <stop offset="100%" stopColor="#515BD4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="9" fill="url(#igGrad)" stroke="#FFD45C" strokeWidth="1.2" />
      <rect x="9" y="9" width="18" height="18" rx="5.5" stroke="white" strokeWidth="2.1" />
      <circle cx="18" cy="18" r="4.2" stroke="white" strokeWidth="2.1" />
      <circle cx="23.5" cy="12.5" r="1.3" fill="white" />
    </svg>
  );
}

export function WhatsAppIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#25D366" stroke="#FFD45C" strokeWidth="1.2" />
      <path
        d="M18 9.2 C13.1 9.2, 9.2 13, 9.2 17.8 C9.2 19.5, 9.7 21.1, 10.6 22.5 L9.5 26.8 L14 25.7 C15.2 26.4, 16.6 26.7, 18 26.7 C22.9 26.7, 26.8 22.9, 26.8 18 C26.8 13.1, 22.9 9.2, 18 9.2 Z"
        stroke="white"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M14.7 14.3 C14.5 13.8, 14.2 13.8, 13.9 13.8 C13.6 13.8, 13.1 14, 12.9 14.5 C12.6 15.1, 12.4 16, 13.1 17.3 C13.9 18.6, 15.2 20.4, 17.6 21.4 C19.5 22.2, 20.1 22.1, 20.7 21.9 C21.3 21.7, 22 21, 22.2 20.3 C22.3 19.7, 22.2 19.4, 21.9 19.2 L20.4 18.5 C20.1 18.4, 19.9 18.5, 19.7 18.8 L19.1 19.5 C18.9 19.7, 18.7 19.7, 18.4 19.6 C17.5 19.2, 16.4 18.2, 15.9 17.3 C15.7 17, 15.8 16.8, 16 16.6 L16.5 16 C16.7 15.8, 16.7 15.5, 16.6 15.3 L15.9 13.8 Z"
        fill="white"
      />
    </svg>
  );
}

export function SupportHeadsetIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M11 24 C11 16.8, 16.8 11, 24 11 C31.2 11, 37 16.8, 37 24" stroke="#FFD45C" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="8" y="22" width="6" height="11" rx="3" fill="#FFD45C" />
      <rect x="34" y="22" width="6" height="11" rx="3" fill="#FFD45C" />
      <circle cx="24" cy="23" r="6" stroke="#FFD45C" strokeWidth="2.2" />
      <path d="M15 39 C16.5 34.5, 20 32.5, 24 32.5 C28 32.5, 31.5 34.5, 33 39" fill="#FFD45C" />
      <path d="M36 33 C34 36.5, 30 37.5, 26 37.5" stroke="#FFD45C" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}


export function LanguageSwitchIcon({ lang = 'en', className = '' }) {
  return (
    <span className={`sb-lang-badge ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="sb-lang-svg">
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3.5 9h17M3.5 15h17" />
      </svg>
      <span className="sb-lang-code">{lang === 'te' ? 'EN' : 'తె'}</span>
    </span>
  );
}

export function LoginDoorIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 16l4-4-4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 12H4" strokeLinecap="round" />
    </svg>
  );
}

export function LocationPinIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
    </svg>
  );
}

export function SearchMagnifierIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" strokeLinecap="round" />
    </svg>
  );
}

export function SlidersFilterIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" strokeLinecap="round" />
      <circle cx="9" cy="7" r="2.2" fill="#650022" />
      <line x1="4" y1="12" x2="20" y2="12" strokeLinecap="round" />
      <circle cx="15" cy="12" r="2.2" fill="#650022" />
      <line x1="4" y1="17" x2="20" y2="17" strokeLinecap="round" />
      <circle cx="10" cy="17" r="2.2" fill="#650022" />
    </svg>
  );
}
