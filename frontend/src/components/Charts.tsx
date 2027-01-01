import React from 'react';

export function DonutChart({
  segments,
  size = 156,
  stroke = 18,
  centerValue,
  centerLabel,
}: {
  segments: { value: number; color: string; label: string }[];
  size?: number;
  stroke?: number;
  centerValue?: string | number;
  centerLabel?: string;
}) {
  const total = Math.max(segments.reduce((s, x) => s + x.value, 0), 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        {total > 0 &&
          segments.map((seg, i) => {
            if (seg.value <= 0) return null;
            const frac = seg.value / total;
            const dash = Math.max(frac * c - 2, 0);
            const curOffset = offset;
            offset += frac * c;
            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${c}`}
                strokeDashoffset={-curOffset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            );
          })}
      </svg>
      {(centerValue !== undefined || centerLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {centerValue !== undefined && <span className="text-2xl font-bold text-slate-900">{centerValue}</span>}
          {centerLabel && <span className="text-[11px] font-medium text-slate-500">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
}

export function ProgressRing({
  pct,
  size = 44,
  stroke = 4,
  color = '#F25C43',
  track = '#FEE2E2',
  label,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-[10px] font-bold text-slate-800">{label ?? `${Math.round(clamped)}%`}</span>
    </div>
  );
}

export function MacroRing({
  grams,
  pct,
  label,
  color = '#22C55E',
}: {
  grams: number | string;
  pct: number;
  label: string;
  color?: string;
}) {
  const size = 68;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute flex flex-col items-center leading-tight">
          <span className="text-[11px] font-bold text-slate-900">{grams}g</span>
          <span className="text-[9px] text-slate-500">{pct}%</span>
        </div>
      </div>
      <span className="mt-1.5 text-[11px] font-medium text-slate-600">{label}</span>
    </div>
  );
}

export function ComboBarLineChart({
  data,
  color = '#F25C43',
  height = 170,
  showLine = true,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  showLine?: boolean;
}) {
  const width = 320;
  const padL = 28;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const maxVal = Math.max(...data.map((d) => d.value), 10) * 1.15;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const step = plotW / Math.max(data.length, 1);
  const barW = Math.min(22, step * 0.48);

  const pts = data.map((d, i) => ({
    x: padL + i * step + step / 2,
    y: padT + plotH - (d.value / maxVal) * plotH,
    ...d,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${padT + plotH} Z`
    : '';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
      {[0, 0.33, 0.66, 1].map((t, i) => {
        const y = padT + plotH - t * plotH;
        return (
          <g key={i}>
            <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
            <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px]">
              {Math.round(t * maxVal)}
            </text>
          </g>
        );
      })}
      {showLine && areaPath && <path d={areaPath} fill={color} fillOpacity={0.12} />}
      {pts.map((p, i) => (
        <g key={i}>
          <rect
            x={p.x - barW / 2}
            y={p.y}
            width={barW}
            height={Math.max(2, padT + plotH - p.y)}
            rx={4}
            fill={color}
          />
          <text x={p.x} y={height - 8} textAnchor="middle" className="fill-slate-400 text-[9px]">
            {p.label}
          </text>
        </g>
      ))}
      {showLine && linePath && (
        <path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function StreakDotGrid({
  days = 24,
  activeIndices,
  color = '#F25C43',
  dimColor = '#FEE2E2',
}: {
  days?: number;
  activeIndices?: Set<number>;
  color?: string;
  dimColor?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {Array.from({ length: days }).map((_, i) => {
        const active = activeIndices ? activeIndices.has(i) : (i * 7 + 3) % 5 !== 0;
        return (
          <span
            key={i}
            className="inline-block w-3 h-3 rounded-full transition-colors"
            style={{ backgroundColor: active ? color : dimColor }}
          />
        );
      })}
    </div>
  );
}
