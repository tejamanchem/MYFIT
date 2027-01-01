import React from 'react';

export function MyFitLogo({ size = 28, light = true }: { size?: number; light?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <path
          d="M21 4C21 4 31 12 31 22.8C31 29.8 25.8 35 20 35C14.2 35 9 29.8 9 23.2C9 18.6 11.4 15 13.4 12.8C13.4 12.8 13.8 17.2 16.8 17.2C16.8 11.8 21 4 21 4Z"
          fill="url(#mfFlame)"
        />
        <path
          d="M20 35C23.2 35 25.6 32.1 25.6 28.6C25.6 24.4 21 21 21 21C21 21 19.6 24.6 17.8 25.6C16.1 26.5 14.8 28.2 14.8 30C14.8 32.8 17.1 35 20 35Z"
          fill="#FFD166"
        />
        <defs>
          <linearGradient id="mfFlame" x1="9" y1="4" x2="31" y2="35" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF944D" />
            <stop offset="1" stopColor="#F25C43" />
          </linearGradient>
        </defs>
      </svg>
      <span className={`font-extrabold tracking-tight text-xl ${light ? 'text-white' : 'text-slate-900'}`}>
        my<span className="text-coral-500">fit</span>
      </span>
    </div>
  );
}

/** Anatomical exercise thumbnail matching FitBudd's red-highlighted silhouette style */
export function ExerciseIllustration({ iconKey = 'strength', size = 48 }: { iconKey?: string; size?: number }) {
  const accent = '#EF4444';
  const body = '#CBD5E1';
  const pose = iconKey?.toLowerCase();

  return (
    <div
      className="rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" fill="none">
        {/* Subtle floor */}
        <line x1="12" y1="56" x2="52" y2="56" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
        {/* Head */}
        <circle cx="32" cy="12" r="5" fill={body} />
        {/* Torso & Highlighted muscle groups by type */}
        {pose === 'legs' ? (
          <>
            <rect x="27" y="18" width="10" height="15" rx="4" fill={body} />
            <path d="M27 33 L21 48 L24 55" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M37 33 L43 44 L40 55" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M27 21 L18 28" stroke={body} strokeWidth="4" strokeLinecap="round" />
            <path d="M37 21 L46 28" stroke={body} strokeWidth="4" strokeLinecap="round" />
          </>
        ) : pose === 'arms' ? (
          <>
            <rect x="26" y="18" width="12" height="17" rx="5" fill={body} />
            <path d="M26 21 L17 28 L20 18" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M38 21 L47 28 L44 18" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="14" y1="16" x2="24" y2="16" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <line x1="40" y1="16" x2="50" y2="16" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <line x1="29" y1="35" x2="26" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
            <line x1="35" y1="35" x2="38" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : pose === 'chest' ? (
          <>
            <rect x="25" y="18" width="14" height="16" rx="5" fill={accent} />
            <line x1="14" y1="22" x2="50" y2="22" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <circle cx="14" cy="22" r="4" fill="#334155" />
            <circle cx="50" cy="22" r="4" fill="#334155" />
            <line x1="29" y1="34" x2="26" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
            <line x1="35" y1="34" x2="38" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : pose === 'core' ? (
          <>
            <path d="M16 42 L34 36 L49 46" stroke={body} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="24" y="34" width="12" height="7" rx="3" fill={accent} transform="rotate(-14 30 37)" />
            <path d="M16 42 L14 54" stroke={body} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="14" cy="34" r="4" fill={body} />
          </>
        ) : pose === 'back' || pose === 'shoulders' ? (
          <>
            <path d="M24 18 H40 L37 35 H27 Z" fill={accent} />
            <path d="M24 20 L15 11" stroke={body} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M40 20 L49 11" stroke={body} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="12" y1="10" x2="52" y2="10" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="29" y1="35" x2="26" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
            <line x1="35" y1="35" x2="38" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : pose === 'cardio' ? (
          <>
            <path d="M28 19 L36 33" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <path d="M36 33 L46 42 L43 54" stroke={body} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M32 33 L20 42 L17 52" stroke={accent} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M29 21 L42 20" stroke={body} strokeWidth="4" strokeLinecap="round" />
            <path d="M29 21 L18 28" stroke={body} strokeWidth="4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x="27" y="18" width="10" height="16" rx="4" fill={accent} />
            <path d="M27 21 L16 32" stroke={body} strokeWidth="4" strokeLinecap="round" />
            <path d="M37 21 L48 32" stroke={body} strokeWidth="4" strokeLinecap="round" />
            <line x1="29" y1="34" x2="25" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
            <line x1="35" y1="34" x2="39" y2="54" stroke={body} strokeWidth="5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}

const FOOD_EMOJI_MAP: Record<string, { emoji: string; bg: string }> = {
  nut: { emoji: '🥜', bg: '#FEF3C7' },
  apple: { emoji: '🍎', bg: '#FEE2E2' },
  drink: { emoji: '🥤', bg: '#FEF9C3' },
  veg: { emoji: '🥦', bg: '#DCFCE7' },
  avocado: { emoji: '🥑', bg: '#ECFCCB' },
  toast: { emoji: '🍞', bg: '#FFEDD5' },
  banana: { emoji: '🍌', bg: '#FEF9C3' },
  egg: { emoji: '🥚', bg: '#F8FAFC' },
  rice: { emoji: '🍚', bg: '#F1F5F9' },
  chicken: { emoji: '🍗', bg: '#FFEDD5' },
  yogurt: { emoji: '🥛', bg: '#E0F2FE' },
  oats: { emoji: '🥣', bg: '#FEF3C7' },
  oil: { emoji: '🫒', bg: '#ECFCCB' },
  dairy: { emoji: '🧀', bg: '#FEF9C3' },
  grain: { emoji: '🍘', bg: '#F5F5F4' },
  fish: { emoji: '🐟', bg: '#FFE4E6' },
  potato: { emoji: '🍠', bg: '#FFEDD5' },
  tofu: { emoji: '🧈', bg: '#F8FAFC' },
  scoop: { emoji: '💪', bg: '#EDE9FE' },
  berry: { emoji: '🫐', bg: '#DBEAFE' },
  food: { emoji: '🍽️', bg: '#F1F5F9' },
};

export function FoodAvatar({ iconKey = 'food', size = 40 }: { iconKey?: string; size?: number }) {
  const item = FOOD_EMOJI_MAP[iconKey] || FOOD_EMOJI_MAP.food;
  return (
    <div
      className="rounded-full flex items-center justify-center shrink-0 border border-slate-200/70 select-none"
      style={{ width: size, height: size, backgroundColor: item.bg, fontSize: Math.round(size * 0.5) }}
    >
      {item.emoji}
    </div>
  );
}

export function WorkoutBanner({
  theme = 'coral',
  title,
  subtitle,
  badge,
  height = 140,
}: {
  theme?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  height?: number;
}) {
  const gradients: Record<string, string> = {
    coral: 'from-slate-900 via-slate-800 to-coral-700',
    amber: 'from-amber-700 via-orange-600 to-coral-500',
    slate: 'from-slate-900 via-slate-700 to-slate-600',
    blue: 'from-blue-900 via-indigo-800 to-blue-600',
    emerald: 'from-emerald-900 via-teal-800 to-emerald-600',
    rose: 'from-rose-900 via-pink-800 to-coral-500',
    purple: 'from-violet-900 via-purple-800 to-fuchsia-700',
    teal: 'from-teal-900 via-cyan-800 to-emerald-600',
  };
  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden bg-gradient-to-br ${gradients[theme] || gradients.coral} p-4 flex flex-col justify-between text-white`}
      style={{ height }}
    >
      {/* Subtle geometric gym pattern */}
      <svg className="absolute right-0 bottom-0 opacity-15 pointer-events-none" width="160" height="120" viewBox="0 0 160 120">
        <circle cx="120" cy="60" r="46" stroke="white" strokeWidth="14" fill="none" />
        <circle cx="120" cy="60" r="24" stroke="white" strokeWidth="8" fill="none" />
        <rect x="10" y="54" width="60" height="12" rx="6" fill="white" />
      </svg>
      <div className="relative z-10 flex items-center justify-between">
        {badge && (
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur text-[11px] font-semibold">
            {badge}
          </span>
        )}
      </div>
      <div className="relative z-10">
        <h3 className="text-lg font-bold leading-tight">{title}</h3>
        {subtitle && <p className="text-xs text-white/80 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

/** Deterministic crisp QR code visual for Download Coach App card */
export function QrMatrix({ size = 68 }: { size?: number }) {
  const cells = 11;
  const pattern = (r: number, c: number) => {
    const corner = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
    if (corner) {
      const inner = (r === 1 && c === 1) || (r === 1 && c === cells - 2) || (r === cells - 2 && c === 1);
      return !inner || true;
    }
    return ((r * 13 + c * 7 + r * c) % 3) === 0;
  };
  const step = size / cells;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="bg-white p-1 rounded-lg border border-slate-200 shrink-0">
      {Array.from({ length: cells }).map((_, r) =>
        Array.from({ length: cells }).map((__, c) =>
          pattern(r, c) ? (
            <rect key={`${r}-${c}`} x={c * step} y={r * step} width={step - 0.5} height={step - 0.5} rx={0.8} fill="#0F172A" />
          ) : null
        )
      )}
    </svg>
  );
}
