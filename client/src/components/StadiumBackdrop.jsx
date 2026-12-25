export function StadiumBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#050b18]"
    >
      {/* Floodlight glows */}
      <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime-400/15 blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-cyan-500/10 via-transparent to-transparent" />

      {/* SVG Stadium, floodlight towers, and subtle crowd */}
      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full opacity-70"
      >
        <defs>
          <radialGradient id="pitchGlow" cx="50%" cy="85%" r="55%">
            <stop offset="0%" stopColor="#a3e635" stopOpacity="0.22" />
            <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#050b18" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beamLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#050b18" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamRight" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#bef264" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#050b18" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Floodlight beams */}
        <polygon points="150,70 540,560 220,560" fill="url(#beamLeft)" />
        <polygon points="1050,70 980,560 660,560" fill="url(#beamRight)" />

        {/* Left & Right Floodlight Towers */}
        <rect x="138" y="65" width="8" height="260" fill="#1e293b" />
        <rect x="118" y="52" width="48" height="16" rx="3" fill="#334155" />
        <circle cx="130" cy="60" r="3" fill="#67e8f9" />
        <circle cx="142" cy="60" r="3" fill="#67e8f9" />
        <circle cx="154" cy="60" r="3" fill="#67e8f9" />

        <rect x="1054" y="65" width="8" height="260" fill="#1e293b" />
        <rect x="1034" y="52" width="48" height="16" rx="3" fill="#334155" />
        <circle cx="1046" cy="60" r="3" fill="#bef264" />
        <circle cx="1058" cy="60" r="3" fill="#bef264" />
        <circle cx="1070" cy="60" r="3" fill="#bef264" />

        {/* Stadium bowl & subtle crowd */}
        <path
          d="M0,470 Q600,370 1200,470 L1200,700 L0,700 Z"
          fill="#0a1326"
        />
        <path
          d="M0,515 Q600,425 1200,515 L1200,700 L0,700 Z"
          fill="#070e1d"
        />
        <ellipse cx="600" cy="650" rx="520" ry="120" fill="url(#pitchGlow)" />
      </svg>
    </div>
  );
}
