import { binanceClient, BinanceAPIError } from "./client";

/**
 * 币安现货市场数据接口
 */

export interface Ticker24h {
  symbol: string;
  priceChange: string;
  priceChangePercent: string;
  weightedAvgPrice: string;
  prevClosePrice: string;
  lastPrice: string;
  lastQty: string;
  bidPrice: string;
  bidQty: string;
  askPrice: string;
  askQty: string;
  openPrice: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openTime: number;
  closeTime: number;
  firstId: number;
  lastId: number;
  count: number;
}

export interface Kline {
  openTime: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  closeTime: number;
  quoteAssetVolume: string;
  numberOfTrades: number;
  takerBuyBaseAssetVolume: string;
  takerBuyQuoteAssetVolume: string;
  ignore: string;
}

export interface OrderBook {
  lastUpdateId: number;
  bids: Array<[string, string]>; // [price, quantity]
  asks: Array<[string, string]>; // [price, quantity]
}

export interface ExchangeInfo {
  timezone: string;
  serverTime: number;
  rateLimits: Array<{
    rateLimitType: string;
    interval: string;
    intervalNum: number;
    limit: number;
  }>;
  exchangeFilters: Array<any>;
  symbols: Array<{
    symbol: string;
    status: string;
    baseAsset: string;
    baseAssetPrecision: number;
    quoteAsset: string;
    quotePrecision: number;
    quoteAssetPrecision: number;
    orderTypes: string[];
    icebergAllowed: boolean;
    ocoAllowed: boolean;
    isSpotTradingAllowed: boolean;
    isMarginTradingAllowed: boolean;
    filters: Array<any>;
    permissions: string[];
  }>;
}

/**
 * 获取24小时价格变动统计
 */
export async function get24hTicker(
  symbol?: string,
): Promise<Ticker24h | Ticker24h[]> {
  try {
    const endpoint = symbol ? "/api/v3/ticker/24hr" : "/api/v3/ticker/24hr";
    const params = symbol ? { symbol } : {};
    return await binanceClient.get<Ticker24h | Ticker24h[]>(
      endpoint,
      params,
    );
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get 24h ticker: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 获取K线数据
 * @param symbol 交易对符号，如 BTCUSDT
 * @param interval 时间间隔：1h, 4h, 12h, 1d, 1w 等
 * @param limit 返回数量限制，默认500，最大1000
 * @param startTime 开始时间戳（可选）
 * @param endTime 结束时间戳（可选）
 */
export async function getKlines(
  symbol: string,
  interval: "1h" | "4h" | "12h" | "1d" | "1w" | string,
  limit: number = 500,
  startTime?: number,
  endTime?: number,
): Promise<Kline[]> {
  try {
    const params: Record<string, string | number> = {
      symbol,
      interval,
      limit: Math.min(limit, 1000),
    };

    if (startTime) {
      params.startTime = startTime;
    }
    if (endTime) {
      params.endTime = endTime;
    }

    const data = await binanceClient.get<any[]>(
      "/api/v3/klines",
      params,
    );

    // 转换数据格式
    return data.map((item) => ({
      openTime: item[0],
      open: item[1],
      high: item[2],
      low: item[3],
      close: item[4],
      volume: item[5],
      closeTime: item[6],
      quoteAssetVolume: item[7],
      numberOfTrades: item[8],
      takerBuyBaseAssetVolume: item[9],
      takerBuyQuoteAssetVolume: item[10],
      ignore: item[11],
    }));
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get klines: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 获取订单簿深度
 * @param symbol 交易对符号
 * @param limit 返回的深度档数，默认20，最大5000
 */
export async function getOrderBook(
  symbol: string,
  limit: number = 20,
): Promise<OrderBook> {
  try {
    const params = {
      symbol,
      limit: Math.min(limit, 5000),
    };

    return await binanceClient.get<OrderBook>(
      "/api/v3/depth",
      params,
    );
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get order book: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 获取交易规则和交易对信息
 */
export async function getExchangeInfo(): Promise<ExchangeInfo> {
  try {
    return await binanceClient.get<ExchangeInfo>("/api/v3/exchangeInfo");
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get exchange info: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 计算指定时间周期的涨跌幅
 * @param symbol 交易对符号
 * @param interval 时间周期：1h, 4h, 12h, 24h, 7d
 */
export async function getPriceChange(
  symbol: string,
  interval: "1h" | "4h" | "12h" | "24h" | "7d",
): Promise<number> {
  try {
    const now = Date.now();
    let startTime: number;
    const intervalMap: Record<string, number> = {
      "1h": 60 * 60 * 1000,
      "4h": 4 * 60 * 60 * 1000,
      "12h": 12 * 60 * 60 * 1000,
      "24h": 24 * 60 * 60 * 1000,
      "7d": 7 * 24 * 60 * 60 * 1000,
    };

    startTime = now - intervalMap[interval];

    // 获取当前价格
    const ticker = await get24hTicker(symbol);
    const currentPrice = parseFloat(
      Array.isArray(ticker) ? ticker[0].lastPrice : ticker.lastPrice,
    );

    // 获取历史K线数据
    const klines = await getKlines(symbol, "1h", 1, startTime);
    if (klines.length === 0) {
      return 0;
    }

    const historicalPrice = parseFloat(klines[0].open);
    const changePercent = ((currentPrice - historicalPrice) / historicalPrice) * 100;

    return changePercent;
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to calculate price change: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}
