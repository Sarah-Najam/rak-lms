export const REQUEST_STATUS = {
  open:      { label: 'Open',      bg: '#e0f2fe', color: '#0369a1' },
  closed:    { label: 'Closed',    bg: '#dcfce7', color: '#15803d' },
  cancelled: { label: 'Cancelled', bg: '#f1f5f9', color: '#64748b' },
};

export const SHARE_STATUS = {
  shared:            { label: 'Awaiting review',   bg: '#fef9c3', color: '#a16207' },
  changes_requested: { label: 'Changes requested', bg: '#ffedd5', color: '#c2410c' },
  meeting_requested: { label: 'Meeting requested', bg: '#f3e8ff', color: '#7c3aed' },
  accepted:          { label: 'Accepted',          bg: '#dcfce7', color: '#15803d' },
  rejected:          { label: 'Rejected',          bg: '#fee2e2', color: '#991b1b' },
  not_selected:      { label: 'Not selected',      bg: '#f1f5f9', color: '#64748b' },
};

export const FINAL_SHARE = ['accepted', 'rejected', 'not_selected'];

export const PRIORITY_STYLE = {
  Urgent: { bg: '#fee2e2', color: '#991b1b' },
  Normal: { bg: '#eef2f6', color: '#051c2c' },
  Low:    { bg: '#f1f5f9', color: '#64748b' },
};

export const FORMATS = ['Classroom', 'Live Online', 'In-House', 'Blended'];

export const EVENT_LABELS = {
  requested:         'requested this training',
  shared:            'shared a proposal',
  note:              'added a note',
  changes_requested: 'requested changes',
  meeting_requested: 'requested a meeting with the trainer',
  revised:           'shared a revised proposal',
  meeting_arranged:  'arranged the meeting',
  more_requested:    'asked for more proposals',
  accepted:          'accepted a proposal',
  rejected:          'rejected a proposal',
  closed:            'closed the request',
  cancelled:         'cancelled the request',
};

export const formatTimeline = (request) => {
  if (!request?.timeline_date) return '—';
  const date = new Date(`${request.timeline_date}T00:00:00Z`);
  return request.timeline_type === 'month'
    ? date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

export const formatDuration = (value, unit) => {
  if (value === null || value === undefined || !unit) return '—';
  const n = Number(value);
  const shown = n % 1 === 0 ? n : n.toFixed(1);
  return `${shown} ${n === 1 ? unit.replace(/s$/, '') : unit}`;
};

export const formatDay = (value) => {
  if (!value) return '—';
  return new Date(`${String(value).slice(0, 10)}T00:00:00Z`)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

export const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return '< 1 KB';
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
};
