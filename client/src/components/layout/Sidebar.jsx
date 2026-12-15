import { NavLink } from 'react-router-dom';
import Icon from '../common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV = {
  citizen: [
    { to: '/', label: 'Dashboard', icon: 'home', end: true },
    { to: '/report', label: 'Report an issue', icon: 'plus' },
    { to: '/issues', label: 'My complaints', icon: 'list' },
    { to: '/map', label: 'Issue map', icon: 'pin' },
  ],
  officer: [
    { to: '/', label: 'Dashboard', icon: 'home', end: true },
    { to: '/issues', label: 'Assigned complaints', icon: 'list' },
    { to: '/map', label: 'Issue map', icon: 'pin' },
  ],
  admin: [
    { to: '/', label: 'Dashboard', icon: 'home', end: true },
    { to: '/issues', label: 'All complaints', icon: 'list' },
    { to: '/map', label: 'Issue map', icon: 'pin' },
    { to: '/departments', label: 'Departments', icon: 'building' },
    { to: '/users', label: 'Users', icon: 'users' },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-ink text-slate-300 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-3 px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white"><Icon name="pin" /></span>
          <span className="text-lg font-bold tracking-tight text-white">CivicTrack</span>
        </div>
        <nav className="mt-4 flex-1 space-y-1 px-3">
          {NAV[user.role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white' : 'hover:bg-white/10 hover:text-white'}`
              }
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="px-6 pb-5 text-xs text-slate-500">Report. Track. Resolve.</p>
      </aside>
    </>
  );
}
