# INSTITUTIONAL SMART OPTIONS BUYER - IMPLEMENTATION PLAN

## Project Overview
Upgrade the existing Indian Markets Options Hub into a professional, data-driven Institutional Multi-Confirmation Options Buyer Decision System.

## Implementation Phases

### Phase A: Existing Project Audit ✅ COMPLETED
- Inspected existing architecture (React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui)
- Inventory of existing modules: Dashboard, Option Chain, OI Analysis, Strategy Builder, Position Tracker, Watchlist, Broker Settings, IV Rank/Percentile, Greeks, Market Data Proxy
- Verified Upstox integration and working modules
- Identified data services: marketApi.ts, useMarketData.ts, websocketClient.ts, positionStore.ts, oiUtils.ts
- Noted broker integration: Dhan primary, with Zerodha, Angel One, Upstox, 5paisa, Fyers, Alice Blue
- Located test files: marketApi.test.ts, oiUtils.test.ts (20 tests passing)

### Phase B: Centralized Data Service (WEEK 1-2)
- Normalize index, futures and options data
- Fix instrument keys, expiry, ATM and lot size
- Implement data freshness and quality monitoring
- Verify historical and live data synchronization

### Phase C: Technical Indicator Engine (WEEK 2-3)
- Implement centralized calculations (VWAP, EMA, RSI, MACD, ADX, ATR, Bollinger, Supertrend, CPR, Pivot, Opening Range, Relative Volume, Volume Momentum, Futures OI Buildup, PCR, Max Pain)
- Add multi-timeframe support (30m, 15m, 5m, 3m, 1m)
- Add indicator UI controls
- Validate calculation accuracy

### Phase D: Institutional and Big Player Intelligence (WEEK 3-4)
- Add FII/DII and participant reports
- Add futures positioning analysis
- Add bid/ask and depth analysis
- Add option-chain activity detection
- Add aggressive buying/selling estimates and CVD safeguards

### Phase E: Unified Decision Engine (WEEK 4-5)
- Implement the three scores (Institutional Alignment, Live Market Confirmation, Options Execution)
- Add feature attribution and duplicate-signal protection
- Implement BUY CE / BUY PE / WAIT
- Implement mandatory gates and direction reversal protection

### Phase F: Strike, Entry and Exit (WEEK 5-6)
- Implement expiry and strike selection
- Implement entry/SL/targets
- Add risk/reward and quantity calculation
- Connect manual Position Tracker monitoring

### Phase G: Dashboard and UX (WEEK 6-7)
- Redesign the dashboard
- Add decision explanations
- Add Big Player panel
- Add score breakdown
- Add settings and alert controls
- Ensure responsive design

### Phase H: Testing and Final Validation (WEEK 7-8)
- Test calculations and data accuracy
- Test signal conditions
- Test failure and recovery scenarios
- Run historical replay
- Provide complete implementation report

## Key Design Decisions

1. One centralized market-data and calculation architecture - No duplicate engines
2. Upstox as primary broker data source - with Dhan/NSE fallbacks
3. Institutional data is supporting context, not automatic veto - FII/DII reports are periodic
4. Never fabricate institutional identity, CVD or unavailable data - Explicitly label UNKNOWN/NOT AVAILABLE
5. Three-score system - Institutional Alignment (100pts), Live Market Confirmation (100pts), Options Execution (100pts)
6. All score weights configurable through UI - User has full control
7. Never treat OI increases as proof of option buying - Every open contract has both buyer and seller
8. Never generate BUY signals from one indicator or one order-book snapshot - Multi-confirmation required
9. Explain every decision with evidence - Audit trail required
10. Display uncertainty and conflicting evidence - Dont force a trade when WAIT is correct
11. No automatic order execution - This is a decision system, not a trading bot
12. Keep API configuration and user settings in the UI - No CMD or source-code API key entry

## Data Sources

- Live: Upstox WebSocket Market Data V3, Upstox Option Chain and Greeks APIs
- Historical: Upstox Historical Candle V3, Yahoo Finance (free fallback)
- Institutional: Official NSE FII/DII periodic reports (not live)
- Alternative: TradingView scanner, IndexedDB local cache

## Output Format
Final output must be one of: BUY CE, BUY PE, or WAIT with detailed reasons including:
- Selected index, underlying LTP, market direction
- Selected strike, expiry, option premium
- Entry range, stop-loss, targets
- Risk/reward ratio
- Signal timestamp and data freshness
- Three score cards with breakdown
- Big Player Activity panel
- Market trend panel (multi-timeframe)
- Why this trade? explanation with supporting evidence and risks
- Invalidation conditions