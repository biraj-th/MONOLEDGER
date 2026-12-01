import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/expenses",
  "/subscriptions",
  "/budgets",
  "/approvals",
  "/clients",
  "/team",
  "/settings",
];

function isValidSessionCookie(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as { id?: string; email?: string };
    return Boolean(parsed?.id && parsed?.email);
  } catch {
    return false;
  }
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie = req.cookies.get("monoledger_user")?.value;
  if (!isValidSessionCookie(sessionCookie)) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/expenses/:path*",
    "/subscriptions/:path*",
    "/budgets/:path*",
    "/approvals/:path*",
    "/clients/:path*",
    "/team/:path*",
    "/settings/:path*",
  ],
};
