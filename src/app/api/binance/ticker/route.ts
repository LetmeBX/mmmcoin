import { NextRequest, NextResponse } from "next/server";
import { get24hTicker } from "@/lib/binance/spot";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 获取实时价格数据
 * GET /api/binance/ticker?symbol=BTCUSDT
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const symbol = searchParams.get("symbol") || undefined;

    const ticker = await get24hTicker(symbol);

    return NextResponse.json({
      success: true,
      data: ticker,
    });
  } catch (error) {
    console.error("Failed to get ticker:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof BinanceAPIError
            ? error.message
            : "Failed to fetch ticker data",
      },
      { status: 500 },
    );
  }
}
