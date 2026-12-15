import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import IssueCard from '../../components/issues/IssueCard.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { Loader, ErrorState, EmptyState } from '../../components/common/States.jsx';
import useFetch from '../../hooks/useFetch.js';
import { issueApi } from '../../api/services.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { summarize, formatDateTime } from '../../utils/format.js';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const stats = useFetch(() => issueApi.stats(), []);
  const recent = useFetch(() => issueApi.mine({ limit: 4 }), []);
  const updates = useFetch(() => issueApi.recentUpdates(), []);

  if (stats.loading || recent.loading) return <Loader />;
  if (stats.error) return <ErrorState message={stats.error} onRetry={stats.reload} />;
  const s = summarize(stats.data.data.byStatus);

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Here is where your complaints stand." actions={<Link to="/report" className="btn-primary">Report an issue</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reported" value={s.total} icon="list" tone="brand" />
        <StatCard label="Pending" value={s.pending} icon="clock" tone="amber" hint="Waiting for action" />
        <StatCard label="In progress" value={s.inProgress} icon="wrench" tone="indigo" />
        <StatCard label="Resolved" value={s.resolved} icon="check" tone="emerald" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent complaints</h2>
            <Link to="/issues" className="text-sm font-semibold text-brand-700">View all</Link>
          </div>
          {recent.error ? <ErrorState message={recent.error} onRetry={recent.reload} /> : recent.data.data.length === 0 ? (
            <EmptyState title="No complaints yet" message="Spotted a pothole, a leak or a dead streetlight? Report it and track the fix." action={<Link to="/report" className="btn-primary">Report your first issue</Link>} />
          ) : (
            <div className="space-y-3">{recent.data.data.map((i) => <IssueCard key={i._id} issue={i} />)}</div>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-semibold text-slate-900">Latest updates</h2>
          <div className="card divide-y divide-slate-100">
            {updates.loading ? <Loader /> : !updates.data?.data?.length ? (
              <p className="p-5 text-sm text-slate-500">Status changes on your complaints will appear here.</p>
            ) : updates.data.data.map((u) => (
              <Link key={u._id} to={`/issues/${u.issueId?._id}`} className="block p-4 hover:bg-slate-50">
                <p className="truncate text-sm font-medium text-slate-900">{u.issueId?.title}</p>
                <div className="mt-1 flex items-center gap-2"><StatusBadge status={u.newStatus} /><span className="text-xs text-slate-400">{formatDateTime(u.createdAt)}</span></div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
