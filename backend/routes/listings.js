/**
 * Listings Routes
 */
const express = require('express');
const Listing = require('../models/Listing');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/listings - filter listings
router.get('/', async (req, res) => {
  try {
    const {
      zone, city, type, transactionType, minPrice, maxPrice,
      minArea, maxArea, bedrooms, page = 1, limit = 20, sort = '-listedDate'
    } = req.query;

    const filter = { isActive: true };
    if (zone) filter.zone = zone;
    if (city) filter.city = new RegExp(city, 'i');
    if (type) filter.propertyType = type;
    if (transactionType) filter.transactionType = transactionType;
    if (bedrooms) filter.bedrooms = Number(bedrooms);
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (minArea || maxArea) {
      filter.areaInSqft = {};
      if (minArea) filter.areaInSqft.$gte = Number(minArea);
      if (maxArea) filter.areaInSqft.$lte = Number(maxArea);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [listings, total] = await Promise.all([
      Listing.find(filter).sort(sort).skip(skip).limit(Number(limit)).populate('zone', 'name growthScore'),
      Listing.countDocuments(filter)
    ]);

    res.json({ success: true, count: listings.length, total, page: Number(page), data: listings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/listings/stats/:zoneId - listing statistics for a zone
router.get('/stats/:zoneId', async (req, res) => {
  try {
    const stats = await Listing.aggregate([
      { $match: { zone: new (require('mongoose').Types.ObjectId)(req.params.zoneId), isActive: true } },
      {
        $group: {
          _id: '$transactionType',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          avgPricePerSqft: { $avg: '$pricePerSqft' },
          avgArea: { $avg: '$areaInSqft' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' }
        }
      }
    ]);
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/listings/:id
router.get('/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate('zone');
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, data: listing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
