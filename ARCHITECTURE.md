# Architecture Documentation

## System Overview

The Deriv Automated Trading Bot is a modular, event-driven system designed for 24/7 automated trading on the Deriv platform. It follows a layered architecture with clear separation of concerns.

## Architecture Layers

```
┌─────────────────────────────────────────────────┐
│            Application Layer (index.ts)          │
│              - Entry point                       │
│              - Environment setup                 │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│        Controller Layer (TradingBot)             │
│              - Orchestration                     │
│              - Lifecycle management              │
│              - Health monitoring                 │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│         Core Components Layer                    │
│  ┌──────────────┬──────────────┬──────────────┐ │
│  │ DerivClient  │ StrategyEng  │ RiskManager  │ │
│  │              │              │              │ │
│  │ - WebSocket  │ - Execution  │ - Limits     │ │
│  │ - API calls  │ - Signals    │ - Sizing     │ │
│  │ - Reconnect  │ - Positions  │ - Validation │ │
│  └──────────────┴──────────────┴──────────────┘ │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│          Data & Utilities Layer                  │
│  ┌──────────────┬──────────────┬──────────────┐ │
│  │StateManager  │ XMLParser    │ Indicators   │ │
│  │              │              │              │ │
│  │ - Persist    │ - Config     │ - Technical  │ │
│  │ - Track      │ - Validate   │ - Analysis   │ │
│  │ - Metrics    │ - Parse      │ - Signals    │ │
│  └──────────────┴──────────────┴──────────────┘ │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│              External Systems                    │
│                                                  │
│    Deriv API ←→ File System ←→ Logger           │
└─────────────────────────────────────────────────┘
```

## Component Details

### 1. TradingBot (Main Controller)

**Purpose:** Orchestrates all components and manages bot lifecycle.

**Responsibilities:**
- Initialize all subsystems
- Load configurations and strategies
- Manage bot lifecycle (start, stop, shutdown)
- Coordinate health checks
- Handle daily resets
- Provide status reporting

**Key Methods:**
- `initialize()` - Set up all components
- `start()` - Begin trading operations
- `stop()` - Pause trading
- `shutdown()` - Graceful cleanup and exit

**Events Handled:**
- SIGINT/SIGTERM - Graceful shutdown
- uncaughtException - Error handling
- unhandledRejection - Promise rejection handling

### 2. DerivClient (API Layer)

**Purpose:** Manage WebSocket connection and API interactions with Deriv.

**Responsibilities:**
- Establish and maintain WebSocket connection
- Handle authentication
- Subscribe to market data streams
- Execute buy/sell orders
- Query account information
- Auto-reconnect on disconnection

**Key Methods:**
- `connect()` - Establish WebSocket connection
- `authorize()` - Authenticate with API token
- `subscribeTicks(symbol)` - Stream real-time price data
- `buyContract()` - Open a position
- `sellContract()` - Close a position
- `getBalance()` - Query account balance
- `getCandles()` - Fetch historical candlestick data

**Connection Management:**
- Exponential backoff for reconnection
- Maximum retry attempts
- Connection pooling support
- Automatic resubscription after reconnect

### 3. StrategyEngine (Execution Layer)

**Purpose:** Execute trading strategies and manage positions.

**Responsibilities:**
- Load and validate strategies
- Monitor market data
- Evaluate entry/exit signals
- Manage open positions
- Execute trades based on signals
- Update position status

**Key Methods:**
- `addStrategy(config)` - Register a strategy
- `start()` - Begin strategy execution
- `evaluateStrategy()` - Check for signals
- `openPosition()` - Enter a trade
- `closePosition()` - Exit a trade

**Signal Evaluation Flow:**
```
Market Tick Received
    ↓
Update Candle Data
    ↓
For Each Strategy:
    ↓
Check Risk Limits
    ↓
Evaluate Entry Signals
    ↓
If Signal Found:
    ↓
Calculate Position Size
    ↓
Execute Trade
    ↓
Track Position
```

**Position Management:**
- Real-time P&L tracking
- Stop-loss monitoring
- Take-profit monitoring
- Time-based exits
- Signal-based exits

### 4. RiskManager (Risk Control Layer)

**Purpose:** Enforce risk management rules and limits.

**Responsibilities:**
- Validate trade requests
- Calculate position sizes
- Monitor exposure limits
- Track drawdown
- Enforce daily loss limits
- Validate trading hours
- Pause/resume trading

**Key Methods:**
- `canTrade()` - Check if trading is allowed
- `canOpenPosition()` - Validate new position request
- `calculatePositionSize()` - Determine trade size
- `shouldClosePosition()` - Check exit conditions
- `pauseTrading()` - Stop trading operations
- `resumeTrading()` - Restart trading

**Position Sizing Algorithms:**

1. **Fixed:** Constant amount per trade
   ```
   positionSize = configuredValue
   ```

2. **Percentage:** Fixed % of account balance
   ```
   positionSize = balance × (percentage / 100)
   ```

3. **Kelly Criterion:** Adaptive sizing based on strategy performance
   ```
   kellyPercent = (winRate - ((1 - winRate) / (avgWin / avgLoss))) × 100
   conservativeKelly = kellyPercent × 0.25
   positionSize = balance × (conservativeKelly / 100)
   ```

**Risk Limits:**
- Maximum drawdown percentage
- Daily loss limit
- Maximum exposure percentage
- Position limits per strategy
- Time-based restrictions

### 5. StateManager (Persistence Layer)

**Purpose:** Manage bot state and persist data.

**Responsibilities:**
- Track open positions
- Record trade history
- Monitor account state
- Calculate performance metrics
- Auto-save state
- Load/restore state on startup

**Key Methods:**
- `addPosition()` - Register new position
- `removePosition()` - Close position
- `addTrade()` - Record completed trade
- `updateStrategyPerformance()` - Update metrics
- `saveState()` - Persist to disk
- `loadState()` - Restore from disk

**State Structure:**
```javascript
{
  positions: Position[],
  trades: Trade[],
  accountState: {
    balance,
    equity,
    dailyPnL,
    totalPnL,
    ...
  },
  strategyPerformance: Map<string, Performance>,
  dailyStartBalance: number,
  lastUpdateTime: Date
}
```

**Performance Metrics:**
- Win rate
- Profit factor
- Average P&L
- Maximum drawdown
- Total P&L
- Trade count

### 6. XMLParser (Configuration Layer)

**Purpose:** Parse and validate XML configuration files.

**Responsibilities:**
- Parse strategy XML files
- Parse bot settings XML
- Validate configuration structure
- Convert XML to typed objects

**Key Methods:**
- `parseStrategyFile(path)` - Load strategy config
- `parseBotConfig(path)` - Load bot settings
- `parseEntrySignals()` - Parse signal definitions
- `parseExitRules()` - Parse exit conditions

**XML Schema Support:**
- Strategy metadata
- Entry signal conditions
- Exit rules
- Position sizing
- Trading hours
- Risk parameters

### 7. TechnicalIndicators (Analysis Layer)

**Purpose:** Calculate technical indicators for signal generation.

**Responsibilities:**
- Compute moving averages
- Calculate oscillators
- Detect crossovers
- Support strategy evaluation

**Implemented Indicators:**

1. **SMA** - Simple Moving Average
   ```
   SMA = Sum(prices, period) / period
   ```

2. **EMA** - Exponential Moving Average
   ```
   multiplier = 2 / (period + 1)
   EMA = (price - prevEMA) × multiplier + prevEMA
   ```

3. **RSI** - Relative Strength Index
   ```
   RS = avgGain / avgLoss
   RSI = 100 - (100 / (1 + RS))
   ```

4. **MACD** - Moving Average Convergence Divergence
   ```
   MACD = EMA(12) - EMA(26)
   Signal = EMA(MACD, 9)
   Histogram = MACD - Signal
   ```

5. **Bollinger Bands**
   ```
   Middle = SMA(price, 20)
   Upper = Middle + (2 × StdDev)
   Lower = Middle - (2 × StdDev)
   ```

6. **ATR** - Average True Range
   ```
   TR = max(high - low, |high - prevClose|, |low - prevClose|)
   ATR = SMA(TR, period)
   ```

## Data Flow

### Market Data Flow

```
Deriv WebSocket
    ↓
Tick Received
    ↓
DerivClient emits 'tick' event
    ↓
StrategyEngine receives tick
    ↓
Update market data cache
    ↓
Update candle data
    ↓
Update open positions (P&L)
    ↓
Check exit conditions
    ↓
Evaluate entry signals
    ↓
Execute trades if signals found
```

### Trade Execution Flow

```
Signal Detected
    ↓
RiskManager: Can trade?
    ↓
RiskManager: Can open position?
    ↓
RiskManager: Calculate position size
    ↓
DerivClient: Get proposal
    ↓
DerivClient: Buy contract
    ↓
StateManager: Add position
    ↓
Logger: Record trade
```

### Position Closure Flow

```
Monitor Position
    ↓
Check Exit Conditions:
  - Stop loss hit?
  - Take profit hit?
  - Time limit reached?
  - Exit signal detected?
    ↓
If exit condition met:
    ↓
DerivClient: Sell contract
    ↓
StateManager: Remove position
    ↓
StateManager: Add trade
    ↓
StateManager: Update performance
    ↓
Logger: Record closure
```

## Event System

The bot uses Node.js EventEmitter for component communication:

### DerivClient Events
- `connected` - WebSocket connection established
- `disconnected` - Connection lost
- `error` - API error occurred
- `tick` - Market data update
- `max_reconnect_reached` - Reconnection limit hit

### StrategyEngine Events
- `position_opened` - New trade executed
- `position_closed` - Trade closed
- `signal_detected` - Entry signal found

## Error Handling

### Levels of Error Handling

1. **API Level** - DerivClient catches API errors
2. **Strategy Level** - StrategyEngine catches execution errors
3. **Application Level** - TradingBot catches system errors
4. **Process Level** - Signal handlers for graceful shutdown

### Error Recovery Strategies

1. **Connection Errors**
   - Automatic reconnection with backoff
   - Resubscribe to market data
   - Restore positions from state

2. **Trading Errors**
   - Log error details
   - Skip failed trade
   - Continue monitoring

3. **Fatal Errors**
   - Save state
   - Close positions
   - Graceful shutdown

## Performance Considerations

### Optimization Strategies

1. **Market Data**
   - Cache recent ticks (1000 max)
   - Cache candles (100 max)
   - Update in-memory only
   - Persist periodically

2. **State Management**
   - Auto-save every 60 seconds
   - Async file writes
   - In-memory operations
   - Batch updates

3. **Strategy Evaluation**
   - Evaluate only on tick updates
   - Skip disabled strategies
   - Early exit on risk violations
   - Parallel strategy execution

4. **Logging**
   - Async logging
   - Log rotation
   - Level-based filtering
   - Separate log files by category

## Scalability

### Current Limitations
- Single process
- Local state storage
- In-memory data
- Limited to one account

### Future Enhancements
- Multi-process architecture
- Database state storage
- Distributed caching
- Multi-account support
- Horizontal scaling

## Security Considerations

1. **API Token**
   - Store in environment variables
   - Never commit to version control
   - Rotate regularly
   - Limit token scopes

2. **Logging**
   - Don't log sensitive data
   - Don't log full API tokens
   - Sanitize error messages

3. **State Files**
   - Restrict file permissions
   - Encrypt sensitive data
   - Backup regularly

## Testing Strategy

### Unit Testing
- Test individual components
- Mock external dependencies
- Test edge cases
- Validate calculations

### Integration Testing
- Test component interactions
- Test with demo account
- Validate API calls
- Test reconnection logic

### System Testing
- Run bot in demo mode
- Monitor for 24+ hours
- Test all strategies
- Validate performance metrics

### Load Testing
- Test with multiple strategies
- Test with high tick rates
- Monitor memory usage
- Check CPU utilization

## Deployment Architecture

### Recommended Setup

```
┌─────────────────────────────────────┐
│         Load Balancer (Optional)     │
└─────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────┐
│            VPS/Cloud Server          │
│  ┌───────────────────────────────┐  │
│  │       Process Manager (PM2)    │  │
│  │  ┌─────────────────────────┐  │  │
│  │  │   Trading Bot Instance   │  │  │
│  │  └─────────────────────────┘  │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │      File System (State)      │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │         Logs Directory         │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────┐
│           Deriv API (WSS)            │
└─────────────────────────────────────┘
```

### Monitoring Setup

```
Bot Instance
    ↓
Local Logs → Log Aggregator (Optional)
    ↓
Metrics → Monitoring Dashboard (Optional)
    ↓
Alerts → Email/SMS/Telegram
```

## Configuration Management

### Configuration Files

1. **Environment Variables** (`.env`)
   - API credentials
   - Environment settings
   - Log levels

2. **Bot Settings** (`bot_settings.xml`)
   - Risk limits
   - Connection settings
   - Global parameters

3. **Strategy Files** (`strategies/*.xml`)
   - Strategy definitions
   - Entry/exit rules
   - Position sizing

### Configuration Precedence

1. Environment variables (highest)
2. Bot settings XML
3. Strategy XML
4. Default values (lowest)

## Maintenance

### Daily Tasks
- Check logs for errors
- Monitor performance
- Verify bot is running
- Check account balance

### Weekly Tasks
- Review strategy performance
- Analyze trade history
- Adjust risk parameters
- Update strategies

### Monthly Tasks
- Rotate API tokens
- Backup state files
- Update dependencies
- Review and optimize

## Troubleshooting Guide

### Bot Not Starting
1. Check environment variables
2. Verify API token
3. Check network connectivity
4. Review error logs

### No Trades Executed
1. Check strategy enabled flag
2. Verify risk limits not exceeded
3. Review signal conditions
4. Check trading hours

### High Memory Usage
1. Review market data cache size
2. Check log file sizes
3. Monitor strategy count
4. Optimize candle storage

### Connection Issues
1. Check Deriv API status
2. Verify network stability
3. Review reconnection logs
4. Increase reconnection delay

## Future Improvements

### Planned Features
- [ ] Backtesting framework
- [ ] Web-based monitoring dashboard
- [ ] Telegram notifications
- [ ] Machine learning integration
- [ ] Advanced portfolio management
- [ ] Multi-account support
- [ ] Database persistence
- [ ] Advanced order types

### Performance Enhancements
- [ ] Optimize indicator calculations
- [ ] Implement caching strategies
- [ ] Parallel strategy execution
- [ ] Stream processing for ticks
- [ ] Memory pooling

### Reliability Improvements
- [ ] Circuit breaker pattern
- [ ] Rate limiting
- [ ] Request queuing
- [ ] Failover mechanisms
- [ ] Health check endpoints
