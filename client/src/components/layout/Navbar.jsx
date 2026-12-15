import Icon from '../common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABELS } from '../../utils/constants.js';

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button onClick={onMenu} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Icon name="menu" /></button>
      <div className="hidden lg:block" />
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-semibold leading-tight text-slate-900">{user.name}</p>
          <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]}{user.department?.departmentName ? ` - ${user.department.departmentName}` : ''}</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">{user.name[0]?.toUpperCase()}</span>
        <button onClick={logout} className="btn-secondary px-3" aria-label="Log out"><Icon name="logout" className="h-4 w-4" /><span className="hidden sm:inline">Log out</span></button>
      </div>
    </header>
  );
}
