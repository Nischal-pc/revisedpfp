import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes under /portal/admin that are accessible WITHOUT being signed in
const PUBLIC_ADMIN_ROUTES = [
  "/portal/admin/signin",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const base = "/portal/admin";

  const isPublicRoute = PUBLIC_ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + "/"),
  );

  // Check all possible session cookie names that better-auth might set
  // proxy.ts runs on Node.js runtime in Next.js 16 — cookies() is sync here
  const sessionToken =
    request.cookies.get("pfp_auth.session_token")?.value ||
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-pfp_auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  const isAuthenticated = Boolean(sessionToken);

  // Protected route + not signed in → redirect to signin
  if (!isPublicRoute && !isAuthenticated) {
    const signInUrl = new URL(`${base}/signin`, request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // A signed-in visitor opening the sign-in page is sent on by the admin layout, not here. This file
  // can only see that a cookie EXISTS, not that the session behind it is valid. Redirecting on that
  // alone looped forever for a stale or expired cookie: sign-in -> dashboard (cookie present), then
  // the dashboard checks the session properly, finds it invalid and sends them back to sign-in.

  // Pass the pathname to the server-side layout as a REQUEST header, replacing any x-pathname the
  // visitor sent themselves. The layout uses it to tell the public sign-in page from protected pages,
  // so it must come from here, never from the browser.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/portal/admin/:path*"],
};
