# Setup Guide

This guide will walk you through setting up the Deriv Automated Trading Bot from scratch.

## Prerequisites

Before you begin, ensure you have:

1. **Node.js 18 or higher** installed
   ```bash
   node --version  # Should be v18.x.x or higher
   ```

2. **npm** (comes with Node.js)
   ```bash
   npm --version
   ```

3. **A Deriv account** (Demo or Real)
   - Sign up at [https://deriv.com](https://deriv.com)
   - For testing, use a demo account

4. **Git** (optional, for cloning)
   ```bash
   git --version
   ```

## Step-by-Step Setup

### 1. Get the Code

**Option A: Clone from repository**
```bash
git clone <repository-url>
cd deriv-trading-bot
```

**Option B: Download ZIP**
- Download and extract the ZIP file
- Navigate to the extracted folder

### 2. Install Dependencies

```bash
npm install
```

This will install all required packages:
- `@deriv/deriv-api` - Deriv API client
- `xml2js` - XML parser
- `winston` - Logging library
- `dotenv` - Environment variables
- `uuid` - Unique ID generation
- `typescript` - TypeScript compiler (dev)

### 3. Get Your Deriv API Token

#### For Demo Account (Recommended for Testing)

1. Log in to your Deriv demo account at [https://app.deriv.com](https://app.deriv.com)
2. Go to **Settings** → **API Token**
3. Click **Create new token**
4. Give it a name (e.g., "Trading Bot")
5. Select the following scopes:
   - ✅ **Read** - View account activity
   - ✅ **Trade** - Buy and sell contracts
   - ✅ **Payments** - Manage funds (optional)
   - ✅ **Admin** - Manage account settings (optional)
6. Click **Create**
7. **Copy the token immediately** (you won't see it again!)

#### For Real Account (Use with Caution)

⚠️ **WARNING:** Only use a real account after thoroughly testing with a demo account!

Follow the same steps above, but log in to your real account instead.

### 4. Configure Environment Variables

1. Copy the example environment file:
   ```bash
   cp config/.env.example .env
   ```

2. Edit `.env` file:
   ```bash
   nano .env  # or use your favorite editor
   ```

3. Update with your credentials:
   ```env
   DERIV_APP_ID=1089
   DERIV_API_TOKEN=your_actual_token_here
   CONFIG_PATH=./config
   LOG_LEVEL=info
   ```

   Replace `your_actual_token_here` with the token you copied in Step 3.

### 5. Configure Bot Settings (Optional)

The default settings are already configured, but you can customize them:

Edit `config/bot_settings.xml`:

```xml
<botConfig>
  <riskLimits>
    <!-- Stop trading if drawdown exceeds this percentage -->
    <maxDrawdownPercent>10</maxDrawdownPercent>
    
    <!-- Stop trading if daily loss exceeds this percentage -->
    <dailyLossLimit>5</dailyLossLimit>
    
    <!-- Maximum percentage of balance to risk at once -->
    <maxExposurePercent>30</maxExposurePercent>
  </riskLimits>

  <connection>
    <!-- Number of times to retry connection -->
    <reconnectAttempts>10</reconnectAttempts>
    
    <!-- Milliseconds to wait between retries -->
    <reconnectDelayMs>5000</reconnectDelayMs>
    
    <!-- Milliseconds between tick updates -->
    <tickIntervalMs>1000</tickIntervalMs>
  </connection>
</botConfig>
```

### 6. Review Example Strategies

Two example strategies are included:

1. **Trend Following** (`config/strategies/example_trend_following.xml`)
   - Trades based on price crossing moving averages
   - 2% stop loss, 3% take profit
   - Max 3 open positions

2. **Mean Reversion** (`config/strategies/example_mean_reversion.xml`)
   - Trades based on RSI oversold/overbought
   - 1.5% stop loss, 2.5% take profit
   - Max 2 open positions

⚠️ **IMPORTANT:** These are examples only. You should:
- Understand each strategy before using it
- Test thoroughly with a demo account
- Modify parameters to suit your risk tolerance

To disable a strategy, set `<enabled>false</enabled>` in the XML file.

### 7. Build the Project

Compile TypeScript to JavaScript:

```bash
npm run build
```

This creates a `dist/` folder with compiled JavaScript files.

### 8. Test the Setup

Before running the bot, verify your configuration:

1. Check that `.env` file has correct API token
2. Verify strategies are enabled/disabled as desired
3. Ensure log directory exists (will be created automatically)

## Running the Bot

### Development Mode (Recommended for Testing)

Run with TypeScript directly (auto-reload on changes):

```bash
npm run dev
```

### Production Mode

Build and run compiled JavaScript:

```bash
npm run build
npm start
```

### Watch Mode

Auto-rebuild and restart on file changes:

```bash
npm run watch
```

## What Happens When the Bot Starts

1. **Initialization**
   - Loads environment variables
   - Connects to Deriv API
   - Authenticates with your API token
   - Loads bot settings and strategies
   - Restores previous state (if exists)

2. **Startup**
   - Subscribes to market data for configured symbols
   - Starts strategy engines
   - Begins monitoring for signals
   - Starts health checks

3. **Running**
   - Evaluates strategies on each tick
   - Executes trades when signals detected
   - Monitors open positions
   - Logs all activity
   - Auto-saves state every minute

You should see output like:

```
2024-01-23 23:00:00 [INFO]: === Deriv Automated Trading Bot ===
2024-01-23 23:00:00 [INFO]: App ID: 1089
2024-01-23 23:00:00 [INFO]: Config Path: ./config
2024-01-23 23:00:00 [INFO]: ===================================
2024-01-23 23:00:01 [INFO]: Connecting to Deriv API...
2024-01-23 23:00:02 [INFO]: WebSocket connection established
2024-01-23 23:00:02 [INFO]: Authorized successfully. Account: CR12345
2024-01-23 23:00:02 [INFO]: Strategy added: Trend Following Strategy
2024-01-23 23:00:02 [INFO]: Strategy added: Mean Reversion Strategy
2024-01-23 23:00:03 [INFO]: Starting trading bot...
2024-01-23 23:00:03 [INFO]: Bot is running. Press Ctrl+C to stop.
```

## Stopping the Bot

Press `Ctrl+C` to gracefully stop the bot. It will:

1. Stop accepting new trades
2. Save current state to `bot_state.json`
3. Close WebSocket connection
4. Log performance summary
5. Exit cleanly

**DO NOT** kill the process forcefully unless necessary, as this may result in lost state.

## Monitoring the Bot

### Log Files

The bot creates several log files in the `logs/` directory:

- `combined.log` - All log entries
- `error.log` - Errors only
- `trades.log` - Trade executions
- `signals.log` - Strategy signals
- `api.log` - API calls (debug level)

To view logs in real-time:

```bash
# All logs
tail -f logs/combined.log

# Trades only
tail -f logs/trades.log

# Errors only
tail -f logs/error.log
```

### State File

The bot saves its state to `bot_state.json` including:
- Open positions
- Trade history
- Account balance
- Strategy performance

This file is automatically restored on bot restart.

### Performance Metrics

Check the logs for performance summaries printed:
- At startup
- On shutdown
- At midnight (daily reset)

Example:
```
=== Daily Performance Summary ===
Strategy: Trend Following Strategy
  Trades: 15 (9W / 6L)
  Win Rate: 60.00%
  Total P&L: 125.50
  Average P&L: 8.37
  Profit Factor: 2.45
  Max Drawdown: 35.20
=================================
```

## Troubleshooting Setup

### "DERIV_API_TOKEN is not set"

**Problem:** Environment variables not loaded.

**Solution:**
1. Ensure `.env` file exists in project root
2. Check that `DERIV_API_TOKEN` is set correctly
3. No spaces around the `=` sign
4. No quotes needed around the token

### "Authorization failed"

**Problem:** Invalid or expired API token.

**Solution:**
1. Generate a new token from Deriv
2. Ensure token has correct scopes
3. Check you're using the right account (demo vs real)
4. Verify token wasn't accidentally truncated

### "Failed to connect to Deriv API"

**Problem:** Network or firewall issue.

**Solution:**
1. Check internet connection
2. Verify Deriv API is not blocked by firewall
3. Try pinging api.deriv.com
4. Check if proxy is required

### "No strategy files found"

**Problem:** Strategies not in correct location.

**Solution:**
1. Ensure XML files are in `config/strategies/`
2. Check file extensions are `.xml`
3. Verify files are valid XML (no syntax errors)

### Bot compiles but doesn't execute trades

**Problem:** Risk limits or disabled strategies.

**Solution:**
1. Check if strategies have `<enabled>true</enabled>`
2. Review risk limits in `bot_settings.xml`
3. Check logs for "Trading paused" messages
4. Verify strategy symbols match Deriv instruments
5. Ensure account has sufficient balance

### "Cannot find module" errors

**Problem:** Dependencies not installed.

**Solution:**
```bash
# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

After successful setup:

1. **Test with Demo Account**
   - Run for at least 24 hours
   - Monitor logs regularly
   - Review trade history
   - Analyze performance metrics

2. **Optimize Strategies**
   - Adjust position sizing
   - Fine-tune entry/exit rules
   - Test different indicators
   - Backtest if possible

3. **Set Up Monitoring**
   - Configure alerts (email, SMS, etc.)
   - Set up log monitoring
   - Create performance dashboards

4. **Deploy to Production** (Optional)
   - Use a VPS or cloud server
   - Set up process manager (PM2)
   - Configure auto-start on boot
   - Set up daily backups

## Getting Help

If you encounter issues:

1. Check the [README.md](README.md) for detailed documentation
2. Review [ARCHITECTURE.md](ARCHITECTURE.md) for technical details
3. Enable debug logging: `LOG_LEVEL=debug npm run dev`
4. Check logs for detailed error messages
5. Open an issue on GitHub with:
   - Steps to reproduce
   - Error messages
   - Relevant log excerpts
   - Bot version
   - Node.js version

## Security Reminders

- ✅ Never commit `.env` file to version control
- ✅ Keep API tokens secure
- ✅ Use demo account for testing
- ✅ Start with small position sizes
- ✅ Monitor bot regularly
- ✅ Set appropriate risk limits
- ✅ Keep backup of state files
- ⚠️ Never share your API token
- ⚠️ Don't run multiple bots with same token

## Quick Start Checklist

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] Deriv API token obtained
- [ ] `.env` file configured
- [ ] Strategies reviewed and configured
- [ ] Bot builds successfully (`npm run build`)
- [ ] Test run in development mode (`npm run dev`)
- [ ] Logs being generated
- [ ] Bot connects to Deriv API
- [ ] Strategies loaded and enabled
- [ ] Monitor for at least 1 hour

Once all items are checked, you're ready to run the bot!

## Support

For questions or assistance:
- 📧 Open an issue on GitHub
- 📖 Read the full documentation
- 🔍 Search existing issues
- 💬 Join the community (if available)

Happy trading! 🚀
