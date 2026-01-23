import dotenv from 'dotenv';
import path from 'path';
import { TradingBot } from './core/tradingBot';
import { logger } from './utils/logger';

dotenv.config();

async function main() {
  const appId = process.env.DERIV_APP_ID;
  const apiToken = process.env.DERIV_API_TOKEN;
  const configPath = process.env.CONFIG_PATH || path.join(process.cwd(), 'config');

  if (!appId) {
    logger.error('DERIV_APP_ID is not set in environment variables');
    process.exit(1);
  }

  if (!apiToken) {
    logger.error('DERIV_API_TOKEN is not set in environment variables');
    process.exit(1);
  }

  logger.info('=== Deriv Automated Trading Bot ===');
  logger.info(`App ID: ${appId}`);
  logger.info(`Config Path: ${configPath}`);
  logger.info('===================================');

  const bot = new TradingBot(appId, apiToken, configPath);

  try {
    await bot.initialize();
    await bot.start();

    logger.info('Bot is running. Press Ctrl+C to stop.');
  } catch (error) {
    logger.error('Failed to start bot:', error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error('Unhandled error in main:', error);
  process.exit(1);
});
