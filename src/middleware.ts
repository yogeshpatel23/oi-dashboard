import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const isAuthPage =
      req.nextUrl.pathname.startsWith("/login") ||
      req.nextUrl.pathname.startsWith("/register");
    if (isAuthPage && req.nextauth.token) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const isAuthPage =
          req.nextUrl.pathname.startsWith("/login") ||
          req.nextUrl.pathname.startsWith("/register");
        if (isAuthPage) return true; // let the middleware function above handle redirect logic
        return Boolean(token);
      },
    },
  },
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/settings/:path*",
    "/callback/:path*",
    "/login",
    "/register",
  ],
};
