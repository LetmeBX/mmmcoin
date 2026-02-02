import { NextRequest, NextResponse } from "next/server";
import { getOrderBook } from "@/lib/binance/spot";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 获取订单簿数据
 * GET /api/binance/orderbook?symbol=BTCUSDT&limit=20
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const symbol = searchParams.get("symbol");

    if (!symbol) {
      return NextResponse.json(
        { success: false, error: "Symbol parameter is required" },
        { status: 400 },
      );
    }

    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const orderBook = await getOrderBook(symbol, limit);

    return NextResponse.json({
      success: true,
      data: orderBook,
    });
  } catch (error) {
    console.error("Failed to get order book:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof BinanceAPIError
            ? error.message
            : "Failed to fetch order book data",
      },
      { status: 500 },
    );
  }
}
