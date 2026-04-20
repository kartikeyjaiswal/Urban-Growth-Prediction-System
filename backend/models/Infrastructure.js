/**
 * Infrastructure Model
 * Municipal projects, tenders, and announcements that impact real estate
 */

const mongoose = require('mongoose');

const InfrastructureSchema = new mongoose.Schema({
  // ─── Identity ─────────────────────────────────────────────────────────────
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  projectCode: { type: String, unique: true, sparse: true },

  // ─── Classification ──────────────────────────────────────────────────────
  category: {
    type: String,
    required: true,
    enum: [
      'metro_rail',
      'highway',
      'flyover',
      'it_park',
      'hospital',
      'school',
      'airport_expansion',
      'smart_city',
      'industrial_corridor',
      'commercial_hub',
      'sports_complex',
      'railway_station',
      'bus_terminal',
      'sewage_water',
      'power_grid',
      'other'
    ]
  },
  // Impact weight for Growth Velocity Score (1-10 scale)
  impactWeight: { type: Number, min: 1, max: 10, default: 5 },

  // ─── Status ──────────────────────────────────────────────────────────────
  status: {
    type: String,
    enum: ['announced', 'tendered', 'under_construction', 'completed', 'cancelled'],
    default: 'announced'
  },
  announcementDate: { type: Date },
  startDate: { type: Date },
  expectedCompletionDate: { type: Date },
  completionDate: { type: Date },
  completionPercentage: { type: Number, min: 0, max: 100, default: 0 },

  // ─── Financial ────────────────────────────────────────────────────────────
  budgetInCrores: { type: Number },       // Budget in INR Crores
  fundingSource: {
    type: String,
    enum: ['central', 'state', 'municipal', 'ppp', 'foreign_aid', 'mixed'],
    default: 'state'
  },

  // ─── Location ─────────────────────────────────────────────────────────────
  zones: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Zone' }],  // Affected zones
  affectedAreas: [{ type: String }],    // Area names
  city: { type: String, required: true },
  state: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] }
  },
  // For linear projects (metro lines, highways): route as LineString
  route: {
    type: { type: String, enum: ['LineString'] },
    coordinates: [[Number]]
  },

  // ─── Impact Analysis ─────────────────────────────────────────────────────
  estimatedPriceImpact: { type: Number },   // Expected % price increase in nearby zones
  radiusOfImpactKm: { type: Number, default: 3 }, // Impact radius

  // ─── Source ──────────────────────────────────────────────────────────────
  source: {
    type: String,
    enum: ['municipal_scrape', 'tender_portal', 'news', 'manual'],
    default: 'manual'
  },
  sourceUrl: { type: String },
  authority: { type: String },   // Govt body (DMRC, NHAI, etc.)
  tenderNumber: { type: String },

  isActive: { type: Boolean, default: true }

}, { timestamps: true, toJSON: { virtuals: true } });

// Indexes
InfrastructureSchema.index({ location: '2dsphere' });
InfrastructureSchema.index({ city: 1, category: 1, status: 1 });
InfrastructureSchema.index({ zones: 1 });

// Virtual: Days remaining to completion
InfrastructureSchema.virtual('daysToCompletion').get(function() {
  if (!this.expectedCompletionDate) return null;
  const diff = this.expectedCompletionDate - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

// Static: Get high-impact projects near a location
InfrastructureSchema.statics.findHighImpactNear = function(coords, radiusKm = 5) {
  return this.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: coords },
        $maxDistance: radiusKm * 1000
      }
    },
    impactWeight: { $gte: 7 },
    status: { $in: ['announced', 'tendered', 'under_construction'] },
    isActive: true
  }).sort({ impactWeight: -1 });
};

module.exports = mongoose.model('Infrastructure', InfrastructureSchema);
