import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (request.cookies.has('itpc_token')) return NextResponse.next();

  const loginUrl = process.env.LOGIN_URL;
  if (!loginUrl) throw new Error('LOGIN_URL is not configured');
  return NextResponse.redirect(new URL(loginUrl));
}

export const config = {
  matcher: ['/', '/((?!auth$|_next/|favicon.ico).*)']
};
