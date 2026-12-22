export default function GoalRing({ label, value, target, unit, color = '#10B981', icon }) {
  const pct = Math.min(1, value / (target || 1));
  const isComplete = pct >= 1;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct);

  const themeMap = {
    '#10B981': {
      text: 'text-emerald-400',
      badge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      glow: 'drop-shadow(0 0 6px rgba(16, 185, 129, 0.45))',
    },
    '#0EA5E9': {
      text: 'text-sky-400',
      badge: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
      glow: 'drop-shadow(0 0 6px rgba(14, 165, 233, 0.45))',
    },
    '#A855F7': {
      text: 'text-purple-400',
      badge: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      glow: 'drop-shadow(0 0 6px rgba(168, 85, 247, 0.45))',
    },
    '#F59E0B': {
      text: 'text-amber-400',
      badge: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      glow: 'drop-shadow(0 0 6px rgba(245, 158, 11, 0.45))',
    },
  };

  const theme = themeMap[color] || themeMap['#10B981'];

  return (
    <div className="card-hover flex flex-col items-center justify-between gap-3 py-5 px-4 relative overflow-hidden group">
      {/* Subtle Top Ambient Tint */}
      <div
        className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full opacity-15 blur-2xl pointer-events-none transition-opacity duration-300 group-hover:opacity-25"
        style={{ backgroundColor: color }}
      />

      {/* Ring Container */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg viewBox="0 0 88 88" className="w-full h-full -rotate-90 overflow-visible">
          {/* Background Track */}
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="#1E293B"
            strokeWidth="7.5"
          />
          {/* Progress Arc */}
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7.5"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
              filter: pct > 0 ? theme.glow : 'none',
            }}
          />
        </svg>

        {/* Center Icon & Percentage */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg leading-none mb-0.5 transition-transform duration-300 group-hover:scale-110">
            {icon}
          </span>
          <span className={`text-xs font-extrabold tracking-tight ${theme.text}`}>
            {Math.round(pct * 100)}%
          </span>
        </div>
      </div>

      {/* Labels & Readout */}
      <div className="text-center space-y-1 w-full">
        <div className="flex items-center justify-center gap-1.5">
          <p className="text-xs font-medium text-slate-400 truncate">{label}</p>
          {isComplete && (
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${theme.badge}`}>
              Done
            </span>
          )}
        </div>

        <p className="font-bold text-white text-sm tracking-tight">
          <span className={theme.text}>{value}</span>
          <span className="text-slate-500 font-normal"> / {target}</span>
          {unit && <span className="text-slate-400 text-xs font-normal ml-1">{unit}</span>}
        </p>
      </div>
    </div>
  );
}