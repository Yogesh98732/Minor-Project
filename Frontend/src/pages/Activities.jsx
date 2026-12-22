import { useState, useEffect, useCallback } from 'react';
import { useApi } from '../hooks/useApi.js';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid
} from 'recharts';
import {
  Plus, Trash2, Pencil, Loader2, X, Check, Clock, Flame, Calendar, Activity as ActivityIcon
} from 'lucide-react';

const TYPES = ['Running', 'Cycling', 'HIIT', 'Strength Training', 'Yoga', 'Walking'];
const INTENSITIES = ['Low', 'Medium', 'High'];

const TYPE_EMOJI = {
  Running: '🏃',
  Cycling: '🚴',
  HIIT: '🔥',
  'Strength Training': '🏋️',
  Yoga: '🧘',
  Walking: '🚶',
};

function estimateCalories(type, duration, intensity) {
  const MET = { Running: 9.8, Cycling: 7.5, HIIT: 8.0, 'Strength Training': 5.0, Yoga: 2.5, Walking: 3.5 };
  const MULT = { Low: 0.8, Medium: 1.0, High: 1.25 };
  return Math.round((MET[type] || 5) * 70 * (duration / 60) * (MULT[intensity] || 1));
}

const defaultForm = {
  type: 'Running',
  duration: 30,
  intensity: 'Medium',
  calories: estimateCalories('Running', 30, 'Medium'),
  notes: '',
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl">
      <p className="text-xs font-semibold text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm font-bold text-emerald-400">
        {payload[0].value} <span className="text-xs font-normal text-slate-300">min active</span>
      </p>
    </div>
  );
}

export default function Activities() {
  const api = useApi();
  const [weekly, setWeekly]         = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [form, setForm]             = useState(defaultForm);
  const [saving, setSaving]         = useState(false);
  const [filterType, setFilterType] = useState('All');
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [w, a] = await Promise.all([
        api.get('/activities/weekly'),
        api.get('/activities?limit=50'),
      ]);
      setWeekly(w || []);
      setActivities(a.activities || []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() {
    setEditItem(null);
    setForm(defaultForm);
    setError('');
    setShowModal(true);
  }

  function openEdit(item) {
    setEditItem(item);
    setForm({
      type: item.type,
      duration: item.duration,
      intensity: item.intensity,
      calories: item.calories,
      notes: item.notes || '',
    });
    setError('');
    setShowModal(true);
  }

  function handleFormChange(key, val) {
    setForm(prev => {
      const next = { ...prev, [key]: val };
      if ((key === 'type' || key === 'duration' || key === 'intensity') && !editItem) {
        next.calories = estimateCalories(next.type, +next.duration, next.intensity);
      }
      return next;
    });
  }

  async function handleSave() {
    if (!form.duration || +form.duration <= 0) {
      setError('Duration must be greater than 0');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        type: form.type,
        duration: +form.duration,
        intensity: form.intensity,
        calories: +form.calories || estimateCalories(form.type, +form.duration, form.intensity),
        notes: form.notes,
      };
      if (editItem) {
        await api.put(`/activities/${editItem.id}`, payload);
      } else {
        await api.post('/activities', payload);
      }
      setShowModal(false);
      load();
    } catch (e) {
      setError(e.message);
    }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this activity?')) return;
    await api.del(`/activities/${id}`);
    load();
  }

  const filtered = filterType === 'All'
    ? activities
    : activities.filter(a => a.type === filterType);

  const weeklyMinutes = weekly.reduce((sum, d) => sum + (Number(d.total_minutes) || 0), 0);
  const filteredCalories = filtered.reduce((sum, a) => sum + (Number(a.calories) || 0), 0);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-14 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
          ))}
        </div>
        <div className="h-56 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-1">
            Movement Log
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Activity Tracker
          </h1>
        </div>
        <button onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus size={16} />
          <span>Log Activity</span>
        </button>
      </div>

      {/* ── Summary KPI Strip ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card flex items-center gap-4 py-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">7-Day Active Time</p>
            <p className="text-xl font-extrabold text-white">
              {weeklyMinutes.toLocaleString()} <span className="text-xs font-normal text-slate-400">min</span>
            </p>
          </div>
        </div>

        <div className="card flex items-center gap-4 py-4">
          <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
            <ActivityIcon size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">
              {filterType === 'All' ? 'Total Sessions' : `${filterType} Sessions`}
            </p>
            <p className="text-xl font-extrabold text-white">
              {filtered.length} <span className="text-xs font-normal text-slate-400">logged</span>
            </p>
          </div>
        </div>

        <div className="card flex items-center gap-4 py-4">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Flame size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">Calories Burned</p>
            <p className="text-xl font-extrabold text-white">
              {filteredCalories.toLocaleString()} <span className="text-xs font-normal text-slate-400">kcal</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Weekly Chart ── */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-bold text-white text-base">Weekly Active Minutes</h2>
            <p className="text-xs text-slate-400 mt-0.5">Daily movement breakdown over the last 7 days</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Today
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 inline-block" /> Earlier
            </span>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={weekly} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#94A3B8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={32}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.06)', radius: 8 }} />
            <Bar dataKey="total_minutes" radius={[8, 8, 2, 2]}>
              {weekly.map((entry, i) => {
                const isToday = entry.day === new Date().toISOString().split('T')[0];
                return <Cell key={i} fill={isToday ? '#10B981' : '#334155'} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Filter Pills ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', ...TYPES].map(t => {
          const active = filterType === t;
          return (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
                active
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-sm'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {t !== 'All' ? `${TYPE_EMOJI[t]} ` : ''}{t}
            </button>
          );
        })}
      </div>

      {/* ── Activity History Feed ── */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card border-dashed border-slate-800 bg-slate-900/40 text-center py-12 px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-2xl mx-auto mb-3">
              🏃
            </div>
            <h3 className="text-sm font-semibold text-slate-200">No activities found</h3>
            <p className="text-slate-400 text-xs mt-1">
              Click <strong className="text-emerald-400">Log Activity</strong> to record your first workout!
            </p>
          </div>
        ) : (
          filtered.map(act => (
            <div key={act.id} className="card-hover flex items-center gap-4 p-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-slate-700/60 flex items-center justify-center text-2xl shrink-0">
                {TYPE_EMOJI[act.type] || '🏃'}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-bold text-white text-base">{act.type}</span>
                  <span className={`badge-${act.intensity === 'High' ? 'red' : act.intensity === 'Medium' ? 'yellow' : 'green'}`}>
                    {act.intensity} Intensity
                  </span>
                </div>

                <div className="text-xs text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <Clock size={12} className="text-emerald-400" /> {act.duration} min
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <Flame size={12} className="text-amber-400" /> {act.calories} kcal
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} className="text-slate-500" /> {new Date(act.logged_at).toLocaleDateString()}
                  </span>
                </div>

                {act.notes && (
                  <p className="text-xs text-slate-400 bg-slate-950/50 border border-slate-800/80 rounded-lg px-2.5 py-1.5 mt-2 line-clamp-2">
                    {act.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(act)}
                  aria-label="Edit activity"
                  className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 text-slate-400 hover:text-white transition-colors"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleDelete(act.id)}
                  aria-label="Delete activity"
                  className="p-2 rounded-xl bg-slate-800/80 hover:bg-red-500/15 border border-slate-700/60 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Log / Edit Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-page-enter">
          <div className="card w-full max-w-md p-6 border-slate-700/90 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-white text-lg">
                  {editItem ? 'Edit Activity' : 'Log New Activity'}
                </h3>
                <p className="text-xs text-slate-400">Record your session details below</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Visual Activity Type Grid */}
              <div>
                <label className="label">Activity Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {TYPES.map(t => {
                    const selected = form.type === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleFormChange('type', t)}
                        className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                          selected
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-sm'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <span className="text-lg">{TYPE_EMOJI[t]}</span>
                        <span className="truncate w-full text-center">{t.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Duration & Calories */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Duration (min)</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    value={form.duration}
                    onChange={e => handleFormChange('duration', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Calories (kcal)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={form.calories}
                    onChange={e => handleFormChange('calories', e.target.value)}
                  />
                </div>
              </div>

              {/* Segmented Intensity Selector */}
              <div>
                <label className="label">Intensity Level</label>
                <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
                  {INTENSITIES.map(level => {
                    const active = form.intensity === level;
                    const activeStyle =
                      level === 'High'
                        ? 'bg-red-500/20 text-red-300 border-red-500/40'
                        : level === 'Medium'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => handleFormChange('intensity', level)}
                        className={`py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          active
                            ? activeStyle
                            : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="label">Notes (optional)</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  placeholder="How did the session feel?"
                  value={form.notes}
                  onChange={e => handleFormChange('notes', e.target.value)}
                />
              </div>
            </div>

            {error && (
              <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl mt-3">
                {error}
              </p>
            )}

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                <span>{editItem ? 'Save Changes' : 'Log Activity'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}