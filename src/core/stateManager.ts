import { promises as fs } from 'fs';
import path from 'path';
import { Position, Trade, AccountState, StrategyPerformance } from '../models/types';
import { logger } from '../utils/logger';

interface BotState {
  positions: Position[];
  trades: Trade[];
  accountState: AccountState;
  strategyPerformance: Map<string, StrategyPerformance>;
  dailyStartBalance: number;
  lastUpdateTime: Date;
}

export class StateManager {
  private state: BotState;
  private stateFilePath: string;
  private autoSaveInterval: NodeJS.Timeout | null = null;

  constructor(stateFilePath?: string) {
    this.stateFilePath = stateFilePath || path.join(process.cwd(), 'bot_state.json');
    this.state = this.getInitialState();
  }

  private getInitialState(): BotState {
    return {
      positions: [],
      trades: [],
      accountState: {
        balance: 0,
        equity: 0,
        availableMargin: 0,
        usedMargin: 0,
        openPositionsCount: 0,
        dailyPnL: 0,
        totalPnL: 0
      },
      strategyPerformance: new Map(),
      dailyStartBalance: 0,
      lastUpdateTime: new Date()
    };
  }

  async loadState(): Promise<void> {
    try {
      const data = await fs.readFile(this.stateFilePath, 'utf-8');
      const parsed = JSON.parse(data);
      
      this.state.positions = parsed.positions || [];
      this.state.trades = parsed.trades || [];
      this.state.accountState = parsed.accountState || this.getInitialState().accountState;
      this.state.dailyStartBalance = parsed.dailyStartBalance || 0;
      
      this.state.strategyPerformance = new Map();
      if (parsed.strategyPerformance) {
        for (const [key, value] of Object.entries(parsed.strategyPerformance)) {
          this.state.strategyPerformance.set(key, value as StrategyPerformance);
        }
      }
      
      logger.info('State loaded successfully');
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        logger.info('No existing state file found, starting fresh');
      } else {
        logger.error('Failed to load state:', error);
      }
    }
  }

  async saveState(): Promise<void> {
    try {
      const stateObj = {
        positions: this.state.positions,
        trades: this.state.trades,
        accountState: this.state.accountState,
        strategyPerformance: Object.fromEntries(this.state.strategyPerformance),
        dailyStartBalance: this.state.dailyStartBalance,
        lastUpdateTime: new Date()
      };
      
      await fs.writeFile(this.stateFilePath, JSON.stringify(stateObj, null, 2));
      logger.debug('State saved successfully');
    } catch (error) {
      logger.error('Failed to save state:', error);
    }
  }

  enableAutoSave(intervalMs: number = 60000): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
    }
    
    this.autoSaveInterval = setInterval(() => {
      this.saveState();
    }, intervalMs);
    
    logger.info(`Auto-save enabled with interval ${intervalMs}ms`);
  }

  disableAutoSave(): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
      logger.info('Auto-save disabled');
    }
  }

  addPosition(position: Position): void {
    this.state.positions.push(position);
    this.state.accountState.openPositionsCount = this.state.positions.length;
    logger.info(`Position added: ${position.id} for strategy ${position.strategyName}`);
  }

  removePosition(positionId: string): Position | undefined {
    const index = this.state.positions.findIndex(p => p.id === positionId);
    if (index !== -1) {
      const position = this.state.positions.splice(index, 1)[0];
      this.state.accountState.openPositionsCount = this.state.positions.length;
      logger.info(`Position removed: ${positionId}`);
      return position;
    }
    return undefined;
  }

  getPosition(positionId: string): Position | undefined {
    return this.state.positions.find(p => p.id === positionId);
  }

  getPositionsByStrategy(strategyName: string): Position[] {
    return this.state.positions.filter(p => p.strategyName === strategyName);
  }

  getAllPositions(): Position[] {
    return [...this.state.positions];
  }

  updatePosition(positionId: string, updates: Partial<Position>): void {
    const position = this.state.positions.find(p => p.id === positionId);
    if (position) {
      Object.assign(position, updates);
    }
  }

  addTrade(trade: Trade): void {
    this.state.trades.push(trade);
    this.updateStrategyPerformance(trade);
    this.updateAccountPnL(trade.pnl);
    logger.info(`Trade recorded: ${trade.id} with P&L ${trade.pnl}`);
  }

  getTrades(strategyName?: string, limit?: number): Trade[] {
    let trades = strategyName
      ? this.state.trades.filter(t => t.strategyName === strategyName)
      : [...this.state.trades];
    
    if (limit) {
      trades = trades.slice(-limit);
    }
    
    return trades;
  }

  private updateStrategyPerformance(trade: Trade): void {
    let perf = this.state.strategyPerformance.get(trade.strategyName);
    
    if (!perf) {
      perf = {
        strategyName: trade.strategyName,
        tradesCount: 0,
        winCount: 0,
        lossCount: 0,
        totalPnL: 0,
        averagePnL: 0,
        winRate: 0,
        profitFactor: 0,
        maxDrawdown: 0
      };
      this.state.strategyPerformance.set(trade.strategyName, perf);
    }
    
    perf.tradesCount++;
    perf.totalPnL += trade.pnl;
    
    if (trade.pnl > 0) {
      perf.winCount++;
    } else if (trade.pnl < 0) {
      perf.lossCount++;
    }
    
    perf.averagePnL = perf.totalPnL / perf.tradesCount;
    perf.winRate = perf.tradesCount > 0 ? (perf.winCount / perf.tradesCount) * 100 : 0;
    
    const wins = this.state.trades
      .filter(t => t.strategyName === trade.strategyName && t.pnl > 0)
      .reduce((sum, t) => sum + t.pnl, 0);
    const losses = Math.abs(
      this.state.trades
        .filter(t => t.strategyName === trade.strategyName && t.pnl < 0)
        .reduce((sum, t) => sum + t.pnl, 0)
    );
    
    perf.profitFactor = losses > 0 ? wins / losses : wins > 0 ? Infinity : 0;
    
    let peak = 0;
    let currentDrawdown = 0;
    let maxDrawdown = 0;
    
    const strategyTrades = this.state.trades.filter(t => t.strategyName === trade.strategyName);
    for (const t of strategyTrades) {
      currentDrawdown += t.pnl;
      if (currentDrawdown > peak) {
        peak = currentDrawdown;
      }
      const drawdown = peak - currentDrawdown;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
    
    perf.maxDrawdown = maxDrawdown;
  }

  getStrategyPerformance(strategyName: string): StrategyPerformance | undefined {
    return this.state.strategyPerformance.get(strategyName);
  }

  getAllStrategyPerformances(): StrategyPerformance[] {
    return Array.from(this.state.strategyPerformance.values());
  }

  updateAccountState(updates: Partial<AccountState>): void {
    Object.assign(this.state.accountState, updates);
  }

  getAccountState(): AccountState {
    return { ...this.state.accountState };
  }

  private updateAccountPnL(pnl: number): void {
    this.state.accountState.totalPnL += pnl;
    this.state.accountState.dailyPnL += pnl;
  }

  setDailyStartBalance(balance: number): void {
    this.state.dailyStartBalance = balance;
    this.state.accountState.dailyPnL = 0;
    logger.info(`Daily start balance set to ${balance}`);
  }

  getDailyStartBalance(): number {
    return this.state.dailyStartBalance;
  }

  getDailyPnL(): number {
    return this.state.accountState.dailyPnL;
  }

  calculateDrawdown(): number {
    const balance = this.state.accountState.balance;
    const peak = this.state.dailyStartBalance;
    
    if (peak === 0) return 0;
    
    return ((peak - balance) / peak) * 100;
  }

  resetDailyStats(): void {
    this.state.accountState.dailyPnL = 0;
    this.state.dailyStartBalance = this.state.accountState.balance;
    logger.info('Daily stats reset');
  }
}
