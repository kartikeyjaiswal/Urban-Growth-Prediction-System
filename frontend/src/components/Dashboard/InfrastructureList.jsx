/**
 * InfrastructureList - Displays infrastructure projects with filters
 */

import React, { useState } from 'react';
import { useInfrastructure } from '../../hooks/useData';
import { useFilterStore } from '../../store';
import { getCategoryIcon, getStatusColor } from '../../utils/helpers';
import { LoadingScreen, EmptyState } from '../UI/SharedComponents';

const STATUS_OPTIONS = ['', 'announced', 'tendered', 'under_construction', 'completed'];
const CATEGORY_OPTIONS = [
  '', 'metro_rail', 'highway', 'it_park', 'hospital', 'school',
  'airport_expansion', 'smart_city', 'industrial_corridor', 'commercial_hub', 'flyover'
];

export default function InfrastructureList({ maxItems }) {
  const { selectedCity } = useFilterStore();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');

  const { data, isLoading } = useInfrastructure({
    city: selectedCity,
    status: status || undefined,
    category: category || undefined,
    limit: maxItems || 20
  });

  const projects = data?.data || [];

  if (isLoading) return <LoadingScreen message="Loading infrastructure data..." />;
  if (!projects.length) return <EmptyState icon="🏗️" title="No projects found" description="Try changing the filters" />;

  return (
    <div>
      {!maxItems && (
        <div className="flex gap-3 mb-4 flex-wrap">
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All Statuses'}</option>
            ))}
          </select>
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            {CATEGORY_OPTIONS.map(c => (
              <option key={c} value={c}>{c ? c.replace('_', ' ') : 'All Categories'}</option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-3">
        {projects.map(proj => (
          <div key={proj._id} className="glass-card p-4 hover:border-slate-600 transition-colors">
            <div className="flex items-start gap-3">
              <div className="text-2xl flex-shrink-0">{getCategoryIcon(proj.category)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-medium text-white leading-tight">{proj.title}</h4>
                  <span className={`badge flex-shrink-0 ${getStatusColor(proj.status)}`}>
                    {proj.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                  {proj.budgetInCrores && (
                    <span className="text-xs text-slate-400">
                      💰 ₹{proj.budgetInCrores.toLocaleString('en-IN')} Cr
                    </span>
                  )}
                  {proj.authority && (
                    <span className="text-xs text-slate-400">🏛️ {proj.authority}</span>
                  )}
                  {proj.expectedCompletionDate && (
                    <span className="text-xs text-slate-400">
                      📅 {new Date(proj.expectedCompletionDate).getFullYear()}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">
                    📍 Impact: {proj.radiusOfImpactKm}km radius
                  </span>
                </div>

                {/* Progress bar for under-construction */}
                {proj.status === 'under_construction' && proj.completionPercentage > 0 && (
                  <div className="mt-2">
                    <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                      <span>Construction Progress</span>
                      <span>{proj.completionPercentage}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full">
                      <div
                        className="h-full bg-yellow-500 rounded-full"
                        style={{ width: `${proj.completionPercentage}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Impact tags */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="badge bg-sky-500/15 text-sky-400 border-sky-500/20">
                    Impact Score: {proj.impactWeight}/10
                  </span>
                  {proj.estimatedPriceImpact && (
                    <span className="badge bg-emerald-500/15 text-emerald-400 border-emerald-500/20">
                      +{proj.estimatedPriceImpact}% price impact est.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
