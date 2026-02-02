import { NextRequest, NextResponse } from "next/server";
import {
  getAlertRule,
  updateAlertRule,
  deleteAlertRule,
  type AlertCondition,
} from "@/lib/alerts/alert-rules";

/**
 * 获取单个警报规则
 * GET /api/alerts/rules/[id]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const rule = await getAlertRule(params.id);

    if (!rule) {
      return NextResponse.json(
        { success: false, error: "Alert rule not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error("Failed to get alert rule:", error);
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
 * 更新警报规则
 * PUT /api/alerts/rules/[id]
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const body = await request.json();
    const { name, conditions, enabled } = body;

    const updates: {
      name?: string;
      conditions?: AlertCondition[];
      enabled?: boolean;
    } = {};

    if (name !== undefined) updates.name = name;
    if (conditions !== undefined) updates.conditions = conditions;
    if (enabled !== undefined) updates.enabled = enabled;

    const rule = await updateAlertRule(params.id, updates);

    if (!rule) {
      return NextResponse.json(
        { success: false, error: "Alert rule not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error("Failed to update alert rule:", error);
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
 * 删除警报规则
 * DELETE /api/alerts/rules/[id]
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const deleted = await deleteAlertRule(params.id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Alert rule not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Failed to delete alert rule:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
