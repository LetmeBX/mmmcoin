import { collectAllPrices } from "./price-collector";
import { collectTopOrderBooks } from "./orderbook-collector";
import { collectAllFundingRates } from "./funding-rate-collector";
import { evaluateAllAlertRules } from "@/lib/alerts/alert-engine";

/**
 * 主数据采集服务
 * 协调各个采集器，定时采集币安数据并写入数据库
 */

export interface CollectionResult {
  prices: {
    success: number;
    failed: number;
    errors: string[];
  };
  orderbooks: {
    success: number;
    failed: number;
    errors: string[];
  };
  fundingRates: {
    success: number;
    failed: number;
    errors: string[];
  };
  timestamp: Date;
}

/**
 * 执行完整的数据采集流程
 * @param includeOrderBooks 是否采集订单簿数据（默认true，但只采集热门币种）
 */
export async function collectAllData(
  includeOrderBooks: boolean = true,
): Promise<CollectionResult> {
  const timestamp = new Date();
  const result: CollectionResult = {
    prices: { success: 0, failed: 0, errors: [] },
    orderbooks: { success: 0, failed: 0, errors: [] },
    fundingRates: { success: 0, failed: 0, errors: [] },
    timestamp,
  };

  try {
    // 1. 采集价格数据（最优先，因为其他数据可能依赖币种信息）
    console.log("Starting price collection...");
    result.prices = await collectAllPrices();
    console.log(
      `Price collection completed: ${result.prices.success} success, ${result.prices.failed} failed`,
    );

    // 2. 采集资金费率数据
    console.log("Starting funding rate collection...");
    result.fundingRates = await collectAllFundingRates();
    console.log(
      `Funding rate collection completed: ${result.fundingRates.success} success, ${result.fundingRates.failed} failed`,
    );

    // 3. 采集订单簿数据（可选，只采集热门币种以节省API调用）
    if (includeOrderBooks) {
      console.log("Starting orderbook collection...");
      result.orderbooks = await collectTopOrderBooks(50, 20); // 采集前50名，每档20档深度
      console.log(
        `Orderbook collection completed: ${result.orderbooks.success} success, ${result.orderbooks.failed} failed`,
      );
    }

    // 4. 评估警报规则
    console.log("Evaluating alert rules...");
    const alertResult = await evaluateAllAlertRules();
    console.log(
      `Alert evaluation completed: ${alertResult.evaluated} rules evaluated, ${alertResult.triggered} notifications triggered`,
    );
    if (alertResult.errors.length > 0) {
      console.warn("Alert evaluation errors:", alertResult.errors);
    }
  } catch (error) {
    console.error("Data collection failed:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    result.prices.errors.push(`Collection error: ${errorMessage}`);
  }

  return result;
}

/**
 * 执行轻量级数据采集（只采集价格和资金费率，不采集订单簿）
 */
export async function collectLightweightData(): Promise<CollectionResult> {
  return collectAllData(false);
}
