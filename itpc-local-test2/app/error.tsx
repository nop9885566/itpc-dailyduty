'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main><p className="note">ดึงข้อมูลจาก API กลางไม่สำเร็จ ตรวจสอบว่า API เปิดอยู่</p><button onClick={reset}>ลองใหม่</button></main>
}
