import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnvStatus } from "@/lib/env";

const PROTECTED_PREFIXES = ["/admin", "/portal", "/account"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Next.js 16 Proxy: refreshes Supabase SSR auth cookies, denies unauthenticated
 * requests to protected routes, and prevents caching of private responses.
 */
export async function proxy(request: NextRequest) {
  const envStatus = getPublicEnvStatus();
  const response = NextResponse.next({ request });

  if (!envStatus.ok || !envStatus.data) {
    return response;
  }

  const supabase = createServerClient(
    envStatus.data.NEXT_PUBLIC_SUPABASE_URL,
    envStatus.data.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (isProtectedPath(pathname)) {
    response.headers.set("Cache-Control", "private, no-store");
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/portal/:path*", "/account/:path*", "/login"],
};
