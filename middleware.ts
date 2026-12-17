import { NextRequest, NextResponse } from "next/server";
export async function middleware(req: NextRequest) {
  if (req.cookies.get("access")) return NextResponse.next();
  if (req.cookies.has("refresh")) {
    const r = await fetch(
      (process.env.API_URL || "http://127.0.0.1:4000") + "/api/v1/auth/refresh",
      { method: "POST", headers: { cookie: req.cookies.toString() } },
    );
    if (r.ok) {
      const cookies = r.headers.getSetCookie();
      for (const c of cookies) {
        const [name, value] = c.split(";")[0].split("=");
        req.cookies.set(name, value);
      }
      const response = NextResponse.next({ request: { headers: req.headers } });
      cookies.forEach((c) => response.headers.append("Set-Cookie", c));
      return response;
    }
  }
  return req.nextUrl.pathname.startsWith("/api/")
    ? NextResponse.json(
        { error: { code: 401, message: "Session expired" } },
        { status: 401 },
      )
    : NextResponse.redirect(new URL("/login", req.url));
}
export const config = {
  matcher: [
    "/dashboard",
    "/admin/:path*",
    "/tickets/:path*",
    "/api/v1/tickets/:path*",
    "/api/v1/events",
    "/api/v1/users/:path*",
  ],
};
