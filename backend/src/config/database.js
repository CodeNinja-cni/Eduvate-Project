const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  user: process.env.MYSQL_USER || 'eduvate_user',
  password: process.env.MYSQL_PASSWORD || 'eduvate_pass',
  database: process.env.MYSQL_DATABASE || 'eduvate',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  timezone: 'Z',
  // MySQL 8 defaults new users to caching_sha2_password. Over a non-TLS local
  // connection mysql2 must fetch the server's public key to authenticate.
  // Safe for localhost/dev; use TLS in production instead if preferred.
  allowPublicKeyRetrieval: true,
});

const db = {
  pool,
  async query(sql, params = []) {
    return pool.query(sql, params);
  },
  async all(sql, params = []) {
    const [rows] = await pool.query(sql, params);
    return rows;
  },
  async get(sql, params = []) {
    const [rows] = await pool.query(sql, params);
    return rows[0];
  },
  async run(sql, params = []) {
    const [result] = await pool.query(sql, params);
    return { id: result.insertId, changes: result.affectedRows };
  },
  async getConnection() {
    return pool.getConnection();
  },
  async testConnection() {
    const conn = await pool.getConnection();
    try { await conn.ping(); } finally { conn.release(); }
  },
};

// Backward-compatible aliases
db.allSql = db.all;
db.getSql = db.get;
db.runSql = db.run;
db.execSql = db.run;
db.querySql = db.all;

module.exports = db;
