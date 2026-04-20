/**
 * PredictionChart - 5-year forecast with confidence bands
 */

import React from 'react';
import {
  ResponsiveContainer, ComposedChart, Area, Line, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const pred = payload.find(p => p.dataKey === 'predicted');
  const growth = payload.find(p => p.dataKey === 'growthRate');
  return (
    <div className="glass-card px-3 py-2 text-xs min-w-[160px]">
      <p className="text-slate-300 font-semibold mb-2">{label}</p>
      {pred && (
        <p className="text-pink-400">Predicted: ₹{pred.value?.toLocaleString('en-IN')}/sqft</p>
      )}
      {growth && (
        <p className={growth.value >= 0 ? 'text-emerald-400' : 'text-red-400'}>
          YoY Growth: {growth.value >= 0 ? '+' : ''}{growth.value?.toFixed(1)}%
        </p>
      )}
      {payload[0]?.payload?.confidence && (
        <p className="text-slate-500 mt-1">
          Confidence: {(payload[0].payload.confidence * 100).toFixed(0)}%
        </p>
      )}
    </div>
  );
};

export default function PredictionChart({ currentPrice, predictions = [] }) {
  const currentYear = new Date().getFullYear();

  // Include current year as baseline
  const chartData = [
    {
      year: `${currentYear} (Now)`,
      predicted: currentPrice,
      growthRate: 0,
      confidence: 1,
      upperBound: currentPrice,
      lowerBound: currentPrice
    },
    ...predictions.map(p => ({
      year: `${p.year}`,
      predicted: p.predictedPricePerSqft,
      growthRate: p.growthRate,
      confidence: p.confidence,
      upperBound: p.upperBound || Math.round(p.predictedPricePerSqft * 1.15),
      lowerBound: p.lowerBound || Math.round(p.predictedPricePerSqft * 0.88)
    }))
  ];

  // Total appreciation
  const last = predictions[predictions.length - 1];
  const totalAppreciation = last
    ? (((last.predictedPricePerSqft - currentPrice) / currentPrice) * 100).toFixed(1)
    : 0;

  return (
    <div>
      {/* Summary chips */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="glass-card px-3 py-2 text-xs">
          <p className="text-slate-500">5-Year Appreciation</p>
          <p className={`text-lg font-bold font-display ${parseFloat(totalAppreciation) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalAppreciation >= 0 ? '+' : ''}{totalAppreciation}%
          </p>
        </div>
        {predictions[0] && (
          <div className="glass-card px-3 py-2 text-xs">
            <p className="text-slate-500">1-Year Target</p>
            <p className="text-lg font-bold font-display text-sky-400">
              ₹{predictions[0].predictedPricePerSqft?.toLocaleString('en-IN')}
            </p>
          </div>
        )}
        {predictions[predictions.length - 1] && (
          <div className="glass-card px-3 py-2 text-xs">
            <p className="text-slate-500">Model Confidence</p>
            <p className="text-lg font-bold font-display text-purple-400">
              {(predictions[0]?.confidence * 100).toFixed(0)}%
            </p>
          </div>
        )}
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="confBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ec4899" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#ec4899" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
          <YAxis
            yAxisId="price"
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
          />
          <YAxis
            yAxisId="growth"
            orientation="right"
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${v}%`}
            domain={[-5, 35]}
          />

          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />

          {/* Confidence band (upper - lower as range) */}
          <Area
            yAxisId="price"
            type="monotone"
            dataKey="upperBound"
            fill="url(#confBand)"
            stroke="transparent"
            name="Upper Bound"
            legendType="none"
          />
          <Area
            yAxisId="price"
            type="monotone"
            dataKey="lowerBound"
            fill="#0a0f1e"
            stroke="transparent"
            name="Lower Bound"
            legendType="none"
          />

          {/* Predicted price line */}
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="predicted"
            stroke="#ec4899"
            strokeWidth={2.5}
            dot={{ fill: '#ec4899', r: 4, strokeWidth: 2, stroke: '#0f172a' }}
            name="Predicted Price"
          />

          {/* Growth rate bars */}
          <Bar
            yAxisId="growth"
            dataKey="growthRate"
            name="YoY Growth %"
            fill="#0ea5e9"
            fillOpacity={0.4}
            radius={[3, 3, 0, 0]}
            maxBarSize={30}
          />

          {/* Today reference line */}
          <ReferenceLine
            yAxisId="price"
            x={`${currentYear} (Now)`}
            stroke="#475569"
            strokeDasharray="4 2"
            label={{ value: 'Today', fill: '#64748b', fontSize: 9 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
