
import fs from 'fs';
import path from 'path';

// Config
const DB_PATH = path.join(process.cwd(), 'prisma', 'dev.db');
const BACKUP_DIR = path.join(process.cwd(), 'prisma', 'backups');

function backup() {
    if (!fs.existsSync(DB_PATH)) {
        console.log("⚠️  No database file found to backup.");
        return;
    }

    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `dev_backup_${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupName);

    fs.copyFileSync(DB_PATH, backupPath);
    console.log(`✅ Database backed up to: prisma/backups/${backupName}`);

    // Cleanup old backups (Keep last 5)
    const backups = fs.readdirSync(BACKUP_DIR)
        .filter(f => f.endsWith('.db'))
        .sort()
        .reverse(); // Newest first

    if (backups.length > 5) {
        const toDelete = backups.slice(5);
        toDelete.forEach(f => {
            fs.unlinkSync(path.join(BACKUP_DIR, f));
            console.log(`🗑️  Deleted old backup: ${f}`);
        });
    }
}

backup();
