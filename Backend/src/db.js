import mysql from 'mysql2/promise';

// Strip surrounding quotes dotenv adds for special-char values
function envVal(key) {
  const v = process.env[key] || '';
  return v.replace(/^["']|["']$/g, '');
}

const pool = mysql.createPool({
  host:               envVal('DB_HOST')            || 'localhost',
  port:               parseInt(envVal('DB_PORT'))  || 3306,
  user:               envVal('DB_USER')            || 'root',
  password:           envVal('DB_PASSWORD')        || '',
  database:           envVal('DB_NAME')            || 'Fitness_Stage',
  waitForConnections: true,
  connectionLimit:    10,
  timezone:           'Z',
  decimalNumbers:     true,
  // Important: don't throw on unknown fields
  multipleStatements: false,
});

// ── Startup verification ──────────────────────────────────────
async function verifyConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log(`✅ MySQL connected → ${envVal('DB_NAME') || 'Fitness_Stage'}`);

    // Check required tables exist
    const [tables] = await conn.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = ? AND table_name IN ('users','activities','daily_goals','workout_plans','exercises','schedule')`,
      [envVal('DB_NAME') || 'Fitness_Stage']
    );
    const found = tables.map(t => t.table_name || t.TABLE_NAME);
    const required = ['users', 'activities', 'daily_goals', 'workout_plans', 'exercises', 'schedule'];
    const missing  = required.filter(t => !found.includes(t));

    if (missing.length > 0) {
      console.error('❌ Missing tables:', missing.join(', '));
      console.error('   Open MySQL Workbench and run:  Fitness_Stage/database/setup.sql');
      process.exit(1);
    }
    console.log(`   Tables verified: ${found.join(', ')}`);
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('');
    console.error('   Checklist:');
    console.error('   1. Is MySQL Server running? (check Windows Services)');
    console.error('   2. Is server/.env correct? DB_USER / DB_PASSWORD / DB_NAME');
    console.error('   3. Did you run database/setup.sql in MySQL Workbench?');
    console.error('');
    process.exit(1);
  } finally {
    conn?.release();
  }
}

verifyConnection();

export default pool;
