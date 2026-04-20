/**
 * Auth Routes
 */
const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe, updatePreferences, toggleSaveZone } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', [
  body('name').notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], register);

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], login);

router.get('/me', protect, getMe);
router.put('/preferences', protect, updatePreferences);
router.post('/save-zone/:zoneId', protect, toggleSaveZone);

module.exports = router;
