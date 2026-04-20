/**
 * AnalyticsPage - City-level analytics deep dive
 */

import React, { useState } from 'react';
import { useCityAnalytics, useCityPredictions, useCompareZones } from '../hooks/useData';
import { useFilterStore, useUIStore } from '../store';
import { SectionHeader, LoadingScreen, GradeBadge, ScoreRing } from '../components/UI/SharedComponents';
import PriceTrendChart from '../components/Charts/PriceTrendChart';
import PredictionChart from '../components/Charts/PredictionChart';
import CityComparisonChart from '../components/Charts/CityComparisonChart';
import { formatPsf } from '../utils/helpers';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function AnalyticsPage() {
  const { selectedCity } = useFilterStore();
  const { compareZoneIds, clearCompare } = useUIStore();
  const { data: cityData, isLoading } = useCityAnalytics(selectedCity);
  const { data: predData } = useCityPredictions(selectedCity);
  const { data: compareData } = useCompareZones(compareZoneIds);

  const city = cityData;
  const preds = predData?.data;

  if (isLoading) return <LoadingScreen message="Loading city analytics..." />;
  if (!city?.data && !city?.summary) return (
    <div className="p-6 text-slate-500">No data available for {selectedCity}</div>
  );

  const summary = city?.summary || city?.data?.summary || {};
  const priceTrend = city?.priceTrend || city?.data?.priceTrend || [];
  const topZones = city?.topZones || city?.data?.topZones || [];
  const infraBreakdown = city?.infrastructureBreakdown || city?.data?.infrastructureBreakdown || {};
  const scoreDistrib = city?.scoreDistribution || city?.data?.scoreDistribution || {};

  const infraPieData = Object.entries(infraBreakdown).map(([name, value]) => ({ name: name.replace('_', ' '), value }));
  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

  return (
    <div className="p-6 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">{selectedCity} Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Comprehensive market intelligence</p>
      </div>

      {/* City summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { l: 'Total Zones', v: summary.totalZones },
          { l: 'Avg Price/sqft', v: formatPsf(summary.avgPricePerSqft) },
          { l: 'Avg Score', v: `${summary.avgGrowthScore}/100` },
          { l: 'Undervalued', v: summary.undervaluedZones },
          { l: 'Emerging', v: summary.emergingZones },
          { l: 'Infra Projects', v: summary.totalInfraProjects },
        ].map(item => (
          <div key={item.l} className="glass-card p-4 text-center">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{item.l}</p>
            <p className="text-lg font-bold text-white font-display mt-1">{item.v || '—'}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Price trend */}
        <div className="glass-card p-5">
          <SectionHeader title="City Price Trend" subtitle="Aggregate 24-month price movement" />
          <PriceTrendChart priceHistory={priceTrend} predictions={[]} showPredictions={false} />
        </div>

        {/* City forecast */}
        {preds && (
          <div className="glass-card p-5">
            <SectionHeader title="City 5-Year Forecast" subtitle="Aggregate ML prediction" />
            <PredictionChart
              currentPrice={summary.avgPricePerSqft}
              predictions={preds.yearSummaries?.map(y => ({
                year: y.year,
                predictedPricePerSqft: y.avgPredictedPrice,
                growthRate: ((y.avgPredictedPrice - summary.avgPricePerSqft) / summary.avgPricePerSqft * 100 / (y.year - new Date().getFullYear())),
                confidence: 0.7,
                upperBound: y.maxPrice,
                lowerBound: y.minPrice
              })) || []}
            />
          </div>
        )}
      </div>

      {/* Infrastructure + top zones */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Infra breakdown pie */}
        <div className="glass-card p-5">
          <SectionHeader title="Infrastructure Breakdown" subtitle="Projects by category" />
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={infraPieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                {infraPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: '#94a3b8' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top zones table */}
        <div className="glass-card p-5">
          <SectionHeader title="Top Investment Zones" subtitle="Ranked by growth score" />
          <div className="space-y-2">
            {topZones.map((zone, i) => (
              <div key={zone.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                <span className="text-xs text-slate-600 font-mono w-4">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{zone.name}</p>
                  <p className="text-xs text-slate-500">{formatPsf(zone.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {zone.undervalued && <span className="text-amber-400 text-xs">🔥</span>}
                  <GradeBadge grade={zone.grade} />
                  <ScoreRing score={zone.score} size={36} strokeWidth={4} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Zone Comparison Panel */}
      {compareZoneIds.length >= 2 && compareData?.data && (
        <div className="glass-card p-5">
          <SectionHeader
            title="Zone Comparison"
            subtitle={`Comparing ${compareData.data.length} zones`}
            action={
              <button onClick={clearCompare} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                Clear all
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800">
                  {['Metric', ...compareData.data.map(z => z.name)].map(h => (
                    <th key={h} className="text-left py-2 pr-4 text-slate-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {[
                  { label: 'Growth Score', key: z => z.growthScore?.overall },
                  { label: 'Grade', key: z => z.investmentGrade },
                  { label: 'Price/sqft', key: z => formatPsf(z.currentPrice) },
                  { label: 'Rental Yield', key: z => `${z.avgRentalYield?.toFixed(1)}%` },
                  { label: 'Infra Score', key: z => z.growthScore?.infrastructure },
                  { label: 'Price Trend', key: z => z.growthScore?.priceTrend },
                  { label: 'Undervalued', key: z => z.undervalued ? '✅' : '—' },
                  { label: 'Metro', key: z => z.metroConnectivity ? '✅' : '—' },
                ].map(row => (
                  <tr key={row.label}>
                    <td className="py-2 pr-4 text-slate-500">{row.label}</td>
                    {compareData.data.map(z => (
                      <td key={z.id} className="py-2 pr-4 text-white font-medium">{row.key(z)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
