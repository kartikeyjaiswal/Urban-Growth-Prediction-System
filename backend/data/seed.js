/**
 * Database Seed Script
 * Populates MongoDB with realistic mock data for Indian real estate market
 * Run: node data/seed.js
 */

require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');

// Inline connection for seed script
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/urban_growth_db';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min, max, decimals = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/**
 * Generate realistic 24-month price history with trend
 */
const generatePriceHistory = (basePrice, annualGrowthRate = 0.08) => {
  const history = [];
  const now = new Date();
  let price = basePrice * Math.pow(1 / (1 + annualGrowthRate), 2); // start 2 years ago

  for (let i = 23; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    // Monthly growth with noise
    const monthlyGrowth = (annualGrowthRate / 12) + (Math.random() - 0.5) * 0.01;
    price = price * (1 + monthlyGrowth);

    history.push({
      month,
      avgPricePerSqft: Math.round(price),
      totalListings: rand(20, 200),
      avgRentalYield: randFloat(2.5, 6.5),
      transactionVolume: rand(5, 80)
    });
  }
  return history;
};

// ─── Zone Data ────────────────────────────────────────────────────────────────
const ZONES_DATA = [
  // ── MUMBAI ────────────────────────────────────────────────────────────────
  {
    name: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050',
    location: { type: 'Point', coordinates: [72.8258, 19.0596] },
    area: 8.5, currentPricePerSqft: 38000, avgRentalYield: 3.2,
    zoneType: 'residential', metroConnectivity: true, itParksNearby: 0,
    schoolsNearby: 12, hospitalsNearby: 5, airportProximityKm: 8,
    infrastructureCount: 3, totalActiveListings: 342, growthRate: 0.10
  },
  {
    name: 'Andheri East', city: 'Mumbai', state: 'Maharashtra', pincode: '400069',
    location: { type: 'Point', coordinates: [72.8697, 19.1136] },
    area: 14.2, currentPricePerSqft: 22000, avgRentalYield: 4.8,
    zoneType: 'mixed', metroConnectivity: true, itParksNearby: 4,
    schoolsNearby: 18, hospitalsNearby: 8, airportProximityKm: 3,
    infrastructureCount: 6, totalActiveListings: 687, growthRate: 0.12
  },
  {
    name: 'Thane West', city: 'Mumbai', state: 'Maharashtra', pincode: '400601',
    location: { type: 'Point', coordinates: [72.9781, 19.2183] },
    area: 22.0, currentPricePerSqft: 12500, avgRentalYield: 5.2,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 2,
    schoolsNearby: 22, hospitalsNearby: 10, airportProximityKm: 18,
    infrastructureCount: 8, totalActiveListings: 520, growthRate: 0.14, emergingZone: true
  },
  {
    name: 'Navi Mumbai Kharghar', city: 'Mumbai', state: 'Maharashtra', pincode: '410210',
    location: { type: 'Point', coordinates: [73.0713, 19.0474] },
    area: 18.5, currentPricePerSqft: 9800, avgRentalYield: 5.8,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 3,
    schoolsNearby: 15, hospitalsNearby: 6, airportProximityKm: 25,
    infrastructureCount: 10, totalActiveListings: 410, growthRate: 0.16, emergingZone: true
  },
  {
    name: 'Lower Parel', city: 'Mumbai', state: 'Maharashtra', pincode: '400013',
    location: { type: 'Point', coordinates: [72.8334, 18.9988] },
    area: 5.2, currentPricePerSqft: 42000, avgRentalYield: 3.5,
    zoneType: 'commercial', metroConnectivity: true, itParksNearby: 2,
    schoolsNearby: 7, hospitalsNearby: 4, airportProximityKm: 12,
    infrastructureCount: 4, totalActiveListings: 180, growthRate: 0.09
  },

  // ── BANGALORE ─────────────────────────────────────────────────────────────
  {
    name: 'Whitefield', city: 'Bangalore', state: 'Karnataka', pincode: '560066',
    location: { type: 'Point', coordinates: [77.7506, 12.9698] },
    area: 28.0, currentPricePerSqft: 7200, avgRentalYield: 4.5,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 8,
    schoolsNearby: 25, hospitalsNearby: 12, airportProximityKm: 35,
    infrastructureCount: 7, totalActiveListings: 890, growthRate: 0.13
  },
  {
    name: 'Electronic City', city: 'Bangalore', state: 'Karnataka', pincode: '560100',
    location: { type: 'Point', coordinates: [77.6599, 12.8399] },
    area: 32.0, currentPricePerSqft: 5800, avgRentalYield: 5.5,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 12,
    schoolsNearby: 20, hospitalsNearby: 8, airportProximityKm: 40,
    infrastructureCount: 9, totalActiveListings: 1100, growthRate: 0.15, emergingZone: true
  },
  {
    name: 'Koramangala', city: 'Bangalore', state: 'Karnataka', pincode: '560034',
    location: { type: 'Point', coordinates: [77.6245, 12.9352] },
    area: 10.5, currentPricePerSqft: 12000, avgRentalYield: 4.0,
    zoneType: 'mixed', metroConnectivity: true, itParksNearby: 3,
    schoolsNearby: 18, hospitalsNearby: 9, airportProximityKm: 42,
    infrastructureCount: 5, totalActiveListings: 450, growthRate: 0.11
  },
  {
    name: 'Sarjapur Road', city: 'Bangalore', state: 'Karnataka', pincode: '560035',
    location: { type: 'Point', coordinates: [77.6968, 12.9010] },
    area: 25.0, currentPricePerSqft: 6500, avgRentalYield: 5.2,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 6,
    schoolsNearby: 22, hospitalsNearby: 7, airportProximityKm: 45,
    infrastructureCount: 8, totalActiveListings: 750, growthRate: 0.14, emergingZone: true
  },
  {
    name: 'Hebbal', city: 'Bangalore', state: 'Karnataka', pincode: '560024',
    location: { type: 'Point', coordinates: [77.5946, 13.0358] },
    area: 15.0, currentPricePerSqft: 8500, avgRentalYield: 4.2,
    zoneType: 'mixed', metroConnectivity: true, itParksNearby: 4,
    schoolsNearby: 16, hospitalsNearby: 10, airportProximityKm: 15,
    infrastructureCount: 6, totalActiveListings: 520, growthRate: 0.12
  },

  // ── HYDERABAD ─────────────────────────────────────────────────────────────
  {
    name: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', pincode: '500032',
    location: { type: 'Point', coordinates: [78.3337, 17.4401] },
    area: 20.0, currentPricePerSqft: 7500, avgRentalYield: 5.0,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 10,
    schoolsNearby: 20, hospitalsNearby: 8, airportProximityKm: 22,
    infrastructureCount: 8, totalActiveListings: 680, growthRate: 0.14
  },
  {
    name: 'Kondapur', city: 'Hyderabad', state: 'Telangana', pincode: '500084',
    location: { type: 'Point', coordinates: [78.3479, 17.4618] },
    area: 12.0, currentPricePerSqft: 6800, avgRentalYield: 5.3,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 7,
    schoolsNearby: 18, hospitalsNearby: 6, airportProximityKm: 28,
    infrastructureCount: 5, totalActiveListings: 540, growthRate: 0.13, emergingZone: true
  },
  {
    name: 'HITEC City', city: 'Hyderabad', state: 'Telangana', pincode: '500081',
    location: { type: 'Point', coordinates: [78.3762, 17.4486] },
    area: 8.0, currentPricePerSqft: 9200, avgRentalYield: 4.2,
    zoneType: 'commercial', metroConnectivity: true, itParksNearby: 15,
    schoolsNearby: 12, hospitalsNearby: 7, airportProximityKm: 20,
    infrastructureCount: 9, totalActiveListings: 320, growthRate: 0.11
  },
  {
    name: 'Shamshabad', city: 'Hyderabad', state: 'Telangana', pincode: '501218',
    location: { type: 'Point', coordinates: [78.4272, 17.2473] },
    area: 45.0, currentPricePerSqft: 3200, avgRentalYield: 6.5,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 2,
    schoolsNearby: 10, hospitalsNearby: 4, airportProximityKm: 5,
    infrastructureCount: 12, totalActiveListings: 280, growthRate: 0.18, emergingZone: true
  },

  // ── PUNE ──────────────────────────────────────────────────────────────────
  {
    name: 'Hinjewadi', city: 'Pune', state: 'Maharashtra', pincode: '411057',
    location: { type: 'Point', coordinates: [73.7379, 18.5912] },
    area: 30.0, currentPricePerSqft: 7000, avgRentalYield: 5.5,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 8,
    schoolsNearby: 18, hospitalsNearby: 7, airportProximityKm: 20,
    infrastructureCount: 9, totalActiveListings: 720, growthRate: 0.15, emergingZone: true
  },
  {
    name: 'Kharadi', city: 'Pune', state: 'Maharashtra', pincode: '411014',
    location: { type: 'Point', coordinates: [73.9480, 18.5518] },
    area: 18.0, currentPricePerSqft: 8200, avgRentalYield: 4.8,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 5,
    schoolsNearby: 20, hospitalsNearby: 9, airportProximityKm: 12,
    infrastructureCount: 7, totalActiveListings: 580, growthRate: 0.13
  },
  {
    name: 'Baner', city: 'Pune', state: 'Maharashtra', pincode: '411045',
    location: { type: 'Point', coordinates: [73.7778, 18.5590] },
    area: 14.0, currentPricePerSqft: 9500, avgRentalYield: 4.5,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 4,
    schoolsNearby: 16, hospitalsNearby: 8, airportProximityKm: 17,
    infrastructureCount: 5, totalActiveListings: 430, growthRate: 0.11
  },

  // ── DELHI NCR ─────────────────────────────────────────────────────────────
  {
    name: 'Dwarka Sector 21', city: 'Delhi', state: 'Delhi', pincode: '110075',
    location: { type: 'Point', coordinates: [77.0587, 28.5921] },
    area: 12.0, currentPricePerSqft: 11500, avgRentalYield: 3.8,
    zoneType: 'residential', metroConnectivity: true, itParksNearby: 1,
    schoolsNearby: 20, hospitalsNearby: 8, airportProximityKm: 8,
    infrastructureCount: 6, totalActiveListings: 380, growthRate: 0.10
  },
  {
    name: 'Noida Sector 62', city: 'Noida', state: 'Uttar Pradesh', pincode: '201309',
    location: { type: 'Point', coordinates: [77.3673, 28.6271] },
    area: 20.0, currentPricePerSqft: 6500, avgRentalYield: 5.0,
    zoneType: 'mixed', metroConnectivity: true, itParksNearby: 6,
    schoolsNearby: 22, hospitalsNearby: 10, airportProximityKm: 28,
    infrastructureCount: 8, totalActiveListings: 640, growthRate: 0.13, emergingZone: true
  },
  {
    name: 'Gurugram Sector 54', city: 'Gurugram', state: 'Haryana', pincode: '122003',
    location: { type: 'Point', coordinates: [77.0830, 28.4416] },
    area: 16.0, currentPricePerSqft: 15000, avgRentalYield: 4.2,
    zoneType: 'mixed', metroConnectivity: true, itParksNearby: 8,
    schoolsNearby: 15, hospitalsNearby: 7, airportProximityKm: 10,
    infrastructureCount: 7, totalActiveListings: 520, growthRate: 0.12
  },
  {
    name: 'Greater Noida West', city: 'Noida', state: 'Uttar Pradesh', pincode: '201306',
    location: { type: 'Point', coordinates: [77.4126, 28.5847] },
    area: 35.0, currentPricePerSqft: 4200, avgRentalYield: 6.0,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 3,
    schoolsNearby: 18, hospitalsNearby: 5, airportProximityKm: 35,
    infrastructureCount: 11, totalActiveListings: 860, growthRate: 0.17, emergingZone: true
  },

  // ── CHENNAI ───────────────────────────────────────────────────────────────
  {
    name: 'OMR Sholinganallur', city: 'Chennai', state: 'Tamil Nadu', pincode: '600119',
    location: { type: 'Point', coordinates: [80.2227, 12.9010] },
    area: 22.0, currentPricePerSqft: 6200, avgRentalYield: 4.8,
    zoneType: 'mixed', metroConnectivity: false, itParksNearby: 9,
    schoolsNearby: 18, hospitalsNearby: 8, airportProximityKm: 18,
    infrastructureCount: 7, totalActiveListings: 590, growthRate: 0.12, emergingZone: true
  },
  {
    name: 'Perumbakkam', city: 'Chennai', state: 'Tamil Nadu', pincode: '600100',
    location: { type: 'Point', coordinates: [80.2025, 12.9201] },
    area: 18.0, currentPricePerSqft: 5100, avgRentalYield: 5.3,
    zoneType: 'residential', metroConnectivity: false, itParksNearby: 5,
    schoolsNearby: 15, hospitalsNearby: 6, airportProximityKm: 15,
    infrastructureCount: 8, totalActiveListings: 420, growthRate: 0.15, emergingZone: true
  }
];

// ─── Infrastructure Projects ──────────────────────────────────────────────────
const INFRA_DATA = [
  {
    title: 'Mumbai Metro Line 3 Extension - Aarey to SEEPZ',
    category: 'metro_rail', city: 'Mumbai', state: 'Maharashtra',
    status: 'under_construction', budgetInCrores: 23136,
    announcementDate: new Date('2020-03-01'), expectedCompletionDate: new Date('2025-12-31'),
    completionPercentage: 78, fundingSource: 'central', authority: 'MMRCL',
    impactWeight: 10, estimatedPriceImpact: 18, radiusOfImpactKm: 2,
    affectedAreas: ['Andheri East', 'Bandra West', 'Lower Parel'],
    location: { type: 'Point', coordinates: [72.8697, 19.1136] }
  },
  {
    title: 'Navi Mumbai International Airport',
    category: 'airport_expansion', city: 'Mumbai', state: 'Maharashtra',
    status: 'under_construction', budgetInCrores: 16704,
    announcementDate: new Date('2019-06-15'), expectedCompletionDate: new Date('2026-03-31'),
    completionPercentage: 55, fundingSource: 'ppp', authority: 'CIDCO',
    impactWeight: 9, estimatedPriceImpact: 35, radiusOfImpactKm: 10,
    affectedAreas: ['Navi Mumbai Kharghar', 'Panvel'],
    location: { type: 'Point', coordinates: [73.0600, 18.9800] }
  },
  {
    title: 'Thane-Belapur Road Widening & Metro Corridor',
    category: 'highway', city: 'Mumbai', state: 'Maharashtra',
    status: 'tendered', budgetInCrores: 2800,
    announcementDate: new Date('2023-08-01'), expectedCompletionDate: new Date('2026-06-30'),
    completionPercentage: 15, fundingSource: 'state', authority: 'MSRDC',
    impactWeight: 7, estimatedPriceImpact: 12, radiusOfImpactKm: 3,
    affectedAreas: ['Thane West', 'Navi Mumbai Kharghar'],
    location: { type: 'Point', coordinates: [73.0200, 19.1000] }
  },
  {
    title: 'Bangalore Metro Phase 3 - Whitefield Extension',
    category: 'metro_rail', city: 'Bangalore', state: 'Karnataka',
    status: 'under_construction', budgetInCrores: 14788,
    announcementDate: new Date('2021-02-10'), expectedCompletionDate: new Date('2026-09-30'),
    completionPercentage: 60, fundingSource: 'central', authority: 'BMRCL',
    impactWeight: 10, estimatedPriceImpact: 22, radiusOfImpactKm: 2,
    affectedAreas: ['Whitefield', 'Sarjapur Road'],
    location: { type: 'Point', coordinates: [77.7506, 12.9698] }
  },
  {
    title: 'Peripheral Ring Road Bangalore - Hebbal to Electronic City',
    category: 'highway', city: 'Bangalore', state: 'Karnataka',
    status: 'announced', budgetInCrores: 9800,
    announcementDate: new Date('2023-11-20'), expectedCompletionDate: new Date('2028-03-31'),
    completionPercentage: 0, fundingSource: 'state', authority: 'BDA',
    impactWeight: 8, estimatedPriceImpact: 20, radiusOfImpactKm: 5,
    affectedAreas: ['Electronic City', 'Hebbal', 'Sarjapur Road'],
    location: { type: 'Point', coordinates: [77.6800, 13.0000] }
  },
  {
    title: 'Hyderabad Metro Phase 2 - Airport Connectivity',
    category: 'metro_rail', city: 'Hyderabad', state: 'Telangana',
    status: 'announced', budgetInCrores: 6250,
    announcementDate: new Date('2023-07-15'), expectedCompletionDate: new Date('2027-12-31'),
    completionPercentage: 0, fundingSource: 'ppp', authority: 'HMRL',
    impactWeight: 10, estimatedPriceImpact: 28, radiusOfImpactKm: 3,
    affectedAreas: ['Shamshabad', 'HITEC City', 'Gachibowli'],
    location: { type: 'Point', coordinates: [78.4000, 17.3500] }
  },
  {
    title: 'Hyderabad Pharma City Industrial Corridor',
    category: 'industrial_corridor', city: 'Hyderabad', state: 'Telangana',
    status: 'under_construction', budgetInCrores: 2000,
    announcementDate: new Date('2022-01-01'), expectedCompletionDate: new Date('2025-06-30'),
    completionPercentage: 70, fundingSource: 'state', authority: 'TSIIC',
    impactWeight: 8, estimatedPriceImpact: 25, radiusOfImpactKm: 8,
    affectedAreas: ['Shamshabad', 'Kondapur'],
    location: { type: 'Point', coordinates: [78.3600, 17.2800] }
  },
  {
    title: 'Pune Metro Line 2 - Vanaz to Ramwadi',
    category: 'metro_rail', city: 'Pune', state: 'Maharashtra',
    status: 'under_construction', budgetInCrores: 8313,
    announcementDate: new Date('2020-12-01'), expectedCompletionDate: new Date('2025-11-30'),
    completionPercentage: 85, fundingSource: 'central', authority: 'PMRDA',
    impactWeight: 9, estimatedPriceImpact: 15, radiusOfImpactKm: 2,
    affectedAreas: ['Baner', 'Hinjewadi', 'Kharadi'],
    location: { type: 'Point', coordinates: [73.8500, 18.5700] }
  },
  {
    title: 'Pune Ring Road - Phase 1 East',
    category: 'highway', city: 'Pune', state: 'Maharashtra',
    status: 'tendered', budgetInCrores: 3600,
    announcementDate: new Date('2023-04-15'), expectedCompletionDate: new Date('2027-04-30'),
    completionPercentage: 5, fundingSource: 'state', authority: 'MSRDC',
    impactWeight: 7, estimatedPriceImpact: 14, radiusOfImpactKm: 4,
    affectedAreas: ['Kharadi', 'Hinjewadi'],
    location: { type: 'Point', coordinates: [73.9200, 18.5600] }
  },
  {
    title: 'Delhi-NCR Rapid Rail Transit System - Sahibabad Extension',
    category: 'railway_station', city: 'Noida', state: 'Uttar Pradesh',
    status: 'under_construction', budgetInCrores: 4200,
    announcementDate: new Date('2021-10-01'), expectedCompletionDate: new Date('2025-09-30'),
    completionPercentage: 72, fundingSource: 'central', authority: 'NCRTC',
    impactWeight: 9, estimatedPriceImpact: 20, radiusOfImpactKm: 3,
    affectedAreas: ['Noida Sector 62', 'Greater Noida West'],
    location: { type: 'Point', coordinates: [77.3800, 28.6100] }
  },
  {
    title: 'Gurugram Global City Smart Township',
    category: 'smart_city', city: 'Gurugram', state: 'Haryana',
    status: 'announced', budgetInCrores: 15000,
    announcementDate: new Date('2023-09-01'), expectedCompletionDate: new Date('2030-12-31'),
    completionPercentage: 0, fundingSource: 'ppp', authority: 'HRERA',
    impactWeight: 9, estimatedPriceImpact: 30, radiusOfImpactKm: 6,
    affectedAreas: ['Gurugram Sector 54'],
    location: { type: 'Point', coordinates: [76.9000, 28.3500] }
  },
  {
    title: 'Chennai OMR IT Corridor Smart Infrastructure Upgrade',
    category: 'it_park', city: 'Chennai', state: 'Tamil Nadu',
    status: 'under_construction', budgetInCrores: 1200,
    announcementDate: new Date('2022-06-01'), expectedCompletionDate: new Date('2025-08-31'),
    completionPercentage: 65, fundingSource: 'state', authority: 'TIDCO',
    impactWeight: 7, estimatedPriceImpact: 16, radiusOfImpactKm: 5,
    affectedAreas: ['OMR Sholinganallur', 'Perumbakkam'],
    location: { type: 'Point', coordinates: [80.2100, 12.9100] }
  }
];

// ─── Users ────────────────────────────────────────────────────────────────────
const USERS = [
  { name: 'Admin User', email: 'admin@urbanpulse.in', password: 'Admin@123', role: 'admin' },
  { name: 'Priya Sharma', email: 'priya@example.com', password: 'Test@123', role: 'analyst' },
  { name: 'Rahul Verma', email: 'rahul@example.com', password: 'Test@123', role: 'user' }
];

// ─── Seed Function ────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 Starting database seed...\n');

  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB\n');

  // Dynamically require models after connection
  const Zone = require('../models/Zone');
  const Infrastructure = require('../models/Infrastructure');
  const User = require('../models/User');
  const Listing = require('../models/Listing');

  // Clear existing data
  console.log('🗑️  Clearing existing data...');
  await Promise.all([
    Zone.deleteMany({}),
    Infrastructure.deleteMany({}),
    Listing.deleteMany({}),
    User.deleteMany({})
  ]);
  console.log('✅ Cleared\n');

  // ── Seed Users ─────────────────────────────────────────────────────────────
  console.log('👤 Seeding users...');
  const createdUsers = await User.create(USERS);
  console.log(`✅ Created ${createdUsers.length} users\n`);

  // ── Seed Zones ─────────────────────────────────────────────────────────────
  console.log('🗺️  Seeding zones...');
  const zoneDocs = [];

  for (const zoneData of ZONES_DATA) {
    const { growthRate, ...rest } = zoneData;
    const priceHistory = generatePriceHistory(zoneData.currentPricePerSqft, growthRate || 0.1);

    const zone = new Zone({
      ...rest,
      priceHistory,
      slug: `${zoneData.city}-${zoneData.name}`.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      growthScore: {
        overall: rand(35, 92),
        infrastructure: rand(30, 95),
        priceTrend: rand(25, 95),
        listingDensity: rand(30, 90),
        rentalDemand: rand(25, 90),
        lastCalculated: new Date()
      },
      investmentGrade: pick(['A+', 'A', 'B+', 'B', 'C']),
      undervalued: Math.random() > 0.7
    });

    await zone.save();
    zoneDocs.push(zone);
    process.stdout.write('.');
  }
  console.log(`\n✅ Created ${zoneDocs.length} zones\n`);

  // ── Seed Infrastructure ────────────────────────────────────────────────────
  console.log('🏗️  Seeding infrastructure projects...');
  for (const infraData of INFRA_DATA) {
    // Link to matching zones by city
    const matchingZones = zoneDocs.filter(z => z.city === infraData.city);
    const linkedZones = matchingZones.slice(0, rand(1, 3)).map(z => z._id);

    await Infrastructure.create({ ...infraData, zones: linkedZones });
    process.stdout.write('.');
  }
  console.log(`\n✅ Created ${INFRA_DATA.length} infrastructure projects\n`);

  // ── Seed Listings ──────────────────────────────────────────────────────────
  console.log('🏠 Seeding listings...');
  const propTypes = ['apartment', 'villa', 'plot', 'penthouse', 'studio'];
  const furnishings = ['furnished', 'semi-furnished', 'unfurnished'];
  let listingCount = 0;

  for (const zone of zoneDocs) {
    const count = rand(8, 25);
    for (let i = 0; i < count; i++) {
      const type = pick(propTypes);
      const transType = Math.random() > 0.3 ? 'sale' : 'rent';
      const area = rand(350, 2800);
      const pricePerSqft = zone.currentPricePerSqft * randFloat(0.8, 1.2);
      const price = Math.round(area * pricePerSqft);

      await Listing.create({
        externalId: `SEED-${zone.city.toUpperCase()}-${Date.now()}-${i}`,
        title: `${rand(1, 4)}BHK ${type} in ${zone.name}`,
        zone: zone._id,
        locality: zone.name,
        city: zone.city,
        pincode: zone.pincode,
        propertyType: type,
        transactionType: transType,
        areaInSqft: area,
        price,
        pricePerSqft: Math.round(pricePerSqft),
        rentalPrice: transType === 'rent' ? Math.round(price * 0.0025) : undefined,
        bedrooms: rand(1, 4),
        bathrooms: rand(1, 3),
        floor: rand(1, 20),
        totalFloors: rand(5, 30),
        furnishing: pick(furnishings),
        amenities: ['gym', 'pool', 'parking', 'security', 'club_house', 'garden']
          .filter(() => Math.random() > 0.5),
        location: {
          type: 'Point',
          coordinates: [
            zone.location.coordinates[0] + (Math.random() - 0.5) * 0.02,
            zone.location.coordinates[1] + (Math.random() - 0.5) * 0.02
          ]
        },
        source: pick(['99acres_mock', 'magicbricks_mock', 'housing_mock']),
        listedDate: new Date(Date.now() - rand(0, 90) * 86400000)
      });
      listingCount++;
    }
    process.stdout.write('.');
  }
  console.log(`\n✅ Created ${listingCount} listings\n`);

  console.log('═══════════════════════════════════════');
  console.log('🎉 Database seeded successfully!');
  console.log('═══════════════════════════════════════');
  console.log(`📊 Summary:`);
  console.log(`   • ${zoneDocs.length} zones across ${[...new Set(ZONES_DATA.map(z => z.city))].length} cities`);
  console.log(`   • ${INFRA_DATA.length} infrastructure projects`);
  console.log(`   • ${listingCount} property listings`);
  console.log(`   • ${USERS.length} users`);
  console.log('\n🔑 Login credentials:');
  console.log('   Admin:   admin@urbanpulse.in / Admin@123');
  console.log('   Analyst: priya@example.com / Test@123');
  console.log('   User:    rahul@example.com / Test@123');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
