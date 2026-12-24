// วางที่ lib/api.ts : ใช้ใน Server Component / Server Action เช่น const me = await api('/me')
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

// ชื่อระบบของเราใน core.systems ให้ log ของ API กลางบอกได้ว่าเรียกมาจากไหน
const SYSTEM = 'test'

export async function api<T>(path: string): Promise<T> {
  const token = (await cookies()).get('itpc_token')?.value
  const res = await fetch(`${process.env.CENTRAL_API_URL}/v1${path}`, { headers: { Authorization: `Bearer ${token}`, 'X-Client-System': SYSTEM }, cache: 'no-store' })
  if (res.status === 401) redirect(process.env.LOGIN_URL!) // token หมดอายุ
  if (!res.ok) throw new Error(`API ${res.status} ${path}`)
  return res.json() as Promise<T>
}
