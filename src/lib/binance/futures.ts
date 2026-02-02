import { binanceClient, BinanceAPIError } from "./client";

/**
 * 币安合约市场数据接口
 */

export interface FundingRate {
  symbol: string;
  markPrice: string;
  indexPrice: string;
  estimatedSettlePrice: string;
  interestRate: string;
  nextFundingTime: number;
  time: number;
}

export interface FundingRateHistory {
  symbol: string;
  fundingTime: number;
  fundingRate: string;
  markPrice: string;
}

export interface MarkPrice {
  symbol: string;
  markPrice: string;
  indexPrice: string;
  estimatedSettlePrice: string;
  interestRate: string;
  nextFundingTime: number;
  time: number;
}

/**
 * 获取当前资金费率
 * @param symbol 交易对符号（可选，不传则返回所有）
 */
export async function getFundingRate(
  symbol?: string,
): Promise<FundingRate | FundingRate[]> {
  try {
    const endpoint = "/fapi/v1/premiumIndex";
    const params = symbol ? { symbol } : {};
    const baseUrl = binanceClient.getFuturesBaseUrl();

    return await binanceClient.get<FundingRate | FundingRate[]>(
      endpoint,
      params,
      baseUrl,
    );
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get funding rate: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 获取历史资金费率
 * @param symbol 交易对符号
 * @param limit 返回数量限制，默认100，最大1000
 * @param startTime 开始时间戳（可选）
 * @param endTime 结束时间戳（可选）
 */
export async function getFundingRateHistory(
  symbol: string,
  limit: number = 100,
  startTime?: number,
  endTime?: number,
): Promise<FundingRateHistory[]> {
  try {
    const params: Record<string, string | number> = {
      symbol,
      limit: Math.min(limit, 1000),
    };

    if (startTime) {
      params.startTime = startTime;
    }
    if (endTime) {
      params.endTime = endTime;
    }

    const baseUrl = binanceClient.getFuturesBaseUrl();
    return await binanceClient.get<FundingRateHistory[]>(
      "/fapi/v1/fundingRate",
      params,
      baseUrl,
    );
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get funding rate history: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 获取标记价格
 * @param symbol 交易对符号（可选，不传则返回所有）
 */
export async function getMarkPrice(
  symbol?: string,
): Promise<MarkPrice | MarkPrice[]> {
  try {
    const endpoint = "/fapi/v1/premiumIndex";
    const params = symbol ? { symbol } : {};
    const baseUrl = binanceClient.getFuturesBaseUrl();

    const data = await binanceClient.get<FundingRate | FundingRate[]>(
      endpoint,
      params,
      baseUrl,
    );

    // 转换数据格式
    if (Array.isArray(data)) {
      return data.map((item) => ({
        symbol: item.symbol,
        markPrice: item.markPrice,
        indexPrice: item.indexPrice,
        estimatedSettlePrice: item.estimatedSettlePrice,
        interestRate: item.interestRate,
        nextFundingTime: item.nextFundingTime,
        time: item.time,
      }));
    }

    return {
      symbol: data.symbol,
      markPrice: data.markPrice,
      indexPrice: data.indexPrice,
      estimatedSettlePrice: data.estimatedSettlePrice,
      interestRate: data.interestRate,
      nextFundingTime: data.nextFundingTime,
      time: data.time,
    };
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to get mark price: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}

/**
 * 计算资金费率均值
 * @param symbol 交易对符号
 * @param period 计算周期（小时数），默认24小时
 */
export async function getAverageFundingRate(
  symbol: string,
  period: number = 24,
): Promise<number> {
  try {
    const endTime = Date.now();
    const startTime = endTime - period * 60 * 60 * 1000;

    const history = await getFundingRateHistory(
      symbol,
      1000,
      startTime,
      endTime,
    );

    if (history.length === 0) {
      // 如果没有历史数据，返回当前费率
      const current = await getFundingRate(symbol);
      const rate = Array.isArray(current)
        ? parseFloat(current.find((r) => r.symbol === symbol)?.interestRate || "0")
        : parseFloat(current.interestRate);
      return rate;
    }

    const sum = history.reduce(
      (acc, item) => acc + parseFloat(item.fundingRate),
      0,
    );
    return sum / history.length;
  } catch (error) {
    if (error instanceof BinanceAPIError) {
      throw error;
    }
    throw new BinanceAPIError(
      `Failed to calculate average funding rate: ${error instanceof Error ? error.message : "Unknown error"}`,
      0,
      {},
    );
  }
}
