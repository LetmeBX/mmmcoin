import { NextRequest, NextResponse } from "next/server";
import {
  getAllNotifications,
  getUnreadNotifications,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
} from "@/lib/alerts/notifications";

/**
 * 获取所有通知
 * GET /api/alerts/notifications?unreadOnly=true&limit=100
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const unreadOnly = searchParams.get("unreadOnly") === "true";
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    const notifications = unreadOnly
      ? await getUnreadNotifications(limit)
      : await getAllNotifications(limit);

    const unreadCount = await getUnreadNotificationCount();

    return NextResponse.json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Failed to get notifications:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

/**
 * 标记所有通知为已读
 * POST /api/alerts/notifications/mark-all-read
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;

    if (action === "mark-all-read") {
      const count = await markAllNotificationsAsRead();
      return NextResponse.json({
        success: true,
        count,
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action" },
      { status: 400 },
    );
  } catch (error) {
    console.error("Failed to mark notifications as read:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
