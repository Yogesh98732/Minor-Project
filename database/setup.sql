-- ============================================================
--  Fitness Stage Database Setup
--  Run this in MySQL Workbench or via mysql CLI
-- ============================================================

-- 1. Create the database
CREATE DATABASE IF NOT EXISTS Fitness_Stage
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE Fitness_Stage;

-- ============================================================
--  USERS TABLE  (login / register)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id         INT          NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,          -- bcrypt hash
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- ============================================================
--  DAILY GOALS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_goals (
  id               INT  NOT NULL AUTO_INCREMENT,
  user_id          INT  NOT NULL,
  date             DATE NOT NULL,
  active_minutes   INT  NOT NULL DEFAULT 0,
  active_target    INT  NOT NULL DEFAULT 60,
  calories         INT  NOT NULL DEFAULT 0,
  calories_target  INT  NOT NULL DEFAULT 500,
  water_glasses    INT  NOT NULL DEFAULT 0,
  water_target     INT  NOT NULL DEFAULT 8,
  steps            INT  NOT NULL DEFAULT 0,
  steps_target     INT  NOT NULL DEFAULT 10000,
  PRIMARY KEY (id),
  UNIQUE KEY uq_goals_user_date (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
--  ACTIVITIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS activities (
  id          INT          NOT NULL AUTO_INCREMENT,
  user_id     INT          NOT NULL,
  type        VARCHAR(50)  NOT NULL,
  duration    INT          NOT NULL,
  intensity   VARCHAR(20)  NOT NULL DEFAULT 'Medium',
  calories    INT          NOT NULL DEFAULT 0,
  notes       TEXT,
  logged_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_activities_user (user_id),
  INDEX idx_activities_logged (logged_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
--  WORKOUT PLANS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS workout_plans (
  id          INT          NOT NULL AUTO_INCREMENT,
  user_id     INT          NOT NULL,
  name        VARCHAR(150) NOT NULL,
  description TEXT,
  is_template TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_plans_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
--  EXERCISES TABLE  (belongs to a workout plan)
-- ============================================================
CREATE TABLE IF NOT EXISTS exercises (
  id           INT         NOT NULL AUTO_INCREMENT,
  plan_id      INT         NOT NULL,
  name         VARCHAR(150) NOT NULL,
  sets         INT         NOT NULL DEFAULT 3,
  reps         VARCHAR(20) NOT NULL DEFAULT '10',
  duration_sec INT         NOT NULL DEFAULT 0,
  rest_sec     INT         NOT NULL DEFAULT 60,
  order_index  INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX idx_exercises_plan (plan_id),
  FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
--  SCHEDULE TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS schedule (
  id       INT        NOT NULL AUTO_INCREMENT,
  user_id  INT        NOT NULL,
  plan_id  INT        NOT NULL,
  date     DATE       NOT NULL,
  status   VARCHAR(20) NOT NULL DEFAULT 'upcoming',
  PRIMARY KEY (id),
  INDEX idx_schedule_user_date (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
--  VERIFY  — show all tables
-- ============================================================
SHOW TABLES;
SELECT 'Fitness Stage database setup complete!' AS status;