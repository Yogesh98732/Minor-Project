-- ============================================================
--  Fitness Stage Demo Seed Data
--  Run AFTER setup.sql
--  Demo login: demo@fitnessstage.app / demo1234
-- ============================================================

USE Fitness_Stage;

-- Remove old demo data if re-seeding
DELETE FROM users WHERE email = 'demo@fitnessstage.app';

-- ── Demo user (password = "demo1234" bcrypt hash) ─────────────
INSERT INTO users (name, email, password) VALUES
  ('Alex Demo', 'demo@fitnessstage.app',
   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHuu');

-- capture the new ID
SET @uid = LAST_INSERT_ID();

-- ── Workout Plans ─────────────────────────────────────────────
INSERT INTO workout_plans (user_id, name, description) VALUES
  (@uid, '3-Day Full Body',  'Balanced full-body strength program, 3 days/week'),
  (@uid, '5K Run Prep',      '4-week running plan to build your 5K base'),
  (@uid, 'Push / Pull / Legs','Classic PPL split for hypertrophy');

SET @p1 = (SELECT id FROM workout_plans WHERE user_id=@uid AND name='3-Day Full Body'   LIMIT 1);
SET @p2 = (SELECT id FROM workout_plans WHERE user_id=@uid AND name='5K Run Prep'       LIMIT 1);
SET @p3 = (SELECT id FROM workout_plans WHERE user_id=@uid AND name='Push / Pull / Legs' LIMIT 1);

-- Plan 1 exercises
INSERT INTO exercises (plan_id, name, sets, reps, rest_sec, order_index) VALUES
  (@p1, 'Barbell Squat',       4, '8',   90, 0),
  (@p1, 'Bench Press',          4, '8',   90, 1),
  (@p1, 'Bent-Over Row',        3, '10',  60, 2),
  (@p1, 'Overhead Press',       3, '10',  60, 3),
  (@p1, 'Romanian Deadlift',    3, '12',  60, 4),
  (@p1, 'Plank',                3, '45s', 30, 5);

-- Plan 2 exercises
INSERT INTO exercises (plan_id, name, sets, reps, duration_sec, rest_sec, order_index) VALUES
  (@p2, 'Easy Warm-up Jog',     1, '10 min', 600,  60,  0),
  (@p2, 'Interval Sprint 400m', 6, '400m',   0,    90,  1),
  (@p2, 'Tempo Run',            1, '20 min', 1200, 120, 2),
  (@p2, 'Cool-down Walk',       1, '5 min',  300,  0,   3);

-- Plan 3 exercises
INSERT INTO exercises (plan_id, name, sets, reps, rest_sec, order_index) VALUES
  (@p3, 'Push Day: Incline DB Press', 4, '10', 90, 0),
  (@p3, 'Push Day: Lateral Raises',   3, '15', 45, 1),
  (@p3, 'Pull Day: Pull-ups',         4, '8',  90, 2),
  (@p3, 'Pull Day: Cable Row',        3, '12', 60, 3),
  (@p3, 'Leg Day: Leg Press',         4, '12', 90, 4),
  (@p3, 'Leg Day: Romanian Deadlift', 3, '10', 60, 5),
  (@p3, 'Leg Day: Calf Raises',       4, '20', 30, 6);

-- ── 7 days of activity history ────────────────────────────────
INSERT INTO activities (user_id, type, duration, intensity, calories, notes, logged_at) VALUES
  (@uid, 'Running',           35, 'High',   350, 'Felt strong today!',          DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (@uid, 'Strength Training', 50, 'Medium', 280, 'Great session',               DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (@uid, 'Cycling',           45, 'Medium', 310, 'Pushed through the last set', DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (@uid, 'HIIT',              25, 'High',   320, 'Morning session before work', DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (@uid, 'Yoga',              40, 'Low',    120, 'Recovery session',            DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (@uid, 'Walking',           55, 'Low',    180, 'Evening walk',                DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (@uid, 'Strength Training', 60, 'High',   380, 'Beat my PR',                  NOW());

-- ── Daily goals (last 7 days) ─────────────────────────────────
INSERT INTO daily_goals (user_id, date, active_minutes, calories, water_glasses, steps) VALUES
  (@uid, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 35,  350, 7, 8500),
  (@uid, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 50,  280, 6, 9200),
  (@uid, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 45,  310, 8, 10500),
  (@uid, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 25,  320, 5, 7800),
  (@uid, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 40,  120, 7, 9000),
  (@uid, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 55,  180, 6, 8300),
  (@uid, CURDATE(),                            60,  380, 8, 10200)
ON DUPLICATE KEY UPDATE
  active_minutes = VALUES(active_minutes),
  calories       = VALUES(calories),
  water_glasses  = VALUES(water_glasses),
  steps          = VALUES(steps);

-- ── This week's schedule ──────────────────────────────────────
-- Mon=Full Body, Tue=5K Run, Wed=Full Body, Thu=5K Run, Fri=Full Body, Sat=PPL
INSERT INTO schedule (user_id, plan_id, date, status) VALUES
  (@uid, @p1, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE())     DAY),                            IF(WEEKDAY(CURDATE()) > 0, 'completed', 'upcoming')),
  (@uid, @p2, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) - 1 DAY),                            IF(WEEKDAY(CURDATE()) > 1, 'completed', 'upcoming')),
  (@uid, @p1, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) - 2 DAY),                            IF(WEEKDAY(CURDATE()) > 2, 'completed', 'upcoming')),
  (@uid, @p2, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) - 3 DAY),                            IF(WEEKDAY(CURDATE()) > 3, 'upcoming',  'upcoming')),
  (@uid, @p1, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) - 4 DAY),                            'upcoming'),
  (@uid, @p3, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) - 5 DAY),                            'upcoming');

-- ── Verify ────────────────────────────────────────────────────
SELECT 'users'         AS tbl, COUNT(*) AS rows FROM users
UNION ALL
SELECT 'activities',          COUNT(*)           FROM activities
UNION ALL
SELECT 'workout_plans',       COUNT(*)           FROM workout_plans
UNION ALL
SELECT 'exercises',           COUNT(*)           FROM exercises
UNION ALL
SELECT 'daily_goals',         COUNT(*)           FROM daily_goals
UNION ALL
SELECT 'schedule',            COUNT(*)           FROM schedule;

SELECT 'Seed complete — login: demo@fitnessstage.app / demo1234' AS result;