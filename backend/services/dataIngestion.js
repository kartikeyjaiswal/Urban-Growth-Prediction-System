/**
 * Data Ingestion Service
 * Simulates scraping from 99acres, MagicBricks, and municipal APIs
 * In production: replace mock functions with real HTTP scrapers + PDF parsers
 */

const Listing = require('../models/Listing');
const Infrastructure = require('../models/Infrastructure');
const Zone = require('../models/Zone');
const logger = require('../utils/logger');

// ─── Mock API Responses (simulate 99acres / MagicBricks) ──────────────────────

const MOCK_PLATFORMS = ['99acres_mock', 'magicbricks_mock', 'housing_mock'];

/**
 * Simulate fetching listings from 99acres-like API
 * In production: use axios with proper headers + rate limiting
 */
const fetch99AcresMock = async (city, locality) => {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 100));

  const propertyTypes = ['apartment', 'villa', 'plot', 'penthouse'];
  const furnishings = ['furnished', 'semi-furnished', 'unfurnished'];

  const count = Math.floor(Math.random() * 15) + 5;
  const listings = [];

  for (let i = 0; i < count; i++) {
    const area = Math.floor(Math.random() * 1500) + 500;
    const pricePerSqft = Math.floor(Math.random() * 8000) + 3000;
    const price = area * pricePerSqft;
    const type = propertyTypes[Math.floor(Math.random() * propertyTypes.length)];

    listings.push({
      externalId: `99A-${city.toUpperCase()}-${Date.now()}-${i}`,
      title: `${Math.floor(Math.random() * 4) + 1}BHK ${type} in ${locality}`,
      propertyType: type,
      transactionType: Math.random() > 0.3 ? 'sale' : 'rent',
      locality,
      city,
      areaInSqft: area,
      price,
      pricePerSqft,
      rentalPrice: type !== 'plot' ? Math.floor(price * 0.003) : null,
      bedrooms: Math.floor(Math.random() * 4) + 1,
      bathrooms: Math.floor(Math.random() * 3) + 1,
      floor: Math.floor(Math.random() * 20),
      totalFloors: Math.floor(Math.random() * 25) + 5,
      furnishing: furnishings[Math.floor(Math.random() * furnishings.length)],
      amenities: ['gym', 'pool', 'parking', 'security', 'club_house']
        .filter(() => Math.random() > 0.5),
      source: '99acres_mock',
      listedDate: new Date(Date.now() - Math.random() * 90 * 86400000) // within 90 days
    });
  }

  return listings;
};

/**
 * Simulate MagicBricks API response
 */
const fetchMagicBricksMock = async (city, locality) => {
  await new Promise(r => setTimeout(r, 80));

  const count = Math.floor(Math.random() * 12) + 3;
  const listings = [];

  for (let i = 0; i < count; i++) {
    const area = Math.floor(Math.random() * 2000) + 400;
    const pricePerSqft = Math.floor(Math.random() * 10000) + 2500;

    listings.push({
      externalId: `MB-${city.toUpperCase()}-${Date.now()}-${i}`,
      title: `Spacious ${Math.floor(Math.random() * 4) + 1}BHK in ${locality}`,
      propertyType: ['apartment', 'villa', 'studio'][Math.floor(Math.random() * 3)],
      transactionType: Math.random() > 0.4 ? 'sale' : 'rent',
      locality,
      city,
      areaInSqft: area,
      price: area * pricePerSqft,
      pricePerSqft,
      bedrooms: Math.floor(Math.random() * 4) + 1,
      bathrooms: Math.floor(Math.random() * 3) + 1,
      source: 'magicbricks_mock',
      listedDate: new Date(Date.now() - Math.random() * 60 * 86400000)
    });
  }

  return listings;
};

/**
 * Simulate municipal corporation data scraping
 * In production: use puppeteer/playwright to parse PDFs and HTML tender portals
 */
const fetchMunicipalProjectsMock = async (city) => {
  await new Promise(r => setTimeout(r, 150));

  const categories = ['metro_rail', 'highway', 'it_park', 'smart_city', 'hospital', 'flyover'];
  const statuses = ['announced', 'tendered', 'under_construction'];
  const authorities = ['NMMC', 'MCGM', 'BBMP', 'HMDA', 'DDA', 'NHAI', 'DMRC'];

  const count = Math.floor(Math.random() * 5) + 2;
  const projects = [];

  for (let i = 0; i < count; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    projects.push({
      title: `${city} ${category.replace('_', ' ').toUpperCase()} Development Phase ${i + 1}`,
      category,
      city,
      state: 'Maharashtra', // simplified
      status: statuses[Math.floor(Math.random() * statuses.length)],
      budgetInCrores: Math.floor(Math.random() * 5000) + 100,
      announcementDate: new Date(Date.now() - Math.random() * 365 * 86400000),
      expectedCompletionDate: new Date(Date.now() + Math.random() * 1095 * 86400000),
      fundingSource: ['central', 'state', 'ppp'][Math.floor(Math.random() * 3)],
      authority: authorities[Math.floor(Math.random() * authorities.length)],
      impactWeight: Math.floor(Math.random() * 5) + 5,
      source: 'tender_portal',
      estimatedPriceImpact: Math.floor(Math.random() * 20) + 5,
      radiusOfImpactKm: Math.floor(Math.random() * 4) + 2
    });
  }

  return projects;
};

/**
 * Main ingestion pipeline for a zone
 * Fetches from multiple mock sources, deduplicates, and saves to MongoDB
 */
const ingestZoneData = async (zone) => {
  const results = {
    listings: { fetched: 0, saved: 0, skipped: 0 },
    infrastructure: { fetched: 0, saved: 0, skipped: 0 }
  };

  try {
    // ── Fetch listings from both platforms ────────────────────────────────
    const [listings99, listingsMB] = await Promise.all([
      fetch99AcresMock(zone.city, zone.name),
      fetchMagicBricksMock(zone.city, zone.name)
    ]);

    const allListings = [...listings99, ...listingsMB];
    results.listings.fetched = allListings.length;

    // Save listings, skip duplicates by externalId
    for (const listing of allListings) {
      try {
        const existing = await Listing.findOne({ externalId: listing.externalId });
        if (!existing) {
          await Listing.create({
            ...listing,
            zone: zone._id,
            location: {
              type: 'Point',
              coordinates: [
                zone.location.coordinates[0] + (Math.random() - 0.5) * 0.02,
                zone.location.coordinates[1] + (Math.random() - 0.5) * 0.02
              ]
            }
          });
          results.listings.saved++;
        } else {
          // Update last seen
          await Listing.findByIdAndUpdate(existing._id, { lastSeen: new Date() });
          results.listings.skipped++;
        }
      } catch (err) {
        logger.warn(`Failed to save listing ${listing.externalId}: ${err.message}`);
      }
    }

    // ── Update zone listing stats ──────────────────────────────────────────
    const activeCount = await Listing.countDocuments({ zone: zone._id, isActive: true });
    const avgPriceData = await Listing.aggregate([
      { $match: { zone: zone._id, transactionType: 'sale', isActive: true } },
      { $group: { _id: null, avgPrice: { $avg: '$pricePerSqft' } } }
    ]);

    const updateData = { totalActiveListings: activeCount };
    if (avgPriceData.length > 0 && avgPriceData[0].avgPrice) {
      updateData.currentPricePerSqft = Math.round(avgPriceData[0].avgPrice);
    }
    await Zone.findByIdAndUpdate(zone._id, updateData);

    logger.info(`Ingestion complete for ${zone.name}: ${results.listings.saved} new listings saved`);
    return results;

  } catch (error) {
    logger.error(`Ingestion failed for ${zone.name}: ${error.message}`);
    throw error;
  }
};

/**
 * Ingest infrastructure data for a city
 */
const ingestInfrastructureData = async (city) => {
  const projects = await fetchMunicipalProjectsMock(city);
  let saved = 0;

  for (const project of projects) {
    try {
      // Check for duplicate by title + city
      const existing = await Infrastructure.findOne({ title: project.title, city });
      if (!existing) {
        // Attach relevant zones
        const nearbyZones = await Zone.find({ city, isActive: true }).select('_id');
        const randomZones = nearbyZones
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.floor(Math.random() * 3) + 1)
          .map(z => z._id);

        await Infrastructure.create({ ...project, zones: randomZones });
        saved++;
      }
    } catch (err) {
      logger.warn(`Failed to save infra project: ${err.message}`);
    }
  }

  logger.info(`Infra ingestion for ${city}: ${saved}/${projects.length} projects saved`);
  return { fetched: projects.length, saved };
};

/**
 * Full data refresh pipeline
 */
const runFullIngestion = async () => {
  logger.info('Starting full data ingestion pipeline...');
  const zones = await Zone.find({ isActive: true });
  const citySet = new Set(zones.map(z => z.city));

  // Ingest infrastructure per city
  for (const city of citySet) {
    await ingestInfrastructureData(city);
  }

  // Ingest listings per zone
  for (const zone of zones) {
    await ingestZoneData(zone);
  }

  logger.info('Full ingestion pipeline completed');
};

module.exports = {
  ingestZoneData,
  ingestInfrastructureData,
  runFullIngestion,
  fetch99AcresMock,
  fetchMunicipalProjectsMock
};
