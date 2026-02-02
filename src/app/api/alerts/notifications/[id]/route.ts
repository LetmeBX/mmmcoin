import { NextRequest, NextResponse } from "next/server";
import { markNotificationAsRead } from "@/lib/alerts/notifications";

/**
 * 标记通知为已读
 * PUT /api/alerts/notifications/[id]
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const updated = await markNotificationAsRead(params.id);

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Notification not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Failed to mark notification as read:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
