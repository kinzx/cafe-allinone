import { NextRequest, NextResponse } from 'next/server';

const TABLE_COOKIE_NAME = 'cafe_table_token';
const SESSION_TTL_SECONDS = 60 * 60 * 3; // 3 hours

function getApiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:3000/v1';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/v1') ? cleaned : `${cleaned}/v1`;
}

export async function GET(
  req: NextRequest,
  context: { params: { token: string } },
) {
  const token = context.params.token?.trim();
  if (!token) {
    return new NextResponse(null, {
      status: 302,
      headers: { Location: '/menu?invalid=1' },
    });
  }

  let valid = false;
  try {
    const check = await fetch(
      `${getApiBaseUrl()}/m/${encodeURIComponent(token)}`,
      { cache: 'no-store' },
    );
    valid = check.ok;
  } catch {
    valid = false;
  }

  if (!valid) {
    return new NextResponse(null, {
      status: 302,
      headers: { Location: '/menu?invalid=1' },
    });
  }

  const forwardedProto = req.headers.get('x-forwarded-proto') || '';
  const isHttps =
    forwardedProto.toLowerCase().includes('https') ||
    req.url.startsWith('https://');

  const res = new NextResponse(null, {
    status: 302,
    headers: { Location: '/menu' },
  });

  res.cookies.set({
    name: TABLE_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
