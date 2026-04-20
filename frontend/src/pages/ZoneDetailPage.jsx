/**
 * ZoneDetailPage - Full zone analysis with predictions and score breakdown
 */

import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useZone, useZonePredictions, useInfrastructure } from '../hooks/useData';
import {
  LoadingScreen, GradeBadge, ScoreRing, ScoreBreakdown,
  UndervaluedBadge, SectionHeader, ProgressBar
} from '../components/UI/SharedComponents';
import PriceTrendChart from '../components/Charts/PriceTrendChart';
import PredictionChart from '../components/Charts/PredictionChart';
import { ZoneRadarChart } from '../components/Charts/CityComparisonChart';
import { formatPsf, getCategoryIcon, getStatusColor } from '../utils/helpers';

export default function ZoneDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: zoneData, isLoading } = useZone(id);
  const { data: predData } = useZonePredictions(id);
  const zone = zoneData?.data;
  const predictions = predData?.data;

  const { data: infraData } = useInfrastructure({ city: zone?.city, limit: 5 });
  const infraProjects = infraData?.data || [];

  if (isLoading) return <LoadingScreen message="Loading zone analysis..." />;
  if (!zone) return (
    <div className="flex flex-col items-center justify-center h-64">
      <p className="text-slate-400">Zone not found</p>
      <button onClick={() => navigate(-1)} className="text-sky-400 text-sm mt-2 hover:text-sky-300">← Go back</button>
    </div>
  );

  const score = zone.growthScore?.overall || 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Back + header */}
      <div>
        <button onClick={() => navigate(-1)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors mb-3 block">
          ← Back
        </button>
        <div className="flex flex-wrap items-start gap-4 justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-white font-display">{zone.name}</h1>
              <GradeBadge grade={zone.investmentGrade} />
              {zone.undervalued && <UndervaluedBadge />}
              {zone.emergingZone && (
                <span className="badge bg-cyan-500/20 text-cyan-300 border-cyan-500/30">🌱 Emerging Zone</span>
              )}
            </div>
            <p className="text-slate-500 text-sm mt-1">{zone.city}, {zone.state} · {zone.pincode}</p>
          </div>
          <ScoreRing score={score} size={80} strokeWidth={7} />
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Current Price', value: formatPsf(zone.currentPricePerSqft), icon: '💰' },
          { label: 'Rental Yield', value: `${zone.avgRentalYield?.toFixed(1)}%`, icon: '📊' },
          { label: 'Active Listings', value: zone.totalActiveListings, icon: '🏠' },
          { label: 'Infra Projects', value: zone.infrastructureCount, icon: '🏗️' },
        ].map(kpi => (
          <div key={kpi.label} className="glass-card p-4">
            <p className="text-[11px] text-slate-500 uppercase tracking-wider">{kpi.label}</p>
            <p className="text-xl font-bold text-white font-display mt-1">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Score breakdown + radar */}
        <div className="space-y-5">
          <div className="glass-card p-5">
            <SectionHeader title="Score Breakdown" subtitle="Growth Velocity Score components" />
            <ScoreBreakdown growthScore={zone.growthScore} />
          </div>

          <div className="glass-card p-5">
            <SectionHeader title="Score Radar" />
            <ZoneRadarChart growthScore={zone.growthScore} />
          </div>

          {/* Facilities */}
          <div className="glass-card p-5">
            <SectionHeader title="Nearby Facilities" />
            <div className="space-y-2.5">
              {[
                { label: 'Schools', value: zone.schoolsNearby, icon: '🎓', color: 'emerald' },
                { label: 'Hospitals', value: zone.hospitalsNearby, icon: '🏥', color: 'red' },
                { label: 'IT Parks', value: zone.itParksNearby, icon: '💻', color: 'sky' },
                { label: 'Airport', value: zone.airportProximityKm ? `${zone.airportProximityKm} km` : '—', icon: '✈️', color: 'purple' },
              ].map(f => (
                <div key={f.label} className="flex items-center gap-3 text-xs">
                  <span className="text-base">{f.icon}</span>
                  <span className="text-slate-400 flex-1">{f.label}</span>
                  <span className="text-white font-medium">{f.value}</span>
                </div>
              ))}
              {zone.metroConnectivity && (
                <div className="flex items-center gap-3 text-xs mt-1">
                  <span className="text-base">🚇</span>
                  <span className="text-emerald-400 font-medium">Metro Connectivity Available</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Charts column */}
        <div className="xl:col-span-2 space-y-6">
          {/* Price history + prediction */}
          <div className="glass-card p-5">
            <SectionHeader
              title="Price History & ML Forecast"
              subtitle="24-month history + 5-year ML prediction"
            />
            <PriceTrendChart
              priceHistory={zone.priceHistory || []}
              predictions={predictions?.predictions || zone.predictions || []}
              showPredictions={true}
            />
          </div>

          {/* 5-year prediction detail */}
          {(predictions?.predictions || zone.predictions)?.length > 0 && (
            <div className="glass-card p-5">
              <SectionHeader
                title="5-Year Price Forecast"
                subtitle="ML model with confidence bands"
              />
              <PredictionChart
                currentPrice={zone.currentPricePerSqft}
                predictions={predictions?.predictions || zone.predictions}
              />
            </div>
          )}

          {/* Infrastructure projects */}
          <div className="glass-card p-5">
            <SectionHeader
              title="Infrastructure Pipeline"
              subtitle={`Active projects impacting ${zone.city}`}
            />
            <div className="space-y-3">
              {infraProjects.map(proj => (
                <div key={proj._id} className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-xl">
                  <span className="text-lg">{getCategoryIcon(proj.category)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-white leading-tight">{proj.title}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className={`badge text-[9px] ${getStatusColor(proj.status)}`}>
                        {proj.status.replace('_', ' ')}
                      </span>
                      {proj.budgetInCrores && (
                        <span className="text-[10px] text-slate-500">₹{proj.budgetInCrores.toLocaleString('en-IN')} Cr</span>
                      )}
                      <span className="text-[10px] text-sky-400">+{proj.estimatedPriceImpact}% est. impact</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
