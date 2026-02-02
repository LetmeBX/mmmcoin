import { NextRequest, NextResponse } from "next/server";
import { getFundingRate } from "@/lib/binance/futures";
import { BinanceAPIError } from "@/lib/binance/client";

/**
 * 获取资金费率数据
 * GET /api/binance/funding-rate?symbol=BTCUSDT
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const symbol = searchParams.get("symbol") || undefined;

    const fundingRate = await getFundingRate(symbol);

    return NextResponse.json({
      success: true,
      data: fundingRate,
    });
  } catch (error) {
    console.error("Failed to get funding rate:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof BinanceAPIError
            ? error.message
            : "Failed to fetch funding rate data",
      },
      { status: 500 },
    );
  }
}
