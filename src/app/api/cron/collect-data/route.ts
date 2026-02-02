import { NextRequest, NextResponse } from "next/server";
import { collectLightweightData } from "@/lib/data-collector/collector";
import env from "@/env";

/**
 * 定时任务端点：数据采集
 * 可配置为 Vercel Cron Jobs 或独立 Node.js 服务调用
 * 
 * 安全验证：使用 CRON_SECRET 环境变量进行身份验证
 */
export async function GET(request: NextRequest) {
  try {
    // 验证请求来源（Vercel Cron 或带密钥的请求）
    const authHeader = request.headers.get("authorization");
    const cronSecret = env.CRON_SECRET;

    // 如果配置了 CRON_SECRET，则验证请求
    if (cronSecret) {
      const expectedAuth = `Bearer ${cronSecret}`;
      if (authHeader !== expectedAuth) {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 401 },
        );
      }
    }

    // 执行数据采集
    console.log("Starting scheduled data collection...");
    const result = await collectLightweightData();

    return NextResponse.json({
      success: true,
      result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Cron job failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}

/**
 * POST 方法也支持（用于手动触发）
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
