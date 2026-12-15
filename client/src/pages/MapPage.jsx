import { useState } from 'react';
import PageHeader from '../components/common/PageHeader.jsx';
import IssueMap from '../components/map/IssueMap.jsx';
import { Loader, ErrorState, EmptyState } from '../components/common/States.jsx';
import useFetch from '../hooks/useFetch.js';
import { issueApi } from '../api/services.js';
import { CATEGORIES, STATUSES, STATUS_STYLES } from '../utils/constants.js';

export default function MapPage() {
  const [filters, setFilters] = useState({ status: '', category: '' });
  const { data, loading, error, reload } = useFetch(() => issueApi.map(filters), [JSON.stringify(filters)]);
  const issues = data?.data || [];

  return (
    <>
      <PageHeader title="Issue map" subtitle="Every complaint you can access, pinned by location." />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2">
        <select className="input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} aria-label="Filter by category">
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loader /> : issues.length === 0 ? (
        <EmptyState title="Nothing to show on the map" message="No complaints match these filters." />
      ) : (
        <>
          <IssueMap issues={issues} height={520} />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
            <span className="font-semibold">{issues.length} complaints</span>
            {STATUSES.map((s) => <span key={s} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[s].dot}`} />{s}</span>)}
          </div>
        </>
      )}
    </>
  );
}
