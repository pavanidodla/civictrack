export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

// Turns the per-status counts from /issues/stats into the headline numbers
//   pending     = Submitted + Under Review + Assigned + Reopened (waiting for work to start)
//   inProgress  = In Progress
export const summarize = (byStatus = {}) => {
  const n = (s) => byStatus[s] || 0;
  return {
    total: Object.values(byStatus).reduce((a, b) => a + b, 0),
    pending: n('Submitted') + n('Under Review') + n('Assigned') + n('Reopened'),
    inProgress: n('In Progress'),
    resolved: n('Resolved'),
    rejected: n('Rejected'),
  };
};
