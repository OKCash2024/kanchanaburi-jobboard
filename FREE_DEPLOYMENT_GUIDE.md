# 🎁 คู่มือการนำระบบ JobBoard กาญจนบุรี ขึ้นใช้งานออนไลน์ฟรี 100% (Render.com + GitHub + UptimeRobot)

คู่มือนี้แนะนำขั้นตอนการนำระบบ **JobBoard กาญจนบุรี** ไปเปิดให้บริการจริงบนอินเทอร์เน็ต **โดยไม่มีค่าใช้จ่ายแม้แต่บาทเดียว (ฟรี 100% ตลอดไป)**

---

## 🛠️ เครื่องมือฟรีที่จะใช้:
1. **GitHub.com:** สำหรับเก็บโค้ดโปรเจกต์แบบฟรี
2. **Render.com (Free Tier):** สำหรับรัน Node.js Server & Web App ฟรี พร้อมใบรับรองความปลอดภัย **HTTPS (SSL)** ฟรี
3. **UptimeRobot.com:** สำหรับยิงสัญญาณปิงให้เว็บตื่นตลอด 24 ชั่วโมง (ป้องกันเว็บเข้าโหมดสลีป)

---

## 📌 ขั้นตอนที่ 1: นำโค้ดขึ้น GitHub (ใช้เวลา 3 นาที)

1. เข้าเว็บ [GitHub.com](https://github.com) สมัครบัญชีฟรี (ถ้ายังไม่มี)
2. กดปุ่ม **New Repository** (มุมขวาบน)
   - **Repository Name:** `kanchanaburi-jobboard`
   - เลือกเป็น **Public** หรือ **Private** ก็ได้
   - กดปุ่ม **Create repository**
3. อัปโหลดไฟล์โปรเจกต์จากเครื่องขึ้น GitHub:
   - นำไฟล์ทั้งหมดในโฟลเดอร์ `C:\Users\DOE\.gemini\antigravity\scratch\job-board-app` อัปโหลดขึ้น GitHub (โดยไม่ต้องเอาโฟลเดอร์ `node_modules` ไปด้วย)

---

## 📌 ขั้นตอนที่ 2: สร้าง Web Service ฟรีบน Render.com (ใช้เวลา 3 นาที)

1. เข้าเว็บ [Render.com](https://render.com) แล้วกด **Sign in with GitHub** (ล็อกอินด้วยบัญชี GitHub ที่สมัครไว้)
2. เมื่อเข้าหน้า Dashboard กดปุ่ม **New +** มุมขวาบน ➔ เลือก **Web Service**
3. ค้นหารายชื่อ repository `kanchanaburi-jobboard` แล้วกดปุ่ม **Connect**
4. กรอกข้อมูลตั้งค่าดังนี้:
   - **Name:** `kanchanaburi-jobboard` *(จะได้ชื่อลิงก์ฟรี เช่น `https://kanchanaburi-jobboard.onrender.com`)*
   - **Region:** `Singapore` *(สิงคโปร์ - โหลดเร็วที่สุดสำหรับผู้ใช้งานในไทย)*
   - **Branch:** `main` (หรือ `master`)
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server/index.js`
   - **Instance Type:** เลือก **Free** ($0 / month)

---

## 📌 ขั้นตอนที่ 3: ตั้งค่ารหัสผ่านหลังบ้าน (Environment Variables)

1. เลื่อนลงมาที่หัวข้อ **Environment Variables** กดปุ่ม **Add Environment Variable**
2. ใส่ค่าดังนี้:
   - **Key 1:** `ADMIN_PASSWORD` | **Value:** `doekri71000`
   - **Key 2:** `NODE_ENV` | **Value:** `production`
3. กดปุ่ม **Create Web Service** ด้านล่างสุด

> ⏳ ระบบจะใช้เวลาประมาณ 1-2 นาทีในการติดตั้งและเปิดใช้งาน เมื่อเสร็จแล้วจะแสดงสถานะเป็น **Live** 🟢 พร้อม URL สำหรับเข้าใช้งานเว็บของคุณทันที!

---

## 📌 ขั้นตอนที่ 4: เทคนิคเปิดเว็บให้ทำงานตลอด 24 ชั่วโมงฟรี (Prevent Sleep)

บริการ Render แผนฟรีจะหยุดทำงานชั่วคราว (Sleep Mode) หากไม่มีคนเปิดเว็บเกิน 15 นาที และจะใช้เวลาโหลดประมาณ 30 วินาทีในครั้งแรกที่มีคนเข้ามาใหม่

**วิธีตั้งค่าให้เว็บตื่นตลอด 24 ชม. ไม่สลีป:**
1. สมัครใช้งานฟรีที่ [UptimeRobot.com](https://uptimerobot.com)
2. กด **Add New Monitor**
   - **Monitor Type:** เลือก `HTTP(s)`
   - **Friendly Name:** `JobBoard Kanchanaburi`
   - **URL (or IP):** ใส่ลิงก์เว็บ Render ของคุณ (เช่น `https://kanchanaburi-jobboard.onrender.com`)
   - **Monitoring Interval:** เลือก `Every 5 minutes`
3. กด **Create Monitor** ➔ UptimeRobot จะยิงสัญญาณปิงสะกิดเว็บของคุณทุกๆ 5 นาที ทำให้เว็บทำงานเร็วและไม่หลับตลอด 24 ชั่วโมงแบบฟรี 100%!

---

🎉 **เสร็จสิ้นขั้นตอน!** ตอนนี้เว็บบอร์ดประกาศงาน จ.กาญจนบุรี ของคุณเปิดออนไลน์ให้ผู้หางานและ HR เข้าใช้งานได้จริงแล้วครับ!
