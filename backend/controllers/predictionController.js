/**
 * Prediction Controller
 * Endpoints for ML-based price forecasting
 */

const { generatePredictions, generateAllPredictions, getCityPredictionSummary } = require('../services/predictionEngine');
const Zone = require('../models/Zone');

/**
 * @route   GET /api/predictions/zone/:id
 * @desc    Get predictions for a specific zone
 * @access  Public
 */
const getZonePredictions = async (req, res) => {
  try {
    const zone = await Zone.findById(req.params.id).select('predictions priceHistory currentPricePerSqft name city growthScore');
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });

    // If predictions are stale (>7 days), regenerate
    const lastPred = zone.predictions?.[0];
    const isStale = !lastPred || (Date.now() - new Date(zone.updatedAt) > 7 * 86400000);

    let predictions = zone.predictions;
    if (isStale || req.query.refresh === 'true') {
      const result = await generatePredictions(zone._id);
      predictions = result.predictions;
    }

    res.json({
      success: true,
      data: {
        zoneId: zone._id,
        zoneName: zone.name,
        city: zone.city,
        currentPricePerSqft: zone.currentPricePerSqft,
        predictions,
        priceHistory: zone.priceHistory?.slice(-24) // last 2 years
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/predictions/city/:city
 * @desc    City-level prediction summary
 * @access  Public
 */
const getCityPredictions = async (req, res) => {
  try {
    const summary = await getCityPredictionSummary(req.params.city);
    if (!summary) return res.status(404).json({ success: false, message: 'City not found' });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   POST /api/predictions/regenerate/:city
 * @desc    Regenerate all predictions for a city
 * @access  Private (analyst, admin)
 */
const regeneratePredictions = async (req, res) => {
  try {
    const results = await generateAllPredictions(req.params.city);
    const successful = results.filter(r => r.success).length;
    res.json({
      success: true,
      message: `Regenerated predictions for ${successful}/${results.length} zones`,
      data: results
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getZonePredictions, getCityPredictions, regeneratePredictions };
