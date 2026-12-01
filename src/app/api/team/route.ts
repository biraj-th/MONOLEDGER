import { NextRequest, NextResponse } from "next/server";
import {
  createMember,
  listMembers,
  updateMemberRole,
} from "@/lib/repositories";
import type { MemberRole } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-org";
    const members = await listMembers(workspaceId);
    return NextResponse.json({ members });
  } catch (err) {
    console.error("GET /api/team error:", err);
    return NextResponse.json(
      { error: "Failed to load team members" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      workspaceId?: string;
      name?: string;
      email?: string;
      role?: MemberRole;
      department?: string;
    };
    if (!body.workspaceId || !body.name?.trim() || !body.email?.trim()) {
      return NextResponse.json(
        { error: "workspaceId, name, and email are required" },
        { status: 400 }
      );
    }
    const member = await createMember({
      workspaceId: body.workspaceId,
      name: body.name.trim(),
      email: body.email.trim(),
      role: body.role ?? "Member",
      department: body.department ?? "Engineering",
    });
    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    console.error("POST /api/team error:", err);
    return NextResponse.json(
      { error: "Failed to invite team member" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      memberId?: string;
      role?: MemberRole;
    };
    if (!body.memberId || !body.role) {
      return NextResponse.json(
        { error: "memberId and role are required" },
        { status: 400 }
      );
    }
    await updateMemberRole(body.memberId, body.role);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/team error:", err);
    return NextResponse.json(
      { error: "Failed to update member role" },
      { status: 500 }
    );
  }
}
