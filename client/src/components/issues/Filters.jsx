import { useEffect, useState } from 'react';
import Icon from '../common/Icon.jsx';
import { CATEGORIES, STATUSES } from '../../utils/constants.js';

// Search (debounced) + status + category filters. Calls onChange(patch).
export default function Filters({ filters, onChange }) {
  const [q, setQ] = useState(filters.search || '');

  useEffect(() => {
    const t = setTimeout(() => q !== filters.search && onChange({ search: q }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = filters.search || filters.status || filters.category;
  return (
    <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input className="input pl-9" placeholder="Search title, description or area" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search complaints" />
      </div>
      <select className="input" value={filters.status} onChange={(e) => onChange({ status: e.target.value })} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select className="input" value={filters.category} onChange={(e) => onChange({ category: e.target.value })} aria-label="Filter by category">
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button className="btn-secondary" disabled={!active} onClick={() => { setQ(''); onChange({ search: '', status: '', category: '' }); }}>Clear</button>
    </div>
  );
}
