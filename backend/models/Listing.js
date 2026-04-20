/**
 * Listing Model
 * Individual real estate listings aggregated from multiple sources
 */

const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema({
  // ─── Identity ─────────────────────────────────────────────────────────────
  externalId: { type: String, index: true },   // ID from source platform
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },

  // ─── Location ─────────────────────────────────────────────────────────────
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', index: true },
  address: { type: String },
  locality: { type: String, required: true },
  city: { type: String, required: true },
  pincode: { type: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] }  // [lng, lat]
  },

  // ─── Property Details ─────────────────────────────────────────────────────
  propertyType: {
    type: String,
    enum: ['apartment', 'villa', 'plot', 'commercial', 'penthouse', 'studio'],
    required: true
  },
  transactionType: {
    type: String,
    enum: ['sale', 'rent'],
    required: true
  },
  bedrooms: { type: Number },
  bathrooms: { type: Number },
  areaInSqft: { type: Number, required: true },
  floor: { type: Number },
  totalFloors: { type: Number },
  ageInYears: { type: Number, default: 0 },
  furnishing: {
    type: String,
    enum: ['furnished', 'semi-furnished', 'unfurnished'],
    default: 'unfurnished'
  },

  // ─── Pricing ──────────────────────────────────────────────────────────────
  price: { type: Number, required: true },           // Total price in INR
  pricePerSqft: { type: Number },
  rentalPrice: { type: Number },                     // Monthly rent in INR
  maintenanceCharges: { type: Number, default: 0 },

  // ─── Amenities ────────────────────────────────────────────────────────────
  amenities: [{ type: String }],

  // ─── Source Metadata ──────────────────────────────────────────────────────
  source: {
    type: String,
    enum: ['99acres_mock', 'magicbricks_mock', 'housing_mock', 'manual'],
    default: 'manual'
  },
  sourceUrl: { type: String },
  listedDate: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },

  // ─── Analytics Flags ──────────────────────────────────────────────────────
  isBelowMarketPrice: { type: Boolean, default: false },
  growthPotential: { type: String, enum: ['low', 'medium', 'high', 'very-high'], default: 'medium' }

}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

// Indexes
ListingSchema.index({ location: '2dsphere' });
ListingSchema.index({ zone: 1, transactionType: 1 });
ListingSchema.index({ city: 1, propertyType: 1, price: 1 });
ListingSchema.index({ listedDate: -1 });

// Virtual: Price display format
ListingSchema.virtual('priceDisplay').get(function() {
  if (this.price >= 10000000) return `₹${(this.price / 10000000).toFixed(2)} Cr`;
  if (this.price >= 100000) return `₹${(this.price / 100000).toFixed(2)} L`;
  return `₹${this.price.toLocaleString('en-IN')}`;
});

// Pre-save: compute price per sqft
ListingSchema.pre('save', function(next) {
  if (this.price && this.areaInSqft) {
    this.pricePerSqft = Math.round(this.price / this.areaInSqft);
  }
  next();
});

module.exports = mongoose.model('Listing', ListingSchema);
