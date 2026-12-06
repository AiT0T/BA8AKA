import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  getAdminCredentials,
  safeEqual,
  shouldUseSecureCookie,
  signAdminToken,
  verifyAdminToken,
} from "@/lib/auth";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const isAuthenticated = await verifyAdminToken(token);
  return NextResponse.json({
    isAuthenticated,
    user: isAuthenticated ? { role: "admin", callsign: "BA8AKA" } : null,
  });
}

export async function POST(request: Request) {
  try {
    const { username, password } = (await request.json()) as {
      username?: string;
      password?: string;
    };

    const creds = getAdminCredentials();
    const okUser = safeEqual(String(username || ""), creds.username);
    const okPass = safeEqual(String(password || ""), creds.password);

    if (okUser && okPass) {
      const token = await signAdminToken(creds.username);
      const cookieStore = await cookies();
      cookieStore.set(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        secure: shouldUseSecureCookie(),
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      });
      return NextResponse.json({ success: true });
    }

    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json(
      { success: false, error: "用户名或密码错误" },
      { status: 401 }
    );
  } catch (error) {
    console.error("Auth login error:", error);
    return NextResponse.json(
      { success: false, error: "认证服务配置异常，请检查环境变量" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
  return NextResponse.json({ success: true });
}
