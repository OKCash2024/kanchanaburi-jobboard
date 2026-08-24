require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const { dbQuery } = require('./db');
const { seed } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'doekri71000';

// -------------------------------------------------------------
// Automated Status Update Function (Cron Job & On Server Launch)
// -------------------------------------------------------------
async function updateExpiredJobs() {
    try {
        const todayStr = new Date().toISOString().split('T')[0];
        const result = await dbQuery.run(
            `UPDATE job_posts 
             SET status = 'closed', updated_at = CURRENT_TIMESTAMP 
             WHERE status = 'active' AND deadline IS NOT NULL AND deadline < ?`,
            [todayStr]
        );
        if (result.changes > 0) {
            console.log(`⏰ [Cron Auto-Update] Successfully closed ${result.changes} expired job post(s).`);
        } else {
            console.log(`⏰ [Cron Auto-Update] Checked expired jobs. No jobs expired today (${todayStr}).`);
        }
        return result.changes;
    } catch (err) {
        console.error('❌ Error updating expired jobs:', err);
        return 0;
    }
}

cron.schedule('0 0 * * *', () => {
    console.log('⏰ Running daily cron job to check for expired job posts...');
    updateExpiredJobs();
});

// -------------------------------------------------------------
// REST API ENDPOINTS
// -------------------------------------------------------------

// Admin Auth Login Check
app.post('/api/admin/login', (req, res) => {
    const body = req.body || {};
    const password = body.password;
    if (password === ADMIN_PASSWORD) {
        return res.json({ success: true, message: 'เข้าสู่ระบบสำเร็จ', token: 'auth-kanchanaburi-doekri71000' });
    }
    return res.status(401).json({ success: false, message: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' });
});

// 1. Categories List
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await dbQuery.all(`SELECT * FROM categories ORDER BY name ASC`);
        res.json({ success: true, data: categories });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 2. Job Posts List (with Search & Filtering)
app.get('/api/jobs', async (req, res) => {
    try {
        const { search, category_id, job_type, workplace_type, location, min_salary, status } = req.query;

        let sql = `
            SELECT j.*, c.name as category_name, c.slug as category_slug, u.name as publisher_name
            FROM job_posts j
            JOIN categories c ON j.category_id = c.id
            JOIN users u ON j.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        // Status Filter
        if (status && status !== 'all') {
            sql += ` AND j.status = ?`;
            params.push(status);
        } else if (!status) {
            sql += ` AND j.status = 'active'`;
        }

        // Keyword Search (title, company_name, description, location)
        if (search && search.trim() !== '') {
            sql += ` AND (j.title LIKE ? OR j.company_name LIKE ? OR j.description LIKE ? OR j.location LIKE ?)`;
            const term = `%${search.trim()}%`;
            params.push(term, term, term, term);
        }

        // Category Filter
        if (category_id && category_id !== '') {
            sql += ` AND j.category_id = ?`;
            params.push(category_id);
        }

        // Job Type Filter
        if (job_type && job_type !== '') {
            sql += ` AND j.job_type = ?`;
            params.push(job_type);
        }

        // Workplace Type Filter
        if (workplace_type && workplace_type !== '') {
            sql += ` AND j.workplace_type = ?`;
            params.push(workplace_type);
        }

        // Location Filter
        if (location && location.trim() !== '') {
            sql += ` AND j.location LIKE ?`;
            params.push(`%${location.trim()}%`);
        }

        // Salary Min Filter
        if (min_salary && !isNaN(min_salary)) {
            sql += ` AND (j.salary_max >= ? OR j.is_salary_negotiable = 1)`;
            params.push(parseFloat(min_salary));
        }

        sql += ` ORDER BY j.created_at DESC`;

        const jobs = await dbQuery.all(sql, params);
        res.json({ success: true, count: jobs.length, data: jobs });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 3. Single Job Post Details (Increments view_count)
app.get('/api/jobs/:id', async (req, res) => {
    try {
        const jobId = req.params.id;

        await dbQuery.run(`UPDATE job_posts SET view_count = view_count + 1 WHERE id = ?`, [jobId]);

        const job = await dbQuery.get(
            `SELECT j.*, c.name as category_name, c.slug as category_slug, u.name as publisher_name, u.email as publisher_email
             FROM job_posts j
             JOIN categories c ON j.category_id = c.id
             JOIN users u ON j.user_id = u.id
             WHERE j.id = ?`,
            [jobId]
        );

        if (!job) {
            return res.status(404).json({ success: false, message: 'ไม่พบประกาศตำแหน่งงานนี้' });
        }

        res.json({ success: true, data: job });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 4. Create New Job Post (Admin / HR)
app.post('/api/jobs', async (req, res) => {
    try {
        const {
            user_id, category_id, title, company_name, company_logo,
            job_type, workplace_type, location, salary_min, salary_max,
            is_salary_negotiable, description, qualifications, benefits,
            contact_name, contact_phone, contact_email, contact_line, how_to_apply,
            status, deadline
        } = req.body || {};

        if (!category_id || !title || !company_name || !job_type || !workplace_type || !description || !qualifications) {
            return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลสำคัญให้ครบถ้วน' });
        }

        let jobDeadline = deadline;
        if (!jobDeadline) {
            const now = new Date();
            const oneMonthLater = new Date(now.valueOf() + 30 * 24 * 60 * 60 * 1000);
            jobDeadline = oneMonthLater.toISOString().split('T')[0];
        }

        const publisherId = user_id || 1;

        const result = await dbQuery.run(
            `INSERT INTO job_posts (
                user_id, category_id, title, company_name, company_logo,
                job_type, workplace_type, location, salary_min, salary_max,
                is_salary_negotiable, description, qualifications, benefits,
                contact_name, contact_phone, contact_email, contact_line, how_to_apply,
                status, deadline
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                publisherId, category_id, title, company_name, company_logo || null,
                job_type, workplace_type, location || 'จ.กาญจนบุรี',
                salary_min ? parseFloat(salary_min) : null,
                salary_max ? parseFloat(salary_max) : null,
                is_salary_negotiable ? 1 : 0,
                description, qualifications, benefits || null,
                contact_name || null, contact_phone || null, contact_email || null, contact_line || null, how_to_apply || null,
                status || 'active', jobDeadline
            ]
        );

        res.json({ success: true, message: 'สร้างประกาศตำแหน่งงานเรียบร้อยแล้ว', job_id: result.id });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 5. Update Job Post
app.put('/api/jobs/:id', async (req, res) => {
    try {
        const jobId = req.params.id;
        const existing = await dbQuery.get(`SELECT id FROM job_posts WHERE id = ?`, [jobId]);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'ไม่พบประกาศตำแหน่งงานที่ต้องการแก้ไข' });
        }

        const {
            category_id, title, company_name, company_logo,
            job_type, workplace_type, location, salary_min, salary_max,
            is_salary_negotiable, description, qualifications, benefits,
            contact_name, contact_phone, contact_email, contact_line, how_to_apply,
            status, deadline
        } = req.body || {};

        await dbQuery.run(
            `UPDATE job_posts SET
                category_id = COALESCE(?, category_id),
                title = COALESCE(?, title),
                company_name = COALESCE(?, company_name),
                company_logo = COALESCE(?, company_logo),
                job_type = COALESCE(?, job_type),
                workplace_type = COALESCE(?, workplace_type),
                location = COALESCE(?, location),
                salary_min = COALESCE(?, salary_min),
                salary_max = COALESCE(?, salary_max),
                is_salary_negotiable = COALESCE(?, is_salary_negotiable),
                description = COALESCE(?, description),
                qualifications = COALESCE(?, qualifications),
                benefits = COALESCE(?, benefits),
                contact_name = COALESCE(?, contact_name),
                contact_phone = COALESCE(?, contact_phone),
                contact_email = COALESCE(?, contact_email),
                contact_line = COALESCE(?, contact_line),
                how_to_apply = COALESCE(?, how_to_apply),
                status = COALESCE(?, status),
                deadline = COALESCE(?, deadline),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                category_id, title, company_name, company_logo,
                job_type, workplace_type, location,
                salary_min ? parseFloat(salary_min) : null,
                salary_max ? parseFloat(salary_max) : null,
                is_salary_negotiable !== undefined ? (is_salary_negotiable ? 1 : 0) : null,
                description, qualifications, benefits,
                contact_name, contact_phone, contact_email, contact_line, how_to_apply,
                status, deadline,
                jobId
            ]
        );

        res.json({ success: true, message: 'อัปเดตข้อมูลตำแหน่งงานเรียบร้อยแล้ว' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 6. Delete Job Post
app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const jobId = req.params.id;
        const result = await dbQuery.run(`DELETE FROM job_posts WHERE id = ?`, [jobId]);
        if (result.changes === 0) {
            return res.status(404).json({ success: false, message: 'ไม่พบประกาศที่ต้องการลบ' });
        }
        res.json({ success: true, message: 'ลบประกาศเรียบร้อยแล้ว' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 7. Manual Cron Trigger for Expired Jobs Check
app.post('/api/admin/check-expired', async (req, res) => {
    try {
        const updatedCount = await updateExpiredJobs();
        res.json({ success: true, message: `ตรวจสอบเรียบร้อย อัปเดตปิดประกาศหมดอายุจำนวน ${updatedCount} รายการ`, updatedCount });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 8. Admin Dashboard Stats Overview
app.get('/api/admin/stats', async (req, res) => {
    try {
        const totalActive = await dbQuery.get(`SELECT COUNT(*) as count FROM job_posts WHERE status = 'active'`);
        const totalDraft = await dbQuery.get(`SELECT COUNT(*) as count FROM job_posts WHERE status = 'draft'`);
        const totalClosed = await dbQuery.get(`SELECT COUNT(*) as count FROM job_posts WHERE status = 'closed'`);
        const totalViews = await dbQuery.get(`SELECT SUM(view_count) as count FROM job_posts`);

        res.json({
            success: true,
            stats: {
                active: totalActive.count || 0,
                draft: totalDraft.count || 0,
                closed: totalClosed.count || 0,
                total_views: totalViews.count || 0
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Start Server & Run DB Initial Checks
app.listen(PORT, async () => {
    console.log(`🚀 Kanchanaburi Job Board Server running at http://localhost:${PORT}`);
    await seed();
    await updateExpiredJobs();
});
