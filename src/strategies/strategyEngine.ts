import { EventEmitter } from 'events';
import { StrategyConfig, MarketData, Candle, EntrySignal, Position } from '../models/types';
import { DerivClient } from '../core/derivClient';
import { StateManager } from '../core/stateManager';
import { RiskManager } from '../core/riskManager';
import { TechnicalIndicators } from '../utils/indicators';
import { logger, signalLogger, tradeLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class StrategyEngine extends EventEmitter {
  private strategies: Map<string, StrategyConfig> = new Map();
  private marketDataCache: Map<string, MarketData[]> = new Map();
  private candleCache: Map<string, Candle[]> = new Map();
  private isRunning: boolean = false;

  constructor(
    private derivClient: DerivClient,
    private stateManager: StateManager,
    private riskManager: RiskManager
  ) {
    super();
  }

  addStrategy(strategy: StrategyConfig): void {
    if (!strategy.enabled) {
      logger.info(`Strategy ${strategy.name} is disabled, skipping`);
      return;
    }

    this.strategies.set(strategy.name, strategy);
    logger.info(`Strategy added: ${strategy.name}`);
  }

  removeStrategy(strategyName: string): void {
    this.strategies.delete(strategyName);
    logger.info(`Strategy removed: ${strategyName}`);
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Strategy engine is already running');
      return;
    }

    this.isRunning = true;
    logger.info('Starting strategy engine...');

    const uniqueSymbols = new Set<string>();
    for (const strategy of this.strategies.values()) {
      for (const symbol of strategy.symbols) {
        uniqueSymbols.add(symbol);
      }
    }

    for (const symbol of uniqueSymbols) {
      await this.initializeSymbol(symbol);
    }

    this.derivClient.on('tick', (tick: MarketData) => {
      this.handleTick(tick);
    });

    logger.info('Strategy engine started');
  }

  private async initializeSymbol(symbol: string): Promise<void> {
    try {
      const candles = await this.derivClient.getCandles(symbol, 60, 100);
      this.candleCache.set(symbol, candles);
      
      await this.derivClient.subscribeTicks(symbol, (tick) => {
        this.updateMarketData(tick);
      });

      logger.info(`Initialized symbol: ${symbol}`);
    } catch (error) {
      logger.error(`Failed to initialize symbol ${symbol}:`, error);
    }
  }

  private updateMarketData(tick: MarketData): void {
    const cache = this.marketDataCache.get(tick.symbol) || [];
    cache.push(tick);
    
    if (cache.length > 1000) {
      cache.shift();
    }
    
    this.marketDataCache.set(tick.symbol, cache);

    const candles = this.candleCache.get(tick.symbol) || [];
    if (candles.length > 0) {
      const lastCandle = candles[candles.length - 1];
      const tickTime = tick.timestamp.getTime();
      const lastCandleTime = lastCandle.timestamp.getTime();
      
      if (tickTime - lastCandleTime >= 60000) {
        const newCandle: Candle = {
          timestamp: tick.timestamp,
          open: tick.last,
          high: tick.last,
          low: tick.last,
          close: tick.last,
          volume: 0
        };
        candles.push(newCandle);
        
        if (candles.length > 100) {
          candles.shift();
        }
      } else {
        lastCandle.high = Math.max(lastCandle.high, tick.last);
        lastCandle.low = Math.min(lastCandle.low, tick.last);
        lastCandle.close = tick.last;
      }
    }
  }

  private async handleTick(tick: MarketData): Promise<void> {
    if (!this.isRunning) return;

    await this.updateOpenPositions(tick);

    for (const strategy of this.strategies.values()) {
      if (!strategy.symbols.includes(tick.symbol)) continue;

      try {
        await this.evaluateStrategy(strategy, tick);
      } catch (error) {
        logger.error(`Error evaluating strategy ${strategy.name}:`, error);
      }
    }
  }

  private async updateOpenPositions(tick: MarketData): Promise<void> {
    const positions = this.stateManager.getAllPositions();
    
    for (const position of positions) {
      if (position.symbol !== tick.symbol) continue;

      position.currentPrice = tick.last;
      position.unrealizedPnL = (tick.last - position.entryPrice) * position.quantity;

      this.stateManager.updatePosition(position.id, {
        currentPrice: position.currentPrice,
        unrealizedPnL: position.unrealizedPnL
      });

      const strategy = this.strategies.get(position.strategyName);
      if (strategy) {
        const closeCheck = this.riskManager.shouldClosePosition(
          position,
          tick.last,
          strategy.exitRules
        );

        if (closeCheck.shouldClose) {
          await this.closePosition(position, tick.last, closeCheck.reason);
        }
      }
    }
  }

  private async evaluateStrategy(strategy: StrategyConfig, tick: MarketData): Promise<void> {
    const canOpenCheck = this.riskManager.canOpenPosition(strategy);
    
    if (!canOpenCheck.allowed) {
      return;
    }

    const candles = this.candleCache.get(tick.symbol);
    if (!candles || candles.length < 50) {
      return;
    }

    const signal = this.evaluateEntrySignals(strategy.entrySignals, candles, tick);

    if (signal.shouldEnter) {
      signalLogger.info(`Entry signal detected for ${strategy.name} on ${tick.symbol}`, {
        signal: signal.type,
        price: tick.last
      });

      await this.openPosition(strategy, tick, signal.type as 'CALL' | 'PUT');
    }
  }

  private evaluateEntrySignals(
    signals: EntrySignal[],
    candles: Candle[],
    tick: MarketData
  ): { shouldEnter: boolean; type: string } {
    if (signals.length === 0) {
      return { shouldEnter: false, type: '' };
    }

    for (const signal of signals) {
      const result = this.evaluateSignal(signal, candles, tick);
      
      if (result.shouldEnter) {
        return result;
      }
    }

    return { shouldEnter: false, type: '' };
  }

  private evaluateSignal(
    signal: EntrySignal,
    candles: Candle[],
    tick: MarketData
  ): { shouldEnter: boolean; type: string } {
    if (signal.subConditions && signal.subConditions.length > 0) {
      const results = signal.subConditions.map(sub => this.evaluateSignal(sub, candles, tick));
      
      if (signal.logic === 'AND') {
        const allTrue = results.every(r => r.shouldEnter);
        return { shouldEnter: allTrue, type: results[0]?.type || 'CALL' };
      } else {
        const anyTrue = results.some(r => r.shouldEnter);
        const trueResult = results.find(r => r.shouldEnter);
        return { shouldEnter: anyTrue, type: trueResult?.type || 'CALL' };
      }
    }

    if (signal.type === 'price') {
      return this.evaluatePriceSignal(signal, tick);
    } else if (signal.type === 'indicator') {
      return this.evaluateIndicatorSignal(signal, candles, tick);
    }

    return { shouldEnter: false, type: '' };
  }

  private evaluatePriceSignal(
    signal: EntrySignal,
    tick: MarketData
  ): { shouldEnter: boolean; type: string } {
    const currentPrice = tick.last;
    const targetValue = signal.value || 0;

    let condition = false;

    switch (signal.operator) {
      case 'gt':
        condition = currentPrice > targetValue;
        break;
      case 'lt':
        condition = currentPrice < targetValue;
        break;
      case 'gte':
        condition = currentPrice >= targetValue;
        break;
      case 'lte':
        condition = currentPrice <= targetValue;
        break;
      case 'eq':
        condition = Math.abs(currentPrice - targetValue) < 0.0001;
        break;
    }

    const type = signal.condition === 'buy' || signal.operator === 'gt' ? 'CALL' : 'PUT';

    return { shouldEnter: condition, type };
  }

  private evaluateIndicatorSignal(
    signal: EntrySignal,
    candles: Candle[],
    tick: MarketData
  ): { shouldEnter: boolean; type: string } {
    if (!signal.indicator) {
      return { shouldEnter: false, type: '' };
    }

    const closePrices = candles.map(c => c.close);
    const currentIndex = closePrices.length - 1;

    let indicatorValues: number[] = [];
    let compareValues: number[] = [];

    switch (signal.indicator.name) {
      case 'SMA':
        indicatorValues = TechnicalIndicators.SMA(closePrices, signal.indicator.period || 20);
        compareValues = closePrices;
        break;
      case 'EMA':
        indicatorValues = TechnicalIndicators.EMA(closePrices, signal.indicator.period || 20);
        compareValues = closePrices;
        break;
      case 'RSI':
        indicatorValues = TechnicalIndicators.RSI(closePrices, signal.indicator.period || 14);
        compareValues = Array(closePrices.length).fill(signal.value || 50);
        break;
      case 'MACD':
        const macd = TechnicalIndicators.MACD(closePrices);
        indicatorValues = macd.histogram;
        compareValues = Array(closePrices.length).fill(0);
        break;
      case 'BB':
        const bb = TechnicalIndicators.BollingerBands(closePrices, signal.indicator.period || 20);
        indicatorValues = bb.lower;
        compareValues = closePrices;
        break;
      default:
        return { shouldEnter: false, type: '' };
    }

    let condition = false;
    let type = 'CALL';

    switch (signal.operator) {
      case 'cross_above':
        condition = TechnicalIndicators.crossAbove(compareValues, indicatorValues, currentIndex);
        type = 'CALL';
        break;
      case 'cross_below':
        condition = TechnicalIndicators.crossBelow(compareValues, indicatorValues, currentIndex);
        type = 'PUT';
        break;
      case 'gt':
        condition = compareValues[currentIndex] > indicatorValues[currentIndex];
        type = 'CALL';
        break;
      case 'lt':
        condition = compareValues[currentIndex] < indicatorValues[currentIndex];
        type = 'PUT';
        break;
    }

    return { shouldEnter: condition, type };
  }

  private async openPosition(
    strategy: StrategyConfig,
    tick: MarketData,
    contractType: 'CALL' | 'PUT'
  ): Promise<void> {
    try {
      const positionSize = this.riskManager.calculatePositionSize(strategy, tick.last);

      if (positionSize <= 0) {
        logger.warn(`Position size is zero or negative for ${strategy.name}, skipping trade`);
        return;
      }

      const contract = await this.derivClient.buyContract(
        tick.symbol,
        contractType,
        positionSize,
        5
      );

      const stopLoss = strategy.exitRules.find(r => r.type === 'stop_loss')
        ? this.riskManager.calculateStopLoss(tick.last, strategy.exitRules.find(r => r.type === 'stop_loss'))
        : undefined;

      const takeProfit = strategy.exitRules.find(r => r.type === 'take_profit')
        ? this.riskManager.calculateTakeProfit(tick.last, strategy.exitRules.find(r => r.type === 'take_profit'))
        : undefined;

      const position: Position = {
        id: contract.contract_id || uuidv4(),
        strategyName: strategy.name,
        symbol: tick.symbol,
        contractType,
        entryPrice: contract.buy_price || tick.last,
        currentPrice: tick.last,
        quantity: positionSize,
        entryTime: new Date(),
        stopLoss,
        takeProfit,
        unrealizedPnL: 0
      };

      this.stateManager.addPosition(position);

      tradeLogger.info(`Position opened: ${position.id}`, {
        strategy: strategy.name,
        symbol: tick.symbol,
        type: contractType,
        price: position.entryPrice,
        size: positionSize
      });

      this.emit('position_opened', position);
    } catch (error) {
      logger.error(`Failed to open position for ${strategy.name}:`, error);
    }
  }

  private async closePosition(position: Position, currentPrice: number, reason?: string): Promise<void> {
    try {
      const removedPosition = this.stateManager.removePosition(position.id);
      
      if (!removedPosition) {
        logger.warn(`Position ${position.id} not found in state`);
        return;
      }

      try {
        await this.derivClient.sellContract(position.id, currentPrice);
      } catch (error) {
        logger.error(`Failed to sell contract ${position.id}:`, error);
      }

      const pnl = (currentPrice - position.entryPrice) * position.quantity;

      const trade = {
        id: uuidv4(),
        strategyName: position.strategyName,
        symbol: position.symbol,
        contractType: position.contractType,
        entryPrice: position.entryPrice,
        exitPrice: currentPrice,
        quantity: position.quantity,
        entryTime: position.entryTime,
        exitTime: new Date(),
        pnl
      };

      this.stateManager.addTrade(trade);

      tradeLogger.info(`Position closed: ${position.id}`, {
        strategy: position.strategyName,
        symbol: position.symbol,
        entryPrice: position.entryPrice,
        exitPrice: currentPrice,
        pnl,
        reason
      });

      this.emit('position_closed', { position, trade, reason });
    } catch (error) {
      logger.error(`Failed to close position ${position.id}:`, error);
    }
  }

  stop(): void {
    this.isRunning = false;
    logger.info('Strategy engine stopped');
  }

  isActive(): boolean {
    return this.isRunning;
  }

  getActiveStrategies(): string[] {
    return Array.from(this.strategies.keys());
  }
}
