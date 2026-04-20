/**
 * Shared UI Components
 */

import React from 'react';
import { getGradeBg, getScoreColor } from '../../utils/helpers';

// ── Stat Card ─────────────────────────────────────────────────────────────────
export const StatCard = ({ label, value, sub, icon, trend, color = 'sky' }) => {
  const trendColor = trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-slate-400';
  return (
    <div className="glass-card p-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider font-medium mb-1">{label}</p>
          <p className="text-2xl font-bold text-white font-display">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        {icon && (
          <div className={`w-10 h-10 rounded-xl bg-${color}-500/15 flex items-center justify-center text-xl`}>
            {icon}
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={`text-xs ${trendColor} mt-3 font-medium`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last month
        </div>
      )}
    </div>
  );
};

// ── Grade Badge ───────────────────────────────────────────────────────────────
export const GradeBadge = ({ grade }) => (
  <span className={`badge ${getGradeBg(grade)}`}>{grade}</span>
);

// ── Score Ring (SVG) ──────────────────────────────────────────────────────────
export const ScoreRing = ({ score = 0, size = 80, strokeWidth = 6 }) => {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 75 ? '#10b981' : score >= 55 ? '#0ea5e9' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e293b" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="score-ring"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold font-display text-white">{score}</span>
      </div>
    </div>
  );
};

// ── Spinner ───────────────────────────────────────────────────────────────────
export const Spinner = ({ size = 'md' }) => {
  const sz = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }[size];
  return (
    <div className={`${sz} border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin`} />
  );
};

// ── Loading Screen ────────────────────────────────────────────────────────────
export const LoadingScreen = ({ message = 'Loading data...' }) => (
  <div className="flex flex-col items-center justify-center h-64 gap-4">
    <Spinner size="lg" />
    <p className="text-slate-500 text-sm">{message}</p>
  </div>
);

// ── Empty State ───────────────────────────────────────────────────────────────
export const EmptyState = ({ icon = '📭', title = 'No data', description }) => (
  <div className="flex flex-col items-center justify-center h-48 text-center">
    <div className="text-4xl mb-3">{icon}</div>
    <h3 className="text-slate-300 font-medium">{title}</h3>
    {description && <p className="text-slate-500 text-sm mt-1">{description}</p>}
  </div>
);

// ── Section Header ────────────────────────────────────────────────────────────
export const SectionHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between mb-6">
    <div>
      <h2 className="text-xl font-bold text-white font-display">{title}</h2>
      {subtitle && <p className="text-slate-500 text-sm mt-0.5">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);

// ── Progress Bar ──────────────────────────────────────────────────────────────
export const ProgressBar = ({ value, max = 100, color = 'sky', label }) => {
  const pct = Math.min(100, (value / max) * 100);
  const colorMap = {
    sky: 'bg-sky-500', emerald: 'bg-emerald-500',
    yellow: 'bg-yellow-500', red: 'bg-red-500', purple: 'bg-purple-500'
  };
  return (
    <div className="space-y-1">
      {label && <div className="flex justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-300 font-medium">{value}</span>
      </div>}
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorMap[color] || colorMap.sky} rounded-full transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

// ── Score Breakdown ───────────────────────────────────────────────────────────
export const ScoreBreakdown = ({ growthScore }) => {
  if (!growthScore) return null;
  const components = [
    { label: 'Infrastructure', value: growthScore.infrastructure, color: 'emerald', weight: '35%' },
    { label: 'Price Trend', value: growthScore.priceTrend, color: 'sky', weight: '25%' },
    { label: 'Listing Density', value: growthScore.listingDensity, color: 'purple', weight: '20%' },
    { label: 'Rental Demand', value: growthScore.rentalDemand, color: 'yellow', weight: '20%' },
  ];
  return (
    <div className="space-y-3">
      {components.map(c => (
        <div key={c.label}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-400">{c.label} <span className="text-slate-600">({c.weight})</span></span>
            <span className={getScoreColor(c.value) + ' font-mono font-medium'}>{c.value}</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full bg-${c.color}-500 rounded-full`}
              style={{ width: `${c.value}%`, transition: 'width 1s ease-out' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

// ── Undervalued Badge ─────────────────────────────────────────────────────────
export const UndervaluedBadge = () => (
  <span className="badge bg-amber-500/20 text-amber-300 border-amber-500/30">
    🔥 Undervalued
  </span>
);
