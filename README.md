# MRTA Data Portal (`web-portal`) — Frontend Demo

Frontend Demo ของระบบ **MRTA Data Portal** สร้างด้วย **React + Vite + TypeScript** อ้างอิงสเปกและ Wireframe ทั้ง 11 หน้าจาก `MRTA-wiki`

## วิธีรันในเครื่อง
```bash
npm install
npm run dev
```
เปิดเบราว์เซอร์ไปที่ `http://127.0.0.1:5173`

## ฟีเจอร์ที่ลองเล่นได้ในโหมด Demo (`VITE_API_MODE=mock`)
1. **สลับบทบาท Keycloak 4 บทบาท (`Demo Role` มุมขวาบน):** `admin`, `data_owner`, `analyst`, `viewer` — ทดสอบการซ่อนเมนู, หน้า `403`, การเข้าถึงชุดข้อมูล และสิทธิ์อนุมัติคำขอได้ทันที
2. **หน้าแรก (`/`):** KPI ผู้โดยสาร 4 สาย, รายได้รายเดือน (ล็อกสำหรับ `viewer`), ความตรงต่อเวลา, Dashboard ล่าสุด, แชต AI ล่าสุด และการแจ้งเตือน
3. **Data Catalog (`/catalog`) & Detail (`/catalog/:id`):** ค้นหา + กรองตามหมวด/เจ้าของ/ชั้นความลับ (`public`, `internal`, `confidential`, `secret`) · ดูรายละเอียด 5 แท็บ (ภาพรวม, คอลัมน์, Preview พร้อมปกปิด PII `●●●●`, Lineage, คุณภาพ 5 มิติ) · ดาวน์โหลด CSV (UTF-8 BOM) · ยื่นคำขอสิทธิ์
4. **Dashboard (`/dashboards`):** จำลองพื้นที่ Superset Embedded + นับถอยหลัง Guest Token + ตัวกรองสายรถไฟฟ้า + กราฟ 4 สาย + Top 10 สถานี + ตัวอย่าง Dashboard ที่ล็อกสิทธิ์
5. **ผู้ช่วย AI (`/ai`):** สตรีมคำตอบทีละคำ (SSE simulation) + ปุ่มหยุดสร้างคำตอบ + ชิปแหล่งที่มาที่คลิกไป Data Catalog ได้ + ปุ่มทดสอบกรณี `Secret` และ `PII`
6. **คำขอสิทธิ์ (`/access-requests`):** แท็บคำขอของฉัน / รออนุมัติ / สิทธิ์ที่ได้รับ พร้อม Drawer อนุมัติ/ปฏิเสธที่อัปเดตสิทธิ์ แจ้งเตือน และ Audit Log ทันที
7. **Admin Console (`/admin/*`):** จัดการผู้ใช้และบทบาท (+ ซิงก์ Keycloak), Audit Log พร้อมปุ่ม **Export CSV (UTF-8 BOM)** และตั้งค่าระบบ (+ โหมดปิดปรับปรุง)
8. **หน้า SSO Login:** กดที่ชื่อผู้ใช้มุมขวาบน → ออกจากระบบ เพื่อดูหน้า Login SSO

## สลับเชื่อมต่อ API จริง
แก้ค่า `apiMode: 'http'` และ `apiBaseUrl` ใน `public/config.js` หรือ `.env` (ดู `.env.example`)
