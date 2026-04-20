/**
 * Prediction Engine
 * ML-based price forecasting using linear regression + trend analysis
 * Generates 1-5 year forward projections for each zone
 */

const ss = require('simple-statistics');
const Zone = require('../models/Zone');
const logger = require('../utils/logger');

/**
 * Convert month string "YYYY-MM" to numeric index for regression
 */
const monthToIndex = (monthStr) => {
  const [year, month] = monthStr.split('-').map(Number);
  return year * 12 + month;
};

/**
 * Linear Regression on price history
 * Returns { slope, intercept, r2, stdError }
 */
const runLinearRegression = (priceHistory) => {
  if (!priceHistory || priceHistory.length < 3) {
    return { slope: 0, intercept: 0, r2: 0, stdError: 0 };
  }

  const data = priceHistory
    .filter(p => p.avgPricePerSqft > 0)
    .map(p => [monthToIndex(p.month), p.avgPricePerSqft]);

  if (data.length < 3) return { slope: 0, intercept: 0, r2: 0, stdError: 0 };

  const { m: slope, b: intercept } = ss.linearRegression(data);
  const r2 = ss.rSquared(data, x => slope * x + intercept);

  // Residuals for standard error
  const residuals = data.map(([x, y]) => y - (slope * x + intercept));
  const stdError = ss.standardDeviation(residuals);

  return { slope, intercept, r2, stdError };
};

/**
 * Exponential smoothing for trend-aware forecast
 * alpha: smoothing factor (0-1, higher = more weight on recent data)
 */
const exponentialSmoothing = (values, alpha = 0.3) => {
  if (values.length === 0) return [];
  const smoothed = [values[0]];
  for (let i = 1; i < values.length; i++) {
    smoothed.push(alpha * values[i] + (1 - alpha) * smoothed[i - 1]);
  }
  return smoothed;
};

/**
 * Infrastructure pipeline boost factor
 * Projects currently under construction will complete in future → price jump
 */
const calculateInfraPipelineBoost = async (zone) => {
  // For each year 1-5, estimate what infrastructure will complete
  // This is simplified: in production, query Infrastructure model
  const baseBoost = zone.infrastructureCount || 0;
  const yearlyBoosts = [0, 0, 0, 0, 0];

  // Simple heuristic: if high infra score, expect annual 2-5% boost
  const infraScore = zone.growthScore?.infrastructure || 0;
  const annualBoost = (infraScore / 100) * 0.05; // up to 5% per year

  for (let i = 0; i < 5; i++) {
    yearlyBoosts[i] = annualBoost * (1 - i * 0.05); // diminishing returns
  }

  return yearlyBoosts;
};

/**
 * Generate 5-year price predictions for a zone
 * Combines linear regression trend + infrastructure pipeline boost
 */
const generatePredictions = async (zoneId) => {
  const zone = await Zone.findById(zoneId);
  if (!zone) throw new Error(`Zone ${zoneId} not found`);

  const currentYear = new Date().getFullYear();
  const currentPrice = zone.currentPricePerSqft;

  // Run regression on historical data
  const regression = runLinearRegression(zone.priceHistory);

  // Get smoothed recent trend
  const recentPrices = (zone.priceHistory || [])
    .sort((a, b) => new Date(`${a.month}-01`) - new Date(`${b.month}-01`))
    .slice(-12)
    .map(p => p.avgPricePerSqft)
    .filter(p => p > 0);

  const smoothed = exponentialSmoothing(recentPrices, 0.4);
  const lastSmoothed = smoothed[smoothed.length - 1] || currentPrice;

  // Calculate recent trend (last 6 months annualized)
  let recentTrendRate = 0;
  if (recentPrices.length >= 6) {
    const old = recentPrices[recentPrices.length - 6];
    const latest = recentPrices[recentPrices.length - 1];
    recentTrendRate = Math.pow(latest / old, 2) - 1; // annualize 6-month
  }

  // Infrastructure pipeline boosts
  const infraBoosts = await calculateInfraPipelineBoost(zone);

  // Growth score influences the base rate
  const scoreBonus = ((zone.growthScore?.overall || 50) - 50) / 1000; // ±5% adjustment

  // Blend: 60% regression trend, 40% recent exponential trend
  const baseTrendRate = Math.max(-0.05, Math.min(0.25,
    0.6 * (regression.slope * 12 / currentPrice) +
    0.4 * recentTrendRate
  ));

  const predictions = [];
  let projectedPrice = currentPrice;

  for (let i = 1; i <= 5; i++) {
    const yearlyRate = baseTrendRate + scoreBonus + infraBoosts[i - 1];
    const clampedRate = Math.max(-0.05, Math.min(0.30, yearlyRate)); // max 30% or -5%

    projectedPrice = Math.round(projectedPrice * (1 + clampedRate));

    // Confidence decreases with time; R² anchors base confidence
    const baseConfidence = Math.max(0.3, regression.r2);
    const confidence = Math.max(0.1, baseConfidence - (i - 1) * 0.08);

    predictions.push({
      year: currentYear + i,
      predictedPricePerSqft: projectedPrice,
      growthRate: Math.round(clampedRate * 1000) / 10, // percentage with 1 decimal
      confidence: Math.round(confidence * 100) / 100,
      // Upper/lower bands for chart error bars
      upperBound: Math.round(projectedPrice * (1 + (1 - confidence) * 0.3)),
      lowerBound: Math.round(projectedPrice * (1 - (1 - confidence) * 0.3))
    });
  }

  // Persist predictions
  await Zone.findByIdAndUpdate(zoneId, { predictions: predictions.map(p => ({
    year: p.year,
    predictedPricePerSqft: p.predictedPricePerSqft,
    confidence: p.confidence,
    growthRate: p.growthRate
  }))});

  return {
    zoneId,
    zoneName: zone.name,
    currentPrice,
    predictions,
    modelMetrics: {
      r2: Math.round(regression.r2 * 100) / 100,
      dataPoints: zone.priceHistory?.length || 0,
      baseTrendRate: Math.round(baseTrendRate * 1000) / 10 + '%'
    }
  };
};

/**
 * Batch generate predictions for all zones
 */
const generateAllPredictions = async (city = null) => {
  const filter = { isActive: true };
  if (city) filter.city = city;

  const zones = await Zone.find(filter).select('_id name');
  const results = [];

  for (const zone of zones) {
    try {
      const result = await generatePredictions(zone._id);
      results.push({ success: true, ...result });
    } catch (err) {
      logger.error(`Prediction failed for ${zone.name}: ${err.message}`);
      results.push({ success: false, zoneId: zone._id, error: err.message });
    }
  }

  logger.info(`Generated predictions for ${results.filter(r => r.success).length}/${zones.length} zones`);
  return results;
};

/**
 * Get city-level aggregate predictions
 */
const getCityPredictionSummary = async (city) => {
  const zones = await Zone.find({ city, isActive: true })
    .select('name currentPricePerSqft predictions growthScore');

  if (zones.length === 0) return null;

  const currentAvg = ss.mean(zones.map(z => z.currentPricePerSqft));
  const currentYear = new Date().getFullYear();

  // Aggregate by year
  const yearSummaries = [];
  for (let i = 1; i <= 5; i++) {
    const year = currentYear + i;
    const yearPredictions = zones
      .map(z => z.predictions?.find(p => p.year === year)?.predictedPricePerSqft)
      .filter(Boolean);

    if (yearPredictions.length > 0) {
      yearSummaries.push({
        year,
        avgPredictedPrice: Math.round(ss.mean(yearPredictions)),
        medianPredictedPrice: Math.round(ss.median(yearPredictions)),
        minPrice: Math.round(ss.min(yearPredictions)),
        maxPrice: Math.round(ss.max(yearPredictions)),
        zonesAnalyzed: yearPredictions.length
      });
    }
  }

  return {
    city,
    currentAvgPrice: Math.round(currentAvg),
    zonesAnalyzed: zones.length,
    yearSummaries
  };
};

module.exports = {
  generatePredictions,
  generateAllPredictions,
  getCityPredictionSummary,
  runLinearRegression
};
