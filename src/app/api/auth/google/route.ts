import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { WorkspaceMode } from "@/lib/types";

function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const checkOnly = searchParams.get("check") === "1";
  const nextPath = searchParams.get("next") || "/dashboard";
  const mode = (searchParams.get("mode") as WorkspaceMode) || "Personal";
  const configured = isGoogleOAuthConfigured();

  if (checkOnly) {
    return NextResponse.json({ configured });
  }

  if (!configured) {
    const returnPath =
      searchParams.get("from") === "register" ? "/register" : "/login";
    const fallbackUrl = new URL(returnPath, req.url);
    fallbackUrl.searchParams.set("google", "unconfigured");
    if (nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      fallbackUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(fallbackUrl);
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    new URL(req.url).origin;
  const redirectUri = `${origin}/api/auth/google/callback`;
  const state = crypto.randomBytes(16).toString("hex");

  const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!.trim());
  googleUrl.searchParams.set("redirect_uri", redirectUri);
  googleUrl.searchParams.set("response_type", "code");
  googleUrl.searchParams.set("scope", "openid email profile");
  googleUrl.searchParams.set("prompt", "select_account");
  googleUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(googleUrl);
  res.cookies.set(
    "monoledger_oauth_state",
    JSON.stringify({ state, next: nextPath, mode }),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    }
  );
  return res;
}

export async function POST(req: NextRequest) {
  const configured = isGoogleOAuthConfigured();
  return NextResponse.json(
    {
      error: configured
        ? "Start Google sign-in with GET /api/auth/google"
        : "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
    },
    { status: configured ? 405 : 503 }
  );
}
