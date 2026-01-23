import { parseString } from 'xml2js';
import { promises as fs } from 'fs';
import { StrategyConfig, EntrySignal, ExitRule, PositionSizing, TradingHours, BotConfig } from '../models/types';
import { logger } from './logger';

export class XMLParser {
  static async parseStrategyFile(filePath: string): Promise<StrategyConfig> {
    try {
      const xmlContent = await fs.readFile(filePath, 'utf-8');
      const parsed = await this.parseXML(xmlContent);
      
      const strategy = parsed.strategy;
      
      return {
        name: strategy.metadata[0].name[0],
        description: strategy.metadata[0].description[0],
        enabled: strategy.metadata[0].enabled[0].toLowerCase() === 'true',
        symbols: strategy.symbols[0].symbol.map((s: string) => s.trim()),
        entrySignals: this.parseEntrySignals(strategy.entrySignals[0]),
        exitRules: this.parseExitRules(strategy.exitRules[0]),
        positionSizing: this.parsePositionSizing(strategy.positionSizing[0]),
        tradingHours: strategy.tradingHours ? this.parseTradingHours(strategy.tradingHours[0]) : undefined,
        maxOpenPositions: parseInt(strategy.riskManagement[0].maxOpenPositions[0])
      };
    } catch (error) {
      logger.error(`Failed to parse strategy file ${filePath}:`, error);
      throw error;
    }
  }

  static async parseBotConfig(filePath: string): Promise<BotConfig> {
    try {
      const xmlContent = await fs.readFile(filePath, 'utf-8');
      const parsed = await this.parseXML(xmlContent);
      
      const config = parsed.botConfig;
      
      return {
        maxDrawdownPercent: parseFloat(config.riskLimits[0].maxDrawdownPercent[0]),
        dailyLossLimit: parseFloat(config.riskLimits[0].dailyLossLimit[0]),
        maxExposurePercent: parseFloat(config.riskLimits[0].maxExposurePercent[0]),
        reconnectAttempts: parseInt(config.connection[0].reconnectAttempts[0]),
        reconnectDelayMs: parseInt(config.connection[0].reconnectDelayMs[0]),
        tickIntervalMs: parseInt(config.connection[0].tickIntervalMs[0])
      };
    } catch (error) {
      logger.error(`Failed to parse bot config file ${filePath}:`, error);
      throw error;
    }
  }

  private static parseXML(xmlContent: string): Promise<any> {
    return new Promise((resolve, reject) => {
      parseString(xmlContent, { explicitArray: true }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  }

  private static parseEntrySignals(signalsNode: any): EntrySignal[] {
    const signals: EntrySignal[] = [];
    
    if (signalsNode.signal) {
      for (const signal of signalsNode.signal) {
        signals.push(this.parseSignal(signal));
      }
    }
    
    return signals;
  }

  private static parseSignal(signalNode: any): EntrySignal {
    const signal: EntrySignal = {
      type: signalNode.$.type,
      condition: signalNode.condition?.[0] || '',
      operator: signalNode.operator?.[0] || 'gt'
    };

    if (signalNode.value) {
      signal.value = parseFloat(signalNode.value[0]);
    }

    if (signalNode.indicator) {
      const ind = signalNode.indicator[0];
      signal.indicator = {
        name: ind.$.name,
        period: ind.period ? parseInt(ind.period[0]) : undefined,
        field: ind.field?.[0] || 'close',
        parameters: ind.parameters ? this.parseParameters(ind.parameters[0]) : undefined
      };
    }

    if (signalNode.logic) {
      signal.logic = signalNode.logic[0];
    }

    if (signalNode.subSignals && signalNode.subSignals[0].signal) {
      signal.subConditions = signalNode.subSignals[0].signal.map((s: any) => this.parseSignal(s));
    }

    return signal;
  }

  private static parseExitRules(rulesNode: any): ExitRule[] {
    const rules: ExitRule[] = [];
    
    if (rulesNode.rule) {
      for (const rule of rulesNode.rule) {
        const exitRule: ExitRule = {
          type: rule.$.type
        };

        if (rule.value) {
          exitRule.value = parseFloat(rule.value[0]);
        }

        if (rule.percentage) {
          exitRule.percentage = parseFloat(rule.percentage[0]);
        }

        if (rule.timeMinutes) {
          exitRule.timeMinutes = parseInt(rule.timeMinutes[0]);
        }

        if (rule.signal) {
          exitRule.signal = this.parseSignal(rule.signal[0]);
        }

        rules.push(exitRule);
      }
    }
    
    return rules;
  }

  private static parsePositionSizing(sizingNode: any): PositionSizing {
    return {
      method: sizingNode.method[0],
      value: parseFloat(sizingNode.value[0]),
      maxRiskPerTrade: sizingNode.maxRiskPerTrade ? parseFloat(sizingNode.maxRiskPerTrade[0]) : undefined
    };
  }

  private static parseTradingHours(hoursNode: any): TradingHours {
    return {
      daysOfWeek: hoursNode.daysOfWeek[0].split(',').map((d: string) => parseInt(d.trim())),
      startHour: parseInt(hoursNode.startHour[0]),
      endHour: parseInt(hoursNode.endHour[0]),
      timezone: hoursNode.timezone?.[0]
    };
  }

  private static parseParameters(paramsNode: any): Record<string, number> {
    const params: Record<string, number> = {};
    
    if (paramsNode.param) {
      for (const param of paramsNode.param) {
        params[param.$.name] = parseFloat(param._);
      }
    }
    
    return params;
  }
}
