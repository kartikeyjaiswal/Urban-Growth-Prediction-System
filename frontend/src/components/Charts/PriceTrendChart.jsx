/**
 * PriceTrendChart - Historical price trend with recharts
 */

import React from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ReferenceLine
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: ₹{p.value?.toLocaleString('en-IN')}/sqft
        </p>
      ))}
    </div>
  );
};

export default function PriceTrendChart({ priceHistory = [], predictions = [], showPredictions = true }) {
  // Merge historical + prediction data
  const historicalData = priceHistory.map(p => ({
    month: p.month,
    actual: p.avgPricePerSqft,
    type: 'historical'
  }));

  const predData = predictions.map(p => ({
    month: `${p.year}`,
    predicted: p.predictedPricePerSqft,
    upperBound: p.upperBound,
    lowerBound: p.lowerBound,
    type: 'prediction'
  }));

  // Find junction point
  const lastActual = historicalData[historicalData.length - 1];
  const combinedData = [
    ...historicalData,
    ...(showPredictions ? predData.map((p, i) => ({
      ...p,
      // Bridge the gap - first prediction also shows as actual for visual continuity
      ...(i === 0 && lastActual ? { actual: lastActual.actual } : {})
    })) : [])
  ];

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={combinedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="month"
          tick={{ fill: '#64748b', fontSize: 10 }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />

        {/* Historical actual prices */}
        <Area
          type="monotone"
          dataKey="actual"
          stroke="#0ea5e9"
          strokeWidth={2}
          fill="url(#actualGrad)"
          name="Actual Price"
          dot={false}
          activeDot={{ r: 4, fill: '#0ea5e9' }}
        />

        {/* Predicted prices */}
        {showPredictions && (
          <Area
            type="monotone"
            dataKey="predicted"
            stroke="#ec4899"
            strokeWidth={2}
            strokeDasharray="6 3"
            fill="url(#predGrad)"
            name="ML Prediction"
            dot={false}
            activeDot={{ r: 4, fill: '#ec4899' }}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
