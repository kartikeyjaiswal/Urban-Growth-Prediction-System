/**
 * Zone Model
 * Represents a geographic zone/area with growth metrics and scores.
 * This is the core entity of the platform.
 */

const mongoose = require('mongoose');

// Sub-schema for historical price data points
const PriceHistorySchema = new mongoose.Schema({
  month: { type: String, required: true },          // "2024-01"
  avgPricePerSqft: { type: Number, required: true }, // INR per sqft
  totalListings: { type: Number, default: 0 },
  avgRentalYield: { type: Number, default: 0 },      // percentage
  transactionVolume: { type: Number, default: 0 }    // number of transactions
}, { _id: false });

// Sub-schema for Growth Velocity Score components
const GrowthScoreSchema = new mongoose.Schema({
  overall: { type: Number, min: 0, max: 100, default: 0 },   // Composite score
  infrastructure: { type: Number, min: 0, max: 100, default: 0 },
  listingDensity: { type: Number, min: 0, max: 100, default: 0 },
  priceTrend: { type: Number, min: 0, max: 100, default: 0 },
  rentalDemand: { type: Number, min: 0, max: 100, default: 0 },
  lastCalculated: { type: Date, default: Date.now }
}, { _id: false });

// Sub-schema for future predictions
const PredictionSchema = new mongoose.Schema({
  year: { type: Number },
  predictedPricePerSqft: { type: Number },
  confidence: { type: Number, min: 0, max: 1 },  // 0-1 confidence interval
  growthRate: { type: Number }                   // YoY % growth
}, { _id: false });

const ZoneSchema = new mongoose.Schema({
  // ─── Identity ─────────────────────────────────────────────────────────────
  name: { type: String, required: true, trim: true, index: true },
  city: { type: String, required: true, trim: true, index: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true },
  slug: { type: String, unique: true, lowercase: true },

  // ─── Geospatial ──────────────────────────────────────────────────────────
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],  // [longitude, latitude]
      required: true
    }
  },
  // Polygon boundary for heatmap rendering (GeoJSON)
  boundary: {
    type: {
      type: String,
      enum: ['Polygon'],
      default: 'Polygon'
    },
    coordinates: [[[ Number ]]]
  },
  area: { type: Number },   // Area in sq km

  // ─── Current Market Data ──────────────────────────────────────────────────
  currentPricePerSqft: { type: Number, required: true },
  avgRentalYield: { type: Number, default: 0 },  // Annual %
  listingDensity: { type: Number, default: 0 },  // Listings per sq km
  totalActiveListings: { type: Number, default: 0 },

  // ─── Growth Score ─────────────────────────────────────────────────────────
  growthScore: { type: GrowthScoreSchema, default: () => ({}) },

  // ─── Historical Data ──────────────────────────────────────────────────────
  priceHistory: [PriceHistorySchema],

  // ─── Predictions ─────────────────────────────────────────────────────────
  predictions: [PredictionSchema],

  // ─── Classification ──────────────────────────────────────────────────────
  zoneType: {
    type: String,
    enum: ['residential', 'commercial', 'mixed', 'industrial'],
    default: 'residential'
  },
  investmentGrade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C', 'D'],
    default: 'B'
  },
  undervalued: { type: Boolean, default: false },  // Flagged by algorithm
  emergingZone: { type: Boolean, default: false },  // New hot zone

  // ─── Infrastructure Score ─────────────────────────────────────────────────
  infrastructureCount: { type: Number, default: 0 },  // # of nearby projects
  metroConnectivity: { type: Boolean, default: false },
  airportProximityKm: { type: Number },
  itParksNearby: { type: Number, default: 0 },
  schoolsNearby: { type: Number, default: 0 },
  hospitalsNearby: { type: Number, default: 0 },

  // ─── Metadata ─────────────────────────────────────────────────────────────
  dataSource: { type: String, default: 'mock_api' },
  lastUpdated: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ─── Indexes ──────────────────────────────────────────────────────────────────
ZoneSchema.index({ location: '2dsphere' });
ZoneSchema.index({ city: 1, 'growthScore.overall': -1 });
ZoneSchema.index({ undervalued: 1, 'growthScore.overall': -1 });
ZoneSchema.index({ slug: 1 });

// ─── Pre-save Hook ────────────────────────────────────────────────────────────
ZoneSchema.pre('save', function(next) {
  if (!this.slug) {
    this.slug = `${this.city}-${this.name}`.toLowerCase()
      .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  this.lastUpdated = new Date();
  next();
});

// ─── Virtual: Price Category ──────────────────────────────────────────────────
ZoneSchema.virtual('priceCategory').get(function() {
  if (this.currentPricePerSqft < 4000) return 'affordable';
  if (this.currentPricePerSqft < 8000) return 'mid-range';
  if (this.currentPricePerSqft < 15000) return 'premium';
  return 'luxury';
});

// ─── Static Method: Find Nearby ───────────────────────────────────────────────
ZoneSchema.statics.findNearby = function(coordinates, maxDistanceKm = 10) {
  return this.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates },
        $maxDistance: maxDistanceKm * 1000
      }
    },
    isActive: true
  });
};

module.exports = mongoose.model('Zone', ZoneSchema);
