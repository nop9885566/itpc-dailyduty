import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import './globals.css';
import { logout } from './actions';
import { api, CentralApiError } from '@/lib/api';

export const metadata: Metadata = {
  title: 'ระบบจัดตารางเวรประจำเดือน',
  description: 'ระบบช่วยจัดตารางเวรประจำวันและสรุปเวรรายเดือน'
};

type Me = { email: string | null; user_type: string | null };

const USER_TYPES: Record<string, string> = {
  teacher: 'ครู',
  support: 'บุคลากรสายสนับสนุน',
  executive: 'ผู้บริหาร',
  parent: 'ผู้ปกครอง',
  intern: 'นักศึกษาฝึกงาน'
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let me: Me;
  try {
    me = await api<Me>('/me');
  } catch (error) {
    if (error instanceof CentralApiError && error.status === 401) {
      const loginUrl = process.env.LOGIN_URL;
      if (!loginUrl) throw new Error('LOGIN_URL is not configured');
      redirect(loginUrl);
    }
    throw error;
  }

  const username = me.email || 'ผู้ใช้งาน';
  const userType = me.user_type ? USER_TYPES[me.user_type] || me.user_type : 'เข้าสู่ระบบแล้ว';

  return (
    <html lang="th">
      <body>
        <header className="topbar">
          <Link className="brand" href="/" aria-label="หน้าหลักระบบจัดเวร">
            <span className="brand-mark" aria-hidden="true">ว</span>
            <span><strong>เวรประจำวัน</strong><small>ระบบจัดตารางเวร</small></span>
          </Link>
          <div className="topbar-actions">
            <span className="save-indicator"><span className="status-dot" /> บันทึกในเครื่องแล้ว</span>
            <div className="user-info" title={username}>
              <span className="status-dot" />
              <span className="user-identity"><strong className="user-name">{username}</strong><small className="user-role">{userType}</small></span>
            </div>
            <form action={logout}><button className="button button-quiet logout-button" type="submit">ออกจากระบบ</button></form>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
