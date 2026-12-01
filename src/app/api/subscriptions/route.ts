import { NextRequest, NextResponse } from "next/server";
import { createSubscription, listSubscriptions } from "@/lib/repositories";
import type { BillingCycle, SubscriptionStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-personal";
    const subscriptions = await listSubscriptions(workspaceId);
    return NextResponse.json({ subscriptions });
  } catch (err) {
    console.error("GET /api/subscriptions error:", err);
    return NextResponse.json(
      { error: "Failed to load subscriptions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      workspaceId?: string;
      categoryId?: string;
      name?: string;
      vendor?: string;
      amount?: number;
      billingCycle?: BillingCycle;
      nextBillingDate?: string;
      status?: SubscriptionStatus;
      autoRenew?: boolean;
    };

    if (
      !body.workspaceId ||
      !body.categoryId ||
      !body.name?.trim() ||
      !body.vendor?.trim() ||
      body.amount === undefined ||
      Number(body.amount) <= 0 ||
      !body.billingCycle ||
      !body.nextBillingDate
    ) {
      return NextResponse.json(
        { error: "All subscription fields are required" },
        { status: 400 }
      );
    }

    const subscription = await createSubscription({
      workspaceId: body.workspaceId,
      categoryId: body.categoryId,
      name: body.name.trim(),
      vendor: body.vendor.trim(),
      amount: Number(body.amount),
      billingCycle: body.billingCycle,
      nextBillingDate: body.nextBillingDate,
      status: body.status ?? "Active",
      autoRenew: body.autoRenew ?? true,
    });
    return NextResponse.json({ subscription }, { status: 201 });
  } catch (err) {
    console.error("POST /api/subscriptions error:", err);
    return NextResponse.json(
      { error: "Failed to create subscription" },
      { status: 500 }
    );
  }
}
