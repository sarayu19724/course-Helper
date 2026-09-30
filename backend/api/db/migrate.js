const fs = require('node:fs');
const path = require('node:path');
const pool = require('./db');
(async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    await client.query('COMMIT');
    console.log('Database schema ready. Existing unowned courses remain private.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally { client.release(); await pool.end(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; pool.end(); });
