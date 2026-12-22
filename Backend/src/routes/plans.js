import { Router } from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

async function getPlanWithExercises(planId) {
  const [plans] = await db.query('SELECT * FROM workout_plans WHERE id = ?', [planId]);
  if (!plans.length) return null;
  const plan = plans[0];
  const [exercises] = await db.query(
    'SELECT * FROM exercises WHERE plan_id = ? ORDER BY order_index',
    [planId]
  );
  plan.exercises = exercises;
  return plan;
}

// GET /api/plans
router.get('/', async (req, res) => {
  try {
    const [plans] = await db.query(
      'SELECT * FROM workout_plans WHERE user_id = ? OR is_template = 1 ORDER BY created_at DESC',
      [req.user.id]
    );
    for (const plan of plans) {
      const [exs] = await db.query(
        'SELECT * FROM exercises WHERE plan_id = ? ORDER BY order_index',
        [plan.id]
      );
      plan.exercises = exs;
    }
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/:id
router.get('/:id', async (req, res) => {
  try {
    const [plans] = await db.query(
      'SELECT * FROM workout_plans WHERE id = ? AND (user_id = ? OR is_template = 1)',
      [req.params.id, req.user.id]
    );
    if (!plans.length) return res.status(404).json({ error: 'Plan not found' });
    const plan = plans[0];
    const [exs] = await db.query(
      'SELECT * FROM exercises WHERE plan_id = ? ORDER BY order_index',
      [plan.id]
    );
    plan.exercises = exs;
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans
router.post('/', async (req, res) => {
  try {
    const { name, description = '', exercises = [] } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const [result] = await db.query(
      'INSERT INTO workout_plans (user_id, name, description) VALUES (?, ?, ?)',
      [req.user.id, name, description]
    );
    const planId = result.insertId;

    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      await db.query(
        'INSERT INTO exercises (plan_id, name, sets, reps, duration_sec, rest_sec, order_index) VALUES (?,?,?,?,?,?,?)',
        [planId, ex.name, ex.sets ?? 3, ex.reps ?? '10', ex.duration_sec ?? 0, ex.rest_sec ?? 60, i]
      );
    }
    res.status(201).json(await getPlanWithExercises(planId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/:id/clone
router.post('/:id/clone', async (req, res) => {
  try {
    const [src] = await db.query('SELECT * FROM workout_plans WHERE id = ?', [req.params.id]);
    if (!src.length) return res.status(404).json({ error: 'Plan not found' });
    const source = src[0];

    const [result] = await db.query(
      'INSERT INTO workout_plans (user_id, name, description) VALUES (?, ?, ?)',
      [req.user.id, `${source.name} (copy)`, source.description]
    );
    const newPlanId = result.insertId;

    const [exercises] = await db.query(
      'SELECT * FROM exercises WHERE plan_id = ? ORDER BY order_index',
      [source.id]
    );
    for (const ex of exercises) {
      await db.query(
        'INSERT INTO exercises (plan_id, name, sets, reps, duration_sec, rest_sec, order_index) VALUES (?,?,?,?,?,?,?)',
        [newPlanId, ex.name, ex.sets, ex.reps, ex.duration_sec, ex.rest_sec, ex.order_index]
      );
    }
    res.status(201).json(await getPlanWithExercises(newPlanId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/plans/:id
router.put('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT * FROM workout_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing.length) return res.status(404).json({ error: 'Plan not found' });
    const plan = existing[0];

    const { name, description, exercises } = req.body;
    await db.query(
      'UPDATE workout_plans SET name = ?, description = ? WHERE id = ?',
      [name ?? plan.name, description ?? plan.description, plan.id]
    );

    if (exercises) {
      await db.query('DELETE FROM exercises WHERE plan_id = ?', [plan.id]);
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i];
        await db.query(
          'INSERT INTO exercises (plan_id, name, sets, reps, duration_sec, rest_sec, order_index) VALUES (?,?,?,?,?,?,?)',
          [plan.id, ex.name, ex.sets ?? 3, ex.reps ?? '10', ex.duration_sec ?? 0, ex.rest_sec ?? 60, i]
        );
      }
    }
    res.json(await getPlanWithExercises(plan.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM workout_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Plan not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
