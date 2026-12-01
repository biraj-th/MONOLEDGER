import { NextRequest, NextResponse } from "next/server";
import { listExpenses, updateExpense } from "@/lib/repositories";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-org";
    const status = searchParams.get("status") ?? undefined;
    const expenses = await listExpenses(workspaceId, { status });
    // Sort Pending claims first, then newest date
    const sorted = expenses.sort((a, b) => {
      if (a.status === "Pending" && b.status !== "Pending") return -1;
      if (a.status !== "Pending" && b.status === "Pending") return 1;
      return b.date.localeCompare(a.date);
    });
    return NextResponse.json({ claims: sorted });
  } catch (err) {
    console.error("GET /api/approvals error:", err);
    return NextResponse.json(
      { error: "Failed to fetch approval queue" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      expenseId?: string;
      decision?: "Approved" | "Rejected";
      notes?: string;
    };
    if (
      !body.expenseId ||
      (body.decision !== "Approved" && body.decision !== "Rejected")
    ) {
      return NextResponse.json(
        { error: "expenseId and decision ('Approved' | 'Rejected') are required" },
        { status: 400 }
      );
    }

    const updated = await updateExpense(body.expenseId, {
      status: body.decision,
      notes: body.notes,
    });

    if (!updated) {
      return NextResponse.json({ error: "Claim not found" }, { status: 404 });
    }
    return NextResponse.json({ claim: updated });
  } catch (err) {
    console.error("POST /api/approvals error:", err);
    return NextResponse.json(
      { error: "Failed to process approval decision" },
      { status: 500 }
    );
  }
}
