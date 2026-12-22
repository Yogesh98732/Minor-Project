import { useState, useEffect, useCallback } from 'react';
import { useApi } from '../hooks/useApi.js';
import {
  Plus, Trash2, ChevronDown, ChevronUp, Copy, X, Check, Loader2, Dumbbell, Clock, Layers, Sparkles
} from 'lucide-react';

const emptyExercise = { name: '', sets: 3, reps: '10', rest_sec: 60, duration_sec: 0 };

function estimatePlanMinutes(exercises = []) {
  if (!exercises.length) return 0;
  const totalSec = exercises.reduce((acc, ex) => {
    const sets = Number(ex.sets) || 1;
    const rest = Number(ex.rest_sec) || 45;
    const work = Number(ex.duration_sec) || 40;
    return acc + sets * (work + rest);
  }, 0);
  return Math.max(5, Math.round(totalSec / 60));
}

export default function Plans() {
  const api = useApi();
  const [plans, setPlans]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [expanded, setExpanded]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [cloning, setCloning]     = useState(null);
  const [deleting, setDeleting]   = useState(null);
  const [error, setError]         = useState('');
  const [form, setForm]           = useState({
    name: '',
    description: '',
    exercises: [{ ...emptyExercise }],
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get('/plans');
      setPlans(data || []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function addExercise() {
    setForm(f => ({ ...f, exercises: [...f.exercises, { ...emptyExercise }] }));
  }

  function removeExercise(i) {
    setForm(f => ({ ...f, exercises: f.exercises.filter((_, idx) => idx !== i) }));
  }

  function updateExercise(i, key, val) {
    setForm(f => {
      const exs = [...f.exercises];
      exs[i] = { ...exs[i], [key]: val };
      return { ...f, exercises: exs };
    });
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setError('Plan name is required');
      return;
    }
    if (form.exercises.some(e => !e.name.trim())) {
      setError('All exercises need a name');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/plans', form);
      setShowModal(false);
      setForm({ name: '', description: '', exercises: [{ ...emptyExercise }] });
      load();
    } catch (e) {
      setError(e.message);
    }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this plan?')) return;
    setDeleting(id);
    try {
      await api.del(`/plans/${id}`);
      load();
    } catch {}
    setDeleting(null);
  }

  async function handleClone(id) {
    setCloning(id);
    try {
      await api.post(`/plans/${id}/clone`, {});
      load();
    } catch {}
    setCloning(null);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-14 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-slate-900/70 rounded-2xl border border-slate-800/80" />
          ))}
        </div>
      </div>
    );
  }

  const templates = plans.filter(p => p.is_template);
  const mine      = plans.filter(p => !p.is_template);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400 mb-1">
            Training Library
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Workout Plans
          </h1>
        </div>
        <button
          onClick={() => { setShowModal(true); setError(''); }}
          className="btn-primary self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>New Plan</span>
        </button>
      </div>

      {/* ── My Plans Section ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            My Routines {mine.length > 0 && `(${mine.length})`}
          </h2>
        </div>

        {mine.length === 0 ? (
          <div className="card border-dashed border-slate-800 bg-slate-900/40 text-center py-10 px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-emerald-400 mx-auto mb-3">
              <Dumbbell size={22} />
            </div>
            <h3 className="text-sm font-semibold text-slate-200">No custom plans yet</h3>
            <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
              Build a custom routine from scratch or clone one of the starter templates below.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {mine.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                expanded={expanded === plan.id}
                onToggle={() => setExpanded(expanded === plan.id ? null : plan.id)}
                onDelete={() => handleDelete(plan.id)}
                onClone={() => handleClone(plan.id)}
                deleting={deleting === plan.id}
                cloning={cloning === plan.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Starter Templates Section ── */}
      {templates.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-sky-400" />
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Starter Templates
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {templates.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                expanded={expanded === plan.id}
                onToggle={() => setExpanded(expanded === plan.id ? null : plan.id)}
                onClone={() => handleClone(plan.id)}
                cloning={cloning === plan.id}
                isTemplate
              />
            ))}
          </div>
        </section>
      )}

      {/* ── New Plan Builder Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-start justify-center p-4 overflow-y-auto animate-page-enter">
          <div className="card w-full max-w-xl p-6 my-6 border-slate-700/90 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-white text-lg">Create Workout Plan</h3>
                <p className="text-xs text-slate-400">Design a reusable routine for your weekly schedule</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Plan Name</label>
                  <input
                    className="input"
                    placeholder="e.g., Push Day, 5K Prep…"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Description (optional)</label>
                  <input
                    className="input"
                    placeholder="Chest, shoulders & triceps"
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label mb-0">Exercises ({form.exercises.length})</label>
                  <span className="text-[11px] text-slate-500">
                    ~{estimatePlanMinutes(form.exercises)} min est.
                  </span>
                </div>

                <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
                  {form.exercises.map((ex, i) => (
                    <div
                      key={i}
                      className="bg-slate-950/60 border border-slate-800/90 rounded-2xl p-3.5 space-y-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <input
                          className="input flex-1 text-sm py-2"
                          placeholder={`Exercise ${i + 1} (e.g., Bench Press)`}
                          value={ex.name}
                          onChange={e => updateExercise(i, 'name', e.target.value)}
                        />
                        {form.exercises.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeExercise(i)}
                            aria-label="Remove exercise"
                            className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-[11px] font-medium text-slate-400 block mb-1">Sets</label>
                          <input
                            className="input text-sm py-1.5"
                            type="number"
                            min="1"
                            value={ex.sets}
                            onChange={e => updateExercise(i, 'sets', +e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-medium text-slate-400 block mb-1">Reps / Time</label>
                          <input
                            className="input text-sm py-1.5"
                            placeholder="10 or 30s"
                            value={ex.reps}
                            onChange={e => updateExercise(i, 'reps', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-medium text-slate-400 block mb-1">Rest (sec)</label>
                          <input
                            className="input text-sm py-1.5"
                            type="number"
                            min="0"
                            value={ex.rest_sec}
                            onChange={e => updateExercise(i, 'rest_sec', +e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addExercise}
                  className="mt-3 w-full py-2.5 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/50 text-slate-400 hover:text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus size={14} /> Add Another Exercise
                </button>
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
                <span>Save Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlanCard({ plan, expanded, onToggle, onDelete, onClone, deleting, cloning, isTemplate }) {
  const estMinutes = estimatePlanMinutes(plan.exercises);

  return (
    <div className="card-hover p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              isTemplate
                ? 'bg-sky-500/10 border-sky-500/25 text-sky-400'
                : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
            }`}
          >
            <Dumbbell size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-white text-base truncate">{plan.name}</h3>
              {isTemplate && <span className="badge-sky">Template</span>}
            </div>

            {plan.description && (
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{plan.description}</p>
            )}

            <div className="flex items-center gap-3 mt-2.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Layers size={12} className="text-slate-500" />
                {plan.exercises?.length || 0} exercises
              </span>
              {estMinutes > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} className="text-slate-500" />
                  ~{estMinutes} min
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onClone}
            disabled={cloning}
            title={isTemplate ? 'Clone to My Routines' : 'Duplicate Plan'}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-sky-500/15 border border-slate-700/60 hover:border-sky-500/30 text-slate-400 hover:text-sky-400 transition-colors"
          >
            {cloning ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
          </button>

          {!isTemplate && onDelete && (
            <button
              onClick={onDelete}
              disabled={deleting}
              title="Delete Plan"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-red-500/15 border border-slate-700/60 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-colors"
            >
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            </button>
          )}

          <button
            onClick={onToggle}
            aria-label={expanded ? 'Collapse exercises' : 'Expand exercises'}
            className={`p-2 rounded-xl border transition-colors ${
              expanded
                ? 'bg-slate-700 border-slate-600 text-white'
                : 'bg-slate-800/80 border-slate-700/60 text-slate-400 hover:text-white'
            }`}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* Expanded Exercise List */}
      {expanded && plan.exercises?.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-800/90 space-y-2">
          {plan.exercises.map((ex, i) => (
            <div
              key={ex.id || i}
              className="flex items-center justify-between gap-3 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-5 h-5 rounded-md bg-slate-800 text-slate-400 font-bold flex items-center justify-center shrink-0 text-[11px]">
                  {i + 1}
                </span>
                <span className="text-slate-100 font-semibold truncate">{ex.name}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-emerald-400 font-semibold">
                  {ex.sets} × {ex.reps}
                </span>
                <span className="text-slate-500">{ex.rest_sec}s</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}