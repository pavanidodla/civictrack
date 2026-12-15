import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import Icon from '../common/Icon.jsx';
import { formatDate } from '../../utils/format.js';

export default function IssueCard({ issue }) {
  return (
    <Link to={`/issues/${issue._id}`} className="card flex gap-4 p-4 transition hover:border-brand-400">
      {issue.image?.url ? (
        <img src={issue.image.url} alt="" className="h-20 w-20 flex-none rounded-lg object-cover" />
      ) : (
        <span className="flex h-20 w-20 flex-none items-center justify-center rounded-lg bg-slate-100 text-slate-400"><Icon name="image" className="h-7 w-7" /></span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-semibold text-slate-900">{issue.title}</p>
          <StatusBadge status={issue.status} />
        </div>
        <p className="mt-0.5 text-sm text-slate-500">{issue.category}</p>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-400"><Icon name="pin" className="h-3.5 w-3.5 flex-none" />{issue.location}</p>
        <p className="mt-1 text-xs text-slate-400">Reported {formatDate(issue.createdAt)}</p>
      </div>
    </Link>
  );
}
