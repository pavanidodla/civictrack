import StatusBadge from '../common/StatusBadge.jsx';
import { STATUS_STYLES } from '../../utils/constants.js';
import { formatDateTime } from '../../utils/format.js';

export default function Timeline({ updates = [] }) {
  return (
    <ol className="relative ml-2 border-l border-slate-200">
      {[...updates].reverse().map((u) => (
        <li key={u._id} className="mb-6 ml-5 last:mb-0">
          <span className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${STATUS_STYLES[u.newStatus]?.dot}`} />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={u.newStatus} />
            <span className="text-xs text-slate-400">{formatDateTime(u.createdAt)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">by {u.updatedBy?.name || 'Unknown'}{u.updatedBy?.role ? ` (${u.updatedBy.role})` : ''}</p>
          {u.comment && <p className="mt-1 text-sm text-slate-700">{u.comment}</p>}
          {u.images?.length > 0 && (
            <div className="mt-2 flex gap-2">
              {u.images.map((img) => (
                <a key={img.url} href={img.url} target="_blank" rel="noreferrer"><img src={img.url} alt="Resolution" className="h-16 w-16 rounded-lg object-cover" /></a>
              ))}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
