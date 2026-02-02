import { db } from "@/database";
import { symbols, orderbookSnapshots, priceSnapshots } from "@/database/tables";
import { eq, desc, and, sql } from "drizzle-orm";
import { getOrderBook } from "@/lib/binance/spot";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 订单簿深度采集器
 * 负责获取指定币种的订单簿数据，存储前20档买卖盘数据
 */

/**
 * 采集单个币种的订单簿深度
 * @param symbol 交易对符号，如 BTCUSDT
 * @param limit 深度档数，默认20
 */
export async function collectOrderBook(
  symbol: string,
  limit: number = 20,
): Promise<void> {
  try {
    // 查找币种记录
    const symbolRecord = await db
      .select()
      .from(symbols)
      .where(eq(symbols.symbol, symbol))
      .limit(1);

    if (symbolRecord.length === 0) {
      console.warn(`Symbol ${symbol} not found in database`);
      return;
    }

    const symbolId = symbolRecord[0].id;

    // 获取订单簿数据
    const orderBook = await getOrderBook(symbol, limit);

    // 存储订单簿快照
    await db.insert(orderbookSnapshots).values({
      symbolId,
      bids: orderBook.bids as any, // JSONB类型
      asks: orderBook.asks as any,
    });
  } catch (error) {
    console.error(`Failed to collect order book for ${symbol}:`, error);
    throw error;
  }
}

/**
 * 批量采集多个币种的订单簿深度
 * @param symbolList 币种列表
 * @param limit 深度档数，默认20
 */
export async function collectOrderBooks(
  symbolList: string[],
  limit: number = 20,
): Promise<{
  success: number;
  failed: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let success = 0;
  let failed = 0;

  // 批量处理，每次处理5个币种以避免API限流
  const batchSize = 5;
  for (let i = 0; i < symbolList.length; i += batchSize) {
    const batch = symbolList.slice(i, i + batchSize);
    await Promise.allSettled(
      batch.map(async (symbol) => {
        try {
          await collectOrderBook(symbol, limit);
          success++;
        } catch (error) {
          failed++;
          errors.push(
            `${symbol}: ${error instanceof Error ? error.message : "Unknown error"}`,
          );
        }
      }),
    );

    // 避免API限流，每批之间延迟200ms
    if (i + batchSize < symbolList.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  return { success, failed, errors };
}

/**
 * 采集热门币种的订单簿深度（交易量前N名）
 * @param topN 采集前N名，默认50
 * @param limit 深度档数，默认20
 */
export async function collectTopOrderBooks(
  topN: number = 50,
  limit: number = 20,
): Promise<{
  success: number;
  failed: number;
  errors: string[];
}> {
  try {
    // 获取交易量前N名的币种（使用子查询获取最新快照）
    // 先获取每个币种的最新快照时间
    const latestTimestamps = await db
      .select({
        symbolId: priceSnapshots.symbolId,
        maxTimestamp: sql<Date>`MAX(${priceSnapshots.timestamp})`.as(
          "max_timestamp",
        ),
      })
      .from(priceSnapshots)
      .groupBy(priceSnapshots.symbolId)
      .as("latest_timestamps");

    // 获取交易量前N名的币种
    const topSymbols = await db
      .select({
        symbol: symbols.symbol,
        volume24h: priceSnapshots.volume24h,
      })
      .from(symbols)
      .innerJoin(priceSnapshots, eq(symbols.id, priceSnapshots.symbolId))
      .innerJoin(
        latestTimestamps,
        and(
          eq(priceSnapshots.symbolId, latestTimestamps.symbolId),
          eq(priceSnapshots.timestamp, latestTimestamps.maxTimestamp),
        ),
      )
      .orderBy(desc(priceSnapshots.volume24h))
      .limit(topN);

    const symbolList = topSymbols.map((s) => s.symbol);

    return await collectOrderBooks(symbolList, limit);
  } catch (error) {
    console.error("Failed to collect top order books:", error);
    return {
      success: 0,
      failed: 0,
      errors: [
        `Failed to collect top order books: ${error instanceof Error ? error.message : "Unknown error"}`,
      ],
    };
  }
}
