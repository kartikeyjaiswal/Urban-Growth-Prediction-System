/**
 * Analytics Routes
 */
const express = require('express');
const { getHeatmapData, getCityAnalytics, getInvestmentRecommendations, compareZones, getMarketPulse } = require('../controllers/analyticsController');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/heatmap/:city', getHeatmapData);
router.get('/city/:city', getCityAnalytics);
router.get('/recommendations', optionalAuth, getInvestmentRecommendations);
router.get('/compare', compareZones);
router.get('/market-pulse', getMarketPulse);

module.exports = router;
