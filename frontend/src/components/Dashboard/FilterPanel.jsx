/**
 * FilterPanel - Reusable filter sidebar for zones
 */

import React from 'react';
import { useFilterStore } from '../../store';

const ZONE_TYPES = ['', 'residential', 'commercial', 'mixed', 'industrial'];
const GRADES = ['A+', 'A', 'B+', 'B', 'C', 'D'];

export default function FilterPanel({ onClose }) {
  const {
    minScore, maxPrice, zoneType, investmentGrade,
    undervaluedOnly, emergingOnly,
    setMinScore, setMaxPrice, setZoneType, setInvestmentGrade,
    setUndervaluedOnly, setEmergingOnly, resetFilters
  } = useFilterStore();

  const toggleGrade = (grade) => {
    setInvestmentGrade(
      investmentGrade.includes(grade)
        ? investmentGrade.filter(g => g !== grade)
        : [...investmentGrade, grade]
    );
  };

  return (
    <div className="glass-card p-5 space-y-5 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white font-display">Filters</h3>
        <button onClick={resetFilters} className="text-xs text-slate-500 hover:text-red-400 transition-colors">
          Reset all
        </button>
      </div>

      {/* Min growth score slider */}
      <div>
        <label className="block text-xs text-slate-400 mb-2">
          Min Growth Score: <span className="text-white font-medium">{minScore}</span>
        </label>
        <input
          type="range"
          min={0} max={100} step={5}
          value={minScore}
          onChange={e => setMinScore(Number(e.target.value))}
          className="w-full accent-sky-500"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
          <span>0</span><span>50</span><span>100</span>
        </div>
      </div>

      {/* Max price per sqft */}
      <div>
        <label className="block text-xs text-slate-400 mb-2">
          Max Price/sqft: <span className="text-white font-medium">
            {maxPrice ? `₹${maxPrice.toLocaleString('en-IN')}` : 'Any'}
          </span>
        </label>
        <input
          type="range"
          min={2000} max={50000} step={1000}
          value={maxPrice || 50000}
          onChange={e => setMaxPrice(e.target.value < 50000 ? Number(e.target.value) : null)}
          className="w-full accent-sky-500"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
          <span>₹2K</span><span>₹25K</span><span>Any</span>
        </div>
      </div>

      {/* Zone type */}
      <div>
        <label className="block text-xs text-slate-400 mb-2">Zone Type</label>
        <div className="flex flex-wrap gap-1.5">
          {ZONE_TYPES.map(t => (
            <button
              key={t}
              onClick={() => setZoneType(t || null)}
              className={`text-[10px] px-2.5 py-1 rounded-lg border capitalize transition-all
                ${zoneType === (t || null)
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                  : 'border-slate-700 text-slate-500 hover:text-slate-300'}`}
            >
              {t || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Investment grade */}
      <div>
        <label className="block text-xs text-slate-400 mb-2">Investment Grade</label>
        <div className="flex flex-wrap gap-1.5">
          {GRADES.map(g => (
            <button
              key={g}
              onClick={() => toggleGrade(g)}
              className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all font-medium
                ${investmentGrade.includes(g)
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'border-slate-700 text-slate-500 hover:text-slate-300'}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Toggle switches */}
      <div className="space-y-3">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs text-slate-400">🔥 Undervalued only</span>
          <div
            onClick={() => setUndervaluedOnly(!undervaluedOnly)}
            className={`w-9 h-5 rounded-full relative transition-colors ${undervaluedOnly ? 'bg-sky-500' : 'bg-slate-700'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${undervaluedOnly ? 'left-4' : 'left-0.5'}`} />
          </div>
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs text-slate-400">🌱 Emerging zones</span>
          <div
            onClick={() => setEmergingOnly(!emergingOnly)}
            className={`w-9 h-5 rounded-full relative transition-colors ${emergingOnly ? 'bg-sky-500' : 'bg-slate-700'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${emergingOnly ? 'left-4' : 'left-0.5'}`} />
          </div>
        </label>
      </div>
    </div>
  );
}
