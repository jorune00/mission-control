import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function unauthorized() {
  return new NextResponse('Unauthorized', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Mission Control"',
    },
  });
}

export function middleware(req: NextRequest) {
  const user = process.env.MISSION_CONTROL_AUTH_USER || 'mission';
  const pass = process.env.MISSION_CONTROL_AUTH_PASS;

  // If no password set, don't enforce (dev convenience). For LAN deployment, set it.
  if (!pass) return NextResponse.next();

  const auth = req.headers.get('authorization');
  if (!auth || !auth.toLowerCase().startsWith('basic ')) return unauthorized();

  const b64 = auth.slice(6).trim();
  let decoded = '';
  try {
    decoded = Buffer.from(b64, 'base64').toString('utf8');
  } catch {
    return unauthorized();
  }

  const [u, p] = decoded.split(':');
  if (u !== user || p !== pass) return unauthorized();

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
