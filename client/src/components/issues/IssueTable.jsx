import { Link } from 'react-router-dom';
import StatusBadge, { PriorityText } from '../common/StatusBadge.jsx';
import { formatDate } from '../../utils/format.js';

export default function IssueTable({ issues }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
          <tr>
            {['Complaint', 'Category', 'Status', 'Priority', 'Department', 'Reported'].map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {issues.map((i) => (
            <tr key={i._id} className="hover:bg-slate-50">
              <td className="max-w-xs px-4 py-3">
                <Link to={`/issues/${i._id}`} className="font-semibold text-slate-900 hover:text-brand-700">{i.title}</Link>
                <p className="truncate text-xs text-slate-400">{i.location}{i.reportedBy?.name ? ` - by ${i.reportedBy.name}` : ''}</p>
              </td>
              <td className="px-4 py-3 text-slate-600">{i.category}</td>
              <td className="px-4 py-3"><StatusBadge status={i.status} /></td>
              <td className="px-4 py-3"><PriorityText priority={i.priority} /></td>
              <td className="px-4 py-3 text-slate-600">{i.assignedDepartment?.departmentName || <span className="text-slate-400">Unassigned</span>}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(i.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
