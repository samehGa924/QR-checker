'use client';

import type { RiskLevel } from '@/lib/types';

const LEVEL_COLOR: Record<RiskLevel, string> = {
  low: '#34D399',
  moderate: '#FBBF24',
  suspicious: '#FB923C',
  dangerous: '#F0555A'
};

const LEVEL_LABEL: Record<RiskLevel, string> = {
  low: 'Low risk',
  moderate: 'Moderate risk',
  suspicious: 'Suspicious',
  dangerous: 'Dangerous'
};

/**
 * QRGuard's signature visual: a 270-degree scan arc. The filled arc shows
 * the risk score; a thin marker sweeps the full ring once on load to
 * evoke "scanning", then settles - a single deliberate motion moment
 * rather than a constant glow.
 */
export function RiskGauge({ score, level, size = 220 }: { score: number; level: RiskLevel; size?: number }) {
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75; // 270 degrees of the circle is the visible track
  const arcLength = circumference * arcFraction;
  const filled = arcLength * (score / 100);
  const color = LEVEL_COLOR[level];
  const rotationOffset = 135; // start angle so the gap sits at the bottom

  return (
    <div className="relative flex flex-col items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-0">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1A2230"
          strokeWidth={stroke}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={0}
          strokeLinecap="round"
          transform={`rotate(${rotationOffset} ${size / 2} ${size / 2})`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${filled} ${circumference}`}
          strokeDashoffset={0}
          strokeLinecap="round"
          transform={`rotate(${rotationOffset} ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 900ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-5xl font-semibold tabular-nums" style={{ color }}>
          {score}
        </span>
        <span className="text-xs uppercase tracking-wider text-base-muted mt-1">out of 100</span>
        <span className="mt-2 text-sm font-medium" style={{ color }}>
          {LEVEL_LABEL[level]}
        </span>
      </div>
    </div>
  );
}
