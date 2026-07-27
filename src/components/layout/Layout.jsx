import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useSupabaseTable } from '../../hooks/useAppData.js';
import { useSettings } from '../../hooks/useSettings.js';
import { getGoals, setLastCheckInWeek } from '../../services/dataService.js';
import { getCheckInStatus } from '../../utils/goalUtils.js';
import { getISOWeekKey } from '../../utils/dateUtils.js';
import WeeklyCheckInModal from '../goals/WeeklyCheckInModal.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true, icon: HomeIcon },
  { to: '/performance', label: 'Performance', icon: BoltIcon },
  { to: '/planning', label: 'Planning', icon: CalendarIcon },
  { to: '/goals', label: 'Goals', icon: TargetIcon },
  { to: '/calories', label: 'Calories', icon: FlameIcon },
];

function HomeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M3 11.5 12 4l9 7.5M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function BoltIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M13 3 4 14h6l-1 7 9-11h-6l1-7Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CalendarIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  );
}
function TargetIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.5" fill="currentColor" />
    </svg>
  );
}
function FlameIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path
        d="M12 2s-6 6.5-6 11a6 6 0 0 0 12 0c0-1.5-.5-3-1.5-4 0 1.5-1 2.5-2 2.5.5-2 0-5-2.5-9.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function SettingsIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2 px-1">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent font-black text-white">A</div>
      <span className="text-lg font-extrabold tracking-tight">
        Athlete<span className="text-accent">Track</span>
      </span>
    </div>
  );
}

export default function Layout() {
  const { settings, loading: settingsLoading } = useSettings();
  const { data: goals } = useSupabaseTable('goals', getGoals);
  const [checkIn, setCheckIn] = useState(null);
  const [checkInResolved, setCheckInResolved] = useState(false);

  useEffect(() => {
    if (settingsLoading || checkInResolved) return;
    setCheckInResolved(true);
    const lastWeek = settings.lastCheckInWeek;
    if (lastWeek === null || lastWeek === undefined) {
      // First-ever launch for this account: bootstrap silently, don't nag before any history exists.
      setLastCheckInWeek(getISOWeekKey(new Date())).catch(() => {});
      return;
    }
    const status = getCheckInStatus(lastWeek, new Date());
    if (status.shouldShow) {
      setCheckIn({ weekKey: status.weekKey, isCatchUp: status.isCatchUp });
    }
  }, [settingsLoading, settings.lastCheckInWeek, checkInResolved]);

  return (
    <div className="min-h-screen bg-bg text-white">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-white/10 bg-surface p-5 md:flex">
        <Logo />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-3 font-semibold transition-colors ${
                  isActive ? 'bg-accent/15 text-accent' : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon width={20} height={20} />
              {label}
            </NavLink>
          ))}
        </nav>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-3 font-semibold transition-colors ${
              isActive ? 'bg-accent/15 text-accent' : 'text-white/60 hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <SettingsIcon width={20} height={20} />
          Settings
        </NavLink>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
        <NavLink to="/settings" aria-label="Settings" className="rounded-lg p-2 text-white/60 hover:bg-white/5 hover:text-white">
          <SettingsIcon width={22} height={22} />
        </NavLink>
      </header>

      <main className="pb-24 md:ml-64 md:pb-8">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/10 bg-surface/95 backdrop-blur md:hidden">
        {NAV_ITEMS.map(({ to, label, end, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-accent' : 'text-white/50'
              }`
            }
          >
            <Icon width={20} height={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      {checkIn && goals.length > 0 && (
        <WeeklyCheckInModal
          isOpen
          weekKey={checkIn.weekKey}
          isCatchUp={checkIn.isCatchUp}
          goals={goals}
          onDone={() => setCheckIn(null)}
        />
      )}
    </div>
  );
}
