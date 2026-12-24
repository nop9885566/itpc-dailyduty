import { NextResponse } from 'next/server';

function textResponse(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const token = form.get('access_token');
  if (typeof token !== 'string' || !token || token.length > 16_384) {
    return textResponse('ไม่พบ access token ที่ถูกต้อง', 400);
  }

  const parts = token.split('.');
  if (parts.length !== 3) return textResponse('รูปแบบ access token ไม่ถูกต้อง', 400);

  let exp: unknown;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { exp?: unknown };
    exp = payload.exp;
  } catch (error) {
    console.error('Could not decode the central access token.', error);
    return textResponse('อ่านข้อมูลหมดอายุของ access token ไม่ได้', 400);
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof exp !== 'number' || !Number.isFinite(exp) || exp <= now) {
    return textResponse('access token หมดอายุหรือไม่มีวันหมดอายุ', 401);
  }

  const apiUrl = process.env.CENTRAL_API_URL;
  if (!apiUrl) throw new Error('CENTRAL_API_URL is not configured');

  let me: Response;
  try {
    me = await fetch(`${apiUrl.replace(/\/+$/, '')}/v1/me`, {
      headers: { Authorization: `Bearer ${token}`, 'X-Client-System': 'local.dailyduty' },
      cache: 'no-store'
    });
  } catch (error) {
    console.error('Could not verify the central access token.', error);
    return textResponse('เชื่อมต่อ ITPC Central API เพื่อตรวจสอบ token ไม่สำเร็จ', 502);
  }

  if (!me.ok) {
    return textResponse(`เข้าสู่ระบบไม่สำเร็จ (API ตอบ ${me.status})`, me.status === 401 || me.status === 403 ? 401 : 502);
  }

  const response = new NextResponse(null, { status: 303, headers: { Location: './' } });
  response.cookies.set('itpc_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: exp - now
  });
  return response;
}
