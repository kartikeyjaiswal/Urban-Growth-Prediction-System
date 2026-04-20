/**
 * Zone Routes
 */
const express = require('express');
const {
  getZones, getZonesForMap, getZone, getZoneBySlug,
  createZone, updateZone, recalculateScore, getCities, getNearbyZones
} = require('../controllers/zoneController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', getZones);
router.get('/map', getZonesForMap);
router.get('/cities/list', getCities);
router.get('/nearby', getNearbyZones);
router.get('/slug/:slug', getZoneBySlug);
router.get('/:id', getZone);
router.post('/', protect, authorize('admin'), createZone);
router.put('/:id', protect, authorize('admin', 'analyst'), updateZone);
router.post('/:id/recalculate', protect, authorize('admin', 'analyst'), recalculateScore);

module.exports = router;
