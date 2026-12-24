# ระบบจัดตารางเวรประจำวัน

เว็บแอป Next.js (App Router) ใช้ Node.js 20.9 ขึ้นไป เริ่มใช้งานด้วย:

```powershell
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run dev
```

แล้วเปิด `http://localhost:3000/dailyduty`

## ฟังก์ชัน

- แสดงตารางรายเดือน: 3 จุดปฏิบัติงานในวันทำการ และ 1 จุดในวันหยุด พร้อมสรุปจำนวนเวร
- จัดเวรอัตโนมัติโดยกระจายจำนวนเวรและข้ามวันลาที่บันทึกไว้
- แก้ชื่อผู้ปฏิบัติงาน สลับประเภทวัน ล็อกเวร และคัดลอกข้อความรายวัน/ทั้งเดือน
- ส่งออก CSV ที่เปิดด้วย Excel ได้
- บันทึกรายชื่อ วันลา และตารางไว้ใน local storage ของเบราว์เซอร์
- แสดงอีเมล/ประเภทบัญชีผู้ใช้ที่ล็อกอิน และออกจากระบบกลางได้

## การเชื่อมต่อ ITPC

แอปทำตาม flow ใน `itpc-local-test2`: `proxy.ts` ตรวจ cookie `itpc_token`, `POST /dailyduty/auth` ตรวจ Bearer token กับ `/v1/me` แล้วเก็บ token ใน HttpOnly cookie และ `/api/staff` เรียก `GET /v1/teachers?staff_type=support` ฝั่งเซิร์ฟเวอร์

ล็อกอินกลางใช้ `next=local.dailyduty` และ path ของแอปคือ `/dailyduty` ผู้ดูแลต้อง route โดเมน `itpc-smart.edu.cmu.ac.th/dailyduty` มายัง Next.js app ให้เรียบร้อย ระบบจัดตารางไม่ส่งข้อมูลตารางหรือวันลากลับไปยัง API กลาง
"# itpc-dailyduty" 
"# itpc-dailyduty" 
"# itpc-dailyduty" 
