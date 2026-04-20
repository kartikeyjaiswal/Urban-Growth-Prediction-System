/**
 * Predictions Routes
 */
const express = require('express');
const { getZonePredictions, getCityPredictions, regeneratePredictions } = require('../controllers/predictionController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/zone/:id', getZonePredictions);
router.get('/city/:city', getCityPredictions);
router.post('/regenerate/:city', protect, authorize('admin', 'analyst'), regeneratePredictions);

module.exports = router;
