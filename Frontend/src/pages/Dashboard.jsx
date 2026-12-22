import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import GoalRing from '../components/GoalRing.jsx';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';
import {
  Plus,
  Minus,
  CalendarDays,
  CheckCircle2,
  Play,
  Flame,
  Trophy,
  ArrowRight,
  Activity,
  Radio,
  Sparkles,
  RotateCcw,
  TrendingUp,
  Target,
  Zap,
  X,
  Send,
  SlidersHorizontal,
  BarChart3,
  LineChart as LineChartIcon,
  Bot,
  Undo2,
  Clock,
} from 'lucide-react';

const GOALS_META = [
  { key: 'active_minutes', targetKey: 'active_target',   label: 'Active Min', unit: 'min',   icon: '⚡', color: '#10B981', glow: 'hover:shadow-emerald-500/20' },
  { key: 'calories',       targetKey: 'calories_target', label: 'Calories',   unit: 'kcal',  icon: '🔥', color: '#F59E0B', glow: 'hover:shadow-amber-500/20' },
  { key: 'water_glasses',  targetKey: 'water_target',    label: 'Water',      unit: 'gl',    icon: '💧', color: '#0EA5E9', glow: 'hover:shadow-sky-500/20' },
  { key: 'steps',          targetKey: 'steps_target',    label: 'Steps',      unit: 'steps', icon: '👟', color: '#A855F7', glow: 'hover:shadow-purple-500/20' },
];

const INCREMENT = { active_minutes: 15, calories: 50, water_glasses: 1, steps: 500 };

const QUICK_AI_PROMPTS = [
  'Give me a 5-min warmup',
  'Burn 200 more kcal quickly',
  'Post-workout recovery tip',
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const unit = item.dataKey === 'calories' ? 'kcal' : item.dataKey === 'minutes' ? 'min' : 'steps';
  return (
    <div className="bg-slate-950/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-2xl">
      <p className="text-[11px] font-semibold text-slate-400 mb-1">{label}</p>
      <p className="text-sm font-bold text-white flex items-center gap-1.5 tabular-nums">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
        <span>{Number(item.value).toLocaleString()}</span>
        <span className="text-xs font-normal text-slate-400">{unit}</span>
      </p>
    </div>
  );
}

export default function Dashboard() {
  const api = useApi();
  const { user } = useAuth();

  // Core state
  const [goals, setGoals] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(null);
  const [bumping, setBumping] = useState(null);
  const [simulating, setSimulating] = useState(false);

  // Chart controls
  const [chartMetric, setChartMetric] = useState('calories');
  const [chartType, setChartType] = useState('area');
  const [selectedDay, setSelectedDay] = useState('Today');

  // Modals & Drawers
  const [showLogModal, setShowLogModal] = useState(false);
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [showAiDrawer, setShowAiDrawer] = useState(false);

  // Quick-log form state
  const [logForm, setLogForm] = useState({ type: 'Running', duration: 30, intensity: 'Medium', calories: 250 });
  const [recentLogs, setRecentLogs] = useState([
    { id: 'r1', type: 'Strength Training', duration: 45, intensity: 'High', calories: 320, time: 'Earlier today' },
    { id: 'r2', type: 'Evening Walk', duration: 25, intensity: 'Low', calories: 110, time: 'Yesterday' },
  ]);

  // Editable targets draft
  const [targetDraft, setTargetDraft] = useState({
    active_target: 60,
    calories_target: 500,
    water_target: 8,
    steps_target: 10000,
  });

  // Toast with Undo
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const realGoalsBackup = useRef(null);

  // AI Coach Chat state
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'ai',
      text: `Hey ${user?.name?.split(' ')[0] || 'there'}! I'm your Fitness Stage AI Coach. Ask me for workout tips, recovery advice, or help hitting today's targets.`,
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiEndRef = useRef(null);

  const showToast = useCallback((message, undoAction = null) => {
    clearTimeout(toastTimer.current);
    setToast({ message, undoAction });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const load = useCallback(async () => {
    try {
      const [g, s] = await Promise.all([
        api.get('/goals/today'),
        api.get('/schedule?week=0'),
      ]);
      setGoals(g);
      realGoalsBackup.current = g;
      setTargetDraft({
        active_target: g.active_target || 60,
        calories_target: g.calories_target || 500,
        water_target: g.water_target || 8,
        steps_target: g.steps_target || 10000,
      });
      setSchedule(s);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Lock background scroll whenever any modal/drawer is open
  useEffect(() => {
    const isOpen = showAiDrawer || showLogModal || showTargetModal;
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [showAiDrawer, showLogModal, showTargetModal]);

  // Auto-scroll to newest AI message
  useEffect(() => {
    if (showAiDrawer) {
      aiEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages, aiLoading, showAiDrawer]);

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

        if (allDone) {
          return {
            ...prev,
            steps: Math.min(Math.round(targets.steps * 1.12), (prev.steps || targets.steps) + Math.floor(Math.random() * 140) + 25),
            calories: Math.min(Math.round(targets.calories * 1.12), (prev.calories || targets.calories) + Math.floor(Math.random() * 18) + 4),
          };
        }

        return {
          ...prev,
          steps: Math.min(targets.steps, (prev.steps || 0) + Math.floor(Math.random() * 750) + 450),
          active_minutes: Math.min(targets.active_minutes, (prev.active_minutes || 0) + (Math.random() > 0.25 ? Math.floor(Math.random() * 6) + 3 : 0)),
          calories: Math.min(targets.calories, (prev.calories || 0) + Math.floor(Math.random() * 45) + 20),
          water_glasses: Math.min(targets.water_glasses, (prev.water_glasses || 0) + (Math.random() > 0.55 ? 1 : 0)),
        };
      });
    }, 1200);
    return () => clearInterval(interval);
  }, [simulating]);

  function toggleSimulation() {
    if (!simulating) {
      realGoalsBackup.current = goals;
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
      showToast('Live wearable sensor simulation started');
    } else {
      setSimulating(false);
      if (realGoalsBackup.current) setGoals(realGoalsBackup.current);
      showToast('Restored saved database values');
    }
  }

  function achieveAllTargetsNow() {
    setGoals(prev => prev && ({
      ...prev,
      active_minutes: prev.active_target || 60,
      calories: prev.calories_target || 500,
      water_glasses: prev.water_target || 8,
      steps: prev.steps_target || 10000,
    }));
    showToast('🎉 All daily targets hit 100%!');
  }

  async function bumpGoal(key, delta) {
    if (!goals) return;
    const prevVal = goals[key] || 0;
    const nextVal = Math.max(0, prevVal + delta);
    setGoals(prev => ({ ...prev, [key]: nextVal }));

    const meta = GOALS_META.find(m => m.key === key);
    showToast(
      `${delta > 0 ? '+' : ''}${delta} ${meta?.unit || ''} ${meta?.label || ''}`,
      () => bumpGoal(key, -delta)
    );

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

  async function handleQuickLog(e) {
    e.preventDefault();
    const dur = Number(logForm.duration) || 0;
    const cal = Number(logForm.calories) || 0;
    const entry = { id: Date.now().toString(), ...logForm, duration: dur, calories: cal, time: 'Just now' };

    setRecentLogs(prev => [entry, ...prev].slice(0, 5));
    setGoals(prev => prev && ({
      ...prev,
      active_minutes: (prev.active_minutes || 0) + dur,
      calories: (prev.calories || 0) + cal,
    }));
    setShowLogModal(false);
    showToast(`Logged ${logForm.type} (+${dur} min, +${cal} kcal)`);

    if (!simulating) {
      try {
        await api.post('/activities', { type: logForm.type, duration: dur, intensity: logForm.intensity, calories: cal });
        await api.patch('/goals/today', {
          active_minutes: (goals?.active_minutes || 0) + dur,
          calories: (goals?.calories || 0) + cal,
        });
      } catch {}
    }
  }

  async function handleSaveTargets(e) {
    e.preventDefault();
    const cleaned = {
      active_target: Math.max(10, Number(targetDraft.active_target) || 60),
      calories_target: Math.max(100, Number(targetDraft.calories_target) || 500),
      water_target: Math.max(1, Number(targetDraft.water_target) || 8),
      steps_target: Math.max(500, Number(targetDraft.steps_target) || 10000),
    };
    setGoals(prev => prev && ({ ...prev, ...cleaned }));
    setShowTargetModal(false);
    showToast('Daily targets updated');

    if (!simulating) {
      try {
        await api.patch('/goals/today', cleaned);
      } catch {}
    }
  }

  async function markWorkoutDone(entryId) {
    setMarking(entryId);
    try {
      await api.patch(`/schedule/${entryId}`, { status: 'completed' });
      await load();
      showToast('Workout marked as completed!');
    } catch {}
    setMarking(null);
  }

  async function sendAiPrompt(customText) {
    const prompt = (customText ?? aiInput).trim();
    if (!prompt || aiLoading) return;
    setAiMessages(prev => [...prev, { role: 'user', text: prompt }]);
    setAiInput('');
    setAiLoading(true);

    try {
      const res = await api.post('/ai/coach', {
        prompt: `${prompt} (User current stats today: ${goals?.active_minutes || 0}/${goals?.active_target || 60} min, ${goals?.calories || 0}/${goals?.calories_target || 500} kcal, ${goals?.water_glasses || 0}/${goals?.water_target || 8} glasses water, ${goals?.steps || 0}/${goals?.steps_target || 10000} steps.)`,
      });
      setAiMessages(prev => [...prev, { role: 'ai', text: res?.reply || 'Keep moving steadily and stay hydrated!' }]);
    } catch {
      setAiMessages(prev => [
        ...prev,
        {
          role: 'ai',
          text: `You're at ${overallScore}% of your daily goal. Try a brisk 15-minute walk or 3 sets of bodyweight squats and grab a glass of water to boost your score!`,
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];
  const todayEntry = schedule?.schedule?.[today];

  const completedGoalsCount = goals
    ? GOALS_META.filter(m => (goals[m.key] || 0) >= (goals[m.targetKey] || 1)).length
    : 0;

  const overallScore = useMemo(() => {
    if (!goals) return 0;
    const sum = GOALS_META.reduce(
      (acc, m) => acc + Math.min(1, (goals[m.key] || 0) / (goals[m.targetKey] || 1)),
      0
    );
    return Math.round((sum / GOALS_META.length) * 100);
  }, [goals]);

  const weeklyChartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const baseCal = [350, 280, 310, 320, 180, 290, 0];
    const baseMin = [35, 50, 45, 25, 40, 55, 0];
    const baseSteps = [8500, 9200, 10500, 7800, 9000, 8300, 0];
    const todayIdx = (new Date().getDay() + 6) % 7;

    return days.map((day, idx) => ({
      day: idx === todayIdx ? 'Today' : day,
      calories: idx === todayIdx ? (goals?.calories || 0) : baseCal[idx],
      minutes: idx === todayIdx ? (goals?.active_minutes || 0) : baseMin[idx],
      steps: idx === todayIdx ? (goals?.steps || 0) : baseSteps[idx],
    }));
  }, [goals?.calories, goals?.active_minutes, goals?.steps]);

  const selectedDayData = useMemo(
    () => weeklyChartData.find(d => d.day === selectedDay) || weeklyChartData[weeklyChartData.length - 1],
    [weeklyChartData, selectedDay]
  );

  const radarData = useMemo(() => {
    if (!goals) return [];
    return GOALS_META.map(m => ({
      subject: m.label,
      pct: Math.min(100, Math.round(((goals[m.key] || 0) / (goals[m.targetKey] || 1)) * 100)),
      fullMark: 100,
    }));
  }, [goals]);

  const metricColor = chartMetric === 'calories' ? '#F59E0B' : chartMetric === 'minutes' ? '#10B981' : '#A855F7';

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse p-2">
        <div className="h-24 bg-slate-900/70 rounded-3xl border border-slate-800/80" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-56 bg-slate-900/70 rounded-3xl border border-slate-800/80" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-slate-900/70 rounded-3xl border border-slate-800/80" />
          <div className="h-80 bg-slate-900/70 rounded-3xl border border-slate-800/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative text-slate-100">
      {/* Ambient Mesh Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#060913]">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-emerald-500/10 blur-[130px]" />
        <div className="absolute top-1/3 -right-40 w-[460px] h-[460px] rounded-full bg-indigo-500/10 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] rounded-full bg-sky-500/10 blur-[140px]" />
      </div>

      <div className="max-w-6xl mx-auto space-y-7 pb-10">
        {/* ── Hero Header ── */}
        <header className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-indigo-950/40 backdrop-blur-xl p-6 shadow-2xl">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold uppercase tracking-widest text-emerald-400 mb-2">
                <Zap size={12} className="fill-emerald-400" />
                <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {greeting},{' '}
                <span className="bg-gradient-to-r from-emerald-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                  {user?.name?.split(' ')[0]}
                </span>{' '}
                👋
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Daily readiness score: <span className="text-white font-semibold tabular-nums">{overallScore}%</span> ·{' '}
                <span className={completedGoalsCount === 4 ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                  {completedGoalsCount === 4 ? 'Peak Performance Unlocked!' : `${4 - completedGoalsCount} goal(s) left`}
                </span>
              </p>
            </div>

            {/* Aligned Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleSimulation}
                className={`h-10 inline-flex items-center gap-2 px-3.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                  simulating
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-lg shadow-amber-500/10'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700/80 hover:border-sky-500/50 hover:text-sky-300'
                }`}
              >
                {simulating ? <RotateCcw size={14} className="text-amber-400" /> : <Radio size={14} className="text-sky-400" />}
                <span>{simulating ? 'Stop Demo' : 'Live Demo'}</span>
              </button>

              {simulating && completedGoalsCount < 4 && (
                <button
                  type="button"
                  onClick={achieveAllTargetsNow}
                  className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-all whitespace-nowrap"
                >
                  <Sparkles size={14} />
                  <span>Hit 100%</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowTargetModal(true)}
                className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-slate-900/80 text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white transition-all whitespace-nowrap"
              >
                <SlidersHorizontal size={14} />
                <span>Edit Targets</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAiDrawer(true)}
                className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-500/25 transition-all whitespace-nowrap"
              >
                <Bot size={14} />
                <span>AI Coach</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLogModal(true)}
                className="h-10 inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-lg shadow-emerald-500/20 transition-all whitespace-nowrap"
              >
                <Plus size={15} />
                <span>Quick Log</span>
              </button>
            </div>
          </div>
        </header>

        {/* ── Live Demo Banner ── */}
        {simulating && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-sky-500/15 via-emerald-500/10 to-amber-500/15 border border-sky-500/30 backdrop-blur-md text-xs">
            <div className="flex items-center gap-2.5 text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span><strong className="text-white">Live Sensor Feed Active:</strong> Rings & charts update automatically. Saved DB records stay untouched.</span>
            </div>
            {completedGoalsCount === 4 && (
              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold shrink-0">
                🎉 100% Complete
              </span>
            )}
          </div>
        )}

        {/* ── Daily Goal Rings + Aligned Steppers ── */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Target size={14} className="text-emerald-400" />
              Daily Targets
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Trophy size={14} className={completedGoalsCount === 4 ? 'text-amber-400' : 'text-slate-500'} />
              <span><strong className="text-white tabular-nums">{completedGoalsCount}/4</strong> completed</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {GOALS_META.map(meta => {
              const step = INCREMENT[meta.key];
              const isUpdating = bumping === meta.key;

              return (
                <div
                  key={meta.key}
                  className={`flex flex-col h-full rounded-3xl p-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${meta.glow}`}
                >
                  <div className="flex-1 flex flex-col">
                    <GoalRing
                      label={meta.label}
                      value={goals?.[meta.key] || 0}
                      target={goals?.[meta.targetKey] || 1}
                      unit={meta.unit}
                      icon={meta.icon}
                      color={meta.color}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between bg-slate-900/75 backdrop-blur-md border border-slate-800/90 rounded-2xl p-1">
                    <button
                      type="button"
                      onClick={() => bumpGoal(meta.key, -step)}
                      disabled={isUpdating || (goals?.[meta.key] || 0) <= 0}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 active:scale-95 transition-all disabled:opacity-30 tabular-nums"
                    >
                      <Minus size={12} />
                      <span>{step}</span>
                    </button>

                    <div className="w-px h-4 bg-slate-800" />

                    <button
                      type="button"
                      onClick={() => bumpGoal(meta.key, step)}
                      disabled={isUpdating}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 active:scale-95 transition-all tabular-nums"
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

        {/* ── Interactive Charts Row ── */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Weekly Trend Chart (2/3 width) */}
          <div className="lg:col-span-2 rounded-3xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-sky-400" />
                  Weekly Performance
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  Viewing <strong className="text-white">{selectedDayData?.day}</strong>:{' '}
                  {selectedDayData?.calories.toLocaleString()} kcal · {selectedDayData?.minutes} min · {selectedDayData?.steps.toLocaleString()} steps
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex bg-slate-950/80 border border-slate-800 rounded-xl p-1">
                  {[
                    { id: 'calories', label: 'Cal' },
                    { id: 'minutes', label: 'Min' },
                    { id: 'steps', label: 'Steps' },
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMetric(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        chartMetric === m.id
                          ? 'bg-slate-800 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex bg-slate-950/80 border border-slate-800 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setChartType('area')}
                    title="Area Chart"
                    className={`p-1.5 rounded-lg transition-all ${chartType === 'area' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'}`}
                  >
                    <LineChartIcon size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('bar')}
                    title="Bar Chart"
                    className={`p-1.5 rounded-lg transition-all ${chartType === 'bar' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'}`}
                  >
                    <BarChart3 size={14} />
                  </button>
                </div>
              </div>
            </div>

            <div className="h-64 w-full mt-auto">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'area' ? (
                  <AreaChart
                    data={weeklyChartData}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    onClick={(state) => state?.activeLabel && setSelectedDay(state.activeLabel)}
                  >
                    <defs>
                      <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={metricColor} stopOpacity={0.45} />
                        <stop offset="95%" stopColor={metricColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      stroke={metricColor}
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#activeGrad)"
                      animationDuration={500}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={weeklyChartData}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    onClick={(state) => state?.activeLabel && setSelectedDay(state.activeLabel)}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
                    <Bar
                      dataKey={chartMetric}
                      fill={metricColor}
                      radius={[8, 8, 0, 0]}
                      animationDuration={500}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar Chart (1/3 width) */}
          <div className="rounded-3xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl flex flex-col">
            <div className="mb-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-400" />
                Daily Balance Score
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Live balance across all 4 targets</p>
            </div>

            <div className="h-56 w-full flex-1 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }} />
                  <Radar
                    name="Completion"
                    dataKey="pct"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fill="#6366F1"
                    fillOpacity={0.35}
                    animationDuration={400}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-2 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">Overall Completion</span>
              <span className="text-base font-extrabold tabular-nums bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
                {overallScore}%
              </span>
            </div>
          </div>
        </section>

        {/* ── Bottom Split: Today's Workout + Recent Activity Feed ── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Today's Workout */}
          <div className="flex flex-col space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Today's Workout</h2>
              <Link to="/schedule" className="text-xs font-medium text-sky-400 hover:text-sky-300 flex items-center gap-1">
                <span>Full Schedule</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            {todayEntry ? (
              <div className="flex-1 relative overflow-hidden rounded-3xl border border-slate-700/70 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-emerald-950/30 backdrop-blur-xl p-6 shadow-xl flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  {todayEntry.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 size={12} /> Completed Today
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      <CalendarDays size={12} /> Scheduled Session
                    </span>
                  )}
                  <h3 className="font-bold text-white text-xl tracking-tight">{todayEntry.plan_name}</h3>
                  {todayEntry.plan_description && (
                    <p className="text-slate-400 text-sm">{todayEntry.plan_description}</p>
                  )}
                </div>

                {todayEntry.status !== 'completed' ? (
                  <button
                    onClick={() => markWorkoutDone(todayEntry.id)}
                    disabled={marking === todayEntry.id}
                    className="self-start inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-lg shadow-emerald-500/20 transition-all"
                  >
                    <Play size={16} className="fill-slate-950" />
                    <span>{marking === todayEntry.id ? 'Logging…' : 'Complete Workout'}</span>
                  </button>
                ) : (
                  <div className="self-start flex items-center gap-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-4 py-2.5 rounded-xl text-sm font-semibold">
                    <Flame size={16} />
                    <span>Session Logged!</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 backdrop-blur-md text-center py-10 px-4 flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center text-2xl mb-3">🏖️</div>
                <h3 className="text-sm font-semibold text-slate-200">Rest Day / No Workout Scheduled</h3>
                <p className="text-slate-400 text-xs mt-1 max-w-xs">Assign one of your workout plans to today.</p>
                <Link
                  to="/schedule"
                  className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25"
                >
                  <CalendarDays size={14} />
                  <span>Schedule a Workout</span>
                </Link>
              </div>
            )}
          </div>

          {/* Recent Activity Feed */}
          <div className="flex flex-col space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Recent Activity</h2>
              <button
                type="button"
                onClick={() => setShowLogModal(true)}
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                <Plus size={13} />
                <span>Add Entry</span>
              </button>
            </div>

            <div className="flex-1 rounded-3xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl p-5 shadow-xl space-y-3">
              {recentLogs.map(log => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/70 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                      <Activity size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{log.type}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Clock size={11} className="shrink-0" /> {log.duration} min · {log.time}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-amber-400 tabular-nums">{log.calories} kcal</p>
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        log.intensity === 'High'
                          ? 'bg-rose-500/15 text-rose-300'
                          : log.intensity === 'Medium'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {log.intensity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ── Quick-Log Activity Modal (Portaled to body) ── */}
      {showLogModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity size={18} className="text-emerald-400" />
                Quick Log Workout
              </h3>
              <button type="button" onClick={() => setShowLogModal(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

            <form onSubmit={handleQuickLog} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Workout Type</label>
                <select
                  value={logForm.type}
                  onChange={e => setLogForm(p => ({ ...p, type: e.target.value }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 outline-none"
                >
                  <option>Running</option>
                  <option>Strength Training</option>
                  <option>Cycling</option>
                  <option>HIIT</option>
                  <option>Yoga</option>
                  <option>Walking</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Duration (min)</label>
                  <input
                    type="number"
                    min="1"
                    value={logForm.duration}
                    onChange={e => setLogForm(p => ({ ...p, duration: e.target.value }))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Calories (kcal)</label>
                  <input
                    type="number"
                    min="1"
                    value={logForm.calories}
                    onChange={e => setLogForm(p => ({ ...p, calories: e.target.value }))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Intensity</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Low', 'Medium', 'High'].map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogForm(p => ({ ...p, intensity: lvl }))}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                        logForm.intensity === lvl
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 transition-all"
              >
                Save Activity
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Edit Targets Modal (Portaled to body) ── */}
      {showTargetModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-sky-400" />
                Customize Daily Targets
              </h3>
              <button type="button" onClick={() => setShowTargetModal(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-4">
              {GOALS_META.map(m => (
                <div key={m.targetKey}>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    {m.icon} {m.label} Target ({m.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={targetDraft[m.targetKey]}
                    onChange={e => setTargetDraft(p => ({ ...p, [m.targetKey]: e.target.value }))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
                  />
                </div>
              ))}
              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-sky-500 to-indigo-500 text-white hover:from-sky-400 hover:to-indigo-400 transition-all"
              >
                Update Targets
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Pinned Gemini AI Coach Drawer (Exact Viewport Height) ── */}
{showAiDrawer && createPortal(
  <div
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      display: 'flex',
      justifyContent: 'flex-end',
      overflow: 'hidden',
    }}
  >
    {/* Blurred Backdrop */}
    <div
      onClick={() => setShowAiDrawer(false)}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(8px)',
      }}
    />

    {/* Drawer Panel — strictly locked to top:0, bottom:0, height:100vh */}
    <aside
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        height: '100vh',
        maxHeight: '100vh',
        width: '100%',
        maxWidth: '420px',
        zIndex: 10,
      }}
      className="flex flex-col bg-[#080d1a]/95 backdrop-blur-2xl border-l border-indigo-500/25 shadow-[-20px_0_60px_-15px_rgba(99,102,241,0.28)] overflow-hidden"
    >
      {/* ── Pinned Header ── */}
      <div className="shrink-0 px-4 pt-3.5 pb-3 border-b border-slate-800/80 bg-slate-950/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-emerald-400 p-[1.5px]">
                <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center">
                  <Bot size={18} className="text-indigo-300" />
                </div>
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950" />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-extrabold tracking-tight text-white flex items-center gap-1.5 truncate">
                Fitness Stage AI
                <Sparkles size={12} className="text-indigo-400 shrink-0" />
              </h3>
              <p className="text-[11px] font-medium text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Gemini Coach · Ready
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAiDrawer(false)}
            aria-label="Close AI Coach"
            className="shrink-0 w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 flex items-center justify-center transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Live Context Stats Strip */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2 py-1 text-center">
            <p className="text-[10px] text-slate-400 leading-tight">Readiness</p>
            <p className="text-xs font-bold text-indigo-300 tabular-nums">{overallScore}%</p>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2 py-1 text-center">
            <p className="text-[10px] text-slate-400 leading-tight">Burned</p>
            <p className="text-xs font-bold text-amber-300 tabular-nums">{(goals?.calories || 0).toLocaleString()} kcal</p>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2 py-1 text-center">
            <p className="text-[10px] text-slate-400 leading-tight">Hydration</p>
            <p className="text-xs font-bold text-sky-300 tabular-nums">{goals?.water_glasses || 0}/{goals?.water_target || 8} gl</p>
          </div>
        </div>
      </div>

      {/* ── Scrollable Messages Area (fills middle space only) ── */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {aiMessages.map((msg, i) => (
          <div
            key={i}
            className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'ai' && (
              <div className="w-7 h-7 shrink-0 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Bot size={14} className="text-indigo-300" />
              </div>
            )}

            <div
              className={`max-w-[82%] px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-md ${
                msg.role === 'user'
                  ? 'rounded-2xl rounded-br-sm bg-gradient-to-br from-indigo-500 to-purple-600 text-white'
                  : 'rounded-2xl rounded-bl-sm bg-slate-900/90 border border-slate-800/90 text-slate-200'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {aiLoading && (
          <div className="flex items-end gap-2">
            <div className="w-7 h-7 shrink-0 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Bot size={14} className="text-indigo-300" />
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-slate-900/90 border border-slate-800 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={aiEndRef} />
      </div>

      {/* ── Flush Bottom Footer (no extra space under input) ── */}
      <div className="shrink-0 border-t border-slate-800/80 bg-slate-950/95 px-3 pt-2 pb-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
          {QUICK_AI_PROMPTS.map(q => (
            <button
              key={q}
              type="button"
              onClick={() => sendAiPrompt(q)}
              disabled={aiLoading}
              className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-slate-300 hover:border-indigo-400/60 hover:text-indigo-200 hover:bg-indigo-500/10 active:scale-95 transition-all disabled:opacity-40 whitespace-nowrap"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            sendAiPrompt();
          }}
          className="flex items-center gap-2 h-10 rounded-xl bg-slate-900 border border-slate-700/80 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 px-1.5 transition-all"
        >
          <input
            type="text"
            value={aiInput}
            onChange={e => setAiInput(e.target.value)}
            placeholder="Ask for a warmup, meal tip, or plan…"
            className="flex-1 min-w-0 h-full bg-transparent px-2 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiInput.trim()}
            aria-label="Send message"
            className="shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 text-white flex items-center justify-center hover:opacity-90 active:scale-95 disabled:opacity-35 transition-all"
          >
            <Send size={13} />
          </button>
        </form>
      </div>
    </aside>
  </div>,
  document.body
)}

      {/* ── Undo Toast Notification (Portaled to body) ── */}
      {toast && createPortal(
        <div className="fixed bottom-6 right-6 z-[10000] flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900/95 border border-slate-700 text-xs text-white shadow-2xl backdrop-blur-md">
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => { toast.undoAction(); setToast(null); }}
              className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:text-emerald-300"
            >
              <Undo2 size={13} /> Undo
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}