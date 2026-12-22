import { Router } from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const MET = {
  'Running': 9.8, 'Cycling': 7.5, 'HIIT': 8.0,
  'Strength Training': 5.0, 'Yoga': 2.5, 'Walking': 3.5,
};
const INTENSITY_MULT = { Low: 0.8, Medium: 1.0, High: 1.25 };

export function estimateCalories(type, durationMin, intensity = 'Medium') {
  const met  = MET[type]  || 5.0;
  const mult = INTENSITY_MULT[intensity] || 1.0;
  return Math.round(met * 70 * (durationMin / 60) * mult);
}

// GET /api/activities
router.get('/', async (req, res) => {
  try {
    const limit  = parseInt(req.query.limit)  || 50;
    const offset = parseInt(req.query.offset) || 0;
    const type   = req.query.type;

    let sql = 'SELECT * FROM activities WHERE user_id = ?';
    const params = [req.user.id];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    sql += ' ORDER BY logged_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows]  = await db.query(sql, params);
    const [[{c}]] = await db.query('SELECT COUNT(*) as c FROM activities WHERE user_id = ?', [req.user.id]);
    res.json({ activities: rows, total: c });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/activities/weekly
router.get('/weekly', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        DATE(logged_at)    AS day,
        SUM(duration)      AS total_minutes,
        SUM(calories)      AS total_calories,
        COUNT(*)           AS count
      FROM activities
      WHERE user_id = ?
        AND logged_at >= DATE_SUB(NOW(), INTERVAL 6 DAY)
      GROUP BY DATE(logged_at)
      ORDER BY day ASC
    `, [req.user.id]);

    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split('T')[0];
      const found  = rows.find(r => r.day?.toISOString?.().split('T')[0] === dayStr || r.day === dayStr);
      result.push({
        day:            dayStr,
        label:          d.toLocaleDateString('en-US', { weekday: 'short' }),
        total_minutes:  found?.total_minutes  || 0,
        total_calories: found?.total_calories || 0,
        count:          found?.count          || 0,
      });
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/activities
router.post('/', async (req, res) => {
  try {
    const { type, duration, intensity = 'Medium', calories, notes = '', logged_at } = req.body;
    if (!type || !duration)
      return res.status(400).json({ error: 'type and duration are required' });

    const cal = calories !== undefined ? calories : estimateCalories(type, duration, intensity);
    const ts  = logged_at || new Date().toISOString().replace('T', ' ').substring(0, 19);

    const [result] = await db.query(
      'INSERT INTO activities (user_id, type, duration, intensity, calories, notes, logged_at) VALUES (?,?,?,?,?,?,?)',
      [req.user.id, type, duration, intensity, cal, notes, ts]
    );

    // Auto-update today's daily goal
    const today = new Date().toISOString().split('T')[0];
    if (ts.startsWith(today)) {
      await db.query(`
        INSERT INTO daily_goals (user_id, date, active_minutes, calories)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          active_minutes = active_minutes + VALUES(active_minutes),
          calories       = calories       + VALUES(calories)
      `, [req.user.id, today, duration, cal]);
    }

    const [rows] = await db.query('SELECT * FROM activities WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/activities/:id
router.put('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT * FROM activities WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (existing.length === 0)
      return res.status(404).json({ error: 'Activity not found' });

    const a = existing[0];
    const { type, duration, intensity, calories, notes, logged_at } = req.body;
    await db.query(
      `UPDATE activities SET type=?, duration=?, intensity=?, calories=?, notes=?, logged_at=? WHERE id=?`,
      [
        type      ?? a.type,
        duration  ?? a.duration,
        intensity ?? a.intensity,
        calories  ?? a.calories,
        notes     ?? a.notes,
        logged_at ?? a.logged_at,
        req.params.id,
      ]
    );
    const [updated] = await db.query('SELECT * FROM activities WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/activities/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM activities WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Activity not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
