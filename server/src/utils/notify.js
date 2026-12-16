import { sendMail } from './mailer.js';

// Escape user-written text before putting it in HTML
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();

const COLORS = { Submitted: '#64748b', 'Under Review': '#d97706', Assigned: '#0284c7', 'In Progress': '#4f46e5', Resolved: '#059669', Reopened: '#ea580c', Rejected: '#dc2626' };

const describe = (status, { department, officer }) =>
  ({
    Submitted: { headline: 'Complaint received', line: 'Thank you for reporting this. We have received your complaint and our team will review it shortly.' },
    'Under Review': { headline: 'Your complaint is under review', line: 'Our team is reviewing your complaint.' },
    Assigned: { headline: 'Assigned to a department', line: `Your complaint has been assigned to ${department || 'the concerned department'}${officer ? ` (officer: ${officer})` : ''}.` },
    'In Progress': { headline: 'Work is in progress', line: 'The assigned officer has started working on your complaint.' },
    Resolved: { headline: 'Your complaint has been resolved', line: 'The problem has been marked as resolved. If it is not fixed, you can reopen the complaint from your dashboard.' },
    Reopened: { headline: 'Your complaint has been reopened', line: 'The complaint was reopened and will be looked at again.' },
    Rejected: { headline: 'Your complaint could not be accepted', line: 'Unfortunately we could not take this complaint forward.' },
  }[status]);

export const buildEmail = (issue, status, { comment = '', images = [] } = {}) => {
  const d = describe(status, { department: issue.assignedDepartment?.departmentName, officer: issue.assignedOfficer?.name });
  const link = `${clientUrl()}/issues/${issue._id}`;
  const name = issue.reportedBy?.name?.split(' ')[0] || 'there';
  const subject = `CivicTrack: ${d.headline} - "${issue.title}"`;
  const note = comment.trim();

  const text = [
    `Hi ${name},`, '', d.line, '',
    `Complaint: ${issue.title}`, `Category: ${issue.category}`, `Location: ${issue.location}`, `Status: ${status}`,
    ...(note ? ['', `Note: ${note}`] : []),
    ...(images.length ? ['', 'Photos:', ...images.map((i) => i.url)] : []),
    '', `Track it here: ${link}`, '', '- CivicTrack',
  ].join('\n');

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#0f2a24;color:#fff;padding:16px 24px;font-size:18px;font-weight:bold">CivicTrack</div>
    <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6">
      <p>Hi ${esc(name)},</p>
      <p style="margin:0 0 12px"><span style="display:inline-block;background:${COLORS[status]};color:#fff;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:bold">${esc(status)}</span></p>
      <h2 style="margin:0 0 8px;font-size:18px">${esc(d.headline)}</h2>
      <p>${esc(d.line)}</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px">
        <tr><td style="color:#64748b;padding:4px 0;width:90px">Complaint</td><td><b>${esc(issue.title)}</b></td></tr>
        <tr><td style="color:#64748b;padding:4px 0">Category</td><td>${esc(issue.category)}</td></tr>
        <tr><td style="color:#64748b;padding:4px 0">Location</td><td>${esc(issue.location)}</td></tr>
      </table>
      ${note ? `<p style="background:#f1f5f9;border-radius:8px;padding:10px 12px"><b>Note:</b> ${esc(note)}</p>` : ''}
      ${images.length ? `<p>${images.map((i, n) => `<a href="${esc(i.url)}">Photo ${n + 1}</a>`).join(' &nbsp; ')}</p>` : ''}
      <p><a href="${esc(link)}" style="display:inline-block;background:#1f7a5c;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold">View complaint</a></p>
    </div>
  </div>`;
  return { subject, text, html };
};

// Fire-and-forget: callers do not wait for the email, and errors never reach the user.
const deliver = (issue, status, extra) => {
  try {
    const to = issue.reportedBy?.email; // the issue must be populated with reportedBy
    sendMail({ to, ...buildEmail(issue, status, extra) });
  } catch (err) {
    console.error('Could not prepare notification email:', err.message);
  }
};

export const notifySubmitted = (issue) => deliver(issue, 'Submitted');
export const notifyStatusChange = (issue, { status, comment, images }) => deliver(issue, status, { comment, images });