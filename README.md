# Deriv Automated Trading Bot

A comprehensive, production-ready automated trading bot for Deriv with XML-based strategy configuration. This bot supports multiple concurrent strategies, real-time market data streaming, technical indicators, risk management, and persistent state tracking.

## Features

### Core Capabilities
- ✅ **WebSocket Connection** - Real-time connection to Deriv API with auto-reconnect
- ✅ **XML Strategy Configuration** - Flexible XML-based strategy definitions
- ✅ **Multi-Strategy Execution** - Run multiple strategies in parallel
- ✅ **Technical Indicators** - SMA, EMA, RSI, MACD, Bollinger Bands, ATR
- ✅ **Risk Management** - Stop-loss, take-profit, position sizing, exposure limits
- ✅ **State Persistence** - Save/restore positions, trades, and performance data
- ✅ **Comprehensive Logging** - Structured logging for trades, signals, errors, and API calls
- ✅ **Performance Tracking** - Real-time P&L, win rates, profit factors, drawdown monitoring

### Risk Management Features
- Maximum drawdown protection
- Daily loss limits
- Exposure limits (max % of balance at risk)
- Position sizing (fixed, percentage, Kelly criterion)
- Maximum open positions per strategy
- Trading hours/days restrictions

## Project Structure

```
deriv-trading-bot/
├── src/
│   ├── core/                    # Core bot components
│   │   ├── derivClient.ts       # Deriv WebSocket API client
│   │   ├── riskManager.ts       # Risk management engine
│   │   ├── stateManager.ts      # State persistence and tracking
│   │   └── tradingBot.ts        # Main bot controller
│   ├── strategies/              # Strategy engine
│   │   └── strategyEngine.ts    # Strategy execution and signal detection
│   ├── models/                  # Type definitions
│   │   └── types.ts             # TypeScript interfaces
│   ├── utils/                   # Utility functions
│   │   ├── indicators.ts        # Technical indicators
│   │   ├── logger.ts            # Winston logging configuration
│   │   └── xmlParser.ts         # XML strategy parser
│   └── index.ts                 # Application entry point
├── config/
│   ├── strategies/              # Strategy XML files
│   │   ├── example_trend_following.xml
│   │   └── example_mean_reversion.xml
│   ├── bot_settings.xml         # Bot configuration
│   └── .env.example             # Environment variables template
├── logs/                        # Log files (auto-generated)
├── bot_state.json              # Bot state (auto-generated)
└── README.md
```

## Installation

### Prerequisites
- Node.js 18+ and npm
- Deriv account with API token

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd deriv-trading-bot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp config/.env.example .env
   ```
   
   Edit `.env` and add your Deriv API credentials:
   ```env
   DERIV_APP_ID=1089
   DERIV_API_TOKEN=your_api_token_here
   ```

4. **Get your Deriv API Token**
   - Go to [https://app.deriv.com/account/api-token](https://app.deriv.com/account/api-token)
   - Create a new token with the following scopes:
     - ✅ Read
     - ✅ Trade
     - ✅ Payments
     - ✅ Admin
   - Copy the token and paste it into your `.env` file

5. **Build the project**
   ```bash
   npm run build
   ```

## Usage

### Running the Bot

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

### Stopping the Bot

Press `Ctrl+C` to gracefully shutdown the bot. The bot will:
- Close all subscriptions
- Save current state
- Log performance summary
- Disconnect from Deriv API

## Configuration

### Bot Settings (`config/bot_settings.xml`)

```xml
<botConfig>
  <riskLimits>
    <maxDrawdownPercent>10</maxDrawdownPercent>
    <dailyLossLimit>5</dailyLossLimit>
    <maxExposurePercent>30</maxExposurePercent>
  </riskLimits>
  <connection>
    <reconnectAttempts>10</reconnectAttempts>
    <reconnectDelayMs>5000</reconnectDelayMs>
    <tickIntervalMs>1000</tickIntervalMs>
  </connection>
</botConfig>
```

### Strategy Configuration

Strategies are defined in XML format in the `config/strategies/` directory.

#### Example: Trend Following Strategy

```xml
<strategy>
  <metadata>
    <name>Trend Following Strategy</name>
    <description>Buy when price crosses above SMA, sell when crosses below</description>
    <enabled>true</enabled>
  </metadata>

  <symbols>
    <symbol>R_50</symbol>
    <symbol>R_75</symbol>
  </symbols>

  <entrySignals>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_above</operator>
      <indicator name="SMA">
        <period>20</period>
        <field>close</field>
      </indicator>
    </signal>
  </entrySignals>

  <exitRules>
    <rule type="stop_loss">
      <percentage>2</percentage>
    </rule>
    <rule type="take_profit">
      <percentage>3</percentage>
    </rule>
  </exitRules>

  <positionSizing>
    <method>percentage</method>
    <value>2</value>
    <maxRiskPerTrade>1</maxRiskPerTrade>
  </positionSizing>

  <riskManagement>
    <maxOpenPositions>3</maxOpenPositions>
  </riskManagement>
</strategy>
```

### Strategy Elements

#### Entry Signals

**Price-based signals:**
```xml
<signal type="price">
  <condition>buy</condition>
  <operator>gt</operator>
  <value>100.50</value>
</signal>
```

**Indicator-based signals:**
```xml
<signal type="indicator">
  <condition>buy</condition>
  <operator>cross_above</operator>
  <indicator name="RSI">
    <period>14</period>
    <field>close</field>
  </indicator>
  <value>30</value>
</signal>
```

**Supported Indicators:**
- `SMA` - Simple Moving Average
- `EMA` - Exponential Moving Average
- `RSI` - Relative Strength Index
- `MACD` - Moving Average Convergence Divergence
- `BB` - Bollinger Bands
- `ATR` - Average True Range

**Operators:**
- `gt` - Greater than
- `lt` - Less than
- `gte` - Greater than or equal
- `lte` - Less than or equal
- `eq` - Equal
- `cross_above` - Crosses above
- `cross_below` - Crosses below

#### Exit Rules

**Stop Loss:**
```xml
<rule type="stop_loss">
  <percentage>2</percentage>
</rule>
```

**Take Profit:**
```xml
<rule type="take_profit">
  <percentage>3</percentage>
</rule>
```

**Time-based:**
```xml
<rule type="time">
  <timeMinutes>30</timeMinutes>
</rule>
```

#### Position Sizing Methods

**Fixed amount:**
```xml
<positionSizing>
  <method>fixed</method>
  <value>10</value>
</positionSizing>
```

**Percentage of balance:**
```xml
<positionSizing>
  <method>percentage</method>
  <value>2</value>
</positionSizing>
```

**Kelly Criterion (adaptive):**
```xml
<positionSizing>
  <method>kelly</method>
  <value>1</value>
  <maxRiskPerTrade>2</maxRiskPerTrade>
</positionSizing>
```

## Architecture Overview

### Components

1. **DerivClient** - WebSocket client for Deriv API
   - Connection management with auto-reconnect
   - Market data streaming
   - Trade execution
   - Portfolio and balance queries

2. **StrategyEngine** - Strategy execution engine
   - Multi-strategy parallel execution
   - Signal detection and evaluation
   - Entry/exit logic
   - Position management

3. **RiskManager** - Risk management system
   - Position sizing calculations
   - Exposure limits enforcement
   - Drawdown monitoring
   - Trading hours validation

4. **StateManager** - State persistence
   - Position tracking
   - Trade history
   - Performance metrics
   - Auto-save functionality

5. **TradingBot** - Main controller
   - Orchestrates all components
   - Health checks
   - Daily reset
   - Graceful shutdown

### Data Flow

```
Deriv API (WebSocket)
    ↓
DerivClient (receive ticks)
    ↓
StrategyEngine (evaluate strategies)
    ↓
RiskManager (validate risk rules)
    ↓
DerivClient (execute trades)
    ↓
StateManager (persist state)
```

## Logging

The bot generates multiple log files in the `logs/` directory:

- **combined.log** - All log entries
- **error.log** - Error-level logs only
- **trades.log** - Trade executions and closures
- **signals.log** - Strategy signals
- **api.log** - API calls and responses

### Log Levels

Set the `LOG_LEVEL` environment variable:
- `debug` - Detailed debugging information
- `info` - General information (default)
- `warn` - Warning messages
- `error` - Error messages only

## State Management

The bot saves its state to `bot_state.json` every minute and on shutdown. This includes:
- Open positions
- Trade history
- Account balance
- Strategy performance metrics
- Daily P&L

The state is automatically restored on restart, allowing the bot to continue from where it left off.

## Monitoring & Performance

### Performance Metrics

For each strategy, the bot tracks:
- **Win Rate** - Percentage of profitable trades
- **Profit Factor** - Ratio of gross profit to gross loss
- **Average P&L** - Average profit/loss per trade
- **Max Drawdown** - Largest peak-to-trough decline
- **Total P&L** - Cumulative profit/loss

### Health Checks

The bot performs health checks every 30 seconds:
- WebSocket connection status
- Account balance updates
- Risk limit validation
- Strategy engine status

### Daily Reset

At midnight UTC, the bot:
- Resets daily P&L counters
- Resumes trading if paused by daily limits
- Generates performance summary

## Risk Management

### Built-in Protections

1. **Maximum Drawdown** - Trading pauses if drawdown exceeds configured limit
2. **Daily Loss Limit** - Trading pauses if daily losses exceed limit
3. **Exposure Limits** - Prevents opening new positions if exposure is too high
4. **Position Limits** - Limits number of concurrent positions per strategy
5. **Stop Loss** - Automatic position closure on loss threshold
6. **Take Profit** - Automatic position closure on profit target

### Trading Hours

Restrict trading to specific days and hours:

```xml
<tradingHours>
  <daysOfWeek>1,2,3,4,5</daysOfWeek>
  <startHour>8</startHour>
  <endHour>18</endHour>
  <timezone>UTC</timezone>
</tradingHours>
```

Days: 0=Sunday, 1=Monday, ..., 6=Saturday

## Troubleshooting

### Common Issues

**Bot won't connect:**
- Verify your API token is correct and has proper scopes
- Check your internet connection
- Ensure Deriv API is accessible

**No trades executed:**
- Check if strategies are enabled (`<enabled>true</enabled>`)
- Verify risk limits aren't being exceeded
- Review signal conditions in strategy XML
- Check logs for detailed error messages

**Trading paused:**
- Check daily loss limit
- Check maximum drawdown
- Review pause reasons in logs

### Debug Mode

Enable debug logging for detailed information:

```bash
LOG_LEVEL=debug npm run dev
```

## Testing

### Demo Account

It's recommended to test the bot with a Deriv demo account first:
1. Create a demo account at [app.deriv.com](https://app.deriv.com)
2. Generate an API token for the demo account
3. Use the demo API token in your `.env` file

### Backtesting

For backtesting strategies, you can:
1. Modify the bot to load historical data
2. Simulate tick-by-tick execution
3. Evaluate strategy performance over historical periods

## Production Deployment

### Recommendations

1. **Use a VPS or cloud server** for 24/7 operation
2. **Set up monitoring** (email alerts, Telegram bot, etc.)
3. **Start with small position sizes** to test in live conditions
4. **Monitor logs regularly** for errors or anomalies
5. **Keep the bot updated** with the latest Deriv API changes
6. **Backup state files** regularly

### Process Manager

Use a process manager like PM2 for production:

```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name deriv-bot
pm2 save
pm2 startup
```

## Disclaimer

**IMPORTANT:** This bot is provided for educational purposes only. Trading involves substantial risk of loss. Past performance does not guarantee future results.

- Always test strategies thoroughly with a demo account first
- Never risk more than you can afford to lose
- Monitor the bot regularly
- Be aware of market conditions and volatility
- The authors are not responsible for any financial losses

## License

ISC

## Support

For issues, questions, or contributions, please open an issue on the GitHub repository.

## Roadmap

Future enhancements:
- [ ] Backtesting framework
- [ ] Web dashboard for monitoring
- [ ] Telegram bot integration
- [ ] More technical indicators
- [ ] Machine learning-based signals
- [ ] Portfolio optimization
- [ ] Risk-adjusted position sizing
