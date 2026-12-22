import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './db.js';

console.log('🌱 Seeding Fitness_Stage database...\n');

// ── Wipe demo data
db.prepare("DELETE FROM users WHERE email = 'demo@Fitness_Stage.app'").run();

// ── Demo user
const hash = bcrypt.hashSync('demo1234', 10);
const { lastInsertRowid: userId } = db.prepare(
  "INSERT INTO users (name, email, password) VALUES ('Alex Demo', 'demo@Fitness_Stage.app', ?)"
).run(hash);

// ── 3 Workout Plans ───────────────────────────────────────────
const plans = [
  {
    name: '3-Day Full Body',
    description: 'Balanced full-body strength program, 3 days/week',
    exercises: [
      { name: 'Barbell Squat',       sets: 4, reps: '8',    rest_sec: 90 },
      { name: 'Bench Press',          sets: 4, reps: '8',    rest_sec: 90 },
      { name: 'Bent-Over Row',        sets: 3, reps: '10',   rest_sec: 60 },
      { name: 'Overhead Press',       sets: 3, reps: '10',   rest_sec: 60 },
      { name: 'Romanian Deadlift',    sets: 3, reps: '12',   rest_sec: 60 },
      { name: 'Plank',                sets: 3, reps: '45s',  rest_sec: 30, duration_sec: 45 },
    ]
  },
  {
    name: '5K Run Prep',
    description: '4-week running plan to build your 5K base',
    exercises: [
      { name: 'Easy Warm-up Jog',     sets: 1, reps: '10 min', rest_sec: 60, duration_sec: 600 },
      { name: 'Interval Sprint 400m', sets: 6, reps: '400m',   rest_sec: 90 },
      { name: 'Tempo Run',            sets: 1, reps: '20 min', rest_sec: 120, duration_sec: 1200 },
      { name: 'Cool-down Walk',       sets: 1, reps: '5 min',  rest_sec: 0,  duration_sec: 300 },
    ]
  },
  {
    name: 'Push / Pull / Legs',
    description: 'Classic PPL split for hypertrophy',
    exercises: [
      { name: 'Push Day: Incline DB Press',  sets: 4, reps: '10', rest_sec: 90 },
      { name: 'Push Day: Lateral Raises',    sets: 3, reps: '15', rest_sec: 45 },
      { name: 'Pull Day: Pull-ups',          sets: 4, reps: '8',  rest_sec: 90 },
      { name: 'Pull Day: Cable Row',         sets: 3, reps: '12', rest_sec: 60 },
      { name: 'Leg Day: Leg Press',          sets: 4, reps: '12', rest_sec: 90 },
      { name: 'Leg Day: Romanian Deadlift',  sets: 3, reps: '10', rest_sec: 60 },
      { name: 'Leg Day: Calf Raises',        sets: 4, reps: '20', rest_sec: 30 },
    ]
  }
];

const planIds = [];
for (const p of plans) {
  const { lastInsertRowid: planId } = db.prepare(
    'INSERT INTO workout_plans (user_id, name, description) VALUES (?, ?, ?)'
  ).run(userId, p.name, p.description);
  planIds.push(planId);

  const insertEx = db.prepare(
    'INSERT INTO exercises (plan_id, name, sets, reps, duration_sec, rest_sec, order_index) VALUES (?,?,?,?,?,?,?)'
  );
  p.exercises.forEach((ex, i) =>
    insertEx.run(planId, ex.name, ex.sets, ex.reps, ex.duration_sec || 0, ex.rest_sec, i)
  );
}

// ── 7-day activity history ─────────────────────────────────────
const activityTypes = [
  { type: 'Running',          duration: 35, intensity: 'High',   calories: 350 },
  { type: 'Strength Training',duration: 50, intensity: 'Medium', calories: 280 },
  { type: 'Cycling',          duration: 45, intensity: 'Medium', calories: 310 },
  { type: 'HIIT',             duration: 25, intensity: 'High',   calories: 320 },
  { type: 'Yoga',             duration: 40, intensity: 'Low',    calories: 120 },
  { type: 'Walking',          duration: 55, intensity: 'Low',    calories: 180 },
  { type: 'Strength Training',duration: 60, intensity: 'High',   calories: 380 },
];

const notesSamples = [
  'Felt strong today!', 'Great session', 'Pushed through the last set',
  'Morning session before work', 'Recovery run', 'Beat my PR', 'Solid effort',
];

const insertActivity = db.prepare(
  'INSERT INTO activities (user_id, type, duration, intensity, calories, notes, logged_at) VALUES (?,?,?,?,?,?,?)'
);
const insertGoal = db.prepare(`
  INSERT INTO daily_goals (user_id, date, active_minutes, active_target, calories, calories_target, water_glasses, water_target, steps, steps_target)
  VALUES (?, ?, ?, 60, ?, 500, ?, 8, ?, 10000)
  ON CONFLICT(user_id, date) DO UPDATE SET
    active_minutes = active_minutes + excluded.active_minutes,
    calories       = calories       + excluded.calories
`);

for (let i = 6; i >= 0; i--) {
  const d = new Date();
  d.setDate(d.getDate() - i);
  const dateStr = d.toISOString().split('T')[0];
  const act = activityTypes[6 - i];

  insertActivity.run(
    userId, act.type, act.duration, act.intensity, act.calories,
    notesSamples[6 - i],
    `${dateStr}T08:00:00.000Z`
  );

  const water = Math.floor(Math.random() * 4) + 5; // 5-8 glasses
  const steps = Math.floor(Math.random() * 4000) + 7000;
  insertGoal.run(userId, dateStr, act.duration, act.calories, water, steps);
}

// ── This week's schedule ──────────────────────────────────────
const today = new Date();
const dow = today.getDay();

// Mon/Wed/Fri → plan 0 (Full Body); Tue/Thu → plan 1 (5K Run); Sat → plan 2 (PPL)
const planMapping = { 1: 0, 2: 1, 3: 0, 4: 1, 5: 0, 6: 2 }; // 1=Mon…6=Sat

const insertSchedule = db.prepare(
  'INSERT INTO schedule (user_id, plan_id, date, status) VALUES (?, ?, ?, ?)'
);

for (let offset = -dow + 1; offset <= 7 - dow; offset++) {
  const d = new Date(today);
  d.setDate(today.getDate() + offset);
  const dateStr = d.toISOString().split('T')[0];
  const weekday = d.getDay();
  if (!planMapping[weekday]) continue;

  const planIndex = planMapping[weekday];
  let status = 'upcoming';
  if (offset < 0) status = Math.random() > 0.3 ? 'completed' : 'missed';
  else if (offset === 0) status = 'upcoming';

  insertSchedule.run(userId, planIds[planIndex], dateStr, status);
}

console.log('✅ Demo account created: demo@Fitness_Stage.app / demo1234');
console.log(`   User ID: ${userId}`);
console.log(`   Plans: ${planIds.join(', ')}`);
console.log('\n🎉 Seeding complete!\n');
