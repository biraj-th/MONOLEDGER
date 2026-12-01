import { NextRequest, NextResponse } from "next/server";
import {
  createCategory,
  deleteCategory,
  listCategories,
} from "@/lib/repositories";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId") ?? "ws-personal";
    const categories = await listCategories(workspaceId);
    return NextResponse.json({ categories });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json(
      { error: "Failed to load categories" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      workspaceId?: string;
      name?: string;
      budgetLimit?: number;
    };
    if (!body.workspaceId || !body.name?.trim()) {
      return NextResponse.json(
        { error: "workspaceId and category name are required" },
        { status: 400 }
      );
    }
    const category = await createCategory({
      workspaceId: body.workspaceId,
      name: body.name.trim(),
      budgetLimit: Number(body.budgetLimit ?? 0),
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("POST /api/categories error:", err);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    await deleteCategory(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/categories error:", err);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
