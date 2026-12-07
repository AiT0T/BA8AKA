import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const PUBLIC_WRITE_RULES: { pattern: RegExp; methods: string[] }[] = [
  { pattern: /^\/api\/auth$/, methods: ["POST", "DELETE"] },
  { pattern: /^\/api\/site$/, methods: ["PATCH"] },
  { pattern: /^\/api\/presence$/, methods: ["POST"] },
  { pattern: /^\/api\/articles\/[^/]+\/stats$/, methods: ["POST"] },
  { pattern: /^\/api\/inspirations\/[^/]+\/like$/, methods: ["POST"] },
  { pattern: /^\/api\/friends\/submit$/, methods: ["POST"] },
];

const ADMIN_PRIVATE_READ_PATTERNS = [
  /^\/api\/todos(\/|$)/,
  /^\/api\/requirements(\/|$)/,
  /^\/api\/admin(\/|$)/,
];

// Simple in-memory rate limit for public write endpoints
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const isAdmin = await verifyAdminToken(token);

  // Protect /admin pages
  if (pathname.startsWith("/admin")) {
    if (!isAdmin) {
      const loginUrl = new URL("/login", process.env.NEXT_PUBLIC_BASE_URL || request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Redirect already authenticated admin away from /login
  if (pathname === "/login" && isAdmin) {
    return NextResponse.redirect(new URL("/admin", process.env.NEXT_PUBLIC_BASE_URL || request.url));
  }

  // API authorization guard
  if (pathname.startsWith("/api/")) {
    // 1. Admin-only private GET endpoints (todos, requirements, backup)
    if (ADMIN_PRIVATE_READ_PATTERNS.some((re) => re.test(pathname))) {
      if (!isAdmin) {
        return NextResponse.json({ error: "需要管理员权限" }, { status: 401 });
      }
      return NextResponse.next();
    }

    // 2. Write operations: default-deny unless in explicit public whitelist
    if (WRITE_METHODS.has(method)) {
      const isPublicWrite = PUBLIC_WRITE_RULES.some(
        (rule) => rule.pattern.test(pathname) && rule.methods.includes(method)
      );

      if (isPublicWrite) {
        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          "local";
        if (isRateLimited(`${ip}:${pathname}`, pathname === "/api/friends/submit" ? 5 : 60)) {
          return NextResponse.json(
            { error: "请求过于频繁，请稍后再试" },
            { status: 429 }
          );
        }
        return NextResponse.next();
      }

      if (!isAdmin) {
        return NextResponse.json({ error: "需要管理员权限" }, { status: 401 });
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login", "/api/:path*"],
};
