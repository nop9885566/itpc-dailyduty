'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function logout() {
  ;(await cookies()).delete('itpc_token')
  // ต้องออกจากส่วนกลางด้วย ไม่งั้นหน้าล็อกอินเห็นว่ายังมี session แล้วเด้งกลับเข้ามาทันที
  const login = new URL(process.env.LOGIN_URL!)
  redirect(new URL(`/center/auth/logout${login.search}`, login).href)
}
