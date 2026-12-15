import { useState } from 'react';
import toast from 'react-hot-toast';
import { departmentApi, issueApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/axios.js';
import useFetch from '../../hooks/useFetch.js';
import { PRIORITIES } from '../../utils/constants.js';

// Admin: assign a complaint to a department (and optionally an officer)
export default function AssignForm({ issue, onDone }) {
  const { data } = useFetch(() => departmentApi.list(), []);
  const departments = data?.data || [];
  const [departmentId, setDepartmentId] = useState(issue.assignedDepartment?._id || '');
  const [officerId, setOfficerId] = useState(issue.assignedOfficer?._id || '');
  const [priority, setPriority] = useState(issue.priority);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const officers = departments.find((d) => d._id === departmentId)?.officers || [];

  const submit = async (e) => {
    e.preventDefault();
    if (!departmentId) return toast.error('Select a department');
    setBusy(true);
    try {
      await issueApi.assign(issue._id, { departmentId, officerId, priority, comment });
      toast.success('Complaint assigned');
      setComment('');
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h3 className="font-semibold text-slate-900">{issue.status === 'Assigned' ? 'Reassign complaint' : 'Assign to a department'}</h3>
      <div>
        <label className="label" htmlFor="dept">Department</label>
        <select id="dept" className="input" value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setOfficerId(''); }}>
          <option value="">Select a department</option>
          {departments.map((d) => <option key={d._id} value={d._id}>{d.departmentName}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="officer">Officer</label>
          <select id="officer" className="input" value={officerId} onChange={(e) => setOfficerId(e.target.value)} disabled={!departmentId}>
            <option value="">Any officer</option>
            {officers.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="priority">Priority</label>
          <select id="priority" className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="acomment">Note <span className="font-normal text-slate-400">(optional)</span></label>
        <textarea id="acomment" rows={2} maxLength={300} className="input" value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Assigning...' : 'Assign complaint'}</button>
    </form>
  );
}
