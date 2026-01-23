import DerivAPI from '@deriv/deriv-api';
import { logger, apiLogger } from '../utils/logger';
import { MarketData, Candle } from '../models/types';
import { EventEmitter } from 'events';

export class DerivClient extends EventEmitter {
  private api: DerivAPI;
  private connection: any;
  private authorized: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number;
  private reconnectDelayMs: number;
  private isReconnecting: boolean = false;
  private subscriptions: Map<string, any> = new Map();

  constructor(
    private appId: string,
    private apiToken: string,
    maxReconnectAttempts: number = 10,
    reconnectDelayMs: number = 5000
  ) {
    super();
    this.maxReconnectAttempts = maxReconnectAttempts;
    this.reconnectDelayMs = reconnectDelayMs;
    this.api = new DerivAPI({ app_id: appId });
  }

  async connect(): Promise<void> {
    try {
      logger.info('Connecting to Deriv API...');
      this.connection = await this.api.basic;
      
      this.connection.addEventListener('open', () => {
        logger.info('WebSocket connection established');
        this.reconnectAttempts = 0;
        this.isReconnecting = false;
        this.emit('connected');
      });

      this.connection.addEventListener('close', () => {
        logger.warn('WebSocket connection closed');
        this.authorized = false;
        this.emit('disconnected');
        this.handleReconnect();
      });

      this.connection.addEventListener('error', (error: any) => {
        logger.error('WebSocket error:', error);
        this.emit('error', error);
      });

      await this.authorize();
      
    } catch (error) {
      logger.error('Failed to connect to Deriv API:', error);
      throw error;
    }
  }

  private async authorize(): Promise<void> {
    try {
      logger.info('Authorizing with Deriv API...');
      const authResponse = await this.api.authorize(this.apiToken);
      
      if (authResponse.error) {
        throw new Error(`Authorization failed: ${authResponse.error.message}`);
      }
      
      this.authorized = true;
      logger.info(`Authorized successfully. Account: ${authResponse.authorize?.loginid}`);
      apiLogger.info('Authorization response:', authResponse);
      
    } catch (error) {
      logger.error('Authorization failed:', error);
      throw error;
    }
  }

  private async handleReconnect(): Promise<void> {
    if (this.isReconnecting) return;
    
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached. Shutting down.');
      this.emit('max_reconnect_reached');
      return;
    }

    this.isReconnecting = true;
    this.reconnectAttempts++;
    
    logger.info(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
    
    await new Promise(resolve => setTimeout(resolve, this.reconnectDelayMs));
    
    try {
      await this.connect();
      await this.resubscribe();
    } catch (error) {
      logger.error('Reconnection failed:', error);
      this.isReconnecting = false;
      this.handleReconnect();
    }
  }

  private async resubscribe(): Promise<void> {
    logger.info('Resubscribing to market data...');
    const subs = Array.from(this.subscriptions.entries());
    this.subscriptions.clear();
    
    for (const [symbol, config] of subs) {
      try {
        await this.subscribeTicks(symbol, config.callback);
      } catch (error) {
        logger.error(`Failed to resubscribe to ${symbol}:`, error);
      }
    }
  }

  async getBalance(): Promise<number> {
    try {
      const response = await this.api.balance();
      apiLogger.debug('Balance response:', response);
      
      if (response.error) {
        throw new Error(`Failed to get balance: ${response.error.message}`);
      }
      
      return parseFloat(response.balance?.balance || '0');
    } catch (error) {
      logger.error('Failed to get balance:', error);
      throw error;
    }
  }

  async subscribeTicks(symbol: string, callback: (tick: MarketData) => void): Promise<void> {
    try {
      const subscription = await this.api.subscribe({ ticks: symbol });
      
      this.subscriptions.set(symbol, { subscription, callback });
      
      subscription.onUpdate((tick: any) => {
        if (tick.tick) {
          const marketData: MarketData = {
            symbol: tick.tick.symbol,
            timestamp: new Date(tick.tick.epoch * 1000),
            bid: tick.tick.bid,
            ask: tick.tick.ask,
            last: tick.tick.quote
          };
          
          apiLogger.debug(`Tick update for ${symbol}:`, marketData);
          callback(marketData);
          this.emit('tick', marketData);
        }
      });
      
      logger.info(`Subscribed to ticks for ${symbol}`);
    } catch (error) {
      logger.error(`Failed to subscribe to ticks for ${symbol}:`, error);
      throw error;
    }
  }

  async unsubscribeTicks(symbol: string): Promise<void> {
    try {
      const sub = this.subscriptions.get(symbol);
      if (sub && sub.subscription) {
        await sub.subscription.unsubscribe();
        this.subscriptions.delete(symbol);
        logger.info(`Unsubscribed from ticks for ${symbol}`);
      }
    } catch (error) {
      logger.error(`Failed to unsubscribe from ticks for ${symbol}:`, error);
    }
  }

  async getCandles(symbol: string, interval: number = 60, count: number = 100): Promise<Candle[]> {
    try {
      const endTime = Math.floor(Date.now() / 1000);
      const startTime = endTime - (interval * count);
      
      const response = await this.api.ticks_history({
        ticks_history: symbol,
        adjust_start_time: 1,
        count: count,
        end: 'latest',
        granularity: interval,
        start: startTime,
        style: 'candles'
      });
      
      apiLogger.debug(`Candles response for ${symbol}:`, response);
      
      if (response.error) {
        throw new Error(`Failed to get candles: ${response.error.message}`);
      }
      
      const candles: Candle[] = [];
      const history = response.candles;
      
      if (history) {
        for (let i = 0; i < history.length; i++) {
          candles.push({
            timestamp: new Date(history[i].epoch * 1000),
            open: parseFloat(history[i].open),
            high: parseFloat(history[i].high),
            low: parseFloat(history[i].low),
            close: parseFloat(history[i].close),
            volume: 0
          });
        }
      }
      
      return candles;
    } catch (error) {
      logger.error(`Failed to get candles for ${symbol}:`, error);
      throw error;
    }
  }

  async buyContract(
    symbol: string,
    contractType: 'CALL' | 'PUT',
    amount: number,
    duration: number,
    durationUnit: 'seconds' | 'minutes' | 'hours' | 'days' = 'minutes'
  ): Promise<any> {
    try {
      const proposal = await this.api.proposal({
        proposal: 1,
        amount: amount,
        basis: 'stake',
        contract_type: contractType,
        currency: 'USD',
        duration: duration,
        duration_unit: durationUnit as any,
        symbol: symbol
      });
      
      apiLogger.info('Proposal response:', proposal);
      
      if (proposal.error) {
        throw new Error(`Proposal failed: ${proposal.error.message}`);
      }
      
      const proposalId = proposal.proposal?.id;
      
      if (!proposalId) {
        throw new Error('No proposal ID received');
      }
      
      const buyResponse = await this.api.buy({ buy: proposalId, price: amount });
      
      apiLogger.info('Buy response:', buyResponse);
      
      if (buyResponse.error) {
        throw new Error(`Buy failed: ${buyResponse.error.message}`);
      }
      
      logger.info(`Contract purchased: ${contractType} ${symbol} for ${amount}`);
      
      return buyResponse.buy;
    } catch (error) {
      logger.error('Failed to buy contract:', error);
      throw error;
    }
  }

  async sellContract(contractId: string, price: number): Promise<any> {
    try {
      const response = await this.api.sell({ sell: contractId, price: price });
      
      apiLogger.info('Sell response:', response);
      
      if (response.error) {
        throw new Error(`Sell failed: ${response.error.message}`);
      }
      
      logger.info(`Contract sold: ${contractId} for ${price}`);
      
      return response.sell;
    } catch (error) {
      logger.error('Failed to sell contract:', error);
      throw error;
    }
  }

  async getOpenContracts(): Promise<any[]> {
    try {
      const response = await this.api.portfolio({
        portfolio: 1,
        contract_type: ['CALL', 'PUT']
      });
      
      apiLogger.debug('Portfolio response:', response);
      
      if (response.error) {
        throw new Error(`Failed to get portfolio: ${response.error.message}`);
      }
      
      return response.portfolio?.contracts || [];
    } catch (error) {
      logger.error('Failed to get open contracts:', error);
      throw error;
    }
  }

  async getTransactionHistory(limit: number = 50): Promise<any[]> {
    try {
      const response = await this.api.statement({ statement: 1, limit: limit });
      
      apiLogger.debug('Statement response:', response);
      
      if (response.error) {
        throw new Error(`Failed to get statement: ${response.error.message}`);
      }
      
      return response.statement?.transactions || [];
    } catch (error) {
      logger.error('Failed to get transaction history:', error);
      throw error;
    }
  }

  isConnected(): boolean {
    return this.authorized;
  }

  async disconnect(): Promise<void> {
    try {
      for (const symbol of this.subscriptions.keys()) {
        await this.unsubscribeTicks(symbol);
      }
      
      if (this.connection) {
        this.connection.close();
      }
      
      logger.info('Disconnected from Deriv API');
    } catch (error) {
      logger.error('Error during disconnect:', error);
    }
  }
}
