# FitSync 🏋️

Full-stack fitness tracking app — React + Vite + Tailwind (frontend), Node + Express + SQLite (backend).

---

## Prerequisites

- **Node.js v18+** — Download from https://nodejs.org  
  After installing, restart your terminal and verify: `node -v` and `npm -v`

---

## Setup & Run (3 steps)

### Step 1 — Install dependencies

Open a terminal in the `fitsync` folder:

```bash
# From the fitsync root:
npm install
npm install --prefix server
npm install --prefix client
```

### Step 2 — Seed the demo account

```bash
npm run seed
```

This creates the SQLite database (`server/fitsync.db`) and seeds:
- **Demo account**: `demo@fitsync.app` / `demo1234`
- 7 days of activity history
- 3 workout plans (Full Body, 5K Run Prep, PPL)
- This week's schedule

### Step 3 — Run both servers

```bash
npm run dev
```

This starts both concurrently:
- **Backend** → http://localhost:4000
- **Frontend** → http://localhost:5173

Open **http://localhost:5173** in your browser.

---

## Running servers separately (alternative)

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

---

## Demo Login

On the login page, click **"⚡ One-click Demo Login"** — no password needed.

Or log in manually:
- Email: `demo@fitsync.app`
- Password: `demo1234`

---

## Project Structure

```
fitsync/
├── package.json          ← root (runs both via concurrently)
├── server/
│   ├── src/
│   │   ├── index.js      ← Express entry point
│   │   ├── db.js         ← SQLite setup & schema
│   │   ├── seed.js       ← Demo data seeder
│   │   ├── middleware/
│   │   │   └── auth.js   ← JWT middleware
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── goals.js
│   │       ├── activities.js
│   │       ├── plans.js
│   │       └── schedule.js
│   ├── .env
│   └── package.json
└── client/
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   ├── index.css
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── hooks/
    │   │   └── useApi.js
    │   ├── components/
    │   │   ├── Layout.jsx
    │   │   └── GoalRing.jsx
    │   └── pages/
    │       ├── AuthPage.jsx
    │       ├── Dashboard.jsx
    │       ├── Activities.jsx
    │       ├── Plans.jsx
    │       └── Schedule.jsx
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/demo` | Demo login |
| GET/PATCH | `/api/goals/today` | Daily goals |
| GET | `/api/goals/history` | 30-day history |
| GET/POST | `/api/activities` | List/create activities |
| GET | `/api/activities/weekly` | 7-day chart data |
| PUT/DELETE | `/api/activities/:id` | Update/delete |
| GET/POST | `/api/plans` | List/create plans |
| POST | `/api/plans/:id/clone` | Clone a plan |
| PUT/DELETE | `/api/plans/:id` | Update/delete |
| GET/POST | `/api/schedule` | Weekly schedule |
| PATCH/DELETE | `/api/schedule/:id` | Mark status / remove |
