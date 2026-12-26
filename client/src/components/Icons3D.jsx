export function CricketBallIcon({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="ball3d" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="22%" stopColor="#ef4444" />
          <stop offset="68%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#450a0a" />
        </radialGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>
      <circle cx="50" cy="50" r="42" fill="url(#ball3d)" filter="url(#softShadow)" />
      <ellipse cx="35" cy="29" rx="13" ry="7" transform="rotate(-20 35 29)" fill="#ffffff" opacity="0.28" />
      <path
        d="M21 31 C38 42, 62 58, 79 69"
        stroke="#f8fafc"
        strokeWidth="2.4"
        strokeDasharray="4 3.5"
        fill="none"
      />
      <path
        d="M25 25 C42 36, 66 52, 83 63"
        stroke="#f8fafc"
        strokeWidth="2.4"
        strokeDasharray="4 3.5"
        fill="none"
      />
    </svg>
  );
}

export function TrophyIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="gold3d" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
      </defs>
      <path d="M18 12 H46 V26 C46 35 39 41 32 41 C25 41 18 35 18 26 Z" fill="url(#gold3d)" />
      <path d="M18 16 H10 C10 25 14 29 18 29" stroke="#eab308" strokeWidth="3.5" fill="none" />
      <path d="M46 16 H54 C54 25 50 29 46 29" stroke="#eab308" strokeWidth="3.5" fill="none" />
      <rect x="29" y="41" width="6" height="9" fill="#ca8a04" />
      <rect x="21" y="50" width="22" height="5" rx="2" fill="url(#gold3d)" />
      <ellipse cx="26" cy="20" rx="3" ry="6" fill="#ffffff" opacity="0.3" />
    </svg>
  );
}

export function MedalIcon({ rank = 1, size = 28 }) {
  const palettes = {
    1: ['#fef08a', '#eab308', '#a16207'],
    2: ['#f1f5f9', '#94a3b8', '#475569'],
    3: ['#fed7aa', '#ea580c', '#9a3412'],
  };
  const [light, mid, dark] = palettes[rank] || palettes[1];
  const gradId = `medal3d-${rank}`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      <polygon points="22,6 30,22 20,22 14,6" fill="#84cc16" opacity="0.85" />
      <polygon points="42,6 34,22 44,22 50,6" fill="#65a30d" opacity="0.85" />
      <circle cx="32" cy="38" r="18" fill={`url(#${gradId})`} />
      <ellipse cx="26" cy="31" rx="6" ry="3.5" transform="rotate(-25 26 31)" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}

export function FourBadgeIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="lime3d4" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d9f99d" />
          <stop offset="100%" stopColor="#65a30d" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="34" height="34" rx="9" fill="url(#lime3d4)" />
      <text x="20" y="26" textAnchor="middle" fontSize="18" fontWeight="800" fill="#052e16">
        4
      </text>
    </svg>
  );
}

export function SixBadgeIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="lime3d6" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#bef264" />
          <stop offset="100%" stopColor="#4d7c0f" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="34" height="34" rx="9" fill="url(#lime3d6)" />
      <text x="20" y="26" textAnchor="middle" fontSize="18" fontWeight="800" fill="#052e16">
        6
      </text>
    </svg>
  );
}

export function WicketStumpsIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="red3dW" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      <rect x="9" y="10" width="4" height="24" rx="1.5" fill="url(#red3dW)" />
      <rect x="18" y="10" width="4" height="24" rx="1.5" fill="url(#red3dW)" />
      <rect x="27" y="10" width="4" height="24" rx="1.5" fill="url(#red3dW)" />
      <rect x="8" y="7" width="11" height="3" rx="1" fill="#fecaca" />
      <rect x="21" y="7" width="11" height="3" rx="1" fill="#fecaca" />
    </svg>
  );
}

export function EmptyStateIcon({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="empty3d" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill="url(#empty3d)" stroke="#475569" strokeWidth="2" />
      <path d="M22 32 H42" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
