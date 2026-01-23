# Strategy Configuration Guide

This guide explains how to create and configure trading strategies using XML files.

## Table of Contents

1. [Strategy Structure](#strategy-structure)
2. [Metadata](#metadata)
3. [Symbols](#symbols)
4. [Entry Signals](#entry-signals)
5. [Exit Rules](#exit-rules)
6. [Position Sizing](#position-sizing)
7. [Trading Hours](#trading-hours)
8. [Risk Management](#risk-management)
9. [Examples](#examples)
10. [Best Practices](#best-practices)

## Strategy Structure

A strategy XML file follows this basic structure:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<strategy>
  <metadata>...</metadata>
  <symbols>...</symbols>
  <entrySignals>...</entrySignals>
  <exitRules>...</exitRules>
  <positionSizing>...</positionSizing>
  <tradingHours>...</tradingHours>  <!-- Optional -->
  <riskManagement>...</riskManagement>
</strategy>
```

## Metadata

Define basic information about your strategy:

```xml
<metadata>
  <name>My Strategy Name</name>
  <description>Brief description of what the strategy does</description>
  <enabled>true</enabled>  <!-- Set to false to disable -->
</metadata>
```

**Fields:**
- `name` - Unique identifier for the strategy
- `description` - Human-readable description
- `enabled` - `true` or `false` to enable/disable

## Symbols

Specify which Deriv instruments to trade:

```xml
<symbols>
  <symbol>R_50</symbol>
  <symbol>R_75</symbol>
  <symbol>R_100</symbol>
</symbols>
```

**Common Deriv Symbols:**
- `R_10` - Volatility 10 Index
- `R_25` - Volatility 25 Index
- `R_50` - Volatility 50 Index
- `R_75` - Volatility 75 Index
- `R_100` - Volatility 100 Index
- `frxEURUSD` - EUR/USD
- `frxGBPUSD` - GBP/USD
- And many more...

## Entry Signals

Entry signals determine when to enter a trade. The bot supports:

### Signal Types

1. **Price-based signals**
2. **Indicator-based signals**
3. **Composite signals** (multiple conditions)

### Price-Based Signals

Trade when price reaches a specific level:

```xml
<signal type="price">
  <condition>buy</condition>  <!-- or 'sell' -->
  <operator>gt</operator>     <!-- greater than -->
  <value>100.50</value>
</signal>
```

**Operators:**
- `gt` - Greater than
- `lt` - Less than
- `gte` - Greater than or equal
- `lte` - Less than or equal
- `eq` - Equal to

### Indicator-Based Signals

Trade based on technical indicators:

#### Simple Moving Average (SMA)

```xml
<signal type="indicator">
  <condition>buy</condition>
  <operator>cross_above</operator>
  <indicator name="SMA">
    <period>20</period>
    <field>close</field>
  </indicator>
</signal>
```

This triggers a BUY when price crosses above the 20-period SMA.

#### Exponential Moving Average (EMA)

```xml
<signal type="indicator">
  <condition>sell</condition>
  <operator>cross_below</operator>
  <indicator name="EMA">
    <period>50</period>
    <field>close</field>
  </indicator>
</signal>
```

#### Relative Strength Index (RSI)

```xml
<signal type="indicator">
  <condition>buy</condition>
  <operator>cross_below</operator>
  <value>30</value>  <!-- Oversold level -->
  <indicator name="RSI">
    <period>14</period>
    <field>close</field>
  </indicator>
</signal>
```

This triggers a BUY when RSI crosses below 30 (oversold).

For overbought (SELL signal):

```xml
<signal type="indicator">
  <condition>sell</condition>
  <operator>cross_above</operator>
  <value>70</value>  <!-- Overbought level -->
  <indicator name="RSI">
    <period>14</period>
    <field>close</field>
  </indicator>
</signal>
```

#### MACD (Moving Average Convergence Divergence)

```xml
<signal type="indicator">
  <condition>buy</condition>
  <operator>cross_above</operator>
  <indicator name="MACD">
    <period>12</period>
  </indicator>
</signal>
```

Triggers when MACD histogram crosses above zero (bullish).

#### Bollinger Bands

```xml
<signal type="indicator">
  <condition>buy</condition>
  <operator>cross_below</operator>
  <indicator name="BB">
    <period>20</period>
    <field>close</field>
  </indicator>
</signal>
```

Triggers when price crosses below lower Bollinger Band.

### Composite Signals (Multiple Conditions)

Combine multiple signals with AND/OR logic:

#### AND Logic (All conditions must be true)

```xml
<signal type="custom">
  <logic>AND</logic>
  <subSignals>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>gt</operator>
      <indicator name="RSI">
        <period>14</period>
      </indicator>
      <value>50</value>
    </signal>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_above</operator>
      <indicator name="SMA">
        <period>20</period>
      </indicator>
    </signal>
  </subSignals>
</signal>
```

#### OR Logic (Any condition can be true)

```xml
<signal type="custom">
  <logic>OR</logic>
  <subSignals>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_below</operator>
      <value>30</value>
      <indicator name="RSI">
        <period>14</period>
      </indicator>
    </signal>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_below</operator>
      <indicator name="BB">
        <period>20</period>
      </indicator>
    </signal>
  </subSignals>
</signal>
```

## Exit Rules

Exit rules determine when to close a position.

### Stop Loss (Percentage)

Close position if loss exceeds a percentage:

```xml
<rule type="stop_loss">
  <percentage>2</percentage>  <!-- 2% loss -->
</rule>
```

### Take Profit (Percentage)

Close position when profit reaches a percentage:

```xml
<rule type="take_profit">
  <percentage>3</percentage>  <!-- 3% profit -->
</rule>
```

### Stop Loss (Fixed Price)

Close if price drops to a specific level:

```xml
<rule type="stop_loss">
  <value>95.50</value>
</rule>
```

### Time-Based Exit

Close position after a certain time period:

```xml
<rule type="time">
  <timeMinutes>30</timeMinutes>  <!-- Close after 30 minutes -->
</rule>
```

### Signal-Based Exit

Close when an opposite signal is detected:

```xml
<rule type="signal">
  <signal type="indicator">
    <condition>sell</condition>
    <operator>cross_below</operator>
    <indicator name="SMA">
      <period>20</period>
    </indicator>
  </signal>
</rule>
```

### Multiple Exit Rules

You can combine multiple exit rules. The first one to trigger will close the position:

```xml
<exitRules>
  <rule type="stop_loss">
    <percentage>2</percentage>
  </rule>
  <rule type="take_profit">
    <percentage>5</percentage>
  </rule>
  <rule type="time">
    <timeMinutes>60</timeMinutes>
  </rule>
</exitRules>
```

## Position Sizing

Control how much to risk per trade.

### Fixed Amount

Trade a fixed dollar amount:

```xml
<positionSizing>
  <method>fixed</method>
  <value>10</value>  <!-- $10 per trade -->
</positionSizing>
```

### Percentage of Balance

Trade a percentage of account balance:

```xml
<positionSizing>
  <method>percentage</method>
  <value>2</value>  <!-- 2% of balance -->
  <maxRiskPerTrade>1</maxRiskPerTrade>  <!-- Max 1% risk -->
</positionSizing>
```

### Kelly Criterion (Adaptive)

Automatically adjust size based on strategy performance:

```xml
<positionSizing>
  <method>kelly</method>
  <value>1</value>
  <maxRiskPerTrade>2</maxRiskPerTrade>
</positionSizing>
```

**Note:** Kelly criterion requires at least 10 trades of history to work effectively. Before that, it defaults to 1% of balance.

## Trading Hours

Restrict trading to specific times (optional):

```xml
<tradingHours>
  <daysOfWeek>1,2,3,4,5</daysOfWeek>  <!-- Monday-Friday -->
  <startHour>8</startHour>             <!-- 8 AM -->
  <endHour>18</endHour>                <!-- 6 PM -->
  <timezone>UTC</timezone>
</tradingHours>
```

**Days of Week:**
- `0` - Sunday
- `1` - Monday
- `2` - Tuesday
- `3` - Wednesday
- `4` - Thursday
- `5` - Friday
- `6` - Saturday

**Note:** Hours are in 24-hour format.

## Risk Management

Set limits for the strategy:

```xml
<riskManagement>
  <maxOpenPositions>3</maxOpenPositions>
</riskManagement>
```

This limits the strategy to a maximum of 3 concurrent open positions.

## Examples

### Example 1: Simple Trend Following

```xml
<?xml version="1.0" encoding="UTF-8"?>
<strategy>
  <metadata>
    <name>Simple Trend</name>
    <description>Buy when price crosses above 50 SMA, sell when crosses below</description>
    <enabled>true</enabled>
  </metadata>

  <symbols>
    <symbol>R_50</symbol>
  </symbols>

  <entrySignals>
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_above</operator>
      <indicator name="SMA">
        <period>50</period>
        <field>close</field>
      </indicator>
    </signal>
    
    <signal type="indicator">
      <condition>sell</condition>
      <operator>cross_below</operator>
      <indicator name="SMA">
        <period>50</period>
        <field>close</field>
      </indicator>
    </signal>
  </entrySignals>

  <exitRules>
    <rule type="stop_loss">
      <percentage>3</percentage>
    </rule>
    <rule type="take_profit">
      <percentage>5</percentage>
    </rule>
  </exitRules>

  <positionSizing>
    <method>percentage</method>
    <value>2</value>
  </positionSizing>

  <riskManagement>
    <maxOpenPositions>1</maxOpenPositions>
  </riskManagement>
</strategy>
```

### Example 2: RSI Mean Reversion

```xml
<?xml version="1.0" encoding="UTF-8"?>
<strategy>
  <metadata>
    <name>RSI Mean Reversion</name>
    <description>Buy oversold, sell overbought based on RSI</description>
    <enabled>true</enabled>
  </metadata>

  <symbols>
    <symbol>R_75</symbol>
    <symbol>R_100</symbol>
  </symbols>

  <entrySignals>
    <!-- Buy when RSI crosses below 30 -->
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_below</operator>
      <value>30</value>
      <indicator name="RSI">
        <period>14</period>
        <field>close</field>
      </indicator>
    </signal>
    
    <!-- Sell when RSI crosses above 70 -->
    <signal type="indicator">
      <condition>sell</condition>
      <operator>cross_above</operator>
      <value>70</value>
      <indicator name="RSI">
        <period>14</period>
        <field>close</field>
      </indicator>
    </signal>
  </entrySignals>

  <exitRules>
    <rule type="stop_loss">
      <percentage>2</percentage>
    </rule>
    <rule type="take_profit">
      <percentage>4</percentage>
    </rule>
    <rule type="time">
      <timeMinutes>45</timeMinutes>
    </rule>
  </exitRules>

  <positionSizing>
    <method>percentage</method>
    <value>1.5</value>
    <maxRiskPerTrade>1</maxRiskPerTrade>
  </positionSizing>

  <riskManagement>
    <maxOpenPositions>2</maxOpenPositions>
  </riskManagement>
</strategy>
```

### Example 3: MACD Crossover

```xml
<?xml version="1.0" encoding="UTF-8"?>
<strategy>
  <metadata>
    <name>MACD Crossover</name>
    <description>Trade MACD histogram crossovers</description>
    <enabled>true</enabled>
  </metadata>

  <symbols>
    <symbol>R_50</symbol>
    <symbol>R_75</symbol>
  </symbols>

  <entrySignals>
    <!-- Buy when MACD histogram crosses above zero -->
    <signal type="indicator">
      <condition>buy</condition>
      <operator>cross_above</operator>
      <indicator name="MACD">
        <period>12</period>
      </indicator>
    </signal>
    
    <!-- Sell when MACD histogram crosses below zero -->
    <signal type="indicator">
      <condition>sell</condition>
      <operator>cross_below</operator>
      <indicator name="MACD">
        <period>12</period>
      </indicator>
    </signal>
  </entrySignals>

  <exitRules>
    <rule type="stop_loss">
      <percentage>2.5</percentage>
    </rule>
    <rule type="take_profit">
      <percentage>4</percentage>
    </rule>
  </exitRules>

  <positionSizing>
    <method>kelly</method>
    <value>1</value>
    <maxRiskPerTrade>1.5</maxRiskPerTrade>
  </positionSizing>

  <tradingHours>
    <daysOfWeek>1,2,3,4,5</daysOfWeek>
    <startHour>8</startHour>
    <endHour>20</endHour>
    <timezone>UTC</timezone>
  </tradingHours>

  <riskManagement>
    <maxOpenPositions>2</maxOpenPositions>
  </riskManagement>
</strategy>
```

### Example 4: Multi-Condition Strategy

```xml
<?xml version="1.0" encoding="UTF-8"?>
<strategy>
  <metadata>
    <name>Multi-Condition</name>
    <description>Buy only when RSI is above 50 AND price crosses above SMA</description>
    <enabled>true</enabled>
  </metadata>

  <symbols>
    <symbol>R_100</symbol>
  </symbols>

  <entrySignals>
    <signal type="custom">
      <logic>AND</logic>
      <subSignals>
        <!-- Condition 1: RSI above 50 -->
        <signal type="indicator">
          <condition>buy</condition>
          <operator>gt</operator>
          <value>50</value>
          <indicator name="RSI">
            <period>14</period>
            <field>close</field>
          </indicator>
        </signal>
        
        <!-- Condition 2: Price crosses above 20 SMA -->
        <signal type="indicator">
          <condition>buy</condition>
          <operator>cross_above</operator>
          <indicator name="SMA">
            <period>20</period>
            <field>close</field>
          </indicator>
        </signal>
      </subSignals>
    </signal>
  </entrySignals>

  <exitRules>
    <rule type="stop_loss">
      <percentage>3</percentage>
    </rule>
    <rule type="take_profit">
      <percentage>6</percentage>
    </rule>
  </exitRules>

  <positionSizing>
    <method>percentage</method>
    <value>2.5</value>
    <maxRiskPerTrade>2</maxRiskPerTrade>
  </positionSizing>

  <riskManagement>
    <maxOpenPositions>1</maxOpenPositions>
  </riskManagement>
</strategy>
```

## Best Practices

### 1. Start Simple

Begin with simple strategies and test thoroughly before adding complexity.

### 2. Always Use Stop Loss

Never trade without a stop loss. Protect your capital.

```xml
<rule type="stop_loss">
  <percentage>2</percentage>  <!-- Recommended: 1-3% -->
</rule>
```

### 3. Risk-Reward Ratio

Aim for at least 1:1.5 risk-reward ratio:

```xml
<rule type="stop_loss">
  <percentage>2</percentage>
</rule>
<rule type="take_profit">
  <percentage>3</percentage>  <!-- 1.5x the stop loss -->
</rule>
```

### 4. Position Sizing

Never risk more than 1-2% per trade:

```xml
<positionSizing>
  <method>percentage</method>
  <value>2</value>
  <maxRiskPerTrade>1</maxRiskPerTrade>
</positionSizing>
```

### 5. Limit Open Positions

Don't overextend. Limit concurrent positions:

```xml
<riskManagement>
  <maxOpenPositions>3</maxOpenPositions>  <!-- Max 3-5 recommended -->
</riskManagement>
```

### 6. Test on Demo First

Always test new strategies on a demo account for at least 1-2 weeks.

### 7. Monitor Performance

Review strategy performance regularly and adjust as needed.

### 8. Avoid Over-Optimization

Don't create overly complex strategies that won't work in live markets.

### 9. Use Time-Based Exits

Consider adding time-based exits to prevent holding positions too long:

```xml
<rule type="time">
  <timeMinutes>60</timeMinutes>
</rule>
```

### 10. Diversify

Use multiple strategies with different approaches to diversify risk.

## Common Mistakes to Avoid

1. **No stop loss** - Always protect your capital
2. **Position sizing too large** - Never risk more than 2% per trade
3. **Too many indicators** - Keep it simple
4. **No backtesting** - Test before going live
5. **Emotional adjustments** - Stick to your strategy
6. **Ignoring risk limits** - Respect the bot's risk management
7. **Trading all the time** - Sometimes the best trade is no trade
8. **Chasing losses** - Don't increase position size after losses

## Testing Strategies

Before enabling a strategy:

1. **Backtest** (if possible) - Test with historical data
2. **Forward test** - Run on demo for 1-2 weeks
3. **Review metrics**:
   - Win rate (aim for >50%)
   - Profit factor (aim for >1.5)
   - Max drawdown (keep under 10%)
   - Average P&L (positive)
4. **Adjust parameters** if needed
5. **Start with small size** on live account
6. **Monitor closely** for first week
7. **Scale up gradually** if performing well

## Getting Help

If you need help creating strategies:

1. Study the provided examples
2. Review technical indicator documentation
3. Test signals individually before combining
4. Enable debug logging to see signal detection
5. Check logs for strategy evaluation details

## Resources

- [Deriv Trading Symbols](https://api.deriv.com/api-explorer#trading_symbols)
- [Technical Indicators Explained](https://www.investopedia.com/technical-analysis-4689657)
- [Risk Management Basics](https://www.investopedia.com/articles/trading/09/risk-management.asp)

Happy strategizing! 📊
