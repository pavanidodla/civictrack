import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import IssueTable from '../../components/issues/IssueTable.jsx';
import { Loader, ErrorState, EmptyState } from '../../components/common/States.jsx';
import useFetch from '../../hooks/useFetch.js';
import { issueApi, categoryApi } from '../../api/services.js';
import { STATUS_STYLES } from '../../utils/constants.js';
import { summarize } from '../../utils/format.js';

const Panel = ({ title, children }) => (
  <section className="card p-5">
    <h2 className="mb-3 font-semibold text-slate-900">{title}</h2>
    {children}
  </section>
);
const NoData = () => <p className="py-10 text-center text-sm text-slate-500">No data yet.</p>;

export default function AdminDashboard() {
  const stats = useFetch(() => issueApi.stats(), []);
  const recent = useFetch(() => issueApi.list({ limit: 6 }), []);
  const autoAssigned = useFetch(() => issueApi.list({ status: 'Assigned', limit: 10 }), []);

  if (stats.loading || recent.loading || autoAssigned.loading) return <Loader />;
  if (stats.error) return <ErrorState message={stats.error} onRetry={stats.reload} />;
  const d = stats.data.data;
  const s = summarize(d.byStatus);
  const statusData = Object.entries(d.byStatus).filter(([, n]) => n > 0).map(([name, count]) => ({ name, count }));

  return (
    <>
      <PageHeader title="Administrator dashboard" subtitle="Live figures from every complaint in the system." actions={<Link to="/issues" className="btn-primary">Manage complaints</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total complaints" value={s.total} icon="list" tone="brand" />
        <StatCard label="Pending" value={s.pending} icon="clock" tone="amber" hint={`${d.byStatus.Submitted} awaiting review`} />
        <StatCard label="In progress" value={s.inProgress} icon="wrench" tone="indigo" />
        <StatCard label="Resolved" value={s.resolved} icon="check" tone="emerald" hint={s.total ? `${Math.round((s.resolved / s.total) * 100)}% resolution rate` : undefined} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Complaints by status">
          {!statusData.length ? <NoData /> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} dataKey="count" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {statusData.map((e) => <Cell key={e.name} fill={STATUS_STYLES[e.name].color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Complaints by category">
          {!d.byCategory.length ? <NoData /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={d.byCategory} layout="vertical" margin={{ right: 16 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f1" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1f7a5c" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Most reported areas">
          {!d.topAreas.length ? <NoData /> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={d.topAreas} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke="#eef2f1" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#e8a317" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Complaints per month">
          {!d.trend.length ? <NoData /> : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={d.trend} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke="#eef2f1" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#17614a" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      <section className="card mt-6 overflow-x-auto p-5">
        <h2 className="mb-3 font-semibold text-slate-900">Department performance</h2>
        {!d.departments.length ? <p className="py-6 text-center text-sm text-slate-500">Assign complaints to departments to see performance here.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500"><tr>{['Department', 'Assigned', 'Resolved', 'Resolution rate', 'Avg. time to resolve'].map((h) => <th key={h} className="whitespace-nowrap py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {d.departments.map((x) => (
                <tr key={x.name}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{x.name}</td>
                  <td className="pr-4">{x.total}</td>
                  <td className="pr-4">{x.resolved}</td>
                  <td className="pr-4">{Math.round((x.resolved / x.total) * 100)}%</td>
                  <td>{x.avgResolutionHours != null ? (x.avgResolutionHours >= 48 ? `${(x.avgResolutionHours / 24).toFixed(1)} days` : `${x.avgResolutionHours} hrs`) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold text-slate-900">Latest complaints</h2>
        {recent.error ? <ErrorState message={recent.error} onRetry={recent.reload} /> : recent.data.data.length === 0
          ? <EmptyState title="No complaints yet" message="Complaints reported by citizens will show up here." />
          : <IssueTable issues={recent.data.data} />}
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold text-slate-900">Auto-assigned complaints</h2>
        <p className="mb-3 text-sm text-slate-500">Complaints automatically assigned to a department by category. Review and reassign if needed.</p>
        {autoAssigned.error ? <ErrorState message={autoAssigned.error} onRetry={autoAssigned.reload} /> : autoAssigned.data.data.length === 0
          ? <EmptyState title="No auto-assigned complaints" message="Auto-assigned complaints will appear here." />
          : <IssueTable issues={autoAssigned.data.data} />}
      </section>
    </>
  );
}
