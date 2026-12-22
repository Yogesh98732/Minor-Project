import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import {
  ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock, Plus, Loader2, X, Check, Trash2, CalendarDays, Dumbbell
} from 'lucide-react';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Schedule() {
  const api = useApi();
  const [weekOffset, setWeekOffset] = useState(0);
  const [data, setData]             = useState(null);
  const [plans, setPlans]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [marking, setMarking]       = useState(null);
  const [showModal, setShowModal]   = useState(false);
  const [pickDate, setPickDate]     = useState(null);
  const [pickPlan, setPickPlan]     = useState('');
  const [saving, setSaving]         = useState(false);
  const [deleting, setDeleting]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        api.get(`/schedule?week=${weekOffset}`),
        api.get('/plans'),
      ]);
      setData(s);
      setPlans((p || []).filter(pl => !pl.is_template));
    } catch {}
    setLoading(false);
  }, [weekOffset]);

  useEffect(() => { load(); }, [load]);

  async function handleMark(entryId, status) {
    setMarking(entryId);
    try {
      await api.patch(`/schedule/${entryId}`, { status });
      load();
    } catch {}
    setMarking(null);
  }

  async function handleDelete(entryId) {
    setDeleting(entryId);
    try {
      await api.del(`/schedule/${entryId}`);
      load();
    } catch {}
    setDeleting(null);
  }

  function openSchedule(date) {
    setPickDate(date);
    setPickPlan(plans[0]?.id?.toString() || '');
    setShowModal(true);
  }

  async function handleAssign() {
    if (!pickPlan) return;
    setSaving(true);
    try {
      await api.post('/schedule', { plan_id: +pickPlan, date: pickDate });
      setShowModal(false);
      load();
    } catch {}
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-16 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
        <div className="h-20 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-36 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
          ))}
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const dates = data?.dates || [];
  const sched = data?.schedule || {};

  const entriesList = dates.map(d => sched[d]).filter(Boolean);
  const completedCount = entriesList.filter(e => e.status === 'completed').length;
  const totalScheduled = entriesList.length;

  const weekLabel = (() => {
    if (!dates.length) return '';
    const f = new Date(dates[0] + 'T00:00:00');
    const l = new Date(dates[6] + 'T00:00:00');
    return `${f.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${l.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  })();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Header & Week Switcher ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-1">
            {weekLabel}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Weekly Schedule
          </h1>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 p-1 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setWeekOffset(w => w - 1)}
            aria-label="Previous week"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setWeekOffset(0)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              weekOffset === 0
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setWeekOffset(w => w + 1)}
            aria-label="Next week"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ── Weekly Adherence Bar ── */}
      <div className="card py-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <CalendarDays size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">Weekly Consistency</p>
            <p className="text-sm font-bold text-white">
              {completedCount} of {totalScheduled} scheduled workouts completed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:w-56">
          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
              style={{ width: `${totalScheduled ? Math.round((completedCount / totalScheduled) * 100) : 0}%` }}
            />
          </div>
          <span className="text-xs font-bold text-emerald-400 w-9 text-right">
            {totalScheduled ? Math.round((completedCount / totalScheduled) * 100) : 0}%
          </span>
        </div>
      </div>

      {/* ── Responsive 7-Day Planner Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
        {DAY_LABELS.map((label, i) => {
          const date    = dates[i];
          const isToday = date === today;
          const entry   = sched[date];
          const isPast  = date && date < today;
          const dayNum  = date ? new Date(date + 'T00:00:00').getDate() : '';

          const cardTone = entry?.status === 'completed'
            ? 'bg-emerald-950/20 border-emerald-500/30'
            : entry?.status === 'missed'
            ? 'bg-red-950/15 border-red-500/25'
            : isToday
            ? 'bg-slate-900/90 border-emerald-500/50 shadow-lg shadow-emerald-950/20'
            : 'bg-slate-900/60 border-slate-800/80';

          return (
            <div
              key={i}
              className={`rounded-2xl border p-3.5 flex flex-col justify-between transition-all min-h-[110px] lg:min-h-[175px] ${cardTone}`}
            >
              {/* Day Header */}
              <div className="flex lg:flex-col items-center lg:items-start justify-between gap-1 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isToday ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {label}
                  </span>
                  {isToday && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Today
                    </span>
                  )}
                </div>
                <span className={`text-base lg:text-xl font-extrabold ${isToday ? 'text-white' : 'text-slate-300'}`}>
                  {dayNum}
                </span>
              </div>

              {/* Slot Body */}
              {entry ? (
                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <StatusBadge status={entry.status} />
                    <p className="text-xs font-bold text-white mt-2 leading-snug line-clamp-2">
                      {entry.plan_name}
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80">
                    {entry.status === 'upcoming' && (
                      <>
                        <button
                          onClick={() => handleMark(entry.id, 'completed')}
                          disabled={marking === entry.id}
                          title="Mark Completed"
                          className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 transition-colors"
                        >
                          {marking === entry.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                        </button>
                        {isPast && (
                          <button
                            onClick={() => handleMark(entry.id, 'missed')}
                            disabled={marking === entry.id}
                            title="Mark Missed"
                            className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 transition-colors"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </>
                    )}

                    <button
                      onClick={() => handleDelete(entry.id)}
                      disabled={deleting === entry.id}
                      title="Remove from schedule"
                      className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-red-500/15 text-slate-500 hover:text-red-400 transition-colors ml-auto"
                    >
                      {deleting === entry.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => date && openSchedule(date)}
                  className="flex-1 w-full rounded-xl border border-dashed border-slate-800 hover:border-emerald-500/40 bg-slate-950/30 hover:bg-emerald-500/5 text-slate-600 hover:text-emerald-400 flex items-center justify-center gap-1.5 py-3 transition-all group"
                >
                  <Plus size={15} className="transition-transform group-hover:scale-110" />
                  <span className="text-xs font-medium lg:hidden">Assign Workout</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Status Legend ── */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400 pt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_6px_#38bdf8]" /> Upcoming
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" /> Completed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-400 shadow-[0_0_6px_#f87171]" /> Missed
        </span>
      </div>

      {/* ── Assign Workout Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-page-enter">
          <div className="card w-full max-w-md p-6 border-slate-700/90 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-white text-lg">Assign Workout</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs font-medium text-emerald-400 mb-5">
              {pickDate && new Date(pickDate + 'T00:00:00').toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>

            {plans.length === 0 ? (
              <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center mb-5">
                <Dumbbell size={24} className="text-slate-500 mx-auto mb-2" />
                <p className="text-slate-300 text-sm font-semibold">No custom routines yet</p>
                <p className="text-slate-500 text-xs mt-1 mb-4">
                  Create a workout plan or clone a starter template first.
                </p>
                <Link to="/plans" className="btn-sky text-xs">
                  Go to Workout Plans
                </Link>
              </div>
            ) : (
              <div className="mb-6 space-y-2 max-h-60 overflow-y-auto pr-1">
                <label className="label">Choose a Routine</label>
                {plans.map(p => {
                  const selected = pickPlan === p.id.toString();
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPickPlan(p.id.toString())}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{p.name}</p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {p.exercises?.length || 0} exercises
                          {p.description ? ` · ${p.description}` : ''}
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {selected && <Check size={12} strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={saving || plans.length === 0}
                className="btn-primary flex-1"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                <span>Assign</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === 'completed') {
    return (
      <span className="badge-green text-[10px] px-2 py-0.5">
        <CheckCircle2 size={10} /> Done
      </span>
    );
  }
  if (status === 'missed') {
    return (
      <span className="badge-red text-[10px] px-2 py-0.5">
        <XCircle size={10} /> Missed
      </span>
    );
  }
  return (
    <span className="badge-sky text-[10px] px-2 py-0.5">
      <Clock size={10} /> Scheduled
    </span>
  );
}