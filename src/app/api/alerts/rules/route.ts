import { NextRequest, NextResponse } from "next/server";
import {
  createAlertRule,
  getAllAlertRules,
  getAlertRule,
  updateAlertRule,
  deleteAlertRule,
  type AlertCondition,
} from "@/lib/alerts/alert-rules";

/**
 * 获取所有警报规则
 * GET /api/alerts/rules
 */
export async function GET(request: NextRequest) {
  try {
    const rules = await getAllAlertRules();
    return NextResponse.json({
      success: true,
      data: rules,
    });
  } catch (error) {
    console.error("Failed to get alert rules:", error);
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
 * 创建警报规则
 * POST /api/alerts/rules
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, conditions, enabled } = body;

    if (!name || !conditions || !Array.isArray(conditions)) {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 },
      );
    }

    const rule = await createAlertRule(name, conditions, enabled ?? true);

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error("Failed to create alert rule:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
