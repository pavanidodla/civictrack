import { useState } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader.jsx';
import Modal from '../../components/common/Modal.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import { Loader, ErrorState, EmptyState } from '../../components/common/States.jsx';
import useFetch from '../../hooks/useFetch.js';
import { departmentApi } from '../../api/services.js';
import { getErrorMessage, getFieldErrors } from '../../api/axios.js';

export default function Departments() {
  const { data, loading, error, reload } = useFetch(() => departmentApi.list(), []);
  const [editing, setEditing] = useState(null); // null | {} (new) | department
  const [form, setForm] = useState({ departmentName: '', description: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const open = (dept = {}) => { setEditing(dept); setForm({ departmentName: dept.departmentName || '', description: dept.description || '' }); setErrors({}); };

  const save = async (e) => {
    e.preventDefault();
    if (!form.departmentName.trim()) return setErrors({ departmentName: 'Enter a department name' });
    setBusy(true);
    try {
      editing._id ? await departmentApi.update(editing._id, form) : await departmentApi.create(form);
      toast.success(editing._id ? 'Department updated' : 'Department created');
      setEditing(null);
      reload();
    } catch (err) {
      setErrors({ ...getFieldErrors(err), departmentName: getFieldErrors(err).departmentName || (err.response?.status === 409 ? 'This name is already used' : '') });
      toast.error(getErrorMessage(err));
    } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await departmentApi.remove(toDelete._id); toast.success('Department deleted'); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); setToDelete(null); }
  };

  const depts = data?.data || [];
  return (
    <>
      <PageHeader title="Departments" subtitle="Complaints are assigned to a department, then handled by its officers." actions={<button className="btn-primary" onClick={() => open()}>New department</button>} />
      {loading ? <Loader /> : error ? <ErrorState message={error} onRetry={reload} /> : depts.length === 0 ? (
        <EmptyState title="No departments yet" message="Create a department before assigning complaints." action={<button className="btn-primary" onClick={() => open()}>New department</button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {depts.map((d) => (
            <div key={d._id} className="card flex flex-col p-5">
              <h3 className="font-semibold text-slate-900">{d.departmentName}</h3>
              <p className="mt-1 flex-1 text-sm text-slate-500">{d.description || 'No description'}</p>
              <p className="mt-3 text-xs text-slate-500">{d.officers.length} officer{d.officers.length === 1 ? '' : 's'}{d.officers.length ? `: ${d.officers.map((o) => o.name).join(', ')}` : ''}</p>
              <div className="mt-4 flex gap-2">
                <button className="btn-secondary flex-1" onClick={() => open(d)}>Edit</button>
                <button className="btn-secondary text-red-600" onClick={() => setToDelete(d)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} title={editing?._id ? 'Edit department' : 'New department'} onClose={() => setEditing(null)}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="dn">Name</label>
            <input id="dn" className={`input ${errors.departmentName ? 'input-error' : ''}`} value={form.departmentName} onChange={(e) => setForm({ ...form, departmentName: e.target.value })} />
            {errors.departmentName && <p className="field-error">{errors.departmentName}</p>}
          </div>
          <div>
            <label className="label" htmlFor="dd">Description</label>
            <textarea id="dd" rows={3} maxLength={300} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save department'}</button></div>
        </form>
      </Modal>
      <ConfirmModal open={!!toDelete} title="Delete department?" message={`"${toDelete?.departmentName}" will be removed. This is blocked if it still has officers or complaints.`} confirmText="Delete department" loading={busy} onConfirm={remove} onCancel={() => setToDelete(null)} />
    </>
  );
}
