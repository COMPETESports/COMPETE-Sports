import { NextResponse, type NextRequest } from 'next/server';

/**
 * A layout in the App Router is not told which page it is wrapping, so the
 * /account sign-in check could only ever send people back to /account --
 * someone who clicked "Claim this page" landed on their player profile
 * after signing in (found in the 7 Dec walkthrough). This passes the
 * requested path along so the layout can send them back where they were.
 *
 * Only /account is matched; nothing here decides who is signed in.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set('x-compete-path', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/account', '/account/:path*'] };
