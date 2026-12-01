import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthCookieRaw = req.cookies.get("monoledger_oauth_state")?.value;

  if (!code || !state || !oauthCookieRaw) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  let parsedState: { state: string; next?: string };
  try {
    parsedState = JSON.parse(oauthCookieRaw) as { state: string; next?: string };
  } catch {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  if (parsedState.state !== state) {
    return NextResponse.redirect(new URL("/login?error=oauth_mismatch", req.url));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=oauth_config", req.url));
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    new URL(req.url).origin;
  const redirectUri = `${origin}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );
    if (!profileRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_profile", req.url));
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
    };
    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.redirect(new URL("/login?error=oauth_email", req.url));
    }

    const displayName = profile.name?.trim() || email.split("@")[0];
    const db = await getDb();
    let userRow = await db.get<{ id: string; email: string; name: string }>(
      "SELECT id, email, name FROM users WHERE email = ?",
      [email]
    );

    if (!userRow) {
      const userId = `usr-g-${crypto.randomUUID().slice(0, 8)}`;
      await db.execute(
        `INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`,
        [userId, email, displayName, "oauth:google", new Date().toISOString()]
      );
      userRow = { id: userId, email, name: displayName };
    }

    const nextTarget =
      parsedState.next && parsedState.next.startsWith("/")
        ? parsedState.next
        : "/dashboard";
    const res = NextResponse.redirect(new URL(nextTarget, req.url));
    res.cookies.delete("monoledger_oauth_state");
    res.cookies.set(
      "monoledger_user",
      JSON.stringify({ id: userRow.id, email: userRow.email, name: userRow.name }),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      }
    );
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/login?error=oauth_failed", req.url));
  }
}
