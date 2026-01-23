import { promises as fs } from 'fs';
import path from 'path';
import { DerivClient } from './derivClient';
import { StateManager } from './stateManager';
import { RiskManager } from './riskManager';
import { StrategyEngine } from '../strategies/strategyEngine';
import { XMLParser } from '../utils/xmlParser';
import { BotConfig, StrategyConfig } from '../models/types';
import { logger } from '../utils/logger';

export class TradingBot {
  private derivClient: DerivClient;
  private stateManager: StateManager;
  private riskManager: RiskManager;
  private strategyEngine: StrategyEngine;
  private botConfig!: BotConfig;
  private isRunning: boolean = false;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private dailyResetInterval: NodeJS.Timeout | null = null;

  constructor(
    private appId: string,
    private apiToken: string,
    private configPath: string = './config'
  ) {
    this.stateManager = new StateManager();
    this.derivClient = new DerivClient(this.appId, this.apiToken);
    this.riskManager = new RiskManager(this.botConfig, this.stateManager);
    this.strategyEngine = new StrategyEngine(
      this.derivClient,
      this.stateManager,
      this.riskManager
    );
  }

  async initialize(): Promise<void> {
    try {
      logger.info('Initializing trading bot...');

      await this.loadBotConfig();
      await this.stateManager.loadState();
      
      this.riskManager = new RiskManager(this.botConfig, this.stateManager);
      this.strategyEngine = new StrategyEngine(
        this.derivClient,
        this.stateManager,
        this.riskManager
      );

      await this.loadStrategies();

      await this.derivClient.connect();

      const balance = await this.derivClient.getBalance();
      this.stateManager.updateAccountState({ balance, equity: balance });
      
      if (this.stateManager.getDailyStartBalance() === 0) {
        this.stateManager.setDailyStartBalance(balance);
      }

      this.setupEventListeners();
      this.stateManager.enableAutoSave(60000);

      logger.info('Trading bot initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize trading bot:', error);
      throw error;
    }
  }

  private async loadBotConfig(): Promise<void> {
    const configFile = path.join(this.configPath, 'bot_settings.xml');
    
    try {
      this.botConfig = await XMLParser.parseBotConfig(configFile);
      logger.info('Bot configuration loaded successfully');
    } catch (error) {
      logger.warn('Failed to load bot config, using defaults:', error);
      this.botConfig = {
        maxDrawdownPercent: 10,
        dailyLossLimit: 5,
        maxExposurePercent: 30,
        reconnectAttempts: 10,
        reconnectDelayMs: 5000,
        tickIntervalMs: 1000
      };
    }
  }

  private async loadStrategies(): Promise<void> {
    const strategiesDir = path.join(this.configPath, 'strategies');
    
    try {
      const files = await fs.readdir(strategiesDir);
      const xmlFiles = files.filter(f => f.endsWith('.xml'));

      logger.info(`Found ${xmlFiles.length} strategy files`);

      for (const file of xmlFiles) {
        try {
          const filePath = path.join(strategiesDir, file);
          const strategy = await XMLParser.parseStrategyFile(filePath);
          
          if (strategy.enabled) {
            this.strategyEngine.addStrategy(strategy);
            logger.info(`Loaded strategy: ${strategy.name}`);
          } else {
            logger.info(`Strategy ${strategy.name} is disabled, skipping`);
          }
        } catch (error) {
          logger.error(`Failed to load strategy file ${file}:`, error);
        }
      }
    } catch (error) {
      logger.error('Failed to read strategies directory:', error);
    }
  }

  private setupEventListeners(): void {
    this.derivClient.on('connected', () => {
      logger.info('Deriv client connected');
    });

    this.derivClient.on('disconnected', () => {
      logger.warn('Deriv client disconnected');
      this.strategyEngine.stop();
    });

    this.derivClient.on('error', (error) => {
      logger.error('Deriv client error:', error);
    });

    this.derivClient.on('max_reconnect_reached', async () => {
      logger.error('Max reconnection attempts reached, shutting down bot');
      await this.shutdown();
    });

    this.strategyEngine.on('position_opened', (position) => {
      logger.info(`Position opened: ${position.id} for ${position.strategyName}`);
    });

    this.strategyEngine.on('position_closed', ({ position, trade, reason }) => {
      logger.info(`Position closed: ${position.id} with P&L ${trade.pnl}. Reason: ${reason}`);
    });

    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, shutting down...');
      await this.shutdown();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, shutting down...');
      await this.shutdown();
      process.exit(0);
    });

    process.on('uncaughtException', async (error) => {
      logger.error('Uncaught exception:', error);
      await this.shutdown();
      process.exit(1);
    });

    process.on('unhandledRejection', async (reason, promise) => {
      logger.error('Unhandled rejection at:', promise, 'reason:', reason);
    });
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Trading bot is already running');
      return;
    }

    try {
      logger.info('Starting trading bot...');

      const tradeCheck = this.riskManager.canTrade();
      if (!tradeCheck.allowed) {
        logger.warn('Trading is not allowed:', tradeCheck.reasons);
        this.riskManager.pauseTrading(tradeCheck.reasons.join(', '));
      }

      await this.strategyEngine.start();

      this.isRunning = true;

      this.startHealthCheck();
      this.startDailyReset();

      logger.info('Trading bot started successfully');
      this.printStatus();
    } catch (error) {
      logger.error('Failed to start trading bot:', error);
      throw error;
    }
  }

  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(async () => {
      try {
        const isConnected = this.derivClient.isConnected();
        const isStrategyEngineActive = this.strategyEngine.isActive();

        if (!isConnected) {
          logger.warn('Health check: Deriv client is not connected');
        }

        if (!isStrategyEngineActive) {
          logger.warn('Health check: Strategy engine is not active');
        }

        const balance = await this.derivClient.getBalance();
        this.stateManager.updateAccountState({ balance, equity: balance });

        const tradeCheck = this.riskManager.canTrade();
        if (!tradeCheck.allowed && !this.riskManager.isPaused()) {
          this.riskManager.pauseTrading(tradeCheck.reasons.join(', '));
        } else if (tradeCheck.allowed && this.riskManager.isPaused()) {
          this.riskManager.resumeTrading();
        }

        logger.debug('Health check passed');
      } catch (error) {
        logger.error('Health check failed:', error);
      }
    }, 30000);
  }

  private startDailyReset(): void {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();

    setTimeout(() => {
      this.performDailyReset();
      
      this.dailyResetInterval = setInterval(() => {
        this.performDailyReset();
      }, 24 * 60 * 60 * 1000);
    }, msUntilMidnight);
  }

  private async performDailyReset(): Promise<void> {
    try {
      logger.info('Performing daily reset...');

      const balance = await this.derivClient.getBalance();
      this.stateManager.setDailyStartBalance(balance);
      this.stateManager.resetDailyStats();

      if (this.riskManager.isPaused()) {
        this.riskManager.resumeTrading();
      }

      this.printDailyPerformance();

      logger.info('Daily reset completed');
    } catch (error) {
      logger.error('Failed to perform daily reset:', error);
    }
  }

  private printStatus(): void {
    const accountState = this.stateManager.getAccountState();
    const activeStrategies = this.strategyEngine.getActiveStrategies();
    const openPositions = this.stateManager.getAllPositions();

    logger.info('=== Bot Status ===');
    logger.info(`Balance: ${accountState.balance}`);
    logger.info(`Daily P&L: ${accountState.dailyPnL.toFixed(2)}`);
    logger.info(`Total P&L: ${accountState.totalPnL.toFixed(2)}`);
    logger.info(`Open Positions: ${openPositions.length}`);
    logger.info(`Active Strategies: ${activeStrategies.join(', ')}`);
    logger.info(`Trading Status: ${this.riskManager.isPaused() ? 'PAUSED' : 'ACTIVE'}`);
    logger.info('==================');
  }

  private printDailyPerformance(): void {
    const performances = this.stateManager.getAllStrategyPerformances();

    logger.info('=== Daily Performance Summary ===');
    
    for (const perf of performances) {
      logger.info(`Strategy: ${perf.strategyName}`);
      logger.info(`  Trades: ${perf.tradesCount} (${perf.winCount}W / ${perf.lossCount}L)`);
      logger.info(`  Win Rate: ${perf.winRate.toFixed(2)}%`);
      logger.info(`  Total P&L: ${perf.totalPnL.toFixed(2)}`);
      logger.info(`  Average P&L: ${perf.averagePnL.toFixed(2)}`);
      logger.info(`  Profit Factor: ${perf.profitFactor.toFixed(2)}`);
      logger.info(`  Max Drawdown: ${perf.maxDrawdown.toFixed(2)}`);
    }
    
    logger.info('=================================');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      logger.warn('Trading bot is not running');
      return;
    }

    logger.info('Stopping trading bot...');

    this.strategyEngine.stop();
    this.isRunning = false;

    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }

    if (this.dailyResetInterval) {
      clearInterval(this.dailyResetInterval);
      this.dailyResetInterval = null;
    }

    logger.info('Trading bot stopped');
  }

  async shutdown(): Promise<void> {
    try {
      logger.info('Shutting down trading bot...');

      await this.stop();

      this.stateManager.disableAutoSave();
      await this.stateManager.saveState();

      await this.derivClient.disconnect();

      this.printDailyPerformance();

      logger.info('Trading bot shut down successfully');
    } catch (error) {
      logger.error('Error during shutdown:', error);
    }
  }

  getStatus(): any {
    return {
      isRunning: this.isRunning,
      isPaused: this.riskManager.isPaused(),
      pauseReasons: this.riskManager.getPauseReasons(),
      accountState: this.stateManager.getAccountState(),
      openPositions: this.stateManager.getAllPositions().length,
      activeStrategies: this.strategyEngine.getActiveStrategies(),
      performances: this.stateManager.getAllStrategyPerformances()
    };
  }
}
