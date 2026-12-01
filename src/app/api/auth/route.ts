import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { WorkspaceMode } from "@/lib/types";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

const MODE_DEFAULT_WS: Record<WorkspaceMode, string> = {
  Personal: "ws-personal",
  Professional: "ws-pro",
  Organization: "ws-org",
};

export async function GET(req: NextRequest) {
  const sessionCookie = req.cookies.get("monoledger_user")?.value;
  if (!sessionCookie) {
    return NextResponse.json({ user: null, authenticated: false });
  }
  try {
    const parsed = JSON.parse(sessionCookie) as {
      id?: string;
      email?: string;
      name?: string;
    };
    if (!parsed?.id || !parsed?.email) {
      return NextResponse.json({ user: null, authenticated: false });
    }
    return NextResponse.json({ user: parsed, authenticated: true });
  } catch {
    return NextResponse.json({ user: null, authenticated: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "login" | "register" | "logout";
      email?: string;
      password?: string;
      name?: string;
      workspaceMode?: WorkspaceMode;
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete("monoledger_user");
      return res;
    }

    const db = await getDb();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const mode: WorkspaceMode = body.workspaceMode ?? "Personal";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (body.action === "register") {
      const existing = await db.get<{ id: string }>(
        "SELECT id FROM users WHERE email = ?",
        [email]
      );
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists" },
          { status: 409 }
        );
      }
      const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const name = body.name?.trim() || email.split("@")[0];
      await db.execute(
        `INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`,
        [userId, email, name, hashPassword(password), new Date().toISOString()]
      );
      const user = { id: userId, email, name };
      const res = NextResponse.json({
        user,
        authenticated: true,
        recommendedWorkspaceId: MODE_DEFAULT_WS[mode],
      });
      res.cookies.set("monoledger_user", JSON.stringify(user), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    const userRow = await db.get<{
      id: string;
      email: string;
      name: string;
      password_hash: string;
    }>("SELECT id, email, name, password_hash FROM users WHERE email = ?", [
      email,
    ]);

    if (
      !userRow ||
      userRow.password_hash.startsWith("oauth:") ||
      userRow.password_hash !== hashPassword(password)
    ) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = { id: userRow.id, email: userRow.email, name: userRow.name };
    const res = NextResponse.json({
      user,
      authenticated: true,
      recommendedWorkspaceId: MODE_DEFAULT_WS[mode],
    });
    res.cookies.set("monoledger_user", JSON.stringify(user), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("POST /api/auth error:", err);
    return NextResponse.json(
      { error: "Authentication request failed" },
      { status: 500 }
    );
  }
}
