import { useState } from 'react';
import toast from 'react-hot-toast';
import { issueApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/axios.js';
import { TRANSITIONS } from '../../utils/constants.js';

// Lets the current role move the complaint to its next allowed status
export default function StatusUpdateForm({ issue, role, onDone }) {
  const options = TRANSITIONS[role]?.[issue.status] || [];
  const [status, setStatus] = useState(options[0] || '');
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  if (!options.length) return null;
  const needsComment = ['Rejected', 'Reopened'].includes(status);
  const allowPhotos = role !== 'citizen';

  const submit = async (e) => {
    e.preventDefault();
    if (needsComment && !comment.trim()) return toast.error(`Add a comment explaining why this is ${status.toLowerCase()}`);
    const fd = new FormData();
    fd.append('status', status);
    fd.append('comment', comment.trim());
    files.forEach((f) => fd.append('images', f));
    setBusy(true);
    try {
      await issueApi.setStatus(issue._id, fd);
      toast.success(`Status updated to ${status}`);
      setComment('');
      setFiles([]);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h3 className="font-semibold text-slate-900">{role === 'citizen' ? 'Not satisfied with the fix?' : 'Update status'}</h3>
      <div>
        <label className="label" htmlFor="status">New status</label>
        <select id="status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="comment">Note {needsComment ? '' : <span className="font-normal text-slate-400">(optional)</span>}</label>
        <textarea id="comment" rows={3} maxLength={500} className="input" placeholder={status === 'Reopened' ? 'Explain what is still wrong' : 'Progress note visible to the citizen'} value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      {allowPhotos && (
        <div>
          <label className="label" htmlFor="photos">Resolution photos <span className="font-normal text-slate-400">(up to 3)</span></label>
          <input id="photos" type="file" accept="image/*" multiple className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium" onChange={(e) => setFiles([...e.target.files].slice(0, 3))} />
        </div>
      )}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : status === 'Reopened' ? 'Reopen complaint' : 'Save update'}</button>
    </form>
  );
}
