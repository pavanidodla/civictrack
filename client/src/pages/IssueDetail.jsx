import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader.jsx';
import StatusBadge, { PriorityText } from '../components/common/StatusBadge.jsx';
import ConfirmModal from '../components/common/ConfirmModal.jsx';
import Timeline from '../components/issues/Timeline.jsx';
import StatusUpdateForm from '../components/issues/StatusUpdateForm.jsx';
import AssignForm from '../components/issues/AssignForm.jsx';
import { Feedback } from '../components/issues/Extras.jsx';
import { LiveProgress } from '../components/issues/Live.jsx';
import IssueMap from '../components/map/IssueMap.jsx';
import { Loader, ErrorState } from '../components/common/States.jsx';
import useFetch from '../hooks/useFetch.js';
import { issueApi } from '../api/services.js';
import { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ASSIGNABLE_STATUSES } from '../utils/constants.js';
import { formatDateTime } from '../utils/format.js';

const Info = ({ label, children }) => (
  <div>
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className="mt-0.5 text-sm font-medium text-slate-900">{children || '-'}</dd>
  </div>
);

export default function IssueDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const issueRes = useFetch(() => issueApi.get(id), [id]);
  const timelineRes = useFetch(() => issueApi.timeline(id), [id]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (issueRes.loading) return <Loader />;
  if (issueRes.error) return <ErrorState message={issueRes.error} onRetry={issueRes.reload} />;

  const issue = issueRes.data.data;
  const refresh = () => { issueRes.reload(); timelineRes.reload(); };
  const isOwner = issue.reportedBy?._id === user._id;
  const canDelete = user.role === 'admin' || (user.role === 'citizen' && isOwner && issue.status === 'Submitted');
  const canAssign = user.role === 'admin' && ASSIGNABLE_STATUSES.includes(issue.status);

  const remove = async () => {
    setDeleting(true);
    try {
      await issueApi.remove(id);
      toast.success('Complaint deleted');
      navigate('/issues');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <Link to="/issues" className="mb-3 inline-block text-sm font-semibold text-brand-700">&larr; Back to complaints</Link>
      <PageHeader title={issue.title} subtitle={`Reported ${formatDateTime(issue.createdAt)}`} actions={canDelete && <button className="btn-secondary text-red-600" onClick={() => setConfirmDelete(true)}>Delete</button>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <div className="mb-4 flex flex-wrap items-center gap-3"><StatusBadge status={issue.status} /><PriorityText priority={issue.priority} /><span className="text-sm text-slate-500">{issue.category}</span></div>
            <p className="whitespace-pre-line text-slate-700">{issue.description}</p>
            {issue.image?.url && <a href={issue.image.url} target="_blank" rel="noreferrer"><img src={issue.image.url} alt="Reported issue" className="mt-4 max-h-96 w-full rounded-lg object-cover" /></a>}
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
              <Info label="Location">{issue.location}</Info>
              <Info label="Area">{issue.area}</Info>
              <Info label="Reported by">{issue.reportedBy?.name}</Info>
              <Info label="Department">{issue.assignedDepartment?.departmentName}</Info>
              <Info label="Officer">{issue.assignedOfficer?.name}</Info>
              <Info label="Resolved on">{issue.resolvedAt ? formatDateTime(issue.resolvedAt) : null}</Info>
            </dl>
          </section>
          <section>
            <h2 className="mb-3 font-semibold text-slate-900">On the map</h2>
            <IssueMap issues={[issue]} height={280} />
          </section>
        </div>

        <div className="space-y-6">
          <LiveProgress id={id} role={user.role} onDone={refresh} />
          <Feedback issue={issue} isOwner={isOwner} onDone={refresh} />
          {canAssign && <AssignForm key={issue.updatedAt} issue={issue} onDone={refresh} />}
          <StatusUpdateForm key={issue.status} issue={issue} role={user.role} onDone={refresh} />
          <section className="card p-5">
            <h2 className="mb-4 font-semibold text-slate-900">Timeline</h2>
            {timelineRes.loading ? <Loader /> : timelineRes.error ? <ErrorState message={timelineRes.error} onRetry={timelineRes.reload} /> : <Timeline updates={timelineRes.data.data} />}
          </section>
        </div>
      </div>

      <ConfirmModal open={confirmDelete} title="Delete this complaint?" message="This permanently removes the complaint, its photos and its timeline. This cannot be undone." confirmText="Delete complaint" loading={deleting} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
    </>
  );
}