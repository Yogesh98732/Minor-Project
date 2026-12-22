import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AiCoach from './AiCoach.jsx';
import {
  LayoutDashboard, Activity, Dumbbell, CalendarDays, LogOut, Zap
} from 'lucide-react';

const NAV = [
  { to: '/',           label: 'Dashboard', icon: LayoutDashboard },
  { to: '/activities', label: 'Activity',  icon: Activity        },
  { to: '/plans',      label: 'Plans',     icon: Dumbbell        },
  { to: '/schedule',   label: 'Schedule',  icon: CalendarDays    },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/auth');
  }

  return (
    <div className="flex min-h-screen bg-transparent">
      {/* ── Desktop Glass Sidebar ── */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900/75 backdrop-blur-xl border-r border-slate-800/80 p-5 fixed h-full z-20">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8 px-1">
          <div className="w-9 h-9 bg-gradient-to-tr from-emerald-500 to-sky-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Zap size={18} className="text-slate-950 fill-slate-950" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-white block leading-none">
              Fitness_Stage
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-emerald-400">
              Pro Tracker
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5">
          <p className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Menu
          </p>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `nav-link group justify-between ${isActive ? 'active' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon
                      size={18}
                      className={`transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    {label}
                  </span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Profile Card & Logout */}
        <div className="mt-auto pt-4 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-sm shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-100 truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="nav-link w-full text-slate-400 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 border border-transparent"
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Wrapper ── */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        {/* Mobile Sticky Glass Header */}
        <header className="md:hidden sticky top-0 z-20 bg-slate-950/80 backdrop-blur-lg border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-tr from-emerald-500 to-sky-500 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Zap size={15} className="text-slate-950 fill-slate-950" />
            </div>
            <span className="font-bold text-base tracking-tight text-white">Fitness_Stage</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-300 bg-slate-800/80 border border-slate-700/60 px-2.5 py-1 rounded-full">
              Hey, {user?.name?.split(' ')[0]} 👋
            </span>
            <button
              onClick={handleLogout}
              aria-label="Log Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 md:p-8 pb-28 md:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Floating AI Coach */}
        <AiCoach />

        {/* ── Mobile Floating Bottom Dock ── */}
        <nav className="md:hidden fixed bottom-3 left-3 right-3 bg-slate-900/90 backdrop-blur-xl border border-slate-800/90 rounded-2xl shadow-2xl shadow-black/50 z-20 px-2 py-1.5">
          <div className="flex items-center justify-around">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex-1 flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-all duration-200 ${
                    isActive
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={19} className={isActive ? 'scale-105' : ''} />
                    <span className="mt-1">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}