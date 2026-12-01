import { NextRequest, NextResponse } from "next/server";
import {
  createWorkspace,
  listWorkspaces,
  updateWorkspace,
} from "@/lib/repositories";
import type { CurrencyCode, WorkspaceMode } from "@/lib/types";

export async function GET() {
  try {
    const workspaces = await listWorkspaces();
    return NextResponse.json({ workspaces });
  } catch (err) {
    console.error("GET /api/workspaces error:", err);
    return NextResponse.json(
      { error: "Failed to load workspaces" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      mode?: WorkspaceMode;
      currency?: CurrencyCode;
    };
    if (!body.name?.trim() || !body.mode) {
      return NextResponse.json(
        { error: "Workspace name and mode are required" },
        { status: 400 }
      );
    }
    const workspace = await createWorkspace({
      name: body.name.trim(),
      mode: body.mode,
      currency: body.currency ?? "USD",
    });
    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    console.error("POST /api/workspaces error:", err);
    return NextResponse.json(
      { error: "Failed to create workspace" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      name?: string;
      currency?: CurrencyCode;
      storageProvider?: string;
      storageContainer?: string;
    };
    if (!body.id) {
      return NextResponse.json(
        { error: "Workspace id is required" },
        { status: 400 }
      );
    }
    const workspace = await updateWorkspace(body.id, body);
    if (!workspace) {
      return NextResponse.json(
        { error: "Workspace not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ workspace });
  } catch (err) {
    console.error("PATCH /api/workspaces error:", err);
    return NextResponse.json(
      { error: "Failed to update workspace" },
      { status: 500 }
    );
  }
}
