import { NextRequest, NextResponse } from "next/server";
import { db } from "@/database";
import { symbols, fundingRates } from "@/database/tables";
import { eq, desc, sql, gte, lte } from "drizzle-orm";
import { getAverageFundingRate } from "@/lib/binance/futures";

/**
 * 获取资金费率异动榜数据
 * GET /api/dashboard/funding-rates?type=positive&limit=50
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type") || "all"; // positive, negative, all
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    // 获取每个币种的最新资金费率
    const latestRates = db
      .select({
        symbolId: fundingRates.symbolId,
        maxTimestamp: sql<Date>`MAX(${fundingRates.timestamp})`.as(
          "max_timestamp",
        ),
      })
      .from(fundingRates)
      .groupBy(fundingRates.symbolId)
      .as("latest_rates");

    // 查询最新资金费率数据
    const results = await db
      .select({
        symbol: symbols.symbol,
        baseAsset: symbols.baseAsset,
        quoteAsset: symbols.quoteAsset,
        fundingRate: fundingRates.fundingRate,
        markPrice: fundingRates.markPrice,
        nextFundingTime: fundingRates.nextFundingTime,
        timestamp: fundingRates.timestamp,
      })
      .from(symbols)
      .innerJoin(fundingRates, eq(symbols.id, fundingRates.symbolId))
      .innerJoin(
        latestRates,
        and(
          eq(fundingRates.symbolId, latestRates.symbolId),
          eq(fundingRates.timestamp, latestRates.maxTimestamp),
        ),
      )
      .orderBy(desc(fundingRates.fundingRate))
      .limit(limit * 2); // 获取更多数据以便筛选

    // 计算每个币种的平均费率并识别异常
    const enrichedResults = await Promise.all(
      results.map(async (item) => {
        try {
          const averageRate = await getAverageFundingRate(item.symbol, 24);
          const deviation =
            averageRate !== 0
              ? ((item.fundingRate - averageRate) / Math.abs(averageRate)) * 100
              : 0;

          return {
            ...item,
            averageRate,
            deviation,
            isPositive: item.fundingRate > 0,
          };
        } catch (error) {
          console.error(
            `Failed to calculate average for ${item.symbol}:`,
            error,
          );
          return {
            ...item,
            averageRate: 0,
            deviation: 0,
            isPositive: item.fundingRate > 0,
          };
        }
      }),
    );

    // 根据类型筛选
    let filteredResults = enrichedResults;
    if (type === "positive") {
      filteredResults = enrichedResults.filter((r) => r.fundingRate > 0);
    } else if (type === "negative") {
      filteredResults = enrichedResults.filter((r) => r.fundingRate < 0);
    }

    // 按费率绝对值排序
    filteredResults.sort((a, b) => Math.abs(b.fundingRate) - Math.abs(a.fundingRate));

    return NextResponse.json({
      success: true,
      data: filteredResults.slice(0, limit),
      count: filteredResults.length,
    });
  } catch (error) {
    console.error("Failed to get funding rates:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
