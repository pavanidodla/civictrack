import { Verify } from '../components/issues/Live.jsx';
import { Queue } from '../components/issues/Extras.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Filters from '../components/issues/Filters.jsx';
import IssueCard from '../components/issues/IssueCard.jsx';
import IssueTable from '../components/issues/IssueTable.jsx';
import Pagination from '../components/common/Pagination.jsx';
import { Loader, ErrorState, EmptyState } from '../components/common/States.jsx';
import useFetch from '../hooks/useFetch.js';
import { issueApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';

const TITLES = { citizen: 'My complaints', officer: 'Assigned complaints', admin: 'All complaints' };

// One list page for every role: the API scopes the results by role on the server
export default function IssueList() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ search: '', status: '', category: '', page: 1 });
  const update = (patch) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  const params = { ...filters, limit: 10 };
  const { data, loading, error, reload } = useFetch(
    () => (user.role === 'citizen' ? issueApi.mine(params) : issueApi.list(params)),
    [JSON.stringify(params), user.role]
  );
  const issues = data?.data || [];
  const hasFilter = filters.search || filters.status || filters.category;

  return (
    <>
      <PageHeader title={TITLES[user.role]} actions={user.role === 'citizen' && <Link to="/report" className="btn-primary">Report an issue</Link>} />
      {user.role === 'citizen' ? <Verify /> : <Queue />}
      <Filters filters={filters} onChange={update} />
      {loading ? <Loader /> : error ? <ErrorState message={error} onRetry={reload} /> : issues.length === 0 ? (
        <EmptyState
          title={hasFilter ? 'No complaints match your filters' : 'No complaints yet'}
          message={hasFilter ? 'Try a different search or clear the filters.' : user.role === 'citizen' ? 'Report your first issue to start tracking it.' : 'Complaints will appear here when they are available.'}
        />
      ) : (
        <>
          {user.role === 'citizen' ? (
            <div className="grid gap-3 lg:grid-cols-2">{issues.map((i) => <IssueCard key={i._id} issue={i} />)}</div>
          ) : (
            <>
              <div className="hidden md:block"><IssueTable issues={issues} /></div>
              <div className="space-y-3 md:hidden">{issues.map((i) => <IssueCard key={i._id} issue={i} />)}</div>
            </>
          )}
          <Pagination pagination={data.pagination} onChange={(page) => update({ page })} />
        </>
      )}
    </>
  );
}