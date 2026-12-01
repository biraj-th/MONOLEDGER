import { NextRequest, NextResponse } from "next/server";
import { deleteSubscription, updateSubscription } from "@/lib/repositories";
import type { BillingCycle, SubscriptionStatus } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Partial<{
      status: SubscriptionStatus;
      autoRenew: boolean;
      amount: number;
      billingCycle: BillingCycle;
      nextBillingDate: string;
    }>;

    const subscription = await updateSubscription(id, body);
    if (!subscription) {
      return NextResponse.json(
        { error: "Subscription not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ subscription });
  } catch (err) {
    console.error("PATCH /api/subscriptions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update subscription" },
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
    await deleteSubscription(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/subscriptions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete subscription" },
      { status: 500 }
    );
  }
}
