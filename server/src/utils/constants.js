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

// Statuses from which an admin may (re)assign a complaint to a department
export const ASSIGNABLE_STATUSES = ['Submitted', 'Under Review', 'Assigned', 'Reopened'];

// Status state machine: role -> currentStatus -> allowed next statuses.
// "Assigned" is reached only through PATCH /issues/:id/assign (needs a department).
export const ROLE_TRANSITIONS = {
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
