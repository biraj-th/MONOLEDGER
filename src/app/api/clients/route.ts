import { NextRequest, NextResponse } from "next/server";
import { createClient, listClients } from "@/lib/repositories";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-pro";
    const clients = await listClients(workspaceId);
    return NextResponse.json({ clients });
  } catch (err) {
    console.error("GET /api/clients error:", err);
    return NextResponse.json(
      { error: "Failed to fetch clients" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      workspaceId?: string;
      name?: string;
      projectName?: string;
      hourlyRate?: number;
    };
    if (!body.workspaceId || !body.name?.trim() || !body.projectName?.trim()) {
      return NextResponse.json(
        { error: "workspaceId, name, and projectName are required" },
        { status: 400 }
      );
    }
    const client = await createClient({
      workspaceId: body.workspaceId,
      name: body.name.trim(),
      projectName: body.projectName.trim(),
      hourlyRate: Number(body.hourlyRate ?? 0),
    });
    return NextResponse.json({ client }, { status: 201 });
  } catch (err) {
    console.error("POST /api/clients error:", err);
    return NextResponse.json(
      { error: "Failed to create client" },
      { status: 500 }
    );
  }
}
