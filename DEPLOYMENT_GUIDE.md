# 🚀 คู่มือการนำ JobBoard กาญจนบุรี ไปใช้งานจริง (Production Deployment Guide)

เอกสารนี้สรุปแนวทางและขั้นตอนการนำระบบ **JobBoard กาญจนบุรี** ไปขึ้นออนไลน์เพื่อให้ใช้งานจริงได้อย่างมั่นคง ปลอดภัย และเปิดให้บริการตลอด 24 ชั่วโมง

---

## 🛠️ 1. สรุปสิ่งที่เตรียมไว้ในโปรเจกต์ (Production Preparedness)

1. **`.env` & Environment Variables:** แยกการตั้งค่าสำคัญ เช่น `PORT` และ `ADMIN_PASSWORD` (รหัสผ่านหลังบ้าน `doekri71000`)
2. **`ecosystem.config.js`:** รองรับการสั่งรันด้วย **PM2** (Process Manager) ให้เซิร์ฟเวอร์รันตลอดเวลาและรีสตาร์ทให้อัตโนมัติหากโดน Reboot
3. **SQLite Database Storage:** ไฟล์ฐานข้อมูลเก็บไว้ในโฟลเดอร์ `data/job_board.sqlite`

---

## ☁️ 2. ทางเลือกการขึ้นระบบออนไลน์ (Deployment Options)

### 📌 ทางเลือกที่ 1: ขึ้นระบบบน Cloud PaaS (Render.com) — *แนะนำสำหรับเริ่มต้นแบบง่ายที่สุด*

**ข้อดี:** ฟรี/ราคาประหยัด ไม่ต้องจัดการระบบ Linux เอง มี HTTPS (SSL) ฟรีให้อัตโนมัติ

#### **ขั้นตอนการเอาขึ้น Render.com:**
1. **อัปโหลดโค้ดขึ้น GitHub / GitLab:**
   - สร้าง repository ใหม่บน GitHub แล้ว push โค้ดทั้งหมดในโฟลเดอร์นี้ขึ้นไป
2. **สร้าง Web Service บน [Render.com](https://render.com):**
   - สมัครสมาชิกแล้วกด **New +** ➔ เลือก **Web Service**
   - เชื่อมต่อกับ Repository บน GitHub
3. **ตั้งค่า Build & Runtime:**
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server/index.js`
4. **ตั้งค่า Environment Variables:**
   - เพิ่ม `ADMIN_PASSWORD` = `doekri71000` (หรือเปลี่ยนเป็นรหัสผ่านใหม่)
5. **เพิ่ม Persistent Disk (สำหรับเก็บ SQLite):**
   - ไปที่แถบ **Disks** บน Render กด **Add Disk**
   - **Name:** `jobboard-data`
   - **Mount Path:** `/app/data`
   - **Size:** `1 GB` (เพียงพอสำหรับการใช้งานยาวนาน)

---

### 📌 ทางเลือกที่ 2: ขึ้นระบบบน Cloud VPS (Ubuntu Linux) — *แนะนำสำหรับองค์กร/ต้องการความเป็นส่วนตัวสูง*

**ผู้ให้บริการ VPS ในไทยและต่างประเทศ:** Bangmod Cloud, NVK, AWS EC2, DigitalOcean, Linode (งบประมาณประมาณ 150 - 300 บาท/เดือน)

#### **ขั้นตอนการติดตั้งบน Ubuntu Linux VPS:**

#### **ขั้นตอนที่ 2.1: ติดตั้ง Node.js & PM2**
```bash
# อัปเดตแพ็กเกจระบบ
sudo apt update && sudo apt upgrade -y

# ติดตั้ง Node.js v20/v24
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git nginx

# ติดตั้ง PM2 ทั่วทั้งระบบ
sudo npm install -y -g pm2
```

#### **ขั้นตอนที่ 2.2: ดึงโค้ดและสั่งรันด้วย PM2**
```bash
# โคลนโค้ดลงเซิร์ฟเวอร์
git clone <URL_REPOSITORY_ของคุญ> /var/www/job-board-app
cd /var/www/job-board-app

# ติดตั้ง dependencies
npm install --production

# สั่งรันแอปด้วย PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### **ขั้นตอนที่ 2.3: ตั้งค่า Nginx & จดชื่อโดเมน (Domain Name)**
สร้างไฟล์คอนฟิก Nginx `/etc/nginx/sites-available/jobboard`:
```nginx
server {
    server_name kanchanaburijobs.com www.kanchanaburijobs.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

เปิดใช้งานไซต์และขอใบรับรองความปลอดภัย HTTPS ฟรีจาก **Let's Encrypt**:
```bash
sudo ln -s /etc/nginx/sites-available/jobboard /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# ติดตั้ง SSL Certificate ฟรี
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d kanchanaburijobs.com -d www.kanchanaburijobs.com
```

---

## 💾 3. การสำรองข้อมูล (Database Backup Strategy)

เพื่อความปลอดภัยของข้อมูลประกาศงาน สามารถสำรองไฟล์ `data/job_board.sqlite` ง่ายๆ โดยการตั้งค่า Cron Job ในเซิร์ฟเวอร์ก๊อปปี้ไฟล์ทุกวัน:

```bash
# เพิ่มคำสั่งสำรองข้อมูลรายวันใน crontab
0 2 * * * cp /var/www/job-board-app/data/job_board.sqlite /backup/job_board_$(date +\%Y\%m\%d).sqlite
```

---

## 📞 สรุปการช่วยเหลือเพิ่มเติม

หากคุณต้องการคำแนะนำในการจดโดเมนเนม, การเลือกซื้อ VPS หรือขั้นตอนการอัปไฟล์ขึ้น GitHub สามารถสอบถามเพิ่มเติมได้เลยครับ!
