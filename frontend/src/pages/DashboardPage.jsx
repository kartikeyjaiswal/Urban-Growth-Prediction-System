/**
 * DashboardPage - Main analytics dashboard
 * Shows KPI cards, top zones, recent infra, and mini-map
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboardSummary, useCityAnalytics } from '../hooks/useData';
import { useFilterStore } from '../store';
import { StatCard, LoadingScreen, SectionHeader, GradeBadge, ScoreRing } from '../components/UI/SharedComponents';
import { formatPsf, getStatusColor, getCategoryIcon } from '../utils/helpers';
import CityComparisonChart from '../components/Charts/CityComparisonChart';
import InteractiveMap from '../components/Map/InteractiveMap';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { selectedCity } = useFilterStore();
  const { data: summaryData, isLoading } = useDashboardSummary(selectedCity);
  const { data: cityData } = useCityAnalytics(selectedCity);

  if (isLoading) return <LoadingScreen message="Loading dashboard..." />;

  const summary = summaryData?.data;
  const city = cityData?.data || cityData;
  const totals = summary?.totals || {};
  const topZones = summary?.topZones || [];
  const recentInfra = summary?.recentInfrastructure || [];
  const cityComparison = summary?.cityComparison || [];

  return (
    <div className="p-6 space-y-8 animate-fade-in">
      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-white font-display">
          {selectedCity} Market Dashboard
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Real-time growth analytics powered by ML predictions
        </p>
      </div>

      {/* ── KPI Cards ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Zones"
          value={totals.zones || 0}
          icon="◎"
          color="sky"
          sub={`${selectedCity} coverage`}
        />
        <StatCard
          label="Active Listings"
          value={(totals.listings || 0).toLocaleString('en-IN')}
          icon="🏠"
          color="emerald"
        />
        <StatCard
          label="Avg Price/sqft"
          value={city?.summary?.avgPricePerSqft ? `₹${city.summary.avgPricePerSqft.toLocaleString('en-IN')}` : '—'}
          icon="📈"
          color="purple"
        />
        <StatCard
          label="Infra Projects"
          value={totals.infrastructure || 0}
          icon="🏗️"
          color="yellow"
          sub="Active developments"
        />
      </div>

      {/* ── Main Grid ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Map preview */}
        <div className="xl:col-span-2">
          <div className="glass-card overflow-hidden" style={{ height: 400 }}>
            <div className="px-4 pt-4 pb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white font-display">Growth Heatmap</h3>
              <button
                onClick={() => navigate('/map')}
                className="text-xs text-sky-400 hover:text-sky-300 transition-colors"
              >
                Full map →
              </button>
            </div>
            <InteractiveMap height="340px" />
          </div>
        </div>

        {/* Top zones */}
        <div className="glass-card p-5">
          <SectionHeader
            title="Top Zones"
            subtitle="Ranked by growth score"
            action={
              <button onClick={() => navigate('/map')} className="text-xs text-sky-400 hover:text-sky-300">
                View all →
              </button>
            }
          />
          <div className="space-y-3">
            {topZones.map((zone, i) => (
              <div
                key={zone.id}
                onClick={() => navigate(`/zones/${zone.id}`)}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-xs text-slate-400 font-mono flex-shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{zone.name}</p>
                  <p className="text-xs text-slate-500">{formatPsf(zone.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {zone.undervalued && <span className="text-amber-400 text-xs">🔥</span>}
                  <GradeBadge grade={zone.grade} />
                  <ScoreRing score={zone.score} size={38} strokeWidth={4} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── City Comparison + Recent Infra ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <SectionHeader
            title="City Comparison"
            subtitle="Growth scores across cities"
          />
          <CityComparisonChart data={cityComparison} />
        </div>

        <div className="glass-card p-5">
          <SectionHeader
            title="Recent Infrastructure"
            subtitle="Latest projects in pipeline"
            action={
              <button onClick={() => navigate('/infrastructure')} className="text-xs text-sky-400 hover:text-sky-300">
                View all →
              </button>
            }
          />
          <div className="space-y-3">
            {recentInfra.map(proj => (
              <div key={proj._id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/50">
                <span className="text-xl flex-shrink-0">{getCategoryIcon(proj.category)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white leading-tight line-clamp-2">{proj.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`badge text-[9px] ${getStatusColor(proj.status)}`}>
                      {proj.status.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-500">Impact: {proj.impactWeight}/10</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Score Distribution ───────────────────────────────────────────────── */}
      {city?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Avg Growth Score', value: city.summary.avgGrowthScore, suffix: '/100', color: 'text-sky-400' },
            { label: 'Undervalued Zones', value: city.summary.undervaluedZones, suffix: ' zones', color: 'text-amber-400' },
            { label: 'Emerging Zones', value: city.summary.emergingZones, suffix: ' zones', color: 'text-cyan-400' },
            { label: 'Median Price/sqft', value: `₹${city.summary.medianPricePerSqft?.toLocaleString('en-IN')}`, suffix: '', color: 'text-purple-400' },
          ].map(item => (
            <div key={item.label} className="glass-card p-4 text-center">
              <p className="text-xs text-slate-500 uppercase tracking-wider">{item.label}</p>
              <p className={`text-2xl font-bold font-display mt-1 ${item.color}`}>
                {item.value}{item.suffix}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
