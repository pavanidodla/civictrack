import { useState } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader.jsx';
import Modal from '../../components/common/Modal.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import { Loader, ErrorState, EmptyState } from '../../components/common/States.jsx';
import useFetch from '../../hooks/useFetch.js';
import { userApi, departmentApi } from '../../api/services.js';
import { getErrorMessage, getFieldErrors } from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate } from '../../utils/format.js';

const EMPTY = { name: '', email: '', password: '', role: 'officer', department: '' };

export default function Users() {
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(() => userApi.list({ role, search }), [role, search]);
  const depts = useFetch(() => departmentApi.list(), []);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const open = (u = {}) => {
    setEditing(u);
    setForm(u._id ? { name: u.name, email: u.email, password: '', role: u.role, department: u.department?._id || '' } : EMPTY);
    setErrors({});
  };
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }); };

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter a name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email';
    if (!editing._id && form.password.length < 6) er.password = 'Use at least 6 characters';
    if (editing._id && form.password && form.password.length < 6) er.password = 'Use at least 6 characters';
    if (form.role === 'officer' && !form.department) er.department = 'Select a department';
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      editing._id ? await userApi.update(editing._id, form) : await userApi.create(form);
      toast.success(editing._id ? 'User updated' : 'User created');
      setEditing(null);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await userApi.remove(toDelete._id); toast.success('User deleted'); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); setToDelete(null); }
  };

  const users = data?.data || [];
  return (
    <>
      <PageHeader title="Users" subtitle="Create officers and administrators. Citizens register themselves." actions={<button className="btn-primary" onClick={() => open()}>Add user</button>} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[2fr_1fr]">
        <input className="input" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option><option value="citizen">Citizens</option><option value="officer">Officers</option><option value="admin">Administrators</option>
        </select>
      </div>

      {loading ? <Loader /> : error ? <ErrorState message={error} onRetry={reload} /> : users.length === 0 ? <EmptyState title="No users found" message="Try a different search or role filter." /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500"><tr>{['Name', 'Email', 'Role', 'Department', 'Joined', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3 text-slate-600">{u.department?.departmentName || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button className="mr-3 font-semibold text-brand-700" onClick={() => open(u)}>Edit</button>
                    {u._id !== me._id && <button className="font-semibold text-red-600" onClick={() => setToDelete(u)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!editing} title={editing?._id ? 'Edit user' : 'Add user'} onClose={() => setEditing(null)}>
        <form onSubmit={save} className="space-y-4" noValidate>
          {[['name', 'Full name', 'text'], ['email', 'Email', 'email'], ['password', editing?._id ? 'New password (leave blank to keep)' : 'Password', 'password']].map(([k, label, type]) => (
            <div key={k}>
              <label className="label" htmlFor={`u-${k}`}>{label}</label>
              <input id={`u-${k}`} type={type} className={`input ${errors[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} autoComplete="off" />
              {errors[k] && <p className="field-error">{errors[k]}</p>}
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="u-role">Role</label>
              <select id="u-role" className="input" value={form.role} onChange={set('role')}>
                <option value="officer">Officer</option><option value="admin">Administrator</option><option value="citizen">Citizen</option>
              </select>
            </div>
            {form.role === 'officer' && (
              <div>
                <label className="label" htmlFor="u-dept">Department</label>
                <select id="u-dept" className={`input ${errors.department ? 'input-error' : ''}`} value={form.department} onChange={set('department')}>
                  <option value="">Select</option>
                  {(depts.data?.data || []).map((d) => <option key={d._id} value={d._id}>{d.departmentName}</option>)}
                </select>
                {errors.department && <p className="field-error">{errors.department}</p>}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save user'}</button></div>
        </form>
      </Modal>
      <ConfirmModal open={!!toDelete} title="Delete user?" message={`${toDelete?.name} will lose access immediately. Users who reported complaints cannot be deleted.`} confirmText="Delete user" loading={busy} onConfirm={remove} onCancel={() => setToDelete(null)} />
    </>
  );
}
