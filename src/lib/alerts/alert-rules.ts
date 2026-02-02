import { db } from "@/database";
import { alertRules } from "@/database/tables";
import { eq } from "drizzle-orm";

/**
 * 警报规则管理
 * 提供警报规则的 CRUD 操作
 */

export interface AlertCondition {
  type: "priceChange" | "volume" | "fundingRate" | "ranking";
  operator: ">" | "<" | ">=" | "<=" | "==";
  value: number;
  period?: "1h" | "4h" | "12h" | "24h" | "7d";
  rankThreshold?: number; // 进入榜单前N名
}

export interface AlertRule {
  id: string;
  name: string;
  conditions: AlertCondition[];
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 创建警报规则
 */
export async function createAlertRule(
  name: string,
  conditions: AlertCondition[],
  enabled: boolean = true,
): Promise<AlertRule> {
  const [rule] = await db
    .insert(alertRules)
    .values({
      name,
      conditions: conditions as any, // JSONB类型
      enabled,
    })
    .returning();

  return {
    id: rule.id,
    name: rule.name,
    conditions: rule.conditions as AlertCondition[],
    enabled: rule.enabled,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  };
}

/**
 * 获取所有警报规则
 */
export async function getAllAlertRules(): Promise<AlertRule[]> {
  const rules = await db.select().from(alertRules);

  return rules.map((rule) => ({
    id: rule.id,
    name: rule.name,
    conditions: rule.conditions as AlertCondition[],
    enabled: rule.enabled,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  }));
}

/**
 * 获取启用的警报规则
 */
export async function getEnabledAlertRules(): Promise<AlertRule[]> {
  const rules = await db
    .select()
    .from(alertRules)
    .where(eq(alertRules.enabled, true));

  return rules.map((rule) => ({
    id: rule.id,
    name: rule.name,
    conditions: rule.conditions as AlertCondition[],
    enabled: rule.enabled,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  }));
}

/**
 * 获取单个警报规则
 */
export async function getAlertRule(id: string): Promise<AlertRule | null> {
  const [rule] = await db
    .select()
    .from(alertRules)
    .where(eq(alertRules.id, id))
    .limit(1);

  if (!rule) {
    return null;
  }

  return {
    id: rule.id,
    name: rule.name,
    conditions: rule.conditions as AlertCondition[],
    enabled: rule.enabled,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  };
}

/**
 * 更新警报规则
 */
export async function updateAlertRule(
  id: string,
  updates: {
    name?: string;
    conditions?: AlertCondition[];
    enabled?: boolean;
  },
): Promise<AlertRule | null> {
  const [rule] = await db
    .update(alertRules)
    .set({
      ...updates,
      conditions: updates.conditions as any,
      updatedAt: new Date(),
    })
    .where(eq(alertRules.id, id))
    .returning();

  if (!rule) {
    return null;
  }

  return {
    id: rule.id,
    name: rule.name,
    conditions: rule.conditions as AlertCondition[],
    enabled: rule.enabled,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  };
}

/**
 * 删除警报规则
 */
export async function deleteAlertRule(id: string): Promise<boolean> {
  const result = await db
    .delete(alertRules)
    .where(eq(alertRules.id, id))
    .returning();

  return result.length > 0;
}
