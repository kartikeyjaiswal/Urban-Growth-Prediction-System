/**
 * Dashboard Routes
 * Aggregated data optimized for the main dashboard view
 */
const express = require('express');
const Zone = require('../models/Zone');
const Listing = require('../models/Listing');
const Infrastructure = require('../models/Infrastructure');
const { ingestZoneData, ingestInfrastructureData } = require('../services/dataIngestion');
const { recalculateAllZones } = require('../services/growthScoreEngine');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/summary - main dashboard stats
router.get('/summary', async (req, res) => {
  try {
    const { city } = req.query;
    const zoneFilter = { isActive: true };
    if (city) zoneFilter.city = new RegExp(city, 'i');

    const [
      totalZones,
      totalListings,
      totalInfra,
      topZones,
      recentInfra,
      cityStats
    ] = await Promise.all([
      Zone.countDocuments(zoneFilter),
      Listing.countDocuments({ isActive: true, ...(city ? { city: new RegExp(city, 'i') } : {}) }),
      Infrastructure.countDocuments({ isActive: true, ...(city ? { city: new RegExp(city, 'i') } : {}) }),
      Zone.find(zoneFilter)
        .sort('-growthScore.overall')
        .limit(5)
        .select('name city growthScore currentPricePerSqft investmentGrade undervalued avgRentalYield'),
      Infrastructure.find({ isActive: true, ...(city ? { city: new RegExp(city, 'i') } : {}) })
        .sort('-createdAt')
        .limit(5)
        .select('title category status city budgetInCrores impactWeight'),
      Zone.aggregate([
        { $match: zoneFilter },
        {
          $group: {
            _id: '$city',
            avgScore: { $avg: '$growthScore.overall' },
            avgPrice: { $avg: '$currentPricePerSqft' },
            count: { $sum: 1 },
            undervalued: { $sum: { $cond: ['$undervalued', 1, 0] } }
          }
        },
        { $sort: { avgScore: -1 } },
        { $limit: 8 }
      ])
    ]);

    // Score distribution
    const scoreDistribution = await Zone.aggregate([
      { $match: zoneFilter },
      {
        $bucket: {
          groupBy: '$growthScore.overall',
          boundaries: [0, 20, 40, 60, 75, 100],
          default: 'other',
          output: { count: { $sum: 1 } }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totals: { zones: totalZones, listings: totalListings, infrastructure: totalInfra },
        topZones,
        recentInfrastructure: recentInfra,
        cityComparison: cityStats.map(c => ({
          city: c._id,
          avgGrowthScore: Math.round(c.avgScore),
          avgPricePerSqft: Math.round(c.avgPrice),
          zones: c.count,
          undervaluedZones: c.undervalued
        })),
        scoreDistribution
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/dashboard/refresh - trigger data ingestion + score recalculation
router.post('/refresh', protect, authorize('admin', 'analyst'), async (req, res) => {
  try {
    const { city } = req.body;

    // Ingest infrastructure data
    const cities = city ? [city] : await Zone.distinct('city', { isActive: true });
    for (const c of cities) {
      await ingestInfrastructureData(c);
    }

    // Recalculate all scores
    const scoreResults = await recalculateAllZones(city || null);

    res.json({
      success: true,
      message: `Refresh complete for ${city || 'all cities'}`,
      zonesUpdated: scoreResults.length
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
