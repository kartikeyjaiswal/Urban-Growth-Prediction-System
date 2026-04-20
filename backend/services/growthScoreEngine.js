/**
 * Growth Velocity Score Engine
 * Calculates composite investment scores for each zone using weighted factors.
 *
 * Score Components (weights must sum to 1.0):
 *   - Infrastructure Projects  → 35%
 *   - Price Trend (momentum)   → 25%
 *   - Listing Density          → 20%
 *   - Rental Demand            → 20%
 */

const ss = require('simple-statistics');
const Zone = require('../models/Zone');
const Infrastructure = require('../models/Infrastructure');
const Listing = require('../models/Listing');
const logger = require('../utils/logger');

// ─── Weight Configuration ─────────────────────────────────────────────────────
const SCORE_WEIGHTS = {
  infrastructure: 0.35,
  priceTrend: 0.25,
  listingDensity: 0.20,
  rentalDemand: 0.20
};

// Category impact multipliers for infrastructure
const INFRA_IMPACT_MULTIPLIERS = {
  metro_rail: 10,
  airport_expansion: 9,
  industrial_corridor: 9,
  it_park: 8,
  highway: 7,
  smart_city: 7,
  commercial_hub: 6,
  railway_station: 6,
  hospital: 5,
  sports_complex: 4,
  flyover: 4,
  school: 3,
  other: 2
};

/**
 * Normalize a value to 0-100 scale using min-max normalization
 */
const normalize = (value, min, max) => {
  if (max === min) return 50; // default midpoint if no range
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
};

/**
 * Calculate price trend score from historical data
 * Returns 0-100 based on momentum (6-month CAGR)
 */
const calcPriceTrendScore = (priceHistory) => {
  if (!priceHistory || priceHistory.length < 2) return 40; // neutral

  const sorted = [...priceHistory].sort((a, b) =>
    new Date(a.month) - new Date(b.month)
  );

  // Use last 6 months for momentum
  const recent = sorted.slice(-6);
  if (recent.length < 2) return 40;

  const oldest = recent[0].avgPricePerSqft;
  const latest = recent[recent.length - 1].avgPricePerSqft;

  // CAGR over the period
  const months = recent.length - 1;
  const growthRate = Math.pow(latest / oldest, 12 / months) - 1; // annualized

  // Map growth rate to score:
  // < 0%  → 0-20 (declining)
  // 0-5%  → 20-50 (stagnant)
  // 5-12% → 50-75 (growing)
  // 12%+  → 75-100 (hot)
  if (growthRate < 0) return Math.max(0, 20 + growthRate * 100);
  if (growthRate < 0.05) return 20 + (growthRate / 0.05) * 30;
  if (growthRate < 0.12) return 50 + ((growthRate - 0.05) / 0.07) * 25;
  return Math.min(100, 75 + (growthRate - 0.12) * 200);
};

/**
 * Calculate infrastructure score for a zone
 * Considers active projects, their categories and impact weights
 */
const calcInfrastructureScore = async (zone) => {
  const radiusKm = 5;

  const projects = await Infrastructure.find({
    $or: [
      { zones: zone._id },
      {
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: zone.location.coordinates },
            $maxDistance: radiusKm * 1000
          }
        }
      }
    ],
    status: { $in: ['announced', 'tendered', 'under_construction'] },
    isActive: true
  });

  if (projects.length === 0) return 0;

  // Weighted score based on project types and statuses
  let rawScore = 0;
  const statusMultipliers = {
    announced: 0.5,
    tendered: 0.7,
    under_construction: 1.0
  };

  projects.forEach(proj => {
    const categoryScore = INFRA_IMPACT_MULTIPLIERS[proj.category] || 2;
    const statusMult = statusMultipliers[proj.status] || 0.5;
    const budgetBonus = proj.budgetInCrores ? Math.min(2, proj.budgetInCrores / 500) : 0;
    rawScore += categoryScore * statusMult * (1 + budgetBonus);
  });

  // Normalize: 0 projects = 0, 5+ high-impact = ~100
  return Math.min(100, (rawScore / 50) * 100);
};

/**
 * Calculate listing density score
 * High density = more market activity = positive signal
 */
const calcListingDensityScore = (totalListings, zoneArea = 10) => {
  const densityPerSqKm = totalListings / zoneArea;

  // Scale: 0-5/km² = low, 5-20/km² = medium, 20+/km² = high
  if (densityPerSqKm < 1) return 10;
  if (densityPerSqKm < 5) return 10 + (densityPerSqKm / 5) * 30;
  if (densityPerSqKm < 20) return 40 + ((densityPerSqKm - 5) / 15) * 40;
  return Math.min(100, 80 + (densityPerSqKm - 20) * 1);
};

/**
 * Calculate rental demand score
 * Higher yield = stronger demand = investment signal
 */
const calcRentalDemandScore = (avgRentalYield, listingHistory) => {
  // Yield-based score (good yield: 4-6% for India)
  let yieldScore = 0;
  if (avgRentalYield < 2) yieldScore = 10;
  else if (avgRentalYield < 4) yieldScore = 30;
  else if (avgRentalYield < 6) yieldScore = 70;
  else if (avgRentalYield < 8) yieldScore = 90;
  else yieldScore = 80; // Very high yield may indicate low capital appreciation

  return yieldScore;
};

/**
 * Main function: Calculate and persist Growth Velocity Score for a zone
 */
const calculateGrowthScore = async (zoneId) => {
  try {
    const zone = await Zone.findById(zoneId);
    if (!zone) throw new Error(`Zone ${zoneId} not found`);

    // Parallel calculation of all sub-scores
    const [infraScore, priceScore, densityScore, rentalScore] = await Promise.all([
      calcInfrastructureScore(zone),
      Promise.resolve(calcPriceTrendScore(zone.priceHistory)),
      Promise.resolve(calcListingDensityScore(zone.totalActiveListings, zone.area || 10)),
      Promise.resolve(calcRentalDemandScore(zone.avgRentalYield, zone.priceHistory))
    ]);

    // Weighted composite score
    const overallScore = Math.round(
      infraScore * SCORE_WEIGHTS.infrastructure +
      priceScore * SCORE_WEIGHTS.priceTrend +
      densityScore * SCORE_WEIGHTS.listingDensity +
      rentalScore * SCORE_WEIGHTS.rentalDemand
    );

    // Determine investment grade
    let grade;
    if (overallScore >= 85) grade = 'A+';
    else if (overallScore >= 75) grade = 'A';
    else if (overallScore >= 65) grade = 'B+';
    else if (overallScore >= 55) grade = 'B';
    else if (overallScore >= 40) grade = 'C';
    else grade = 'D';

    // Flag undervalued zones:
    // High growth score (>65) but price below city median
    const cityZones = await Zone.find({ city: zone.city, isActive: true }).select('currentPricePerSqft');
    const cityPrices = cityZones.map(z => z.currentPricePerSqft);
    const cityMedian = ss.median(cityPrices);
    const isUndervalued = overallScore > 65 && zone.currentPricePerSqft < cityMedian * 0.85;

    // Update zone with new scores
    await Zone.findByIdAndUpdate(zoneId, {
      growthScore: {
        overall: overallScore,
        infrastructure: Math.round(infraScore),
        priceTrend: Math.round(priceScore),
        listingDensity: Math.round(densityScore),
        rentalDemand: Math.round(rentalScore),
        lastCalculated: new Date()
      },
      investmentGrade: grade,
      undervalued: isUndervalued
    });

    logger.info(`✅ Growth score calculated for zone "${zone.name}": ${overallScore} (${grade})`);

    return {
      zoneId,
      zoneName: zone.name,
      overall: overallScore,
      grade,
      breakdown: {
        infrastructure: Math.round(infraScore),
        priceTrend: Math.round(priceScore),
        listingDensity: Math.round(densityScore),
        rentalDemand: Math.round(rentalScore)
      },
      isUndervalued
    };
  } catch (error) {
    logger.error(`Error calculating growth score for zone ${zoneId}: ${error.message}`);
    throw error;
  }
};

/**
 * Batch recalculate scores for all active zones in a city
 */
const recalculateAllZones = async (city = null) => {
  const filter = { isActive: true };
  if (city) filter.city = city;

  const zones = await Zone.find(filter).select('_id name');
  logger.info(`Recalculating scores for ${zones.length} zones...`);

  const results = [];
  for (const zone of zones) {
    try {
      const result = await calculateGrowthScore(zone._id);
      results.push(result);
    } catch (err) {
      logger.error(`Failed for zone ${zone.name}: ${err.message}`);
    }
  }

  return results;
};

/**
 * Get investment recommendations based on user preferences
 */
const getRecommendations = async (preferences = {}) => {
  const {
    cities = [],
    budget = { max: 100000000 },
    minGrowthScore = 60,
    propertyType = 'residential',
    limit = 10
  } = preferences;

  const filter = {
    isActive: true,
    'growthScore.overall': { $gte: minGrowthScore },
    currentPricePerSqft: { $lte: budget.maxPerSqft || 20000 }
  };

  if (cities.length > 0) filter.city = { $in: cities };

  const zones = await Zone.find(filter)
    .sort({ 'growthScore.overall': -1, undervalued: -1 })
    .limit(limit)
    .select('name city currentPricePerSqft growthScore investmentGrade undervalued avgRentalYield predictions');

  // Add recommendation reason
  return zones.map(zone => ({
    ...zone.toObject(),
    recommendationReasons: generateRecommendationReasons(zone)
  }));
};

/**
 * Generate human-readable reasons for recommendation
 */
const generateRecommendationReasons = (zone) => {
  const reasons = [];
  const score = zone.growthScore;

  if (score.infrastructure >= 70) reasons.push('High infrastructure development activity');
  if (score.priceTrend >= 70) reasons.push('Strong price appreciation momentum');
  if (score.rentalDemand >= 70) reasons.push('High rental yield opportunity');
  if (score.listingDensity >= 70) reasons.push('Active market with high listing volume');
  if (zone.undervalued) reasons.push('🔥 Undervalued vs city median — high upside potential');
  if (zone.metroConnectivity) reasons.push('Metro rail connectivity available');
  if (zone.itParksNearby > 0) reasons.push(`${zone.itParksNearby} IT park(s) in proximity`);

  return reasons.length > 0 ? reasons : ['Stable investment zone'];
};

module.exports = {
  calculateGrowthScore,
  recalculateAllZones,
  getRecommendations,
  SCORE_WEIGHTS,
  calcPriceTrendScore,
  calcInfrastructureScore
};
