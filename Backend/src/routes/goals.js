import { Router } from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

async function ensureToday(userId, date) {
  await db.query(
    `INSERT IGNORE INTO daily_goals (user_id, date) VALUES (?, ?)`,
    [userId, date]
  );
  const [rows] = await db.query(
    'SELECT * FROM daily_goals WHERE user_id = ? AND date = ?',
    [userId, date]
  );
  return rows[0];
}

// GET /api/goals/today
router.get('/today', async (req, res) => {
  try {
    const goal = await ensureToday(req.user.id, todayISO());
    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/goals/today
router.patch('/today', async (req, res) => {
  try {
    const date = todayISO();
    await ensureToday(req.user.id, date);

    const allowed = [
      'active_minutes','active_target','calories','calories_target',
      'water_glasses','water_target','steps','steps_target'
    ];
    const updates = {};
    for (const f of allowed) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (Object.keys(updates).length === 0)
      return res.status(400).json({ error: 'No valid fields provided' });

    const setParts = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    await db.query(
      `UPDATE daily_goals SET ${setParts} WHERE user_id = ? AND date = ?`,
      [...Object.values(updates), req.user.id, date]
    );

    const [rows] = await db.query(
      'SELECT * FROM daily_goals WHERE user_id = ? AND date = ?',
      [req.user.id, date]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/goals/history
router.get('/history', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM daily_goals
       WHERE user_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       ORDER BY date DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
