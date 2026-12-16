import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../../components/layout/AuthLayout.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../api/axios.js';

const ROLES = [
  { key: 'citizen', label: 'Citizen', icon: 'users', subtitle: 'Report problems in your area and track their progress.' },
  { key: 'officer', label: 'Officer', icon: 'wrench', subtitle: 'Sign in to handle the complaints assigned to your department.' },
  { key: 'admin', label: 'Admin', icon: 'building', subtitle: 'Sign in to manage complaints, departments and users.' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [role, setRole] = useState(ROLES.some((r) => r.key === params.get('as')) ? params.get('as') : 'citizen');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const current = ROLES.find((r) => r.key === role);

  const choose = (key) => {
    setRole(key);
    setError('');
    setParams({ as: key }, { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Enter a valid email address');
    if (!form.password) return setError('Enter your password');
    setLoading(true);
    setError('');
    try {
      const u = await login({ ...form, role }); // the server also checks the role
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={`${current.label} login`}
      subtitle={current.subtitle}
      footer={role === 'citizen'
        ? <>New to CivicTrack? <Link to="/register" className="font-semibold text-brand-700">Create a citizen account</Link></>
        : <>{current.label} accounts are created by an administrator.</>}
    >
      <div className="mb-6 grid grid-cols-3 gap-2" role="group" aria-label="Choose login type">
        {ROLES.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={role === r.key}
            onClick={() => choose(r.key)}
            className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${role === r.key ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
          >
            <Icon name={r.icon} className="h-5 w-5" />
            {r.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in...' : `Log in as ${current.label}`}</button>
      </form>
    </AuthLayout>
  );
}