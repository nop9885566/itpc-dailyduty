// วางที่ราก (หรือใน src/) ของโปรเจกต์ : ด่านหน้าเว็บ ไม่มี token -> ไปล็อกอินที่ส่วนกลาง
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  if (request.cookies.has('itpc_token')) return NextResponse.next()
  return NextResponse.redirect(process.env.LOGIN_URL!)
}

// ทุกหน้า ยกเว้น /auth (จุดรับ token) และไฟล์ของ Next
export const config = { matcher: ['/', '/((?!auth$|_next/|favicon.ico).*)'] }
