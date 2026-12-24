import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../api/axios.js';

const STAGES = ['On the way', 'Reached site', 'Work started'];
const position = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, () => no(new Error('Allow location access')), { enableHighAccuracy: true, timeout: 10000 }));

export function LiveProgress({ id, role, onDone }) {
  const [issue, setIssue] = useState(null);
  const load = () => api.get(`/issues/${id}`).then((r) => setIssue(r.data.data)).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [id]);
  if (!issue) return null;
  const done = STAGES.indexOf(issue.visit?.stage);
  const next = STAGES[done + 1];
  const open = ['Assigned', 'In Progress', 'Reopened'].includes(issue.status);
  const update = async () => {
    try {
      const body = { stage: next };
      if (next === 'Reached site') {
        const { coords } = await position();
        Object.assign(body, { lat: coords.latitude, lng: coords.longitude });
      }
      await api.patch(`/extra/visit/${id}`, body);
      await load();
      onDone();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <section className="card p-5 text-sm">
      <h2 className="mb-2 font-semibold">Live officer progress</h2>
      {STAGES.map((s, i) => <p key={s} className={i <= done ? 'font-semibold text-brand-700' : 'text-slate-400'}>{i <= done ? '✓' : '○'} {s}</p>)}
      {role === 'officer' && open && next && <button className="btn-primary mt-3 w-full" onClick={update}>Mark: {next}</button>}
    </section>
  );
}

export function Verify() {
  const [list, setList] = useState([]);
  const load = () => api.get('/extra/verify').then((r) => setList(r.data.data)).catch(() => {});
  useEffect(() => { load(); }, []);
  if (!list.length) return null;
  const vote = async (id, fixed) => {
    try {
      const r = await api.post(`/extra/verify/${id}`, { fixed });
      toast.success(r.data.reopened ? 'Complaint reopened' : 'Vote recorded');
      load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <section className="card mb-4 space-y-2 p-4 text-sm">
      <h2 className="font-semibold">Is it really fixed?</h2>
      {list.map((i) => (
        <div key={i._id} className="flex flex-wrap items-center justify-between gap-2">
          <span>{i.title}, {i.location}</span>
          <span className="flex gap-2">
            <button className="btn-secondary" onClick={() => vote(i._id, true)}>Fixed</button>
            <button className="btn-secondary text-red-600" onClick={() => vote(i._id, false)}>Not fixed</button>
          </span>
        </div>
      ))}
    </section>
  );
}