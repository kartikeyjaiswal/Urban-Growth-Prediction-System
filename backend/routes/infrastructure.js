/**
 * Infrastructure Routes
 */
const express = require('express');
const Infrastructure = require('../models/Infrastructure');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { city, category, status, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true };
    if (city) filter.city = new RegExp(city, 'i');
    if (category) filter.category = category;
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [projects, total] = await Promise.all([
      Infrastructure.find(filter).sort('-impactWeight -announcementDate').skip(skip).limit(Number(limit)).populate('zones', 'name'),
      Infrastructure.countDocuments(filter)
    ]);
    res.json({ success: true, count: projects.length, total, data: projects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await Infrastructure.findById(req.params.id).populate('zones');
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    res.json({ success: true, data: project });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', protect, authorize('admin', 'analyst'), async (req, res) => {
  try {
    const project = await Infrastructure.create(req.body);
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', protect, authorize('admin', 'analyst'), async (req, res) => {
  try {
    const project = await Infrastructure.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    res.json({ success: true, data: project });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
