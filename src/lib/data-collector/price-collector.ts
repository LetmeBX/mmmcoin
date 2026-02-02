import { db } from "@/database";
import { symbols, priceSnapshots } from "@/database/tables";
import { eq } from "drizzle-orm";
import {
  get24hTicker,
  getPriceChange,
  type Ticker24h,
} from "@/lib/binance/spot";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 价格数据采集器
 * 负责获取所有交易对的24h ticker数据，计算各时间周期涨跌幅，并存储价格快照
 */

export interface PriceSnapshotData {
  symbol: string;
  price: number;
  volume24h: number;
  priceChange1h?: number;
  priceChange4h?: number;
  priceChange12h?: number;
  priceChange24h?: number;
  priceChange7d?: number;
}

/**
 * 获取或创建币种记录
 */
async function getOrCreateSymbol(
  symbol: string,
  baseAsset: string,
  quoteAsset: string,
): Promise<string> {
  const existing = await db
    .select()
    .from(symbols)
    .where(eq(symbols.symbol, symbol))
    .limit(1);

  if (existing.length > 0) {
    return existing[0].id;
  }

  // 创建新币种记录
  const [newSymbol] = await db
    .insert(symbols)
    .values({
      symbol,
      baseAsset,
      quoteAsset,
      status: "TRADING",
    })
    .returning({ id: symbols.id });

  return newSymbol.id;
}

/**
 * 计算市值分类
 */
function categorizeMarketCap(marketCap?: number): "large" | "mid" | "small" | null {
  if (!marketCap) {
    return null;
  }

  // 巨市值：> 100亿美元
  if (marketCap > 10_000_000_000) {
    return "large";
  }
  // 大中市值：10亿 - 100亿美元
  if (marketCap > 1_000_000_000) {
    return "mid";
  }
  // 小市值：< 10亿美元
  return "small";
}

/**
 * 更新币种市值分类
 */
async function updateSymbolCategory(
  symbolId: string,
  marketCap: number,
): Promise<void> {
  const category = categorizeMarketCap(marketCap);
  if (category) {
    await db
      .update(symbols)
      .set({
        marketCap,
        category,
        updatedAt: new Date(),
      })
      .where(eq(symbols.id, symbolId));
  }
}

/**
 * 采集单个币种的价格数据
 */
export async function collectSymbolPrice(
  ticker: Ticker24h,
): Promise<void> {
  try {
    // 解析交易对符号
    const symbol = ticker.symbol;
    const baseAsset = symbol.replace(/USDT|USDC|BUSD|BTC|ETH$/, "");
    const quoteAsset = symbol.replace(new RegExp(`^${baseAsset}`), "");

    // 获取或创建币种记录
    const symbolId = await getOrCreateSymbol(symbol, baseAsset, quoteAsset);

    // 计算各时间周期涨跌幅
    const [priceChange1h, priceChange4h, priceChange12h, priceChange24h, priceChange7d] =
      await Promise.allSettled([
        getPriceChange(symbol, "1h"),
        getPriceChange(symbol, "4h"),
        getPriceChange(symbol, "12h"),
        getPriceChange(symbol, "24h"),
        getPriceChange(symbol, "7d"),
      ]).then((results) =>
        results.map((r) => (r.status === "fulfilled" ? r.value : undefined)),
      );

    // 计算市值（使用24h交易量估算，实际应该从其他API获取）
    const volume24h = parseFloat(ticker.quoteVolume);
    const price = parseFloat(ticker.lastPrice);
    // 简单估算：市值 = 价格 * 流通供应量（这里用交易量作为代理）
    const estimatedMarketCap = volume24h * price * 0.1; // 简化估算

    // 更新币种市值分类
    await updateSymbolCategory(symbolId, estimatedMarketCap);

    // 存储价格快照
    await db.insert(priceSnapshots).values({
      symbolId,
      price: parseFloat(ticker.lastPrice),
      volume24h: parseFloat(ticker.quoteVolume),
      priceChange1h: priceChange1h,
      priceChange4h: priceChange4h,
      priceChange12h: priceChange12h,
      priceChange24h: priceChange24h || parseFloat(ticker.priceChangePercent),
      priceChange7d: priceChange7d,
    });
  } catch (error) {
    console.error(`Failed to collect price for ${ticker.symbol}:`, error);
    // 不抛出错误，继续处理其他币种
  }
}

/**
 * 批量采集所有币种的价格数据
 */
export async function collectAllPrices(): Promise<{
  success: number;
  failed: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let success = 0;
  let failed = 0;

  try {
    // 获取所有24h ticker数据
    const tickers = await get24hTicker();
    const tickerArray = Array.isArray(tickers) ? tickers : [tickers];

    // 批量处理，每次处理10个币种以避免API限流
    const batchSize = 10;
    for (let i = 0; i < tickerArray.length; i += batchSize) {
      const batch = tickerArray.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (ticker) => {
          try {
            await collectSymbolPrice(ticker);
            success++;
          } catch (error) {
            failed++;
            errors.push(
              `${ticker.symbol}: ${error instanceof Error ? error.message : "Unknown error"}`,
            );
          }
        }),
      );

      // 避免API限流，每批之间延迟100ms
      if (i + batchSize < tickerArray.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    errors.push(`Failed to collect prices: ${errorMessage}`);
    console.error("Price collection failed:", error);
  }

  return { success, failed, errors };
}
