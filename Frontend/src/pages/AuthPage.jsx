import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Zap, Loader2, Eye, EyeOff, Sparkles, AlertCircle } from 'lucide-react';

export default function AuthPage() {
  const [mode, setMode]               = useState('login'); // 'login' | 'register'
  const [name, setName]               = useState('');
  const [email, setEmail]             = useState('');
  const [password, setPassword]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]             = useState('');
  const [loading, setLoading]         = useState(false);

  const { login } = useAuth();
  const navigate  = useNavigate();

  async function safePost(url, body) {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      throw new Error('Cannot reach server. Make sure the backend is running (npm run dev:server).');
    }
    const text = await res.text();
    if (!text || text.trim() === '') {
      throw new Error(`Server returned empty response (HTTP ${res.status}). Check server logs.`);
    }
    let data;
    try { data = JSON.parse(text); } catch {
      throw new Error(`Server error: ${text.substring(0, 200)}`);
    }
    if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
    return data;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = mode === 'register' ? { name, email, password } : { email, password };
      const data = await safePost(`/api/auth/${mode}`, body);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError('');
    setLoading(true);
    try {
      const data = await safePost('/api/auth/demo');
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient Radial Glows */}
      <div className="absolute top-1/4 -left-20 w-72 h-72 bg-emerald-500/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-72 h-72 bg-sky-500/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10 animate-page-enter">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-tr from-emerald-500 to-sky-500 rounded-2xl mb-4 shadow-xl shadow-emerald-500/20">
            <Zap size={30} className="text-slate-950 fill-slate-950" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Fitness_Stage</h1>
          <p className="text-slate-400 text-sm mt-1.5">
            Track workouts, crush daily goals &amp; stay consistent
          </p>
        </div>

        {/* Frosted Glass Auth Card */}
        <div className="card p-6 sm:p-8 border-slate-800/90 shadow-2xl shadow-black/40">
          {/* Segmented Tab Switcher */}
          <div className="grid grid-cols-2 bg-slate-950/80 border border-slate-800/80 rounded-xl p-1 mb-6">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setMode(tab.id); setError(''); }}
                className={`py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  mode === tab.id
                    ? 'bg-slate-800 text-white shadow-sm border border-slate-700/60'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  placeholder="Alex Johnson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="label">Email Address</label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  className="input pr-10"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 text-red-400 text-xs bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 rounded-xl">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-sm mt-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {mode === 'login' ? 'Sign In to Dashboard' : 'Create Free Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-slate-900 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Quick Access
              </span>
            </div>
          </div>

          {/* Demo Login CTA */}
          <button
            type="button"
            onClick={handleDemo}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl border border-sky-500/30 bg-sky-500/10
                       text-sky-300 hover:bg-sky-500/20 hover:border-sky-500/50 font-semibold text-sm
                       transition-all duration-200 active:scale-[0.98]
                       flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} className="text-sky-400" />
            )}
            One-Click Demo Login
          </button>
          <p className="text-center text-[11px] text-slate-500 mt-2.5">
            Instant preview pre-loaded with 7 days of activity &amp; workout plans
          </p>
        </div>
      </div>
    </div>
  );
}