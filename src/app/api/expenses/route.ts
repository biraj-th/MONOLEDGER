import { NextRequest, NextResponse } from "next/server";
import { createExpense, listExpenses } from "@/lib/repositories";
import type { ExpenseStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-personal";
    const expenses = await listExpenses(workspaceId, {
      search: searchParams.get("search") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      taxDeductible: searchParams.get("taxDeductible") === "true",
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
    });
    return NextResponse.json({ expenses });
  } catch (err) {
    console.error("GET /api/expenses error:", err);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      workspaceId?: string;
      categoryId?: string;
      memberId?: string | null;
      clientId?: string | null;
      merchant?: string;
      description?: string;
      amount?: number;
      date?: string;
      status?: ExpenseStatus;
      taxDeductible?: boolean;
      billable?: boolean;
      receiptUrl?: string;
      notes?: string;
    };

    if (
      !body.workspaceId ||
      !body.categoryId ||
      !body.merchant?.trim() ||
      body.amount === undefined ||
      Number(body.amount) <= 0 ||
      !body.date
    ) {
      return NextResponse.json(
        { error: "workspaceId, categoryId, merchant, positive amount, and date are required" },
        { status: 400 }
      );
    }

    const expense = await createExpense({
      workspaceId: body.workspaceId,
      categoryId: body.categoryId,
      memberId: body.memberId ?? null,
      clientId: body.clientId ?? null,
      merchant: body.merchant.trim(),
      description: body.description?.trim() ?? "",
      amount: Number(body.amount),
      date: body.date,
      status: body.status ?? "Approved",
      taxDeductible: Boolean(body.taxDeductible),
      billable: Boolean(body.billable),
      receiptUrl: body.receiptUrl ?? "",
      notes: body.notes?.trim() ?? "",
    });
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    console.error("POST /api/expenses error:", err);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}
