/**
 * Centralized Data Quality Service
 * 
 * Monitors and reports on the quality and freshness of all market data sources.
 * Every decision must include data-quality status before generating signals.
 */

export type DataQualityState = "GOOD" | "DEGRADED" | "STALE" | "INSUFFICIENT";

export interface MarketDataSnapshot {
  lastLTPUpdate: number; // ms ago
  lastOIUpdate: number; // ms ago
  lastOptionChain: number; // ms ago
  lastCandles: number; // ms ago
  wsConnected: boolean;
  restStatus: "online" | "offline" | "unknown";
  instrumentCount: number;
}

export interface InstitutionalDataSnapshot {
  fiiDiiLastUpdate: number; // ms ago
  fiiDiiAvailable: boolean;
  lastReportDate: string | null;
  reportCategory: "FII/FPI" | "DII" | "NONE" | null;
}

export interface BigPlayerDataSnapshot {
  lastDepthUpdate: number; // ms ago
  lastTradeClassification: number; // ms ago
  activityDetected: boolean;
  bidAskImbalance: number; // -1 to 1, positive = buying pressure
  cumulativeVolumeDelta: number; // cumulative buyer-seller volume
}

export interface IndicatorDataSnapshot {
  sufficientHistory: boolean;
  lastCalculation: number; // ms ago
  gaps: string[]; // descriptions of any gaps in candle history
  missingIndicators: Set<string>;
}

export interface DataQualityReport {
  status: DataQualityState;
  timestamp: number;
  marketData: MarketDataSnapshot;
  institutional: InstitutionalDataSnapshot;
  bigPlayer: BigPlayerDataSnapshot;
  indicators: IndicatorDataSnapshot;
  overallFreshness: number; // ms since last successful full data fetch
}

export class DataQualityMonitor {
  private static instance: DataQualityMonitor;
  private reports: DataQualityReport = {
    status: "INSUFFICIENT",
    timestamp: 0,
    marketData: {
      lastLTPUpdate: Infinity,
      lastOIUpdate: Infinity,
      lastOptionChain: Infinity,
      lastCandles: Infinity,
      wsConnected: false,
      restStatus: "unknown",
      instrumentCount: 0,
    },
    institutional: {
      fiiDiiLastUpdate: Infinity,
      fiiDiiAvailable: false,
      lastReportDate: null,
      reportCategory: null,
    },
    bigPlayer: {
      lastDepthUpdate: Infinity,
      lastTradeClassification: Infinity,
      activityDetected: false,
      bidAskImbalance: 0,
      cumulativeVolumeDelta: 0,
    },
    indicators: {
      sufficientHistory: false,
      lastCalculation: Infinity,
      gaps: [],
      missingIndicators: new Set(),
    },
    overallFreshness: Infinity,
  };

  private constructor() {
    this.updateOverallFreshness();
  }

  static getInstance(): DataQualityMonitor {
    if (!DataQualityMonitor.instance) {
      DataQualityMonitor.instance = new DataQualityMonitor();
    }
    return DataQualityMonitor.instance;
  }

  updateMarketData(
    timestamps: { lastLTPUpdate: number; lastOIUpdate: number; lastOptionChain: number; lastCandles: number },
    wsConnected: boolean,
    restStatus: "online" | "offline" | "unknown",
    instrumentCount: number
  ) {
    const now = Date.now();
    this.reports.marketData = {
      lastLTPUpdate: now - timestamps.lastLTPUpdate,
      lastOIUpdate: now - timestamps.lastOIUpdate,
      lastOptionChain: now - timestamps.lastOptionChain,
      lastCandles: now - timestamps.lastCandles,
      wsConnected,
      restStatus,
      instrumentCount,
    };
    this.updateOverallFreshness();
  }

  updateInstitutionalData(
    timestamp: number,
    available: boolean,
    reportDate: string | null,
    reportCategory: "FII/FPI" | "DII" | "NONE" | null
  ) {
    const now = Date.now();
    this.reports.institutional = {
      fiiDiiLastUpdate: now - timestamp,
      fiiDiiAvailable: available,
      lastReportDate: reportDate,
      reportCategory,
    };
    this.updateOverallFreshness();
  }

  updateBigPlayerData(
    timestamps: { lastDepthUpdate: number; lastTradeClassification: number },
    activityDetected: boolean,
    bidAskImbalance: number,
    cumulativeVolumeDelta: number
  ) {
    const now = Date.now();
    this.reports.bigPlayer = {
      lastDepthUpdate: now - timestamps.lastDepthUpdate,
      lastTradeClassification: now - timestamps.lastTradeClassification,
      activityDetected,
      bidAskImbalance,
      cumulativeVolumeDelta,
    };
    this.updateOverallFreshness();
  }

  updateIndicatorData(sufficientHistory: boolean, missingIndicators: Set<string> = new Set()) {
    const now = Date.now();
    this.reports.indicators = {
      sufficientHistory,
      lastCalculation: now,
      gaps: sufficientHistory ? [] : ["insufficient candle history for one or more indicators"],
      missingIndicators,    };
    this.updateOverallFreshness();
  }

  private updateOverallFreshness() {
    const { marketData, institutional, bigPlayer, indicators } = this.reports;
    let maxAge = 0;

    if (marketData.lastLTPUpdate > maxAge) maxAge = marketData.lastLTPUpdate;
    if (marketData.lastOIUpdate > maxAge) maxAge = marketData.lastOIUpdate;
    if (marketData.lastOptionChain > maxAge) maxAge = marketData.lastOptionChain;
    if (marketData.lastCandles > maxAge) maxAge = marketData.lastCandles;
    if (institutional.fiiDiiLastUpdate > maxAge) maxAge = institutional.fiiDiiLastUpdate;
    if (bigPlayer.lastDepthUpdate > maxAge) maxAge = bigPlayer.lastDepthUpdate;
    if (bigPlayer.lastTradeClassification > maxAge) maxAge = bigPlayer.lastTradeClassification;

    if (!indicators.sufficientHistory) {
      this.reports.overallFreshness = Infinity;
      this.reports.status = "INSUFFICIENT";
      return;
    }

    this.reports.overallFreshness = maxAge;
    this.determineStatus();
  }

  private determineStatus() {
    const { marketData, institutional, bigPlayer, indicators, overallFreshness } = this.reports;

    if (!indicators.sufficientHistory) {
      this.reports.status = "INSUFFICIENT";
      return;
    }

    const isLive = marketData.wsConnected || marketData.restStatus === "online";
    const staleThreshold = isLive ? 300000 : 1800000; // 5 min live, 30 min offline
    const isStale = overallFreshness > staleThreshold;

    if (isStale) {
      this.reports.status = "STALE";
      return;
    }

    const hasMinimumData = marketData.restStatus !== "unknown" && marketData.wsConnected !== false && institutional.fiiDiiAvailable !== false;

    if (!hasMinimumData) {
      this.reports.status = "DEGRADED";
      return;
    }

    this.reports.status = "GOOD";
  }

  getReport(): DataQualityReport {
    this.determineStatus();
    return { ...this.reports };
  }

  canGenerateDecision(): boolean {
    const report = this.getReport();
    return report.status === "GOOD";
  }

  getStatusMessage(): string {
    const report = this.getReport();
    switch (report.status) {
      case "GOOD": return "Data quality is good. All sources are fresh and available.";
      case "DEGRADED": return "Data quality is degraded. Some sources may be stale or missing.";
      case "STALE": return `Market data is stale (age: ${Math.round(this.reports.overallFreshness / 1000)}s). Wait for fresh data before making decisions.`;
      case "INSUFFICIENT": return "Insufficient data. Cannot generate decisions with current data.";
      default: return "Unknown data quality state.";
    }
  }
}

export const dataQualityMonitor = DataQualityMonitor.getInstance();