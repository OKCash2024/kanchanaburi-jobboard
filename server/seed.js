const { dbQuery } = require('./db');

async function seed() {
    console.log('🌱 Seeding Kanchanaburi Job Board database...');

    try {
        // 1. Seed Users (HR Password: doekri71000)
        let hrUser = await dbQuery.get(`SELECT id FROM users WHERE email = ?`, ['hr@kanchanaburi-jobs.com']);
        if (!hrUser) {
            const res = await dbQuery.run(
                `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`,
                ['เจ้าหน้าที่ HR กาญจนบุรี', 'hr@kanchanaburi-jobs.com', 'doekri71000', 'hr']
            );
            hrUser = { id: res.id };
            console.log('✓ Created HR User (Kanchanaburi) ID:', hrUser.id);
        }

        // 2. Seed Categories
        const categories = [
            { name: 'โรงแรม & การท่องเที่ยว', slug: 'hotel-tourism' },
            { name: 'เทคโนโลยี & IT', slug: 'it-software' },
            { name: 'การตลาด & Sales', slug: 'marketing-sales' },
            { name: 'บัญชี & การเงิน', slug: 'accounting-finance' },
            { name: 'โรงงาน & อุตสาหกรรม', slug: 'factory-manufacturing' },
            { name: 'บริการ & ทั่วไป', slug: 'service-general' }
        ];

        for (const cat of categories) {
            const existing = await dbQuery.get(`SELECT id FROM categories WHERE slug = ?`, [cat.slug]);
            if (!existing) {
                await dbQuery.run(`INSERT INTO categories (name, slug) VALUES (?, ?)`, [cat.name, cat.slug]);
            }
        }
        console.log('✓ Seeded Categories');

        // Fetch category IDs
        const catHotel = await dbQuery.get(`SELECT id FROM categories WHERE slug = 'hotel-tourism'`);
        const catAcc = await dbQuery.get(`SELECT id FROM categories WHERE slug = 'accounting-finance'`);
        const catFactory = await dbQuery.get(`SELECT id FROM categories WHERE slug = 'factory-manufacturing'`);
        const catMkt = await dbQuery.get(`SELECT id FROM categories WHERE slug = 'marketing-sales'`);

        // Re-seed sample jobs specifically for Kanchanaburi
        // Clear old demo jobs to ensure fresh Kanchanaburi dataset
        await dbQuery.run(`DELETE FROM job_posts;`);

        const now = new Date();
        const nextMonth = new Date(now.valueOf() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const nextWeek = new Date(now.valueOf() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const sampleJobs = [
            {
                user_id: hrUser.id,
                category_id: catHotel.id,
                title: 'ผู้จัดการฝ่ายการตลาด & ท่องเที่ยว (Resort & Hotel)',
                company_name: 'ริเวอร์แคว รีสอร์ท กาญจนบุรี',
                company_logo: 'https://cdn-icons-png.flaticon.com/512/2910/2910791.png',
                job_type: 'full_time',
                workplace_type: 'on_site',
                location: 'อ.เมืองกาญจนบุรี จ.กาญจนบุรี (ริมแม่น้ำแคว)',
                salary_min: 35000,
                salary_max: 50000,
                is_salary_negotiable: 0,
                description: 'บริหารจัดการแคมเปญการตลาด ต้อนรับนักท่องเที่ยวทั้งชาวไทยและต่างชาติ ดูแลเพจและสื่อออนไลน์ของรีสอร์ท ริมแม่น้ำแคว จ.กาญจนบุรี',
                qualifications: '• วุฒิปริญญาตรี การตลาด/การโรงแรม หรือสาขาที่เกี่ยวข้อง\n• ประสบการณ์บริหารงานโรงแรมหรือการท่องเที่ยว 2 ปีขึ้นไป\n• สื่อสารภาษาอังกฤษได้ดี',
                benefits: '• บ้านพักพนักงานฟรีในรีสอร์ท\n• อาหารฟรี 3 มื้อ\n• ประกันสุขภาพกลุ่ม & โบนัสประจำปี',
                contact_name: 'คุณสมชาย (ฝ่ายบุคคล HR)',
                contact_phone: '081-234-5678',
                contact_email: 'hr@riverkwairesort.com',
                contact_line: '@riverkwai_hr',
                how_to_apply: 'ส่ง Resume พร้อมรูปถ่ายทางอีเมล hr@riverkwairesort.com หรือติดต่อสอบถามรายละเอียดเพิ่มเติมทาง Line: @riverkwai_hr',
                status: 'active',
                deadline: nextMonth
            },
            {
                user_id: hrUser.id,
                category_id: catAcc.id,
                title: 'เจ้าหน้าที่ฝ่ายบัญชีและการเงิน (Senior Accountant)',
                company_name: 'โรงงานอุตสาหกรรมแปรรูป กาญจนบุรี จำกัด',
                company_logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
                job_type: 'full_time',
                workplace_type: 'on_site',
                location: 'อ.ท่าม่วง จ.กาญจนบุรี',
                salary_min: 25000,
                salary_max: 38000,
                is_salary_negotiable: 0,
                description: 'จัดทำบัญชีซื้อ-ขาย ตรวจสอบเอกสารรับจ่าย ยื่นภาษี ภ.พ.30, ภ.ง.ด.3, 53 และปิดงบการเงินประจำเดือน',
                qualifications: '• วุฒิ ปริญญาตรี สาขาการบัญชี\n• มีประสบการณ์ทำบัญชีโรงงาน 2 ปีขึ้นไป\n• สามารถใช้โปรแกรม Express ได้',
                benefits: '• รถตู้รับ-ส่งพนักงาน (สายเมืองกาญจน์ - ท่าม่วง)\n• ประกันสังคม & เบี้ยขยันประจำเดือน\n• โบนัสตามผลประกอบการ',
                contact_name: 'คุณวราภรณ์ (ฝ่าย HR)',
                contact_phone: '034-511-234 ต่อ 102',
                contact_email: 'apply@kanchanaburi-factory.co.th',
                contact_line: 'kan_hr_official',
                how_to_apply: 'กรุณาโทรนัดหมายล่วงหน้าเพื่อเข้ามายื่นใบสมัครได้ที่สำนักงาน อ.ท่าม่วง หรือส่ง CV มาที่อีเมล apply@kanchanaburi-factory.co.th',
                status: 'active',
                deadline: nextMonth
            },
            {
                user_id: hrUser.id,
                category_id: catFactory.id,
                title: 'วิศวกรเครื่องกล & ช่างเทคนิคบำรุงรักษา',
                company_name: 'สยามเทคโนโลยีอุตสาหกรรม (สาขากาญจนบุรี)',
                company_logo: 'https://cdn-icons-png.flaticon.com/512/1006/1006771.png',
                job_type: 'full_time',
                workplace_type: 'on_site',
                location: 'อ.พนมทวน จ.กาญจนบุรี',
                salary_min: 28000,
                salary_max: 42000,
                is_salary_negotiable: 1,
                description: 'ดูแล บำรุงรักษาเครื่องจักรในสายการผลิต ควบคุมการทำงานของช่างเทคนิค และวางแผน Preventive Maintenance',
                qualifications: '• วุฒิ ปวส. - ปริญญาตรี สาขาวิศวกรรมเครื่องกล/ไฟฟ้า/ช่างกลโรงงาน\n• มีใบอนุญาตประกอบวิชาชีพ (ถ้ามี)\n• ยินดีรับพนักงานที่มีภูมิลำเนาใน จ.กาญจนบุรี',
                benefits: '• ยูนิฟอร์มฟรี 3 ชุด/ปี\n• โอที (OT) สวัสดิการค่ากะ\n• ตรวจสุขภาพประจำปี',
                contact_name: 'ฝ่ายสรรหาบุคลากร (คุณธนกฤต)',
                contact_phone: '034-620-111',
                contact_email: 'recruitment@siamtech-kan.com',
                contact_line: '@siamtech_jobs',
                how_to_apply: 'แอดไลน์ @siamtech_jobs เพื่อส่งประวัติส่วนตัว หรือโทรติดต่อคุณธนกฤต ในวันและเวลาราชการ',
                status: 'active',
                deadline: nextWeek
            }
        ];

        for (const job of sampleJobs) {
            await dbQuery.run(
                `INSERT INTO job_posts (
                    user_id, category_id, title, company_name, company_logo, 
                    job_type, workplace_type, location, salary_min, salary_max, 
                    is_salary_negotiable, description, qualifications, benefits, 
                    contact_name, contact_phone, contact_email, contact_line, how_to_apply,
                    status, deadline
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    job.user_id, job.category_id, job.title, job.company_name, job.company_logo,
                    job.job_type, job.workplace_type, job.location, job.salary_min, job.salary_max,
                    job.is_salary_negotiable, job.description, job.qualifications, job.benefits,
                    job.contact_name, job.contact_phone, job.contact_email, job.contact_line, job.how_to_apply,
                    job.status, job.deadline
                ]
            );
        }
        console.log('✓ Seeded Kanchanaburi Job Posts with Company Contact Info');

        console.log('✅ Kanchanaburi Seeding completed successfully!');
    } catch (err) {
        console.error('❌ Seeding error:', err);
    }
}

if (require.main === module) {
    seed();
}

module.exports = { seed };
