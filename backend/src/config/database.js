const Database = require('sqlite3').Database;
const path = require('path');
const fs = require('fs');

// Resolve the SQLite database file from DATABASE_URL (e.g. file:./database/eduvate.sqlite)
function resolveDatabaseFile() {
  const url = process.env.DATABASE_URL || 'file:./database/eduvate.sqlite';
  if (url.startsWith('file:')) {
    let dbPath = url.slice('file:'.length);
    if (!path.isAbsolute(dbPath)) {
      // Resolve relative to the backend root (src/config/.. -> backend/)
      dbPath = path.resolve(__dirname, '..', '..', dbPath);
    }
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dbPath;
  }
  // Fallback for non-file URLs
  return path.resolve(__dirname, '..', 'database', 'eduvate.sqlite');
}

const dbPath = resolveDatabaseFile();
const db = new Database(dbPath);

// Enable foreign key constraints in SQLite
db.run('PRAGMA foreign_keys = ON');

module.exports = db;
module.exports.dbPath = dbPath;
