import { NextRequest, NextResponse } from "next/server";
import { deleteExpense, updateExpense } from "@/lib/repositories";
import type { ExpenseStatus, PolicyCheck } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Partial<{
      categoryId: string;
      clientId: string | null;
      merchant: string;
      description: string;
      amount: number;
      date: string;
      status: ExpenseStatus;
      taxDeductible: boolean;
      billable: boolean;
      notes: string;
      policyCheck: PolicyCheck;
    }>;

    const expense = await updateExpense(id, body);
    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    return NextResponse.json({ expense });
  } catch (err) {
    console.error("PATCH /api/expenses/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update expense" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteExpense(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/expenses/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete expense" },
      { status: 500 }
    );
  }
}
