import { BotConfig, Position, StrategyConfig } from '../models/types';
import { StateManager } from './stateManager';
import { logger } from '../utils/logger';

export class RiskManager {
  private tradingEnabled: boolean = true;
  private pauseReasons: string[] = [];

  constructor(
    private config: BotConfig,
    private stateManager: StateManager
  ) {}

  canTrade(): { allowed: boolean; reasons: string[] } {
    const reasons: string[] = [];

    if (!this.tradingEnabled) {
      reasons.push('Trading is manually disabled');
    }

    const drawdown = this.stateManager.calculateDrawdown();
    if (drawdown >= this.config.maxDrawdownPercent) {
      reasons.push(`Max drawdown exceeded: ${drawdown.toFixed(2)}% >= ${this.config.maxDrawdownPercent}%`);
    }

    const dailyPnL = this.stateManager.getDailyPnL();
    const dailyStartBalance = this.stateManager.getDailyStartBalance();
    const dailyLoss = dailyStartBalance > 0 ? (Math.abs(dailyPnL) / dailyStartBalance) * 100 : 0;
    
    if (dailyPnL < 0 && dailyLoss >= this.config.dailyLossLimit) {
      reasons.push(`Daily loss limit exceeded: ${dailyLoss.toFixed(2)}% >= ${this.config.dailyLossLimit}%`);
    }

    return {
      allowed: reasons.length === 0,
      reasons
    };
  }

  canOpenPosition(strategy: StrategyConfig): { allowed: boolean; reasons: string[] } {
    const reasons: string[] = [];

    const tradeCheck = this.canTrade();
    if (!tradeCheck.allowed) {
      return tradeCheck;
    }

    const openPositions = this.stateManager.getPositionsByStrategy(strategy.name);
    if (openPositions.length >= strategy.maxOpenPositions) {
      reasons.push(`Max open positions reached for strategy ${strategy.name}: ${openPositions.length}/${strategy.maxOpenPositions}`);
    }

    const accountState = this.stateManager.getAccountState();
    const totalExposure = this.calculateTotalExposure();
    const exposurePercent = accountState.balance > 0 ? (totalExposure / accountState.balance) * 100 : 0;
    
    if (exposurePercent >= this.config.maxExposurePercent) {
      reasons.push(`Max exposure exceeded: ${exposurePercent.toFixed(2)}% >= ${this.config.maxExposurePercent}%`);
    }

    if (strategy.tradingHours && !this.isWithinTradingHours(strategy.tradingHours)) {
      reasons.push(`Outside trading hours for strategy ${strategy.name}`);
    }

    return {
      allowed: reasons.length === 0,
      reasons
    };
  }

  calculatePositionSize(strategy: StrategyConfig, currentPrice: number): number {
    const accountState = this.stateManager.getAccountState();
    const balance = accountState.balance;

    if (balance <= 0) {
      logger.warn('Cannot calculate position size: balance is zero or negative');
      return 0;
    }

    let positionSize = 0;

    switch (strategy.positionSizing.method) {
      case 'fixed':
        positionSize = strategy.positionSizing.value;
        break;

      case 'percentage':
        positionSize = (balance * strategy.positionSizing.value) / 100;
        break;

      case 'kelly':
        const performance = this.stateManager.getStrategyPerformance(strategy.name);
        if (performance && performance.tradesCount > 10) {
          const winRate = performance.winRate / 100;
          const avgWin = performance.winCount > 0 
            ? this.stateManager.getTrades(strategy.name)
                .filter(t => t.pnl > 0)
                .reduce((sum, t) => sum + t.pnl, 0) / performance.winCount
            : 0;
          const avgLoss = performance.lossCount > 0
            ? Math.abs(
                this.stateManager.getTrades(strategy.name)
                  .filter(t => t.pnl < 0)
                  .reduce((sum, t) => sum + t.pnl, 0) / performance.lossCount
              )
            : 0;

          if (avgLoss > 0) {
            const kellyPercent = (winRate - ((1 - winRate) / (avgWin / avgLoss))) * 100;
            const conservativeKelly = Math.max(0, Math.min(kellyPercent * 0.25, 5));
            positionSize = (balance * conservativeKelly) / 100;
          } else {
            positionSize = (balance * 1) / 100;
          }
        } else {
          positionSize = (balance * 1) / 100;
        }
        break;

      default:
        positionSize = (balance * 1) / 100;
    }

    if (strategy.positionSizing.maxRiskPerTrade) {
      const maxRisk = (balance * strategy.positionSizing.maxRiskPerTrade) / 100;
      positionSize = Math.min(positionSize, maxRisk);
    }

    const minSize = balance * 0.001;
    const maxSize = balance * 0.1;
    positionSize = Math.max(minSize, Math.min(positionSize, maxSize));

    return Math.round(positionSize * 100) / 100;
  }

  calculateStopLoss(entryPrice: number, exitRule: any): number | undefined {
    if (exitRule.type !== 'stop_loss') return undefined;

    if (exitRule.percentage) {
      return entryPrice * (1 - exitRule.percentage / 100);
    }

    if (exitRule.value) {
      return exitRule.value;
    }

    return undefined;
  }

  calculateTakeProfit(entryPrice: number, exitRule: any): number | undefined {
    if (exitRule.type !== 'take_profit') return undefined;

    if (exitRule.percentage) {
      return entryPrice * (1 + exitRule.percentage / 100);
    }

    if (exitRule.value) {
      return exitRule.value;
    }

    return undefined;
  }

  shouldClosePosition(position: Position, currentPrice: number, exitRules: any[]): { shouldClose: boolean; reason?: string } {
    if (position.stopLoss && currentPrice <= position.stopLoss) {
      return { shouldClose: true, reason: 'Stop loss hit' };
    }

    if (position.takeProfit && currentPrice >= position.takeProfit) {
      return { shouldClose: true, reason: 'Take profit hit' };
    }

    for (const rule of exitRules) {
      if (rule.type === 'time' && rule.timeMinutes) {
        const elapsedMinutes = (Date.now() - new Date(position.entryTime).getTime()) / 60000;
        if (elapsedMinutes >= rule.timeMinutes) {
          return { shouldClose: true, reason: `Time limit reached: ${rule.timeMinutes} minutes` };
        }
      }
    }

    return { shouldClose: false };
  }

  private calculateTotalExposure(): number {
    const positions = this.stateManager.getAllPositions();
    return positions.reduce((total, pos) => total + (pos.quantity * pos.currentPrice), 0);
  }

  private isWithinTradingHours(tradingHours: any): boolean {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const hour = now.getHours();

    if (!tradingHours.daysOfWeek.includes(dayOfWeek)) {
      return false;
    }

    if (hour < tradingHours.startHour || hour >= tradingHours.endHour) {
      return false;
    }

    return true;
  }

  pauseTrading(reason: string): void {
    this.tradingEnabled = false;
    this.pauseReasons.push(reason);
    logger.warn(`Trading paused: ${reason}`);
  }

  resumeTrading(): void {
    this.tradingEnabled = true;
    this.pauseReasons = [];
    logger.info('Trading resumed');
  }

  isPaused(): boolean {
    return !this.tradingEnabled;
  }

  getPauseReasons(): string[] {
    return [...this.pauseReasons];
  }
}
