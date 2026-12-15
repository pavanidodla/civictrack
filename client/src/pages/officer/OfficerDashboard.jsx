import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import IssueTable from '../../components/issues/IssueTable.jsx';
import { Loader, ErrorState, EmptyState } from '../../components/common/States.jsx';
import useFetch from '../../hooks/useFetch.js';
import { issueApi } from '../../api/services.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { summarize } from '../../utils/format.js';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const stats = useFetch(() => issueApi.stats(), []);
  const recent = useFetch(() => issueApi.list({ limit: 6 }), []);

  if (stats.loading || recent.loading) return <Loader />;
  if (stats.error) return <ErrorState message={stats.error} onRetry={stats.reload} />;
  const d = stats.data.data;
  const s = summarize(d.byStatus);

  return (
    <>
      <PageHeader title="Officer dashboard" subtitle={user.department?.departmentName ? `Complaints for ${user.department.departmentName}` : 'Your assigned complaints'} actions={<Link to="/issues" className="btn-secondary">All assigned</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned to you" value={s.total} icon="list" tone="brand" />
        <StatCard label="Awaiting action" value={s.pending} icon="clock" tone="amber" hint="Assigned or reopened" />
        <StatCard label="In progress" value={s.inProgress} icon="wrench" tone="indigo" />
        <StatCard label="Resolved" value={s.resolved} icon="check" tone="emerald" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 font-semibold text-slate-900">Latest complaints</h2>
          {recent.error ? <ErrorState message={recent.error} onRetry={recent.reload} /> : recent.data.data.length === 0 ? (
            <EmptyState title="Nothing assigned yet" message="When an administrator assigns a complaint to your department it will show up here." />
          ) : <IssueTable issues={recent.data.data} />}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold text-slate-900">By category</h2>
          {d.byCategory.length === 0 ? <p className="text-sm text-slate-500">No data yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={d.byCategory} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f1" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1f7a5c" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>
    </>
  );
}
