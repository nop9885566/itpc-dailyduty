import { NextRequest, NextResponse } from 'next/server';
import { api, CentralApiError } from '@/lib/api';

type StaffApiPage = {
  items: Array<{
    id: string;
    prefix?: string | null;
    first_name_th?: string | null;
    last_name_th?: string | null;
    email?: string | null;
    staff_type?: string | null;
  }>;
  total: number;
  limit: number;
  offset: number;
};

export async function GET(request: NextRequest) {
  const requestedLimit = Number(request.nextUrl.searchParams.get('limit') || 200);
  const requestedOffset = Number(request.nextUrl.searchParams.get('offset') || 0);
  const limit = Number.isInteger(requestedLimit) ? Math.min(200, Math.max(1, requestedLimit)) : 200;
  const offset = Number.isInteger(requestedOffset) ? Math.max(0, requestedOffset) : 0;

  try {
    const staff = await api<StaffApiPage>(`/staff?limit=${limit}&offset=${offset}`);
    return NextResponse.json(staff);
  } catch (error) {
    if (error instanceof CentralApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Could not load staff from ITPC Central API.', error);
    return NextResponse.json({ error: 'โหลดรายชื่อบุคลากรไม่สำเร็จ' }, { status: 502 });
  }
}
