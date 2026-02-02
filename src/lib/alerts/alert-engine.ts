import { getEnabledAlertRules, type AlertCondition } from "./alert-rules";
import { createNotification } from "./notifications";
import { db } from "@/database";
import { symbols, priceSnapshots, fundingRates } from "@/database/tables";
import { eq, desc, sql } from "drizzle-orm";

/**
 * 警报引擎
 * 评估所有启用的警报规则，检查价格变动、资金费率等条件，触发通知
 */

/**
 * 评估单个条件
 */
async function evaluateCondition(
  condition: AlertCondition,
  symbolId: string,
  symbol: string,
): Promise<boolean> {
  switch (condition.type) {
    case "priceChange": {
      if (!condition.period) return false;

      // 获取最新价格快照
      const latestSnapshot = await db
        .select()
        .from(priceSnapshots)
        .where(eq(priceSnapshots.symbolId, symbolId))
        .orderBy(desc(priceSnapshots.timestamp))
        .limit(1);

      if (latestSnapshot.length === 0) return false;

      const snapshot = latestSnapshot[0];
      let priceChange: number | null = null;

      switch (condition.period) {
        case "1h":
          priceChange = snapshot.priceChange1h;
          break;
        case "4h":
          priceChange = snapshot.priceChange4h;
          break;
        case "12h":
          priceChange = snapshot.priceChange12h;
          break;
        case "24h":
          priceChange = snapshot.priceChange24h;
          break;
        case "7d":
          priceChange = snapshot.priceChange7d;
          break;
      }

      if (priceChange === null) return false;

      return evaluateOperator(priceChange, condition.operator, condition.value);
    }

    case "volume": {
      const latestSnapshot = await db
        .select()
        .from(priceSnapshots)
        .where(eq(priceSnapshots.symbolId, symbolId))
        .orderBy(desc(priceSnapshots.timestamp))
        .limit(1);

      if (latestSnapshot.length === 0) return false;

      const volume = latestSnapshot[0].volume24h;
      return evaluateOperator(volume, condition.operator, condition.value);
    }

    case "fundingRate": {
      const latestRate = await db
        .select()
        .from(fundingRates)
        .where(eq(fundingRates.symbolId, symbolId))
        .orderBy(desc(fundingRates.timestamp))
        .limit(1);

      if (latestRate.length === 0) return false;

      const rate = latestRate[0].fundingRate * 100; // 转换为百分比
      return evaluateOperator(rate, condition.operator, condition.value);
    }

    case "ranking": {
      if (!condition.period || !condition.rankThreshold) return false;

      // 获取当前排名
      const rankField = `priceChange${condition.period}` as keyof typeof priceSnapshots;
      const allSnapshots = await db
        .select({
          symbolId: priceSnapshots.symbolId,
          [rankField]: priceSnapshots[rankField],
        })
        .from(priceSnapshots)
        .orderBy(desc(priceSnapshots[rankField] as any))
        .limit(1000);

      const rank = allSnapshots.findIndex((s) => s.symbolId === symbolId) + 1;
      return rank > 0 && rank <= condition.rankThreshold;
    }

    default:
      return false;
  }
}

/**
 * 评估操作符
 */
function evaluateOperator(
  value: number,
  operator: AlertCondition["operator"],
  threshold: number,
): boolean {
  switch (operator) {
    case ">":
      return value > threshold;
    case "<":
      return value < threshold;
    case ">=":
      return value >= threshold;
    case "<=":
      return value <= threshold;
    case "==":
      return Math.abs(value - threshold) < 0.0001; // 浮点数比较
    default:
      return false;
  }
}

/**
 * 评估所有启用的警报规则
 */
export async function evaluateAllAlertRules(): Promise<{
  evaluated: number;
  triggered: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let evaluated = 0;
  let triggered = 0;

  try {
    // 获取所有启用的警报规则
    const rules = await getEnabledAlertRules();

    // 获取所有币种
    const allSymbols = await db.select().from(symbols);

    // 评估每个规则
    for (const rule of rules) {
      try {
        // 检查每个币种是否满足规则的所有条件
        for (const symbol of allSymbols) {
          let allConditionsMet = true;

          // 评估所有条件
          for (const condition of rule.conditions) {
            const conditionMet = await evaluateCondition(
              condition,
              symbol.id,
              symbol.symbol,
            );
            if (!conditionMet) {
              allConditionsMet = false;
              break;
            }
          }

          // 如果所有条件都满足，触发通知
          if (allConditionsMet) {
            const message = `${symbol.symbol} 触发了警报规则: ${rule.name}`;
            await createNotification(
              message,
              rule.id,
              symbol.id,
              {
                symbol: symbol.symbol,
                ruleName: rule.name,
                conditions: rule.conditions,
              },
            );
            triggered++;
          }
        }

        evaluated++;
      } catch (error) {
        errors.push(
          `Rule ${rule.id}: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    }
  } catch (error) {
    errors.push(
      `Failed to evaluate alert rules: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }

  return { evaluated, triggered, errors };
}
