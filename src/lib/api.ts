import { cookies } from 'next/headers';

export class CentralApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'CentralApiError';
  }
}

export async function api<T>(path: string): Promise<T> {
  const token = (await cookies()).get('itpc_token')?.value;
  if (!token) throw new CentralApiError(401, 'ไม่มีเซสชันล็อกอิน ITPC');

  const apiUrl = process.env.CENTRAL_API_URL;
  if (!apiUrl) throw new Error('CENTRAL_API_URL is not configured');

  let response: Response;
  try {
    response = await fetch(`${apiUrl.replace(/\/+$/, '')}/v1${path}`, {
      headers: { Authorization: `Bearer ${token}`, 'X-Client-System': 'local.dailyduty' },
      cache: 'no-store'
    });
  } catch (error) {
    console.error(`Could not reach ITPC Central API for ${path}.`, error);
    throw new CentralApiError(502, 'เชื่อมต่อ ITPC Central API ไม่สำเร็จ');
  }

  if (!response.ok) {
    throw new CentralApiError(response.status, `ITPC Central API ตอบ ${response.status}`);
  }
  return response.json() as Promise<T>;
}
