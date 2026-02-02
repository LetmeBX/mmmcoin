import { db } from "@/database";
import { symbols, fundingRates } from "@/database/tables";
import { eq } from "drizzle-orm";
import {
  getFundingRate,
  getAverageFundingRate,
  type FundingRate,
} from "@/lib/binance/futures";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 资金费率采集器
 * 负责获取所有永续合约的资金费率，计算费率均值，识别异常费率
 */

/**
 * 采集单个币种的资金费率
 */
export async function collectFundingRate(
  fundingRateData: FundingRate,
): Promise<void> {
  try {
    // 查找币种记录（永续合约符号通常以USDT结尾）
    const symbol = fundingRateData.symbol;
    const symbolRecord = await db
      .select()
      .from(symbols)
      .where(eq(symbols.symbol, symbol))
      .limit(1);

    if (symbolRecord.length === 0) {
      // 如果币种不存在，创建新记录
      const baseAsset = symbol.replace(/USDT|USDC|BUSD$/, "");
      const quoteAsset = symbol.replace(new RegExp(`^${baseAsset}`), "");
      const [newSymbol] = await db
        .insert(symbols)
        .values({
          symbol,
          baseAsset,
          quoteAsset,
          status: "TRADING",
        })
        .returning({ id: symbols.id });

      // 存储资金费率
      await db.insert(fundingRates).values({
        symbolId: newSymbol.id,
        fundingRate: parseFloat(fundingRateData.interestRate),
        markPrice: parseFloat(fundingRateData.markPrice),
        nextFundingTime: new Date(fundingRateData.nextFundingTime),
      });
    } else {
      // 存储资金费率
      await db.insert(fundingRates).values({
        symbolId: symbolRecord[0].id,
        fundingRate: parseFloat(fundingRateData.interestRate),
        markPrice: parseFloat(fundingRateData.markPrice),
        nextFundingTime: new Date(fundingRateData.nextFundingTime),
      });
    }
  } catch (error) {
    console.error(
      `Failed to collect funding rate for ${fundingRateData.symbol}:`,
      error,
    );
    throw error;
  }
}

/**
 * 批量采集所有永续合约的资金费率
 */
export async function collectAllFundingRates(): Promise<{
  success: number;
  failed: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let success = 0;
  let failed = 0;

  try {
    // 获取所有资金费率数据
    const rates = await getFundingRate();
    const rateArray = Array.isArray(rates) ? rates : [rates];

    // 批量处理，每次处理10个币种以避免API限流
    const batchSize = 10;
    for (let i = 0; i < rateArray.length; i += batchSize) {
      const batch = rateArray.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (rate) => {
          try {
            await collectFundingRate(rate);
            success++;
          } catch (error) {
            failed++;
            errors.push(
              `${rate.symbol}: ${error instanceof Error ? error.message : "Unknown error"}`,
            );
          }
        }),
      );

      // 避免API限流，每批之间延迟100ms
      if (i + batchSize < rateArray.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    errors.push(`Failed to collect funding rates: ${errorMessage}`);
    console.error("Funding rate collection failed:", error);
  }

  return { success, failed, errors };
}

/**
 * 计算资金费率均值（用于识别异常费率）
 * @param symbol 交易对符号
 * @param period 计算周期（小时数），默认24小时
 */
export async function calculateAverageFundingRate(
  symbol: string,
  period: number = 24,
): Promise<number> {
  try {
    return await getAverageFundingRate(symbol, period);
  } catch (error) {
    console.error(
      `Failed to calculate average funding rate for ${symbol}:`,
      error,
    );
    return 0;
  }
}

/**
 * 识别异常资金费率（高于或低于均值一定阈值）
 * @param threshold 偏离均值的阈值（百分比），默认50%
 */
export async function identifyAnomalousFundingRates(
  threshold: number = 50,
): Promise<
  Array<{
    symbol: string;
    currentRate: number;
    averageRate: number;
    deviation: number;
    isPositive: boolean;
  }>
> {
  const anomalies: Array<{
    symbol: string;
    currentRate: number;
    averageRate: number;
    deviation: number;
    isPositive: boolean;
  }> = [];

  try {
    // 获取所有当前资金费率
    const rates = await getFundingRate();
    const rateArray = Array.isArray(rates) ? rates : [rates];

    // 计算每个币种的均值并识别异常
    for (const rate of rateArray) {
      try {
        const averageRate = await calculateAverageFundingRate(rate.symbol);
        const currentRate = parseFloat(rate.interestRate);

        if (averageRate === 0) {
          continue;
        }

        // 计算偏离度（百分比）
        const deviation = Math.abs(
          ((currentRate - averageRate) / Math.abs(averageRate)) * 100,
        );

        if (deviation >= threshold) {
          anomalies.push({
            symbol: rate.symbol,
            currentRate,
            averageRate,
            deviation,
            isPositive: currentRate > averageRate,
          });
        }
      } catch (error) {
        console.error(
          `Failed to analyze funding rate for ${rate.symbol}:`,
          error,
        );
      }
    }
  } catch (error) {
    console.error("Failed to identify anomalous funding rates:", error);
  }

  return anomalies;
}
