import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import GoalRing from '../components/GoalRing.jsx';
import {
  Plus, Minus, CalendarDays, CheckCircle2, Play, Flame, Trophy, ArrowRight, Activity, Radio, Sparkles, RotateCcw
} from 'lucide-react';

const GOALS_META = [
  { key: 'active_minutes', targetKey: 'active_target',   label: 'Active Minutes', unit: 'min',   icon: '⚡', color: '#10B981' },
  { key: 'calories',       targetKey: 'calories_target', label: 'Calories',       unit: 'kcal',  icon: '🔥', color: '#F59E0B' },
  { key: 'water_glasses',  targetKey: 'water_target',    label: 'Water',          unit: 'gl',    icon: '💧', color: '#0EA5E9' },
  { key: 'steps',          targetKey: 'steps_target',    label: 'Steps',          unit: 'steps', icon: '👟', color: '#A855F7' },
];

const INCREMENT = {
  active_minutes: 15,
  calories: 50,
  water_glasses: 1,
  steps: 500,
};

export default function Dashboard() {
  const api = useApi();
  const { user } = useAuth();
  const [goals, setGoals]         = useState(null);
  const [schedule, setSchedule]   = useState(null);
  const [loading, setLoading]     = useState(true);
  const [marking, setMarking]     = useState(null);
  const [bumping, setBumping]     = useState(null);
  const [simulating, setSimulating] = useState(false);

  // Stores real DB values so toggling Demo off restores exact baseline
  const realGoalsBackup = useRef(null);

  const load = useCallback(async () => {
    try {
      const [g, s] = await Promise.all([
        api.get('/goals/today'),
        api.get('/schedule?week=0'),
      ]);
      setGoals(g);
      realGoalsBackup.current = g;
      setSchedule(s);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Live Demo Data Fluctuation Loop
  useEffect(() => {
    if (!simulating) return;

    const interval = setInterval(() => {
      setGoals(prev => {
        if (!prev) return prev;

        const targets = {
          active_minutes: prev.active_target || 60,
          calories: prev.calories_target || 500,
          water_glasses: prev.water_target || 8,
          steps: prev.steps_target || 10000,
        };

        const allDone =
          (prev.active_minutes || 0) >= targets.active_minutes &&
          (prev.calories || 0) >= targets.calories &&
          (prev.water_glasses || 0) >= targets.water_glasses &&
          (prev.steps || 0) >= targets.steps;

        // Once all targets are achieved, fluctuate slightly around 100%–108% for live sensor feel
        if (allDone) {
          const stepJitter = Math.floor(Math.random() * 140) + 25;
          const calJitter = Math.floor(Math.random() * 18) + 4;
          return {
            ...prev,
            steps: Math.min(Math.round(targets.steps * 1.12), (prev.steps || targets.steps) + stepJitter),
            calories: Math.min(Math.round(targets.calories * 1.12), (prev.calories || targets.calories) + calJitter),
          };
        }

        // Smoothly climb toward each target with realistic step increments
        const nextSteps = Math.min(
          targets.steps,
          (prev.steps || 0) + Math.floor(Math.random() * 750) + 450
        );
        const nextMinutes = Math.min(
          targets.active_minutes,
          (prev.active_minutes || 0) + (Math.random() > 0.25 ? Math.floor(Math.random() * 6) + 3 : 0)
        );
        const nextCalories = Math.min(
          targets.calories,
          (prev.calories || 0) + Math.floor(Math.random() * 45) + 20
        );
        const nextWater = Math.min(
          targets.water_glasses,
          (prev.water_glasses || 0) + (Math.random() > 0.55 ? 1 : 0)
        );

        return {
          ...prev,
          steps: nextSteps,
          active_minutes: nextMinutes,
          calories: nextCalories,
          water_glasses: nextWater,
        };
      });
    }, 1200);

    return () => clearInterval(interval);
  }, [simulating]);

  function toggleSimulation() {
    if (!simulating) {
      realGoalsBackup.current = goals;
      // Start from ~35% if already full so you can watch the climb during demo
      setGoals(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          active_minutes: Math.round((prev.active_target || 60) * 0.35),
          calories: Math.round((prev.calories_target || 500) * 0.4),
          water_glasses: Math.max(1, Math.round((prev.water_target || 8) * 0.35)),
          steps: Math.round((prev.steps_target || 10000) * 0.38),
        };
      });
      setSimulating(true);
    } else {
      setSimulating(false);
      if (realGoalsBackup.current) {
        setGoals(realGoalsBackup.current);
      }
    }
  }

  function achieveAllTargetsNow() {
    setGoals(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        active_minutes: prev.active_target || 60,
        calories: prev.calories_target || 500,
        water_glasses: prev.water_target || 8,
        steps: prev.steps_target || 10000,
      };
    });
  }

  async function bumpGoal(key, delta) {
    if (!goals) return;
    const nextVal = Math.max(0, (goals[key] || 0) + delta);
    setGoals(prev => ({ ...prev, [key]: nextVal }));

    // Skip backend PATCH while in temporary demo mode
    if (simulating) return;

    setBumping(key);
    try {
      const updated = await api.patch('/goals/today', { [key]: nextVal });
      setGoals(updated);
      realGoalsBackup.current = updated;
    } catch {
      load();
    } finally {
      setBumping(null);
    }
  }

  async function markWorkoutDone(entryId) {
    setMarking(entryId);
    try {
      await api.patch(`/schedule/${entryId}`, { status: 'completed' });
      await load();
    } catch {}
    setMarking(null);
  }

  const today = new Date().toISOString().split('T')[0];
  const todayEntry = schedule?.schedule?.[today];

  const completedGoalsCount = goals
    ? GOALS_META.filter(m => (goals[m.key] || 0) >= (goals[m.targetKey] || 1)).length
    : 0;

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-16 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-56 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
          ))}
        </div>
        <div className="h-36 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* ── Top Hero Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {greeting}, {user?.name?.split(' ')[0]} 👋
          </h1>
        </div>

        {/* Controls & Daily Score Pill */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Demo Fluctuation Toggle */}
          <button
            type="button"
            onClick={toggleSimulation}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 ${
              simulating
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-lg shadow-amber-500/10'
                : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-sky-500/40 hover:text-sky-300'
            }`}
          >
            {simulating ? (
              <>
                <RotateCcw size={14} className="text-amber-400" />
                <span>Stop Demo</span>
              </>
            ) : (
              <>
                <Radio size={14} className="text-sky-400" />
                <span>Live Demo</span>
              </>
            )}
          </button>

          {/* Instant Complete All Targets Button (visible during Demo) */}
          {simulating && completedGoalsCount < 4 && (
            <button
              type="button"
              onClick={achieveAllTargetsNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-all"
            >
              <Sparkles size={14} className="text-emerald-400" />
              <span>Hit 100%</span>
            </button>
          )}

          {/* Goals Hit Counter */}
          <div
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border transition-all duration-300 ${
              completedGoalsCount === 4
                ? 'bg-emerald-500/15 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-slate-900/80 border-slate-800'
            }`}
          >
            <Trophy size={16} className={completedGoalsCount === 4 ? 'text-amber-400 animate-bounce' : 'text-emerald-400'} />
            <span className="text-xs font-semibold text-slate-300">
              <span className="text-white font-bold">{completedGoalsCount}/4</span> Goals Hit
            </span>
          </div>

          <Link to="/activities" className="btn-secondary text-xs py-2 px-3.5">
            <Activity size={14} className="text-emerald-400" />
            <span>Log Activity</span>
          </Link>
        </div>
      </div>

      {/* ── Live Demo Status Banner ── */}
      {simulating && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-sky-500/15 via-emerald-500/10 to-amber-500/15 border border-sky-500/30 text-xs animate-page-enter">
          <div className="flex items-center gap-2.5 text-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>
              <strong className="text-white">Live Sensor Simulation Active:</strong> Fluctuating steps, active minutes, calories &amp; hydration in real time. Your saved database values are untouched.
            </span>
          </div>
          {completedGoalsCount === 4 && (
            <span className="badge-green shrink-0 font-bold">
              🎉 All Targets Achieved!
            </span>
          )}
        </div>
      )}

      {/* ── Daily Goal Rings + Integrated Steppers ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Daily Targets
          </h2>
          <span className="text-[11px] text-slate-500">
            {simulating ? 'Auto-syncing live wearable feed…' : 'Tap + / − to quick-adjust'}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {GOALS_META.map(meta => {
            const step = INCREMENT[meta.key];
            const isUpdating = bumping === meta.key;

            return (
              <div key={meta.key} className="flex flex-col">
                <GoalRing
                  label={meta.label}
                  value={goals?.[meta.key] || 0}
                  target={goals?.[meta.targetKey] || 1}
                  unit={meta.unit}
                  icon={meta.icon}
                  color={meta.color}
                />

                {/* Integrated Stepper Pill */}
                <div className="mt-2 flex items-center justify-between bg-slate-900/80 border border-slate-800/90 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => bumpGoal(meta.key, -step)}
                    disabled={isUpdating || (goals?.[meta.key] || 0) <= 0}
                    aria-label={`Decrease ${meta.label}`}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 active:scale-95 transition-all disabled:opacity-30"
                  >
                    <Minus size={12} />
                    <span>{step}</span>
                  </button>

                  <div className="w-px h-4 bg-slate-800" />

                  <button
                    type="button"
                    onClick={() => bumpGoal(meta.key, step)}
                    disabled={isUpdating}
                    aria-label={`Increase ${meta.label}`}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 active:scale-95 transition-all"
                  >
                    <Plus size={12} />
                    <span>{step}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Today's Scheduled Workout Spotlight ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Today's Workout
          </h2>
          <Link to="/schedule" className="text-xs font-medium text-sky-400 hover:text-sky-300 flex items-center gap-1 transition-colors">
            <span>Full Schedule</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {todayEntry ? (
          <div className="card relative overflow-hidden border-slate-700/80 bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-emerald-950/20">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {todayEntry.status === 'completed' ? (
                    <span className="badge-green">
                      <CheckCircle2 size={12} /> Completed Today
                    </span>
                  ) : (
                    <span className="badge-sky">
                      <CalendarDays size={12} /> Scheduled Session
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-white text-xl tracking-tight">
                    {todayEntry.plan_name}
                  </h3>
                  {todayEntry.plan_description && (
                    <p className="text-slate-400 text-sm mt-1 max-w-xl">
                      {todayEntry.plan_description}
                    </p>
                  )}
                </div>
              </div>

              {todayEntry.status !== 'completed' ? (
                <button
                  onClick={() => markWorkoutDone(todayEntry.id)}
                  disabled={marking === todayEntry.id}
                  className="btn-primary py-3 px-5 shrink-0"
                >
                  <Play size={16} className="fill-slate-950" />
                  <span>{marking === todayEntry.id ? 'Logging…' : 'Complete Workout'}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0">
                  <Flame size={16} />
                  <span>Session Logged!</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card border-dashed border-slate-800 bg-slate-900/40 text-center py-10 px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-2xl mx-auto mb-3">
              🏖️
            </div>
            <h3 className="text-sm font-semibold text-slate-200">Rest Day / No Workout Scheduled</h3>
            <p className="text-slate-400 text-xs mt-1 max-w-xs mx-auto">
              Want to squeeze in a session? Assign one of your workout plans to today.
            </p>
            <Link to="/schedule" className="btn-sky text-xs mt-4">
              <CalendarDays size={14} />
              <span>Schedule a Workout</span>
            </Link>
          </div>
        )}
      </section>

      {/* ── Compact Progress Breakdown Bar ── */}
      {goals && (
        <section className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Goal Completion Breakdown
            </h2>
            <span className="text-xs font-medium text-slate-400">
              {Math.round(
                (GOALS_META.reduce(
                  (acc, m) => acc + Math.min(1, (goals[m.key] || 0) / (goals[m.targetKey] || 1)),
                  0
                ) /
                  GOALS_META.length) *
                  100
              )}
              % Overall
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GOALS_META.map(meta => {
              const val = goals[meta.key] || 0;
              const tar = goals[meta.targetKey] || 1;
              const pct = Math.min(100, Math.round((val / tar) * 100));

              return (
                <div key={meta.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300 flex items-center gap-1.5">
                      <span>{meta.icon}</span>
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-slate-400 font-medium">
                      <strong className="text-white">{val.toLocaleString()}</strong> / {tar.toLocaleString()} {meta.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}