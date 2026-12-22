import { Router } from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { estimateCalories } from './activities.js';

const router = Router();
router.use(authenticate);

function getWeekDates(offset = 0) {
  const now = new Date();
  const dow = now.getDay(); // 0=Sun
  const mon = new Date(now);
  mon.setDate(now.getDate() - ((dow + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d.toISOString().split('T')[0];
  });
}

// GET /api/schedule?week=0
router.get('/', async (req, res) => {
  try {
    const offset = parseInt(req.query.week) || 0;
    const dates  = getWeekDates(offset);
    const [from, to] = [dates[0], dates[6]];

    const [rows] = await db.query(`
      SELECT s.*, p.name AS plan_name, p.description AS plan_description
      FROM schedule s
      JOIN workout_plans p ON s.plan_id = p.id
      WHERE s.user_id = ? AND s.date BETWEEN ? AND ?
      ORDER BY s.date
    `, [req.user.id, from, to]);

    const byDate = {};
    dates.forEach(d => { byDate[d] = null; });
    rows.forEach(r => {
      const key = r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date;
      byDate[key] = r;
    });

    res.json({ dates, schedule: byDate });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/schedule
router.post('/', async (req, res) => {
  try {
    const { plan_id, date } = req.body;
    if (!plan_id || !date) return res.status(400).json({ error: 'plan_id and date are required' });

    await db.query('DELETE FROM schedule WHERE user_id = ? AND date = ?', [req.user.id, date]);
    const [result] = await db.query(
      'INSERT INTO schedule (user_id, plan_id, date, status) VALUES (?, ?, ?, ?)',
      [req.user.id, plan_id, date, 'upcoming']
    );

    const [rows] = await db.query(`
      SELECT s.*, p.name AS plan_name FROM schedule s
      JOIN workout_plans p ON s.plan_id = p.id
      WHERE s.id = ?
    `, [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/schedule/:id
router.patch('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT * FROM schedule WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing.length) return res.status(404).json({ error: 'Schedule entry not found' });
    const entry = existing[0];

    const { status } = req.body;
    if (!['upcoming','completed','missed'].includes(status))
      return res.status(400).json({ error: 'status must be upcoming, completed, or missed' });

    await db.query('UPDATE schedule SET status = ? WHERE id = ?', [status, entry.id]);

    if (status === 'completed') {
      const [plans] = await db.query('SELECT * FROM workout_plans WHERE id = ?', [entry.plan_id]);
      const plan = plans[0];
      const [exs] = await db.query('SELECT * FROM exercises WHERE plan_id = ?', [entry.plan_id]);
      const totalSets = exs.reduce((s, e) => s + (e.sets || 3), 0);
      const duration  = Math.max(20, Math.round(totalSets * 2.5));
      const calories  = estimateCalories('Strength Training', duration, 'Medium');
      const entryDate = entry.date instanceof Date ? entry.date.toISOString().split('T')[0] : entry.date;

      await db.query(
        'INSERT INTO activities (user_id, type, duration, intensity, calories, notes, logged_at) VALUES (?,?,?,?,?,?,?)',
        [req.user.id, 'Strength Training', duration, 'Medium', calories, `Completed: ${plan?.name}`, `${entryDate} 12:00:00`]
      );
      await db.query(`
        INSERT INTO daily_goals (user_id, date, active_minutes, calories)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          active_minutes = active_minutes + VALUES(active_minutes),
          calories       = calories       + VALUES(calories)
      `, [req.user.id, entryDate, duration, calories]);
    }

    const [updated] = await db.query(`
      SELECT s.*, p.name AS plan_name FROM schedule s
      JOIN workout_plans p ON s.plan_id = p.id WHERE s.id = ?
    `, [entry.id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/schedule/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM schedule WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Entry not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
