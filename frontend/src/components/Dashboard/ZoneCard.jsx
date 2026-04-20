/**
 * ZoneCard - Displays a zone summary card used in lists
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatPsf, getScoreColor, getCategoryIcon } from '../../utils/helpers';
import { GradeBadge, ScoreRing, UndervaluedBadge } from '../UI/SharedComponents';
import { useUIStore } from '../../store';

export default function ZoneCard({ zone, compact = false }) {
  const navigate = useNavigate();
  const { addToCompare, compareZoneIds } = useUIStore();
  const inCompare = compareZoneIds.includes(zone._id);

  const score = zone.growthScore?.overall || 0;

  return (
    <div
      className="glass-card p-4 hover:border-sky-500/40 transition-all cursor-pointer animate-slide-up group"
      onClick={() => navigate(`/zones/${zone._id}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white text-sm group-hover:text-sky-400 transition-colors truncate font-display">
            {zone.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{zone.city}</p>
        </div>
        <ScoreRing score={score} size={52} strokeWidth={5} />
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 mt-3">
        <GradeBadge grade={zone.investmentGrade} />
        {zone.undervalued && <UndervaluedBadge />}
        {zone.emergingZone && (
          <span className="badge bg-cyan-500/20 text-cyan-300 border-cyan-500/30">🌱 Emerging</span>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="bg-slate-800/50 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Price/sqft</p>
          <p className="text-sm font-semibold text-white mt-0.5">{formatPsf(zone.currentPricePerSqft)}</p>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Rental Yield</p>
          <p className="text-sm font-semibold text-white mt-0.5">{zone.avgRentalYield?.toFixed(1)}%</p>
        </div>
      </div>

      {!compact && (
        <>
          {/* Score bars */}
          <div className="mt-3 space-y-1.5">
            {[
              { l: 'Infrastructure', v: zone.growthScore?.infrastructure, c: '#10b981' },
              { l: 'Price Trend', v: zone.growthScore?.priceTrend, c: '#0ea5e9' },
              { l: 'Rental Demand', v: zone.growthScore?.rentalDemand, c: '#f59e0b' },
            ].map(s => (
              <div key={s.l}>
                <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
                  <span>{s.l}</span><span>{s.v}</span>
                </div>
                <div className="h-1 bg-slate-800 rounded-full">
                  <div className="h-full rounded-full" style={{ width: `${s.v}%`, background: s.c }} />
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-3" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => addToCompare(zone._id)}
              className={`flex-1 text-[10px] py-1.5 rounded-lg border transition-all
                ${inCompare
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                  : 'border-slate-700 text-slate-500 hover:text-slate-300 hover:border-slate-600'}`}
            >
              {inCompare ? '✓ In Compare' : '+ Compare'}
            </button>
            <button
              onClick={() => navigate(`/zones/${zone._id}`)}
              className="flex-1 text-[10px] py-1.5 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 transition-all"
            >
              View Details →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
