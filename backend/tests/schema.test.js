const db = require('../src/config/database');
const { getSchemaStatements } = require('../src/config/schema');

const expectedTables = [
  'users',
  'subjects',
  'assessments',
  'scores',
  'ai_feedback_logs',
  'practice_questions',
  'practice_attempts',
];

afterAll(async () => {
  await db.pool.end();
});

describe('Database schema initialization', () => {
  it('loads every table in foreign-key dependency order', () => {
    const statements = getSchemaStatements();
    const tables = statements.map((statement) =>
      statement.match(/CREATE TABLE IF NOT EXISTS `([^`]+)`/)?.[1]
    );

    expect(statements).toHaveLength(expectedTables.length);
    expect(tables).toEqual(expectedTables);
    statements.forEach((statement) => {
      expect(statement).toMatch(/^CREATE TABLE IF NOT EXISTS/);
    });
  });
});
