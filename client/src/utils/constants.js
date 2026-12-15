export const CATEGORIES = [
  'Roads and potholes',
  'Water supply and leakage',
  'Waste management',
  'Streetlights',
  'Drainage and sanitation',
  'Public infrastructure',
  'Other civic issues',
];
export const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Reopened', 'Rejected'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Full class strings (Tailwind cannot see dynamically built class names)
export const STATUS_STYLES = {
  Submitted: { badge: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400', color: '#94a3b8' },
  'Under Review': { badge: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', color: '#f59e0b' },
  Assigned: { badge: 'bg-sky-50 text-sky-700 ring-sky-200', dot: 'bg-sky-500', color: '#0ea5e9' },
  'In Progress': { badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200', dot: 'bg-indigo-500', color: '#6366f1' },
  Resolved: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500', color: '#10b981' },
  Reopened: { badge: 'bg-orange-50 text-orange-700 ring-orange-200', dot: 'bg-orange-500', color: '#f97316' },
  Rejected: { badge: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500', color: '#ef4444' },
};
export const PRIORITY_STYLES = {
  Low: 'text-slate-500',
  Medium: 'text-amber-600',
  High: 'text-orange-600',
  Critical: 'text-red-600',
};

// Mirrors the backend state machine (the server is still the final authority)
export const TRANSITIONS = {
  citizen: { Resolved: ['Reopened'] },
  officer: { Assigned: ['In Progress'], 'In Progress': ['Resolved'], Reopened: ['In Progress'] },
  admin: {
    Submitted: ['Under Review', 'Rejected'],
    'Under Review': ['Rejected'],
    Assigned: ['In Progress', 'Rejected'],
    'In Progress': ['Resolved', 'Rejected'],
    Resolved: ['Reopened'],
    Reopened: ['In Progress', 'Rejected'],
    Rejected: ['Under Review'],
  },
};
export const ASSIGNABLE_STATUSES = ['Submitted', 'Under Review', 'Assigned', 'Reopened'];

export const DEFAULT_CENTER = [Number(import.meta.env.VITE_DEFAULT_LAT) || 17.385, Number(import.meta.env.VITE_DEFAULT_LNG) || 78.4867];
export const ROLE_LABELS = { citizen: 'Citizen', officer: 'Department officer', admin: 'Administrator' };
