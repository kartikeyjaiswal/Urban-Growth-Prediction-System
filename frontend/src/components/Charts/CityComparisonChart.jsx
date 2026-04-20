/**
 * CityComparisonChart - Bar chart comparing cities by avg growth score and price
 */

import React, { useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-slate-300 font-semibold mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.fill || p.color }}>
          {p.name}: {typeof p.value === 'number' && p.name.includes('Price') ? `₹${p.value.toLocaleString('en-IN')}` : p.value}
        </p>
      ))}
    </div>
  );
};

export default function CityComparisonChart({ data = [] }) {
  const [metric, setMetric] = useState('avgGrowthScore');

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16'];

  const metricConfig = {
    avgGrowthScore: { label: 'Avg Growth Score', max: 100 },
    avgPricePerSqft: { label: 'Avg Price/sqft (₹)', max: null },
    zones: { label: 'Total Zones', max: null },
    undervaluedZones: { label: 'Undervalued Zones', max: null }
  };

  return (
    <div>
      {/* Metric selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(metricConfig).map(([key, cfg]) => (
          <button
            key={key}
            onClick={() => setMetric(key)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-all
              ${metric === key
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                : 'border-slate-700 text-slate-500 hover:text-slate-300 hover:border-slate-600'}`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis
            dataKey="city"
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickLine={false}
            angle={-25}
            textAnchor="end"
            interval={0}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => metric === 'avgPricePerSqft' ? `₹${(v / 1000).toFixed(0)}K` : v}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.05)' }} />
          <Bar dataKey={metric} name={metricConfig[metric].label} radius={[6, 6, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Radar chart for zone score breakdown ──────────────────────────────────────
export function ZoneRadarChart({ growthScore }) {
  if (!growthScore) return null;

  const data = [
    { subject: 'Infrastructure', score: growthScore.infrastructure },
    { subject: 'Price Trend', score: growthScore.priceTrend },
    { subject: 'Listing Density', score: growthScore.listingDensity },
    { subject: 'Rental Demand', score: growthScore.rentalDemand },
    { subject: 'Overall', score: growthScore.overall },
  ];

  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data}>
        <PolarGrid stroke="#1e293b" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 9 }} />
        <Radar
          name="Score"
          dataKey="score"
          stroke="#0ea5e9"
          fill="#0ea5e9"
          fillOpacity={0.2}
          strokeWidth={2}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
