import { NextRequest, NextResponse } from "next/server";
import { db } from "@/database";
import { symbols, priceSnapshots } from "@/database/tables";
import { eq, and, gte, desc, sql } from "drizzle-orm";

/**
 * 获取涨跌幅榜单数据（带筛选）
 * GET /api/dashboard/top-movers?period=24h&category=large&minVolume=1000000&sortBy=priceChange24h&limit=100
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get("period") || "24h"; // 1h, 4h, 12h, 24h, 7d
    const category = searchParams.get("category"); // large, mid, small
    const minVolume = searchParams.get("minVolume");
    const sortBy = searchParams.get("sortBy") || `priceChange${period}`;
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    // 构建查询条件
    const conditions = [];

    // 市值分类筛选
    if (category) {
      conditions.push(eq(symbols.category, category as any));
    }

    // 交易量阈值筛选
    if (minVolume) {
      conditions.push(gte(priceSnapshots.volume24h, parseFloat(minVolume)));
    }

    // 获取每个币种的最新价格快照
    // 使用子查询获取最新快照
    const latestSnapshots = db
      .select({
        symbolId: priceSnapshots.symbolId,
        maxTimestamp: sql<Date>`MAX(${priceSnapshots.timestamp})`.as(
          "max_timestamp",
        ),
      })
      .from(priceSnapshots)
      .groupBy(priceSnapshots.symbolId)
      .as("latest_snapshots");

    // 构建排序字段
    let orderByField;
    switch (sortBy) {
      case "priceChange1h":
        orderByField = priceSnapshots.priceChange1h;
        break;
      case "priceChange4h":
        orderByField = priceSnapshots.priceChange4h;
        break;
      case "priceChange12h":
        orderByField = priceSnapshots.priceChange12h;
        break;
      case "priceChange24h":
        orderByField = priceSnapshots.priceChange24h;
        break;
      case "priceChange7d":
        orderByField = priceSnapshots.priceChange7d;
        break;
      case "volume24h":
        orderByField = priceSnapshots.volume24h;
        break;
      case "marketCap":
        orderByField = symbols.marketCap;
        break;
      default:
        orderByField = priceSnapshots.priceChange24h;
    }

    // 查询数据
    const results = await db
      .select({
        symbol: symbols.symbol,
        baseAsset: symbols.baseAsset,
        quoteAsset: symbols.quoteAsset,
        price: priceSnapshots.price,
        volume24h: priceSnapshots.volume24h,
        priceChange1h: priceSnapshots.priceChange1h,
        priceChange4h: priceSnapshots.priceChange4h,
        priceChange12h: priceSnapshots.priceChange12h,
        priceChange24h: priceSnapshots.priceChange24h,
        priceChange7d: priceSnapshots.priceChange7d,
        marketCap: symbols.marketCap,
        category: symbols.category,
        timestamp: priceSnapshots.timestamp,
      })
      .from(symbols)
      .innerJoin(priceSnapshots, eq(symbols.id, priceSnapshots.symbolId))
      .innerJoin(
        latestSnapshots,
        and(
          eq(priceSnapshots.symbolId, latestSnapshots.symbolId),
          eq(priceSnapshots.timestamp, latestSnapshots.maxTimestamp),
        ),
      )
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(orderByField))
      .limit(limit);

    return NextResponse.json({
      success: true,
      data: results,
      count: results.length,
    });
  } catch (error) {
    console.error("Failed to get top movers:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
