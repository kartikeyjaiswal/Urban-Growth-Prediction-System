/**
 * Analytics Controller
 * Aggregated analytics, city comparisons, heatmap data, and market insights
 */

const Zone = require('../models/Zone');
const Listing = require('../models/Listing');
const Infrastructure = require('../models/Infrastructure');
const { getRecommendations } = require('../services/growthScoreEngine');
const { getCityPredictionSummary } = require('../services/predictionEngine');

/**
 * @route   GET /api/analytics/heatmap/:city
 * @desc    Get heatmap data for a city (zone scores + coordinates)
 * @access  Public
 */
const getHeatmapData = async (req, res) => {
  try {
    const { city } = req.params;
    const zones = await Zone.find({ city: new RegExp(city, 'i'), isActive: true })
      .select('name location growthScore currentPricePerSqft undervalued investmentGrade');

    // Format for Leaflet heatmap: [lat, lng, intensity]
    const heatmapPoints = zones.map(zone => ({
      lat: zone.location.coordinates[1],
      lng: zone.location.coordinates[0],
      intensity: zone.growthScore.overall / 100,
      name: zone.name,
      score: zone.growthScore.overall,
      price: zone.currentPricePerSqft,
      grade: zone.investmentGrade,
      undervalued: zone.undervalued
    }));

    res.json({ success: true, city, count: heatmapPoints.length, data: heatmapPoints });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/analytics/city/:city
 * @desc    Comprehensive city-level analytics
 * @access  Public
 */
const getCityAnalytics = async (req, res) => {
  try {
    const { city } = req.params;
    const cityRegex = new RegExp(city, 'i');

    const [zones, listings, infrastructure] = await Promise.all([
      Zone.find({ city: cityRegex, isActive: true }),
      Listing.find({ city: cityRegex, isActive: true }),
      Infrastructure.find({ city: cityRegex, isActive: true })
    ]);

    if (zones.length === 0) {
      return res.status(404).json({ success: false, message: 'City not found' });
    }

    // Price analytics
    const salePrices = zones.map(z => z.currentPricePerSqft).filter(p => p > 0);
    const avgPrice = salePrices.reduce((a, b) => a + b, 0) / salePrices.length;
    const sortedPrices = [...salePrices].sort((a, b) => a - b);
    const medianPrice = sortedPrices[Math.floor(sortedPrices.length / 2)];

    // Score distribution
    const scoreGroups = { 'A+/A (75+)': 0, 'B (55-74)': 0, 'C/D (<55)': 0 };
    zones.forEach(z => {
      const s = z.growthScore.overall;
      if (s >= 75) scoreGroups['A+/A (75+)']++;
      else if (s >= 55) scoreGroups['B (55-74)']++;
      else scoreGroups['C/D (<55)']++;
    });

    // Infrastructure breakdown
    const infraByCategory = {};
    infrastructure.forEach(p => {
      infraByCategory[p.category] = (infraByCategory[p.category] || 0) + 1;
    });

    // Monthly price trend (aggregate across zones)
    const monthlyData = {};
    zones.forEach(zone => {
      (zone.priceHistory || []).forEach(ph => {
        if (!monthlyData[ph.month]) {
          monthlyData[ph.month] = { prices: [], volumes: [] };
        }
        monthlyData[ph.month].prices.push(ph.avgPricePerSqft);
        monthlyData[ph.month].volumes.push(ph.transactionVolume || 0);
      });
    });

    const priceTrend = Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        avgPrice: Math.round(data.prices.reduce((a, b) => a + b, 0) / data.prices.length),
        totalVolume: data.volumes.reduce((a, b) => a + b, 0)
      }));

    // Top zones
    const topZones = [...zones]
      .sort((a, b) => b.growthScore.overall - a.growthScore.overall)
      .slice(0, 5)
      .map(z => ({
        id: z._id,
        name: z.name,
        score: z.growthScore.overall,
        grade: z.investmentGrade,
        price: z.currentPricePerSqft,
        undervalued: z.undervalued
      }));

    res.json({
      success: true,
      city,
      summary: {
        totalZones: zones.length,
        totalListings: listings.length,
        totalInfraProjects: infrastructure.length,
        avgPricePerSqft: Math.round(avgPrice),
        medianPricePerSqft: Math.round(medianPrice),
        minPricePerSqft: Math.min(...salePrices),
        maxPricePerSqft: Math.max(...salePrices),
        avgGrowthScore: Math.round(zones.reduce((a, z) => a + z.growthScore.overall, 0) / zones.length),
        undervaluedZones: zones.filter(z => z.undervalued).length,
        emergingZones: zones.filter(z => z.emergingZone).length
      },
      scoreDistribution: scoreGroups,
      infrastructureBreakdown: infraByCategory,
      priceTrend,
      topZones
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/analytics/recommendations
 * @desc    Get personalized investment recommendations
 * @access  Private (or Public with defaults)
 */
const getInvestmentRecommendations = async (req, res) => {
  try {
    const preferences = req.user?.preferences || {
      cities: [],
      budget: { max: 100000000 },
      minGrowthScore: 60
    };

    // Allow URL params to override preferences
    if (req.query.cities) preferences.cities = req.query.cities.split(',');
    if (req.query.minScore) preferences.minGrowthScore = Number(req.query.minScore);
    if (req.query.maxPrice) preferences.budget = { maxPerSqft: Number(req.query.maxPrice) };

    const recommendations = await getRecommendations({ ...preferences, limit: Number(req.query.limit) || 10 });

    res.json({
      success: true,
      count: recommendations.length,
      data: recommendations
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/analytics/compare
 * @desc    Compare multiple zones side by side
 * @access  Public
 */
const compareZones = async (req, res) => {
  try {
    const { ids } = req.query;
    if (!ids) return res.status(400).json({ success: false, message: 'Zone IDs required (comma-separated)' });

    const zoneIds = ids.split(',').slice(0, 5); // max 5 zones
    const zones = await Zone.find({ _id: { $in: zoneIds }, isActive: true });

    const comparison = zones.map(zone => ({
      id: zone._id,
      name: zone.name,
      city: zone.city,
      currentPrice: zone.currentPricePerSqft,
      growthScore: zone.growthScore,
      investmentGrade: zone.investmentGrade,
      avgRentalYield: zone.avgRentalYield,
      undervalued: zone.undervalued,
      infrastructureCount: zone.infrastructureCount,
      metroConnectivity: zone.metroConnectivity,
      priceHistory: zone.priceHistory?.slice(-12),
      predictions: zone.predictions
    }));

    res.json({ success: true, count: comparison.length, data: comparison });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/analytics/market-pulse
 * @desc    Overall platform market pulse (all cities)
 * @access  Public
 */
const getMarketPulse = async (req, res) => {
  try {
    const [totalZones, totalListings, totalInfra, topCities] = await Promise.all([
      Zone.countDocuments({ isActive: true }),
      Listing.countDocuments({ isActive: true }),
      Infrastructure.countDocuments({ isActive: true }),
      Zone.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: '$city',
            avgScore: { $avg: '$growthScore.overall' },
            avgPrice: { $avg: '$currentPricePerSqft' },
            zones: { $sum: 1 },
            undervalued: { $sum: { $cond: ['$undervalued', 1, 0] } }
          }
        },
        { $sort: { avgScore: -1 } },
        { $limit: 10 }
      ])
    ]);

    res.json({
      success: true,
      data: {
        totalZones,
        totalListings,
        totalInfraProjects: totalInfra,
        topCities: topCities.map(c => ({
          city: c._id,
          avgGrowthScore: Math.round(c.avgScore),
          avgPricePerSqft: Math.round(c.avgPrice),
          totalZones: c.zones,
          undervaluedZones: c.undervalued
        }))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getHeatmapData,
  getCityAnalytics,
  getInvestmentRecommendations,
  compareZones,
  getMarketPulse
};
