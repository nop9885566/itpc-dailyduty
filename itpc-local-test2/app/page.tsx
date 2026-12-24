import Form from 'next/form'
import { api } from '@/lib/api'
import { logout } from './actions'

type Me = { email: string | null; user_type: string | null }
type Student = {
  student_id: string; prefix: string | null; first_name_th: string; last_name_th: string; nickname_th: string | null
  enrollments: { academic_year: number; room_id: string; number: number | null }[]
}

const TYPES: Record<string, string> = { teacher: 'ครู', support: 'บุคลากรสายสนับสนุน', executive: 'ผู้บริหาร', parent: 'ผู้ปกครอง', intern: 'นักศึกษาฝึกงาน' }
const GRADES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6']
const LIMIT = 50

export default async function Dashboard({ searchParams }: PageProps<'/'>) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.replace(/[,()*"\\%]/g, '').trim().slice(0, 50) : '' // อักขระที่ API ไม่รับ
  const grade = GRADES.find((g) => g === sp.grade) ?? ''

  const search = new URLSearchParams({ limit: String(LIMIT), ...(q && { q }), ...(grade && { grade }) })
  const [me, found] = await Promise.all([
    api<Me>('/me'),
    q || grade ? api<{ items: Student[]; total: number | null }>(`/students?${search}`) : null,
  ])

  return (
    <main>
      <header>
        <div>
          <h1>Dashboard ทดสอบ</h1>
          <p>เข้าสู่ระบบเป็น <b>{me.email}</b>{me.user_type && ` · ${TYPES[me.user_type] ?? me.user_type}`}</p>
        </div>
        <form action={logout}><button>ลงชื่อออก</button></form>
      </header>

      <Form action="/" className="search">
        <input key={`q-${q}`} name="q" type="search" defaultValue={q} placeholder="ชื่อ นามสกุล ชื่อเล่น หรือรหัสนักเรียน" aria-label="ค้นหานักเรียน" autoFocus />
        <select key={`grade-${grade}`} name="grade" defaultValue={grade} aria-label="ชั้น">
          <option value="">ทุกชั้น</option>
          {GRADES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button>ค้นหา</button>
      </Form>

      {!found ? <p className="note">พิมพ์ชื่อหรือเลือกชั้นเพื่อค้นหา</p>
        : !found.items.length ? <p className="note">ไม่พบนักเรียน (หรือบัญชีนี้ไม่มีสิทธิ์ดูรายชื่อนักเรียน)</p>
        : (
          <section>
            <p className="count">พบ {found.total ?? found.items.length} คน{(found.total ?? 0) > LIMIT && ` แสดง ${LIMIT} คนแรก`}</p>
            <div className="scroll">
              <table>
                <thead><tr><th>รหัส</th><th>ชื่อ-นามสกุล</th><th>ชื่อเล่น</th><th>ห้อง</th><th>เลขที่</th></tr></thead>
                <tbody>
                  {found.items.map((s) => {
                    const now = s.enrollments.toSorted((a, b) => b.academic_year - a.academic_year)[0]
                    return (
                      <tr key={s.student_id}>
                        <td>{s.student_id}</td><td>{s.prefix}{s.first_name_th} {s.last_name_th}</td><td>{s.nickname_th ?? '-'}</td>
                        <td>{now?.room_id ?? '-'}</td><td>{now?.number ?? '-'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
    </main>
  )
}
