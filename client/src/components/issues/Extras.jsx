import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { issueApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/axios.js';

export function Nearby({ category, coords }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    setList([]);
    if (!category || !coords) return;
    let live = true;
    issueApi.nearby({ category, lat: coords.lat, lng: coords.lng }).then((r) => live && setList(r.data.data)).catch(() => {});
    return () => { live = false; };
  }, [category, coords]);
  if (!list.length) return null;
  const support = async (id) => {
    try {
      await issueApi.support(id);
      setList((l) => l.map((i) => (i._id === id ? { ...i, supported: true, supporters: i.supporters + 1 } : i)));
      toast.success('Support added. No need to report it again.');
    } catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
      <p className="font-semibold">Is your problem already reported nearby?</p>
      {list.map((i) => (
        <div key={i._id} className="mt-2 flex items-center justify-between gap-2">
          <span>{i.title} ({i.status}, {i.supporters} supporting)</span>
          <button type="button" className="btn-secondary flex-none" disabled={i.supported} onClick={() => support(i._id)}>{i.supported ? 'Supported' : 'Support'}</button>
        </div>
      ))}
    </div>
  );
}

export function Feedback({ issue, isOwner, onDone }) {
  const overdue = issue.escalated && issue.status !== 'Resolved';
  const rate = async (n) => {
    try { await issueApi.confirm(issue._id, n); toast.success('Thank you'); onDone(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <section className="card space-y-2 p-5 text-sm">
      <p>Priority score: <b>{issue.score}</b> · Supporters: <b>{issue.supporters?.length || 0}</b></p>
      {issue.dueAt && <p className={overdue ? 'font-semibold text-red-600' : ''}>{overdue ? 'Overdue, escalated. ' : ''}Due: {new Date(issue.dueAt).toLocaleDateString()}</p>}
      {issue.confirmedAt && <p>Fix confirmed by citizen: {issue.rating}/5</p>}
      {isOwner && issue.status === 'Resolved' && !issue.confirmedAt && (
        <div>
          <p>Is it fixed? Rate it to confirm, or reopen it below.</p>
          {[1, 2, 3, 4, 5].map((n) => <button key={n} className="btn-secondary mr-1 mt-2" onClick={() => rate(n)}>{n}★</button>)}
        </div>
      )}
    </section>
  );
}

export function Queue() {
  const [list, setList] = useState([]);
  useEffect(() => { issueApi.queue().then((r) => setList(r.data.data)).catch(() => {}); }, []);
  if (!list.length) return null;
  return (
    <section className="card mb-4 p-4 text-sm">
      <h2 className="font-semibold">Handle these first</h2>
      {list.map((i) => <Link key={i._id} to={`/issues/${i._id}`} className="mt-1 block text-brand-700">{i.score} · {i.title}{i.escalated ? ' (overdue)' : ''}</Link>)}
    </section>
  );
}