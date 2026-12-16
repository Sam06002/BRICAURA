import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  // The public entry pages must still render if Supabase Auth is unavailable.
  const { pathname } = request.nextUrl;
  if (pathname === '/' || pathname === '/login' || pathname === '/login/') {
    return NextResponse.next();
  }

  const { supabaseResponse, user } = await updateSession(request);
  if (!user && /^\/(dashboard|owners|properties|tenants|matching|settings)(?:\/|$)/.test(pathname)) {
    const response = NextResponse.redirect(new URL('/login', request.url));
    for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie);
    return response;
  }
  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images, svg, icons or static asset extensions
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

