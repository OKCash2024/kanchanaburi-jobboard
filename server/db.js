const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'job_board.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Enable foreign key support
    db.run("PRAGMA foreign_keys = ON;");

    // 1. Users Table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'hr',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 2. Categories Table
    db.run(`
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            slug TEXT UNIQUE NOT NULL
        );
    `);

    // 3. Job Posts Table
    db.run(`
        CREATE TABLE IF NOT EXISTS job_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            company_name TEXT NOT NULL,
            company_logo TEXT,
            job_type TEXT NOT NULL CHECK(job_type IN ('full_time', 'part_time', 'contract', 'internship')),
            workplace_type TEXT NOT NULL CHECK(workplace_type IN ('on_site', 'hybrid', 'remote')),
            location TEXT,
            salary_min REAL,
            salary_max REAL,
            is_salary_negotiable INTEGER DEFAULT 0,
            description TEXT NOT NULL,
            qualifications TEXT NOT NULL,
            benefits TEXT,
            application_link TEXT,
            contact_name TEXT,
            contact_phone TEXT,
            contact_email TEXT,
            contact_line TEXT,
            how_to_apply TEXT,
            status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'active', 'closed')),
            deadline DATE,
            view_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
        );
    `);

    // Alter table for migration if table exists without new columns
    const addColumnIfNotExist = (colName, colType) => {
        db.run(`ALTER TABLE job_posts ADD COLUMN ${colName} ${colType}`, (err) => {
            // Ignore error if column already exists
        });
    };

    addColumnIfNotExist('contact_name', 'TEXT');
    addColumnIfNotExist('contact_phone', 'TEXT');
    addColumnIfNotExist('contact_email', 'TEXT');
    addColumnIfNotExist('contact_line', 'TEXT');
    addColumnIfNotExist('how_to_apply', 'TEXT');

    // Create Indexes
    db.run(`CREATE INDEX IF NOT EXISTS idx_job_posts_status_created ON job_posts (status, created_at DESC);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_job_posts_filter ON job_posts (category_id, job_type, workplace_type, status);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_job_posts_deadline ON job_posts (deadline);`);
});

// Helper wrapper for async/await sqlite queries
const dbQuery = {
    all: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },
    get: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },
    run: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function (err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, changes: this.changes });
            });
        });
    }
};

module.exports = { db, dbQuery };
