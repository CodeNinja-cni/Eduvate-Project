const fs = require('node:fs');
const path = require('node:path');
const db = require('./database');

const schemaPath = path.join(__dirname, '../../database/schema.sql');

function getSchemaStatements() {
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const withoutComments = sql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  return withoutComments
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function ensureSchema() {
  const statements = getSchemaStatements();

  for (const statement of statements) {
    await db.query(statement);
  }

  console.log(`✓ Database schema initialized successfully (${statements.length} tables checked)`);
}

// Keep the old export name for callers outside this repository.
module.exports = { ensureSchema, runSchema: ensureSchema, getSchemaStatements };
