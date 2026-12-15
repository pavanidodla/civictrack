import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../../components/layout/AuthLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../api/axios.js';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (form.password.length < 6) er.password = 'Use at least 6 characters';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email, password: form.password });
      toast.success('Account created');
      navigate('/');
    } catch (err) {
      setErrors({ ...getFieldErrors(err), form: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const field = (k, label, type = 'text', auto) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      <input id={k} type={type} autoComplete={auto} className={`input ${errors[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} />
      {errors[k] && <p className="field-error">{errors[k]}</p>}
    </div>
  );

  return (
    <AuthLayout title="Create your account" subtitle="Report local problems and follow them until they are fixed." footer={<>Already registered? <Link to="/login" className="font-semibold text-brand-700">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && !errors.email && !errors.name && !errors.password && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>}
        {field('name', 'Full name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password')}
        {field('confirm', 'Confirm password', 'password', 'new-password')}
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthLayout>
  );
}
