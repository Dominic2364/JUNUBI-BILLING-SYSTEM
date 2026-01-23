export interface Position {
  id: string;
  strategyName: string;
  symbol: string;
  contractType: 'CALL' | 'PUT' | 'BUY' | 'SELL';
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  entryTime: Date;
  stopLoss?: number;
  takeProfit?: number;
  unrealizedPnL: number;
}

export interface Trade {
  id: string;
  strategyName: string;
  symbol: string;
  contractType: 'CALL' | 'PUT' | 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  entryTime: Date;
  exitTime: Date;
  pnl: number;
  commission?: number;
}

export interface StrategyConfig {
  name: string;
  description: string;
  enabled: boolean;
  symbols: string[];
  entrySignals: EntrySignal[];
  exitRules: ExitRule[];
  positionSizing: PositionSizing;
  tradingHours?: TradingHours;
  maxOpenPositions: number;
}

export interface EntrySignal {
  type: 'price' | 'indicator' | 'custom';
  condition: string;
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'cross_above' | 'cross_below';
  value?: number;
  indicator?: IndicatorConfig;
  logic?: 'AND' | 'OR';
  subConditions?: EntrySignal[];
}

export interface ExitRule {
  type: 'stop_loss' | 'take_profit' | 'time' | 'signal';
  value?: number;
  percentage?: number;
  timeMinutes?: number;
  signal?: EntrySignal;
}

export interface PositionSizing {
  method: 'fixed' | 'percentage' | 'kelly';
  value: number;
  maxRiskPerTrade?: number;
}

export interface TradingHours {
  daysOfWeek: number[];
  startHour: number;
  endHour: number;
  timezone?: string;
}

export interface IndicatorConfig {
  name: 'SMA' | 'EMA' | 'RSI' | 'MACD' | 'BB' | 'ATR';
  period?: number;
  field?: 'close' | 'open' | 'high' | 'low';
  parameters?: Record<string, number>;
}

export interface BotConfig {
  maxDrawdownPercent: number;
  dailyLossLimit: number;
  maxExposurePercent: number;
  reconnectAttempts: number;
  reconnectDelayMs: number;
  tickIntervalMs: number;
}

export interface AccountState {
  balance: number;
  equity: number;
  availableMargin: number;
  usedMargin: number;
  openPositionsCount: number;
  dailyPnL: number;
  totalPnL: number;
}

export interface MarketData {
  symbol: string;
  timestamp: Date;
  bid: number;
  ask: number;
  last: number;
  volume?: number;
}

export interface Candle {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StrategyPerformance {
  strategyName: string;
  tradesCount: number;
  winCount: number;
  lossCount: number;
  totalPnL: number;
  averagePnL: number;
  winRate: number;
  profitFactor: number;
  sharpeRatio?: number;
  maxDrawdown: number;
}
