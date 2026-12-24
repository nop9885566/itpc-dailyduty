// วางที่ app/auth/route.ts : รับ token จากส่วนกลาง ตรวจกับ API แล้วเก็บใน cookie ที่ JavaScript อ่านไม่ได้
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const token = String((await request.formData()).get('access_token') ?? '')
  const me = await fetch(`${process.env.CENTRAL_API_URL}/v1/me`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }).catch(() => null)
  if (!me?.ok) return new Response(`เข้าสู่ระบบไม่สำเร็จ (${me ? `API ตอบ ${me.status}` : 'ต่อ API ไม่ได้'})`, { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })

  const { exp } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { exp: number }
  // './' = หน้าแรกของโปรเจกต์ (/test/auth -> /test) ใช้ได้ไม่ว่าจะตั้ง basePath หรือไม่
  const response = new NextResponse(null, { status: 303, headers: { Location: './' } })
  // หมดอายุพร้อม token แล้วด่านใน proxy.ts จะพาไปขอใหม่เอง
  response.cookies.set('itpc_token', token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: Math.max(0, exp - Math.floor(Date.now() / 1000)) })
  return response
}
