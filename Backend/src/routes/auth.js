import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';

const router = Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function send500(res, err, label) {
  console.error(`[auth/${label}] ERROR:`, err?.message || err);
  console.error(err);
  if (!res.headersSent) {
    res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}

// ── POST /api/auth/register ───────────────────────────────────
router.post('/register', async (req, res) => {
  console.log('[auth/register] body:', { ...req.body, password: '***' });
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password)
      return res.status(400).json({ error: 'name, email, and password are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    // Check duplicate
    console.log('[auth/register] checking duplicate email…');
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(409).json({ error: 'Email already in use' });

    // Hash
    console.log('[auth/register] hashing password…');
    const hashed = await bcrypt.hash(password, 10);

    // Insert
    console.log('[auth/register] inserting user…');
    const [result] = await db.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashed]
    );
    console.log('[auth/register] inserted id:', result.insertId);

    // Fetch back
    const [rows] = await db.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [result.insertId]
    );
    const user = rows[0];
    console.log('[auth/register] success, returning user:', user.id);

    return res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    send500(res, err, 'register');
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res) => {
  console.log('[auth/login] email:', req.body?.email);
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password)
      return res.status(400).json({ error: 'email and password are required' });

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0)
      return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(401).json({ error: 'Invalid credentials' });

    const { password: _pw, ...safeUser } = user;
    console.log('[auth/login] success:', safeUser.id);
    return res.json({ token: signToken(safeUser), user: safeUser });
  } catch (err) {
    send500(res, err, 'login');
  }
});

// ── POST /api/auth/demo ───────────────────────────────────────
router.post('/demo', async (req, res) => {
  console.log('[auth/demo] fetching demo account…');
  try {
    const [rows] = await db.query(
      "SELECT id, name, email FROM users WHERE email = 'demo@Fitness_Stage.app'"
    );
    if (rows.length === 0)
      return res.status(404).json({
        error: 'Demo account not found. Run database/seed.sql in MySQL Workbench first.'
      });
    console.log('[auth/demo] found user:', rows[0].id);
    return res.json({ token: signToken(rows[0]), user: rows[0] });
  } catch (err) {
    send500(res, err, 'demo');
  }
});

export default router;
