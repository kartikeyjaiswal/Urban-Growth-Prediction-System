/**
 * RecommendationsPage - AI-powered investment recommendations
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRecommendations, useCities } from '../hooks/useData';
import { GradeBadge, ScoreRing, LoadingScreen, UndervaluedBadge, SectionHeader } from '../components/UI/SharedComponents';
import { formatPsf } from '../utils/helpers';

export default function RecommendationsPage() {
  const navigate = useNavigate();
  const [minScore, setMinScore] = useState(60);
  const [maxPsf, setMaxPsf] = useState(15000);
  const [selectedCities, setSelectedCities] = useState([]);
  const [limit, setLimit] = useState(12);

  const { data: citiesData } = useCities();
  const cities = citiesData?.data || [];

  const params = {
    minScore,
    maxPrice: maxPsf,
    limit,
    ...(selectedCities.length > 0 ? { cities: selectedCities.join(',') } : {})
  };

  const { data, isLoading, refetch } = useRecommendations(params);
  const recommendations = data?.data || [];

  const toggleCity = (city) => {
    setSelectedCities(prev =>
      prev.includes(city) ? prev.filter(c => c !== city) : [...prev, city]
    );
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Investment Recommendations</h1>
        <p className="text-slate-500 text-sm mt-1">
          AI-powered zone recommendations based on growth signals and value analysis
        </p>
      </div>

      {/* Filter bar */}
      <div className="glass-card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Refine Recommendations</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs text-slate-400 mb-2">
              Min Growth Score: <span className="text-white">{minScore}</span>
            </label>
            <input
              type="range" min={0} max={90} step={5}
              value={minScore}
              onChange={e => setMinScore(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-2">
              Max Price/sqft: <span className="text-white">₹{maxPsf.toLocaleString('en-IN')}</span>
            </label>
            <input
              type="range" min={2000} max={50000} step={1000}
              value={maxPsf}
              onChange={e => setMaxPsf(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-2">
              Results: <span className="text-white">{limit}</span>
            </label>
            <input
              type="range" min={4} max={24} step={4}
              value={limit}
              onChange={e => setLimit(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </div>
        </div>

        {/* City filter */}
        <div>
          <p className="text-xs text-slate-400 mb-2">Filter by city (leave empty for all):</p>
          <div className="flex flex-wrap gap-2">
            {cities.map(city => (
              <button
                key={city}
                onClick={() => toggleCity(city)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all
                  ${selectedCities.includes(city)
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    : 'border-slate-700 text-slate-500 hover:text-slate-300 hover:border-slate-600'}`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <LoadingScreen message="Finding best investment zones..." />
      ) : (
        <>
          <p className="text-sm text-slate-500">
            Found <span className="text-white font-medium">{recommendations.length}</span> recommended zones
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {recommendations.map((zone, i) => (
              <div
                key={zone._id}
                className="glass-card p-5 hover:border-sky-500/40 transition-all animate-slide-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-slate-600 font-mono">#{i + 1}</span>
                      <h3 className="font-semibold text-white font-display text-sm">{zone.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{zone.city}</p>
                  </div>
                  <ScoreRing score={zone.growthScore?.overall} size={52} strokeWidth={5} />
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  <GradeBadge grade={zone.investmentGrade} />
                  {zone.undervalued && <UndervaluedBadge />}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-slate-500">Price/sqft</p>
                    <p className="text-sm font-semibold text-white">{formatPsf(zone.currentPricePerSqft)}</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-slate-500">Rental Yield</p>
                    <p className="text-sm font-semibold text-white">{zone.avgRentalYield?.toFixed(1)}%</p>
                  </div>
                </div>

                {/* 5-yr prediction */}
                {zone.predictions?.[4] && (
                  <div className="mt-3 p-2 bg-pink-500/10 border border-pink-500/20 rounded-lg">
                    <p className="text-[10px] text-slate-500">5-Year Price Target</p>
                    <p className="text-sm font-bold text-pink-400">
                      {formatPsf(zone.predictions[4].predictedPricePerSqft)}
                      <span className="text-[10px] text-emerald-400 ml-2">
                        +{(((zone.predictions[4].predictedPricePerSqft - zone.currentPricePerSqft) / zone.currentPricePerSqft) * 100).toFixed(0)}%
                      </span>
                    </p>
                  </div>
                )}

                {/* Recommendation reasons */}
                {zone.recommendationReasons?.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {zone.recommendationReasons.slice(0, 3).map((reason, j) => (
                      <div key={j} className="flex items-start gap-1.5 text-[10px] text-slate-400">
                        <span className="text-emerald-500 mt-0.5 flex-shrink-0">✓</span>
                        <span>{reason}</span>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => navigate(`/zones/${zone._id}`)}
                  className="mt-4 w-full text-xs py-2 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25 hover:bg-sky-500/25 transition-all font-medium"
                >
                  Full Analysis →
                </button>
              </div>
            ))}
          </div>

          {recommendations.length === 0 && (
            <div className="text-center py-16 text-slate-500">
              <p className="text-4xl mb-4">🔍</p>
              <p className="font-medium text-slate-400">No zones match your criteria</p>
              <p className="text-sm mt-1">Try lowering the minimum score or increasing the max price</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
