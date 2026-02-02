import { db } from "@/database";
import { notifications } from "@/database/tables";
import { eq, desc } from "drizzle-orm";

/**
 * 通知管理
 * 提供通知的创建、查询、标记已读等功能
 */

export interface Notification {
  id: string;
  alertRuleId?: string | null;
  symbolId?: string | null;
  message: string;
  data?: any;
  read: boolean;
  createdAt: Date;
}

/**
 * 创建通知
 */
export async function createNotification(
  message: string,
  alertRuleId?: string,
  symbolId?: string,
  data?: any,
): Promise<Notification> {
  const [notification] = await db
    .insert(notifications)
    .values({
      alertRuleId,
      symbolId,
      message,
      data: data as any, // JSONB类型
      read: false,
    })
    .returning();

  return {
    id: notification.id,
    alertRuleId: notification.alertRuleId,
    symbolId: notification.symbolId,
    message: notification.message,
    data: notification.data,
    read: notification.read,
    createdAt: notification.createdAt,
  };
}

/**
 * 获取所有通知
 */
export async function getAllNotifications(
  limit: number = 100,
): Promise<Notification[]> {
  const results = await db
    .select()
    .from(notifications)
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  return results.map((n) => ({
    id: n.id,
    alertRuleId: n.alertRuleId,
    symbolId: n.symbolId,
    message: n.message,
    data: n.data,
    read: n.read,
    createdAt: n.createdAt,
  }));
}

/**
 * 获取未读通知
 */
export async function getUnreadNotifications(
  limit: number = 100,
): Promise<Notification[]> {
  const results = await db
    .select()
    .from(notifications)
    .where(eq(notifications.read, false))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  return results.map((n) => ({
    id: n.id,
    alertRuleId: n.alertRuleId,
    symbolId: n.symbolId,
    message: n.message,
    data: n.data,
    read: n.read,
    createdAt: n.createdAt,
  }));
}

/**
 * 标记通知为已读
 */
export async function markNotificationAsRead(id: string): Promise<boolean> {
  const result = await db
    .update(notifications)
    .set({ read: true })
    .where(eq(notifications.id, id))
    .returning();

  return result.length > 0;
}

/**
 * 标记所有通知为已读
 */
export async function markAllNotificationsAsRead(): Promise<number> {
  const result = await db
    .update(notifications)
    .set({ read: true })
    .where(eq(notifications.read, false))
    .returning();

  return result.length;
}

/**
 * 获取未读通知数量
 */
export async function getUnreadNotificationCount(): Promise<number> {
  const results = await db
    .select()
    .from(notifications)
    .where(eq(notifications.read, false));

  return results.length;
}
