/**
 * Scheduled Jobs
 * Runs nightly data ingestion, score recalculation, and prediction refresh
 * Import this in server.js to activate
 */

const cron = require('node-cron');
const logger = require('../utils/logger');
const { runFullIngestion } = require('../services/dataIngestion');
const { recalculateAllZones } = require('../services/growthScoreEngine');
const { generateAllPredictions } = require('../services/predictionEngine');

/**
 * Nightly at 2:00 AM IST — full data refresh pipeline
 * Schedule: '0 20 * * *' in UTC = 1:30 AM IST
 */
const startScheduler = () => {
  // Nightly ingestion — 2AM UTC
  cron.schedule('0 2 * * *', async () => {
    logger.info('⏰ Cron: Starting nightly data ingestion...');
    try {
      await runFullIngestion();
      logger.info('✅ Cron: Data ingestion complete');
    } catch (err) {
      logger.error(`Cron ingestion failed: ${err.message}`);
    }
  });

  // Nightly score recalculation — 3AM UTC
  cron.schedule('0 3 * * *', async () => {
    logger.info('⏰ Cron: Recalculating growth scores...');
    try {
      const results = await recalculateAllZones();
      logger.info(`✅ Cron: Recalculated ${results.length} zone scores`);
    } catch (err) {
      logger.error(`Cron score recalc failed: ${err.message}`);
    }
  });

  // Weekly prediction refresh — Sunday 4AM UTC
  cron.schedule('0 4 * * 0', async () => {
    logger.info('⏰ Cron: Regenerating ML predictions...');
    try {
      const results = await generateAllPredictions();
      const ok = results.filter(r => r.success).length;
      logger.info(`✅ Cron: Predictions regenerated for ${ok} zones`);
    } catch (err) {
      logger.error(`Cron predictions failed: ${err.message}`);
    }
  });

  logger.info('🗓️  Scheduler started: nightly ingestion @ 2AM, scores @ 3AM, predictions @ Sunday 4AM (UTC)');
};

module.exports = { startScheduler };
