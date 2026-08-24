// =============================================================
// JobBoard Kanchanaburi Frontend JavaScript
// =============================================================

const API_BASE = '/api';

const JOB_TYPES = {
    full_time: { label: 'เต็มเวลา (Full-time)', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    part_time: { label: 'พาร์ตไทม์ (Part-time)', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    contract: { label: 'สัญญาจ้าง (Contract)', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    internship: { label: 'ฝึกงาน (Internship)', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' }
};

const WORKPLACE_TYPES = {
    on_site: { label: '🏢 On-site (ณ สถานที่)', bg: 'bg-slate-100', text: 'text-slate-700' },
    hybrid: { label: '🔀 Hybrid', bg: 'bg-indigo-50', text: 'text-indigo-700' },
    remote: { label: '🌐 Remote (ทำงานจากบ้าน)', bg: 'bg-teal-50', text: 'text-teal-700' }
};

const STATUS_BADGES = {
    active: { label: '🟢 Active (กำลังเปิดรับ)', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    draft: { label: '🟡 Draft (ฉบับร่าง)', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    closed: { label: '🔴 Closed (ปิดรับสมัครแล้ว)', bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-300' }
};

function formatSalary(min, max, isNegotiable) {
    if (isNegotiable) return 'ตามตกลง / โครงสร้างบริษัท';
    if (!min && !max) return 'ตามตกลง';
    if (min && max) return `฿${min.toLocaleString()} - ฿${max.toLocaleString()}`;
    if (min) return `เริ่มต้น ฿${min.toLocaleString()}`;
    return `สูงสุด ฿${max.toLocaleString()}`;
}

function formatDate(dateStr) {
    if (!dateStr) return 'ไม่ระบุวันหมดเขต';
    const date = new Date(dateStr);
    return date.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
}

let categoriesList = [];

async function fetchCategories() {
    try {
        const res = await fetch(`${API_BASE}/categories`);
        const json = await res.json();
        if (json.success) {
            categoriesList = json.data;
            populateCategorySelects();
        }
    } catch (err) {
        console.error('Error fetching categories:', err);
    }
}

function populateCategorySelects() {
    const filterCatSelect = document.getElementById('filter-category');
    const formCatSelect = document.getElementById('form-category-id');

    if (filterCatSelect) {
        filterCatSelect.innerHTML = `<option value="">ทุกหมวดหมู่</option>` +
            categoriesList.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }

    if (formCatSelect) {
        formCatSelect.innerHTML = categoriesList.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }
}

// =============================================================
// PUBLIC PORTAL LOGIC (index.html)
// =============================================================

function initPublicPortal() {
    const searchForm = document.getElementById('search-form');
    const btnResetFilters = document.getElementById('btn-reset-filters');
    const filterCategory = document.getElementById('filter-category');
    const filterJobType = document.getElementById('filter-job-type');
    const filterWorkplace = document.getElementById('filter-workplace');
    const filterMinSalary = document.getElementById('filter-min-salary');

    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            loadPublicJobs();
        });
    }

    if (btnResetFilters) {
        btnResetFilters.addEventListener('click', () => {
            document.getElementById('search-keyword').value = '';
            document.getElementById('search-district').value = '';
            if (filterCategory) filterCategory.value = '';
            if (filterJobType) filterJobType.value = '';
            if (filterWorkplace) filterWorkplace.value = '';
            if (filterMinSalary) filterMinSalary.value = '';
            loadPublicJobs();
        });
    }

    [filterCategory, filterJobType, filterWorkplace, filterMinSalary].forEach(el => {
        if (el) el.addEventListener('change', () => loadPublicJobs());
    });

    loadPublicJobs();

    const modal = document.getElementById('job-detail-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    if (btnCloseModal && modal) {
        btnCloseModal.addEventListener('click', () => modal.classList.add('hidden'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.add('hidden');
        });
    }
}

async function loadPublicJobs() {
    const container = document.getElementById('job-cards-container');
    const countEl = document.getElementById('jobs-count');
    if (!container) return;

    container.innerHTML = `<div class="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400">กำลังดึงข้อมูลตำแหน่งงานใน จ.กาญจนบุรี...</div>`;

    const keyword = document.getElementById('search-keyword')?.value || '';
    const district = document.getElementById('search-district')?.value || '';
    const category_id = document.getElementById('filter-category')?.value || '';
    const job_type = document.getElementById('filter-job-type')?.value || '';
    const workplace_type = document.getElementById('filter-workplace')?.value || '';
    const min_salary = document.getElementById('filter-min-salary')?.value || '';

    const params = new URLSearchParams({
        status: 'active',
        search: keyword,
        location: district,
        category_id: category_id,
        job_type: job_type,
        workplace_type: workplace_type,
        min_salary: min_salary
    });

    try {
        const res = await fetch(`${API_BASE}/jobs?${params.toString()}`);
        const json = await res.json();

        if (json.success) {
            countEl.textContent = json.count;
            if (json.data.length === 0) {
                container.innerHTML = `
                    <div class="p-12 text-center bg-white rounded-2xl border border-slate-200">
                        <div class="text-4xl mb-3">📍</div>
                        <h3 class="text-lg font-bold text-slate-800">ไม่พบประกาศรับสมัครงานที่ตรงเงื่อนไขในจังหวัดกาญจนบุรี</h3>
                        <p class="text-sm text-slate-500 mt-1">ลองปรับเปลี่ยนคำค้นหา หรืออำเภอที่ต้องการหางาน</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = json.data.map(job => renderJobCard(job)).join('');
        }
    } catch (err) {
        console.error('Error loading jobs:', err);
        container.innerHTML = `<div class="p-8 text-center bg-red-50 text-red-600 rounded-2xl border border-red-200">เกิดข้อผิดพลาดในการโหลดข้อมูล</div>`;
    }
}

function renderJobCard(job) {
    const jobTypeInfo = JOB_TYPES[job.job_type] || { label: job.job_type, bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' };
    const workplaceInfo = WORKPLACE_TYPES[job.workplace_type] || { label: job.workplace_type, bg: 'bg-slate-100', text: 'text-slate-700' };
    const defaultLogo = 'https://cdn-icons-png.flaticon.com/512/2910/2910791.png';

    return `
        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition group flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div class="flex items-start space-x-4">
                <img src="${job.company_logo || defaultLogo}" alt="${job.company_name}" class="w-14 h-14 rounded-xl object-contain bg-white p-2 border border-slate-100 shadow-sm group-hover:scale-105 transition">
                <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-md ${jobTypeInfo.bg} ${jobTypeInfo.text} border ${jobTypeInfo.border}">
                            ${jobTypeInfo.label}
                        </span>
                        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-md ${workplaceInfo.bg} ${workplaceInfo.text}">
                            ${workplaceInfo.label}
                        </span>
                        <span class="text-xs font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                            📂 ${job.category_name}
                        </span>
                    </div>

                    <h3 class="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition cursor-pointer" onclick="openJobDetailModal(${job.id})">
                        ${job.title}
                    </h3>
                    <p class="text-sm text-slate-600 font-medium">${job.company_name} <span class="text-emerald-700 font-normal">📍 ${job.location || 'จ.กาญจนบุรี'}</span></p>

                    <div class="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                        <span class="font-semibold text-emerald-600 text-sm">💰 ${formatSalary(job.salary_min, job.salary_max, job.is_salary_negotiable)}</span>
                        <span>⏳ หมดเขต: ${formatDate(job.deadline)}</span>
                        <span>📞 ${job.contact_phone || 'มีข้อมูลติดต่อ'}</span>
                    </div>
                </div>
            </div>

            <div class="w-full md:w-auto flex md:flex-col items-center justify-end gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                <button onclick="openJobDetailModal(${job.id})" class="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-sm transition flex items-center justify-center gap-1.5">
                    <span>📞</span> ดูข้อมูลติดต่อบริษัท
                </button>
            </div>
        </div>
    `;
}

async function openJobDetailModal(jobId) {
    const modal = document.getElementById('job-detail-modal');
    if (!modal) return;

    try {
        const res = await fetch(`${API_BASE}/jobs/${jobId}`);
        const json = await res.json();
        if (!json.success) {
            alert(json.message);
            return;
        }

        const job = json.data;
        const jobTypeInfo = JOB_TYPES[job.job_type] || { label: job.job_type };
        const workplaceInfo = WORKPLACE_TYPES[job.workplace_type] || { label: job.workplace_type };

        document.getElementById('modal-title').textContent = job.title;
        document.getElementById('modal-company').textContent = job.company_name;
        document.getElementById('modal-company-logo').src = job.company_logo || 'https://cdn-icons-png.flaticon.com/512/2910/2910791.png';
        document.getElementById('modal-salary').textContent = formatSalary(job.salary_min, job.salary_max, job.is_salary_negotiable);
        document.getElementById('modal-location').textContent = job.location || 'จ.กาญจนบุรี';
        document.getElementById('modal-deadline').textContent = formatDate(job.deadline);
        document.getElementById('modal-views').textContent = `${job.view_count || 0} ครั้ง`;
        document.getElementById('modal-description').textContent = job.description;
        document.getElementById('modal-qualifications').textContent = job.qualifications;
        document.getElementById('modal-created-at').textContent = formatDate(job.created_at);

        // Populate Company Contact Information (ตามความต้องการของผู้ใช้งาน)
        document.getElementById('modal-contact-name').textContent = job.contact_name || 'ฝ่ายทรัพยากรบุคคล (HR)';
        
        const phoneEl = document.getElementById('modal-contact-phone');
        if (job.contact_phone) {
            phoneEl.textContent = job.contact_phone;
            phoneEl.href = `tel:${job.contact_phone.replace(/[^0-9]/g, '')}`;
        } else {
            phoneEl.textContent = 'ไม่ระบุเบอร์โทร';
            phoneEl.removeAttribute('href');
        }

        const emailEl = document.getElementById('modal-contact-email');
        if (job.contact_email) {
            emailEl.textContent = job.contact_email;
            emailEl.href = `mailto:${job.contact_email}`;
        } else {
            emailEl.textContent = 'ไม่ระบุอีเมล';
            emailEl.removeAttribute('href');
        }

        document.getElementById('modal-contact-line').textContent = job.contact_line || '-';

        const howToApplyWrapper = document.getElementById('modal-how-to-apply-wrapper');
        if (job.how_to_apply && job.how_to_apply.trim() !== '') {
            document.getElementById('modal-how-to-apply').textContent = job.how_to_apply;
            howToApplyWrapper.classList.remove('hidden');
        } else {
            howToApplyWrapper.classList.add('hidden');
        }

        const benefitsWrapper = document.getElementById('modal-benefits-wrapper');
        if (job.benefits && job.benefits.trim() !== '') {
            document.getElementById('modal-benefits').textContent = job.benefits;
            benefitsWrapper.classList.remove('hidden');
        } else {
            benefitsWrapper.classList.add('hidden');
        }

        // Badges
        document.getElementById('modal-badges').innerHTML = `
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">📂 ${job.category_name}</span>
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800">${jobTypeInfo.label}</span>
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-teal-100 text-teal-800">${workplaceInfo.label}</span>
        `;

        modal.classList.remove('hidden');
    } catch (err) {
        console.error('Error opening job detail:', err);
    }
}

// =============================================================
// ADMIN PORTAL LOGIC (admin.html) with Auth Protection (doekri71000)
// =============================================================

function initAdminPortal() {
    const authOverlay = document.getElementById('admin-auth-overlay');
    const loginForm = document.getElementById('admin-login-form');
    const loginError = document.getElementById('admin-login-error');
    const btnLogout = document.getElementById('btn-admin-logout');

    // Check existing auth token
    const token = localStorage.getItem('kanchanaburi_admin_token');
    if (token === 'auth-kanchanaburi-doekri71000') {
        if (authOverlay) authOverlay.classList.add('hidden');
        loadAdminDashboardData();
    } else {
        if (authOverlay) authOverlay.classList.remove('hidden');
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('admin-password-input').value;
            try {
                const res = await fetch(`${API_BASE}/admin/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password })
                });
                const json = await res.json();
                if (json.success) {
                    localStorage.setItem('kanchanaburi_admin_token', json.token);
                    loginError.classList.add('hidden');
                    authOverlay.classList.add('hidden');
                    loadAdminDashboardData();
                } else {
                    loginError.textContent = json.message;
                    loginError.classList.remove('hidden');
                }
            } catch (err) {
                loginError.textContent = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
                loginError.classList.remove('hidden');
            }
        });
    }

    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('kanchanaburi_admin_token');
            if (authOverlay) authOverlay.classList.remove('hidden');
        });
    }

    const btnOpenCreate = document.getElementById('btn-open-create-modal');
    const btnCloseFormModal = document.getElementById('btn-close-form-modal');
    const btnCancelForm = document.getElementById('btn-cancel-form');
    const formModal = document.getElementById('job-form-modal');
    const jobPostForm = document.getElementById('job-post-form');
    const adminFilterStatus = document.getElementById('admin-filter-status');
    const btnTriggerCron = document.getElementById('btn-trigger-cron');

    if (btnOpenCreate) btnOpenCreate.addEventListener('click', () => openJobFormModal());
    if (btnCloseFormModal) btnCloseFormModal.addEventListener('click', () => formModal.classList.add('hidden'));
    if (btnCancelForm) btnCancelForm.addEventListener('click', () => formModal.classList.add('hidden'));
    if (jobPostForm) jobPostForm.addEventListener('submit', handleFormSubmit);
    if (adminFilterStatus) adminFilterStatus.addEventListener('change', () => loadAdminJobs());
    if (btnTriggerCron) btnTriggerCron.addEventListener('click', triggerManualCronCheck);
}

function loadAdminDashboardData() {
    loadAdminStats();
    loadAdminJobs();
}

async function loadAdminStats() {
    try {
        const res = await fetch(`${API_BASE}/admin/stats`);
        const json = await res.json();
        if (json.success) {
            document.getElementById('stat-active').textContent = json.stats.active;
            document.getElementById('stat-draft').textContent = json.stats.draft;
            document.getElementById('stat-closed').textContent = json.stats.closed;
            document.getElementById('stat-views').textContent = json.stats.total_views;
        }
    } catch (err) {
        console.error('Error loading stats:', err);
    }
}

async function loadAdminJobs() {
    const tbody = document.getElementById('admin-jobs-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400">กำลังดึงข้อมูล...</td></tr>`;

    const status = document.getElementById('admin-filter-status')?.value || 'all';

    try {
        const res = await fetch(`${API_BASE}/jobs?status=${status}`);
        const json = await res.json();

        if (json.success) {
            if (json.data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400">ไม่พบประกาศตำแหน่งงานในระบบ</td></tr>`;
                return;
            }

            tbody.innerHTML = json.data.map(job => renderAdminTableRow(job)).join('');
        }
    } catch (err) {
        console.error('Error loading admin jobs:', err);
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-red-500">เกิดข้อผิดพลาดในการโหลดข้อมูล</td></tr>`;
    }
}

function renderAdminTableRow(job) {
    const statusBadge = STATUS_BADGES[job.status] || { label: job.status, bg: 'bg-slate-100', text: 'text-slate-700' };
    const defaultLogo = 'https://cdn-icons-png.flaticon.com/512/2910/2910791.png';

    return `
        <tr class="hover:bg-slate-50 transition">
            <td class="py-3.5 px-4">
                <div class="flex items-center space-x-3">
                    <img src="${job.company_logo || defaultLogo}" alt="Logo" class="w-9 h-9 rounded-lg object-contain border border-slate-200 bg-white p-1">
                    <div>
                        <div class="font-bold text-slate-900 hover:text-emerald-600 cursor-pointer" onclick="openJobDetailModal(${job.id})">${job.title}</div>
                        <div class="text-xs text-slate-500">${job.company_name}</div>
                    </div>
                </div>
            </td>
            <td class="py-3.5 px-4 text-xs font-medium text-slate-700">
                📍 ${job.location || 'จ.กาญจนบุรี'}
            </td>
            <td class="py-3.5 px-4 text-xs text-slate-600">
                <div>📞 ${job.contact_phone || '-'}</div>
                <div class="text-[11px] text-slate-400">👤 ${job.contact_name || '-'}</div>
            </td>
            <td class="py-3.5 px-4">
                <select onchange="updateJobStatus(${job.id}, this.value)" class="text-xs font-semibold rounded-lg p-1.5 border border-slate-200 ${statusBadge.bg} ${statusBadge.text}">
                    <option value="active" ${job.status === 'active' ? 'selected' : ''}>🟢 Active (เปิดรับสมัคร)</option>
                    <option value="draft" ${job.status === 'draft' ? 'selected' : ''}>🟡 Draft (ฉบับร่าง)</option>
                    <option value="closed" ${job.status === 'closed' ? 'selected' : ''}>🔴 Closed (ปิดรับแล้ว)</option>
                </select>
            </td>
            <td class="py-3.5 px-4 text-xs font-medium ${new Date(job.deadline) < new Date() ? 'text-red-500 font-bold' : 'text-slate-600'}">
                ${formatDate(job.deadline)}
            </td>
            <td class="py-3.5 px-4 text-xs text-center font-semibold text-slate-700">
                ${job.view_count || 0}
            </td>
            <td class="py-3.5 px-4 text-right space-x-2">
                <button onclick="editJobPost(${job.id})" class="text-emerald-700 hover:text-emerald-900 font-semibold text-xs px-2 py-1 bg-emerald-50 rounded-md">แก้ไข</button>
                <button onclick="deleteJobPost(${job.id})" class="text-red-600 hover:text-red-800 font-semibold text-xs px-2 py-1 bg-red-50 rounded-md">ลบ</button>
            </td>
        </tr>
    `;
}

function openJobFormModal(jobData = null) {
    const modal = document.getElementById('job-form-modal');
    const formTitle = document.getElementById('form-modal-title');
    const jobIdInput = document.getElementById('form-job-id');

    if (!modal) return;

    if (jobData) {
        formTitle.textContent = 'แก้ไขประกาศตำแหน่งงาน (จ.กาญจนบุรี)';
        jobIdInput.value = jobData.id;
        document.getElementById('form-title').value = jobData.title;
        document.getElementById('form-company-name').value = jobData.company_name;
        document.getElementById('form-category-id').value = jobData.category_id;
        document.getElementById('form-company-logo').value = jobData.company_logo || '';
        document.getElementById('form-job-type').value = jobData.job_type;
        document.getElementById('form-workplace-type').value = jobData.workplace_type;
        document.getElementById('form-location').value = jobData.location || 'อ.เมืองกาญจนบุรี จ.กาญจนบุรี';
        document.getElementById('form-salary-min').value = jobData.salary_min || '';
        document.getElementById('form-salary-max').value = jobData.salary_max || '';
        document.getElementById('form-salary-negotiable').checked = jobData.is_salary_negotiable === 1;
        document.getElementById('form-contact-name').value = jobData.contact_name || '';
        document.getElementById('form-contact-phone').value = jobData.contact_phone || '';
        document.getElementById('form-contact-email').value = jobData.contact_email || '';
        document.getElementById('form-contact-line').value = jobData.contact_line || '';
        document.getElementById('form-how-to-apply').value = jobData.how_to_apply || '';
        document.getElementById('form-status').value = jobData.status;
        document.getElementById('form-deadline').value = jobData.deadline ? jobData.deadline.split('T')[0] : '';
        document.getElementById('form-description').value = jobData.description;
        document.getElementById('form-qualifications').value = jobData.qualifications;
        document.getElementById('form-benefits').value = jobData.benefits || '';
    } else {
        formTitle.textContent = 'ลงประกาศตำแหน่งงานใหม่ (จ.กาญจนบุรี)';
        jobIdInput.value = '';
        document.getElementById('job-post-form').reset();
        document.getElementById('form-location').value = 'อ.เมืองกาญจนบุรี จ.กาญจนบุรี';

        // Default 1 Month Deadline
        const now = new Date();
        const oneMonthLater = new Date(now.valueOf() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        document.getElementById('form-deadline').value = oneMonthLater;
    }

    modal.classList.remove('hidden');
}

async function editJobPost(jobId) {
    try {
        const res = await fetch(`${API_BASE}/jobs/${jobId}`);
        const json = await res.json();
        if (json.success) {
            openJobFormModal(json.data);
        }
    } catch (err) {
        console.error('Error fetching job details for edit:', err);
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const jobId = document.getElementById('form-job-id').value;
    const isEdit = !!jobId;

    const payload = {
        title: document.getElementById('form-title').value,
        company_name: document.getElementById('form-company-name').value,
        category_id: parseInt(document.getElementById('form-category-id').value),
        company_logo: document.getElementById('form-company-logo').value,
        job_type: document.getElementById('form-job-type').value,
        workplace_type: document.getElementById('form-workplace-type').value,
        location: document.getElementById('form-location').value,
        salary_min: document.getElementById('form-salary-min').value ? parseFloat(document.getElementById('form-salary-min').value) : null,
        salary_max: document.getElementById('form-salary-max').value ? parseFloat(document.getElementById('form-salary-max').value) : null,
        is_salary_negotiable: document.getElementById('form-salary-negotiable').checked ? 1 : 0,
        contact_name: document.getElementById('form-contact-name').value,
        contact_phone: document.getElementById('form-contact-phone').value,
        contact_email: document.getElementById('form-contact-email').value,
        contact_line: document.getElementById('form-contact-line').value,
        how_to_apply: document.getElementById('form-how-to-apply').value,
        status: document.getElementById('form-status').value,
        deadline: document.getElementById('form-deadline').value,
        description: document.getElementById('form-description').value,
        qualifications: document.getElementById('form-qualifications').value,
        benefits: document.getElementById('form-benefits').value
    };

    try {
        const url = isEdit ? `${API_BASE}/jobs/${jobId}` : `${API_BASE}/jobs`;
        const method = isEdit ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const json = await res.json();
        if (json.success) {
            alert(json.message);
            document.getElementById('job-form-modal').classList.add('hidden');
            loadAdminStats();
            loadAdminJobs();
        } else {
            alert(`ข้อผิดพลาด: ${json.message}`);
        }
    } catch (err) {
        console.error('Error submitting form:', err);
        alert('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
}

async function updateJobStatus(jobId, newStatus) {
    try {
        const res = await fetch(`${API_BASE}/jobs/${jobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        const json = await res.json();
        if (json.success) {
            loadAdminStats();
            loadAdminJobs();
        } else {
            alert(json.message);
        }
    } catch (err) {
        console.error('Error updating status:', err);
    }
}

async function deleteJobPost(jobId) {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบประกาศตำแหน่งงานนี้?')) return;

    try {
        const res = await fetch(`${API_BASE}/jobs/${jobId}`, {
            method: 'DELETE'
        });
        const json = await res.json();
        if (json.success) {
            alert(json.message);
            loadAdminStats();
            loadAdminJobs();
        } else {
            alert(json.message);
        }
    } catch (err) {
        console.error('Error deleting job:', err);
    }
}

async function triggerManualCronCheck() {
    try {
        const res = await fetch(`${API_BASE}/admin/check-expired`, { method: 'POST' });
        const json = await res.json();
        alert(json.message);
        loadAdminStats();
        loadAdminJobs();
    } catch (err) {
        console.error('Error checking expired jobs:', err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    fetchCategories();

    if (window.location.pathname.includes('admin.html')) {
        initAdminPortal();
    } else {
        initPublicPortal();
    }
});
