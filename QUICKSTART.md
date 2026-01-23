# Quick Start Guide

Get the Deriv Trading Bot up and running in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- Deriv account (demo or real)
- Basic command line knowledge

## 5-Minute Setup

### 1. Install Dependencies (1 minute)

```bash
npm install
```

### 2. Get Your API Token (2 minutes)

1. Go to https://app.deriv.com/account/api-token
2. Create a new token with these scopes:
   - ✅ Read
   - ✅ Trade
   - ✅ Payments (optional)
3. Copy the token (you won't see it again!)

### 3. Configure Environment (30 seconds)

Create a `.env` file in the project root:

```bash
DERIV_APP_ID=1089
DERIV_API_TOKEN=paste_your_token_here
CONFIG_PATH=./config
LOG_LEVEL=info
```

Replace `paste_your_token_here` with your actual token.

### 4. Build the Project (30 seconds)

```bash
npm run build
```

### 5. Start the Bot (30 seconds)

**Development mode (recommended for first run):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

## What You Should See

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

## Default Configuration

The bot comes with:
- **2 example strategies** (enabled by default)
- **Risk limits** (10% max drawdown, 5% daily loss)
- **Position sizing** (1-2% per trade)
- **Auto-reconnect** on connection loss
- **State persistence** (saves every 60 seconds)

## Stopping the Bot

Press `Ctrl+C` to gracefully stop. The bot will:
- Save its current state
- Close all subscriptions
- Log a performance summary
- Exit cleanly

## Next Steps

### Customize Strategies

Edit files in `config/strategies/`:
- `example_trend_following.xml`
- `example_mean_reversion.xml`
- `example_advanced.xml`

Set `<enabled>false</enabled>` to disable a strategy.

### Adjust Risk Limits

Edit `config/bot_settings.xml`:

```xml
<riskLimits>
  <maxDrawdownPercent>10</maxDrawdownPercent>
  <dailyLossLimit>5</dailyLossLimit>
  <maxExposurePercent>30</maxExposurePercent>
</riskLimits>
```

### Monitor Performance

Check the `logs/` directory:
- `combined.log` - All logs
- `trades.log` - Trade executions
- `error.log` - Errors only

View in real-time:
```bash
tail -f logs/trades.log
```

## Troubleshooting

### "DERIV_API_TOKEN is not set"
- Make sure `.env` file exists in project root
- Check the token is correctly pasted

### "Authorization failed"
- Generate a new token
- Ensure it has correct scopes
- Verify you're on the right account (demo vs real)

### "Failed to connect"
- Check internet connection
- Verify Deriv API is accessible
- Check firewall settings

### No trades executed
- Strategies may be disabled
- Risk limits may be preventing trades
- Check logs for details: `npm run dev`

## Important Notes

⚠️ **Test with Demo First**
- Always test with a demo account before using real money
- Monitor for at least 24 hours

⚠️ **Risk Management**
- Start with small position sizes
- Never risk more than you can afford to lose
- Set appropriate stop-losses

⚠️ **Monitoring**
- Check logs regularly
- Monitor account balance
- Review strategy performance daily

## Commands Cheat Sheet

```bash
# Install
npm install

# Build
npm run build

# Run (development)
npm run dev

# Run (production)
npm start

# Watch mode (auto-reload)
npm run watch

# Clean build
npm run clean

# View logs
tail -f logs/combined.log
tail -f logs/trades.log
tail -f logs/error.log
```

## File Locations

- **Source Code:** `src/`
- **Strategies:** `config/strategies/`
- **Bot Settings:** `config/bot_settings.xml`
- **Environment:** `.env`
- **Logs:** `logs/`
- **State:** `bot_state.json` (auto-generated)
- **Build Output:** `dist/` (generated)

## Default Strategies

### Trend Following
- Uses 20-period SMA crossover
- 2% stop loss, 3% take profit
- Trades: R_50, R_75, R_100

### Mean Reversion
- Uses RSI overbought/oversold
- 1.5% stop loss, 2.5% take profit
- Trades: R_50, R_75

Both strategies are **enabled by default**.

## Getting Help

1. **Read the docs:**
   - [README.md](README.md) - Full documentation
   - [SETUP.md](SETUP.md) - Detailed setup guide
   - [STRATEGY_GUIDE.md](STRATEGY_GUIDE.md) - Strategy creation

2. **Enable debug logging:**
   ```bash
   LOG_LEVEL=debug npm run dev
   ```

3. **Check logs:**
   ```bash
   cat logs/error.log
   cat logs/combined.log
   ```

4. **Open an issue** with:
   - Error messages
   - Log excerpts
   - Steps to reproduce

## Safety Checklist

Before running with real money:

- [ ] Tested on demo account for 24+ hours
- [ ] Reviewed and understood all strategies
- [ ] Set appropriate risk limits
- [ ] Started with small position sizes
- [ ] Monitoring is in place
- [ ] Understood how to stop the bot
- [ ] Reviewed trade history and performance
- [ ] Tested reconnection behavior
- [ ] Backed up state files

## Quick Tips

💡 **Development Mode**
Use `npm run dev` for testing - it shows more detailed logs and restarts on file changes.

💡 **Watch Logs**
Open multiple terminals to watch different log files simultaneously.

💡 **State Persistence**
The bot saves its state to `bot_state.json` every minute. If it crashes, it will resume from the last saved state.

💡 **Graceful Shutdown**
Always use `Ctrl+C` to stop the bot. This ensures proper cleanup and state saving.

💡 **Strategy Testing**
Disable all strategies except one to test it in isolation:
```xml
<enabled>false</enabled>
```

## Performance Expectations

With default settings:
- **Trades per day:** 5-20 (depending on market conditions)
- **Win rate:** Target 50-60%
- **Risk per trade:** 1-2% of balance
- **Max drawdown:** Limited to 10%
- **Daily loss limit:** 5% of balance

Actual results will vary based on market conditions and strategy configuration.

## Next Actions

1. ✅ Install and configure (done!)
2. 📊 Monitor for 24 hours on demo
3. 📈 Review performance metrics
4. ⚙️ Adjust strategy parameters if needed
5. 🔄 Repeat steps 2-4 until satisfied
6. 💰 Consider using with real account (at your own risk)

## Support

- 📖 Documentation: See other `.md` files
- 🐛 Issues: GitHub issues
- 💬 Questions: Open a discussion

**Happy Trading! 🚀**

---

**Remember:** Trading involves risk. This bot is for educational purposes. Always test thoroughly and never risk more than you can afford to lose.
