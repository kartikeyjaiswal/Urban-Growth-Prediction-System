/**
 * Zone Controller
 * CRUD operations and advanced filtering/querying for zones
 */

const Zone = require('../models/Zone');
const { calculateGrowthScore } = require('../services/growthScoreEngine');
const { generatePredictions } = require('../services/predictionEngine');

/**
 * @route   GET /api/zones
 * @desc    Get all zones with filters
 * @access  Public
 */
const getZones = async (req, res) => {
  try {
    const {
      city, state, minScore, maxScore, undervalued, emergingZone,
      zoneType, investmentGrade, priceMin, priceMax,
      sort = '-growthScore.overall', page = 1, limit = 20
    } = req.query;

    const filter = { isActive: true };

    if (city) filter.city = new RegExp(city, 'i');
    if (state) filter.state = new RegExp(state, 'i');
    if (zoneType) filter.zoneType = zoneType;
    if (investmentGrade) filter.investmentGrade = { $in: investmentGrade.split(',') };
    if (undervalued === 'true') filter.undervalued = true;
    if (emergingZone === 'true') filter.emergingZone = true;
    if (minScore || maxScore) {
      filter['growthScore.overall'] = {};
      if (minScore) filter['growthScore.overall'].$gte = Number(minScore);
      if (maxScore) filter['growthScore.overall'].$lte = Number(maxScore);
    }
    if (priceMin || priceMax) {
      filter.currentPricePerSqft = {};
      if (priceMin) filter.currentPricePerSqft.$gte = Number(priceMin);
      if (priceMax) filter.currentPricePerSqft.$lte = Number(priceMax);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [zones, total] = await Promise.all([
      Zone.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .select('-priceHistory -predictions -boundary'),
      Zone.countDocuments(filter)
    ]);

    res.json({
      success: true,
      count: zones.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: zones
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/zones/map
 * @desc    Get zones optimized for map rendering (lightweight)
 * @access  Public
 */
const getZonesForMap = async (req, res) => {
  try {
    const { city, minScore = 0 } = req.query;
    const filter = { isActive: true, 'growthScore.overall': { $gte: Number(minScore) } };
    if (city) filter.city = new RegExp(city, 'i');

    const zones = await Zone.find(filter)
      .select('name city location boundary growthScore currentPricePerSqft avgRentalYield investmentGrade undervalued zoneType');

    res.json({ success: true, count: zones.length, data: zones });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/zones/:id
 * @desc    Get single zone with full details
 * @access  Public
 */
const getZone = async (req, res) => {
  try {
    const zone = await Zone.findById(req.params.id);
    if (!zone || !zone.isActive) {
      return res.status(404).json({ success: false, message: 'Zone not found' });
    }
    res.json({ success: true, data: zone });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/zones/slug/:slug
 * @desc    Get zone by slug
 * @access  Public
 */
const getZoneBySlug = async (req, res) => {
  try {
    const zone = await Zone.findOne({ slug: req.params.slug, isActive: true });
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });
    res.json({ success: true, data: zone });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   POST /api/zones
 * @desc    Create new zone
 * @access  Private (admin)
 */
const createZone = async (req, res) => {
  try {
    const zone = await Zone.create(req.body);
    // Immediately calculate initial score
    await calculateGrowthScore(zone._id);
    await generatePredictions(zone._id);
    const updatedZone = await Zone.findById(zone._id);
    res.status(201).json({ success: true, data: updatedZone });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

/**
 * @route   PUT /api/zones/:id
 * @desc    Update zone data
 * @access  Private (admin)
 */
const updateZone = async (req, res) => {
  try {
    const zone = await Zone.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });

    // Recalculate score if price or infra data changed
    if (req.body.currentPricePerSqft || req.body.priceHistory || req.body.infrastructureCount) {
      await calculateGrowthScore(zone._id);
    }

    res.json({ success: true, data: zone });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

/**
 * @route   POST /api/zones/:id/recalculate
 * @desc    Force recalculate growth score for a zone
 * @access  Private (analyst, admin)
 */
const recalculateScore = async (req, res) => {
  try {
    const result = await calculateGrowthScore(req.params.id);
    await generatePredictions(req.params.id);
    res.json({ success: true, message: 'Score recalculated', data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/zones/cities/list
 * @desc    Get list of all available cities
 * @access  Public
 */
const getCities = async (req, res) => {
  try {
    const cities = await Zone.distinct('city', { isActive: true });
    res.json({ success: true, data: cities.sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route   GET /api/zones/nearby
 * @desc    Find zones near coordinates
 * @access  Public
 */
const getNearbyZones = async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'lat and lng are required' });
    }

    const zones = await Zone.findNearby([Number(lng), Number(lat)], Number(radius));
    res.json({ success: true, count: zones.length, data: zones });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getZones, getZonesForMap, getZone, getZoneBySlug,
  createZone, updateZone, recalculateScore, getCities, getNearbyZones
};
