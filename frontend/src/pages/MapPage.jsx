/**
 * MapPage - Full-screen interactive map with zone sidebar
 */

import React, { useState } from 'react';
import InteractiveMap from '../components/Map/InteractiveMap';
import FilterPanel from '../components/Dashboard/FilterPanel';
import ZoneCard from '../components/Dashboard/ZoneCard';
import { useZones } from '../hooks/useData';
import { useFilterStore } from '../store';
import { Spinner } from '../components/UI/SharedComponents';

export default function MapPage() {
  const { selectedCity, minScore, maxPrice, zoneType, undervaluedOnly, emergingOnly } = useFilterStore();
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState('map'); // 'map' | 'list'

  const params = {
    city: selectedCity,
    minScore: minScore || undefined,
    maxPrice: maxPrice || undefined,
    zoneType: zoneType || undefined,
    undervalued: undervaluedOnly || undefined,
    emergingZone: emergingOnly || undefined,
    limit: 30,
    sort: '-growthScore.overall'
  };
  const { data, isLoading } = useZones(params);
  const zones = data?.data || [];

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 border-r border-slate-800 flex flex-col bg-[#0f172a]">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex gap-2">
            {['map', 'list'].map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`text-xs px-3 py-1.5 rounded-lg capitalize transition-all
                  ${view === v ? 'bg-sky-500/20 text-sky-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {v === 'map' ? '◎ Map' : '≡ List'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-all
              ${showFilters ? 'bg-sky-500/20 text-sky-400' : 'text-slate-500 hover:text-slate-300'}`}
          >
            ⚙ Filters
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {showFilters && <FilterPanel onClose={() => setShowFilters(false)} />}

          {isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : (
            <>
              <p className="text-xs text-slate-500 pb-1">
                {zones.length} zones{selectedCity ? ` in ${selectedCity}` : ''}
              </p>
              {zones.map(zone => (
                <ZoneCard key={zone._id} zone={zone} compact={true} />
              ))}
            </>
          )}
        </div>
      </div>

      {/* Map area */}
      <div className="flex-1 relative">
        <InteractiveMap height="100%" showHeatmap={true} showMarkers={true} />
      </div>
    </div>
  );
}
