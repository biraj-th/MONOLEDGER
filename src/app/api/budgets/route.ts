import { NextRequest, NextResponse } from "next/server";
import { listBudgets, updateCategoryLimit } from "@/lib/repositories";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-personal";
    const budgets = await listBudgets(workspaceId);
    return NextResponse.json({ budgets });
  } catch (err) {
    console.error("GET /api/budgets error:", err);
    return NextResponse.json(
      { error: "Failed to load budgets" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      categoryId?: string;
      budgetLimit?: number;
    };
    if (!body.categoryId || body.budgetLimit === undefined || Number(body.budgetLimit) < 0) {
      return NextResponse.json(
        { error: "categoryId and non-negative budgetLimit are required" },
        { status: 400 }
      );
    }
    await updateCategoryLimit(body.categoryId, Number(body.budgetLimit));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/budgets error:", err);
    return NextResponse.json(
      { error: "Failed to update budget limit" },
      { status: 500 }
    );
  }
}
