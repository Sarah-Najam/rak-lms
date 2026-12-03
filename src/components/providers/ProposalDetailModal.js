import React, { useEffect, useState } from 'react';
import { FiCalendar, FiCheck, FiCornerUpRight, FiList, FiSend, FiX } from 'react-icons/fi';
import { TRAINING_PROVIDERS, findCourse, findProvider } from '../../data/trainingProviders';
import { PROPOSAL_STATUS, describeProposal, useProposals } from '../../context/ProposalsContext';
import { FieldLabel, Modal, Monogram, PersonAvatar, StatusPill, colors, formatDate, formatFee, ui } from './ui';

const HOD_ACTIONS = [
  { id: 'meeting_requested', label: 'Accept and request meeting', icon: FiCheck, style: 'primary' },
  { id: 'more_options',      label: 'Ask for more options',       icon: FiList },
  { id: 'alternative',       label: 'Suggest an alternative',     icon: FiCornerUpRight },
  { id: 'declined',          label: 'Decline',                    icon: FiX, style: 'danger' },
];

const ACTION_LABELS = {
  sent: 'sent the proposal',
  meeting_requested: 'accepted and requested a meeting',
  meeting_scheduled: 'scheduled the meeting',
  more_options: 'asked for more options',
  alternative: 'suggested an alternative course',
  declined: 'declined the proposal',
  withdrawn: 'withdrew the proposal',
};

function ProposalDetailModal({ proposalId, onClose, onSendAnother, onOpenProvider }) {
  const { proposals, isHod, respond, markRead } = useProposals();
  const proposal = proposals.find(p => p.id === proposalId);

  const [action, setAction] = useState(null);
  const [note, setNote] = useState('');
  const [preferred, setPreferred] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [alt, setAlt] = useState({ providerId: TRAINING_PROVIDERS[0].id, courseId: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (proposal) markRead(proposal.id);
  }, [proposal, markRead]);

  if (!proposal) return null;

  const { provider, course } = describeProposal(proposal);
  const trainer = provider?.trainers.find(t => t.id === course?.trainerId);
  const alternativeCourse = proposal.alternative && findCourse(proposal.alternative.providerId, proposal.alternative.courseId);
  const alternativeProvider = proposal.alternative && findProvider(proposal.alternative.providerId);

  const hodCanRespond = isHod && proposal.status === 'sent';
  const adminActions = !isHod ? adminActionsFor(proposal.status) : [];

  const choose = (id) => {
    setAction(action === id ? null : id);
    setError('');
  };

  const confirm = () => {
    if (action === 'declined' && !note.trim()) return setError('Add a short reason so the sender understands the decision.');
    if (action === 'alternative' && !alt.courseId) return setError('Select the course you would prefer.');
    if (action === 'meeting_scheduled' && !scheduledAt) return setError('Pick the meeting date and time.');

    const payload = { note: note.trim() };
    if (action === 'meeting_requested' && preferred.trim()) {
      payload.meta = `Preferred: ${preferred.trim()}`;
      payload.meeting = { preferred: preferred.trim() };
    }
    if (action === 'alternative') {
      payload.alternative = { ...alt };
      payload.meta = `Suggested: ${findCourse(alt.providerId, alt.courseId).title}`;
    }
    if (action === 'meeting_scheduled') {
      payload.meeting = { scheduledAt };
      payload.meta = `Meeting on ${formatDate(scheduledAt, true)}`;
    }
    respond(proposal.id, action, payload);
    setAction(null);
    setNote('');
    return null;
  };

  const altProvider = findProvider(alt.providerId);

  return (
    <Modal
      title={course?.title || 'Proposal'}
      subtitle={`${proposal.id} · ${provider?.name}`}
      onClose={onClose}
      width={680}
    >
      <div style={styles.topRow}>
        <StatusPill status={proposal.status} />
        <button style={styles.link} onClick={() => onOpenProvider(proposal.providerId)}>View provider</button>
      </div>

      <div style={styles.grid}>
        <Info label={isHod ? 'From' : 'Sent to'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PersonAvatar name={isHod ? proposal.sentBy : proposal.hodName} size={28} />
            <div>
              <div style={{ fontWeight: '600' }}>{isHod ? proposal.sentBy : proposal.hodName}</div>
              <div style={{ fontSize: '11px', color: colors.muted }}>{isHod ? 'Learning & Development' : proposal.departmentName}</div>
            </div>
          </div>
        </Info>
        <Info label="Sent on">{formatDate(proposal.sentAt, true)}</Info>
        <Info label="Trainer">{trainer?.name || '—'}</Info>
        <Info label="Format">{course ? `${course.days} day${course.days === 1 ? '' : 's'} · ${course.mode}` : '—'}</Info>
        <Info label="Fee per person">{course ? formatFee(course.fee) : '—'}</Info>
        <Info label="RAK history">
          {course?.rak ? `${course.rak.runs} run${course.rak.runs === 1 ? '' : 's'} · rated ${course.rak.rating.toFixed(1)}` : 'Not taken before'}
        </Info>
      </div>

      {proposal.note && (
        <div style={styles.noteBox}>
          <div style={ui.label}>Note from {proposal.sentBy}</div>
          <div style={{ fontSize: '13px', color: colors.navy, lineHeight: 1.6 }}>{proposal.note}</div>
        </div>
      )}

      {alternativeCourse && (
        <div style={styles.altBox}>
          <Monogram text={alternativeProvider.shortName} accent={alternativeProvider.accent} size={38} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Suggested alternative</div>
            <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy, marginTop: '2px' }}>{alternativeCourse.title}</div>
            <div style={{ fontSize: '12px', color: colors.muted }}>{alternativeProvider.name} · {alternativeCourse.days} day{alternativeCourse.days === 1 ? '' : 's'} · {formatFee(alternativeCourse.fee)}</div>
          </div>
        </div>
      )}

      {proposal.meeting?.scheduledAt && (
        <div style={{ ...styles.altBox, background: '#eff6ff', borderColor: '#bfdbfe' }}>
          <FiCalendar size={20} color="#1d4ed8" aria-hidden="true" />
          <div>
            <div style={{ fontSize: '13px', fontWeight: '700', color: colors.navy }}>Meeting on {formatDate(proposal.meeting.scheduledAt, true)}</div>
            <div style={{ fontSize: '12px', color: colors.muted }}>Enrolment is handled separately in Courses once the training is confirmed.</div>
          </div>
        </div>
      )}

      {(hodCanRespond || adminActions.length > 0) && (
        <div style={styles.actionArea}>
          <div style={ui.label}>{isHod ? 'Your response' : 'Next step'}</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(isHod ? HOD_ACTIONS : adminActions).map(a => {
              const base = a.style === 'primary' ? ui.primaryBtn : a.style === 'danger' ? ui.dangerBtn : ui.secondaryBtn;
              const selected = action === a.id;
              return (
                <button
                  key={a.id}
                  aria-pressed={selected}
                  style={{ ...base, ...(selected ? { boxShadow: `0 0 0 3px ${colors.gold}55` } : {}) }}
                  onClick={() => (a.run ? a.run({ proposal, onSendAnother, onClose }) : choose(a.id))}
                >
                  <a.icon size={13} aria-hidden="true" /> {a.label}
                </button>
              );
            })}
          </div>

          {action && (
            <div style={styles.form}>
              {action === 'meeting_requested' && (
                <div style={{ marginBottom: '12px' }}>
                  <FieldLabel htmlFor="pd-pref">Preferred meeting time</FieldLabel>
                  <input id="pd-pref" style={ui.input} value={preferred} onChange={e => setPreferred(e.target.value)} placeholder="e.g. Sunday or Monday afternoon" />
                </div>
              )}
              {action === 'meeting_scheduled' && (
                <div style={{ marginBottom: '12px' }}>
                  <FieldLabel htmlFor="pd-when">Meeting date and time</FieldLabel>
                  <input id="pd-when" type="datetime-local" style={ui.input} value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} />
                </div>
              )}
              {action === 'alternative' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <FieldLabel htmlFor="pd-alt-provider">Provider</FieldLabel>
                    <select id="pd-alt-provider" style={ui.input} value={alt.providerId} onChange={e => setAlt({ providerId: e.target.value, courseId: '' })}>
                      {TRAINING_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="pd-alt-course">Course you would prefer</FieldLabel>
                    <select id="pd-alt-course" style={ui.input} value={alt.courseId} onChange={e => setAlt(a => ({ ...a, courseId: e.target.value }))}>
                      <option value="">Select a course…</option>
                      {altProvider.courses.filter(c => c.id !== proposal.courseId).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <FieldLabel htmlFor="pd-note">{action === 'declined' ? 'Reason' : 'Note (optional)'}</FieldLabel>
              <textarea id="pd-note" style={{ ...ui.textarea, minHeight: '70px', background: '#ffffff' }} value={note} onChange={e => setNote(e.target.value)} placeholder={notePlaceholder(action)} />
              {error && <div role="alert" style={styles.error}>{error}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button style={ui.secondaryBtn} onClick={() => setAction(null)}>Cancel</button>
                <button style={action === 'declined' || action === 'withdrawn' ? { ...ui.dangerBtn, background: '#991b1b', color: '#ffffff', borderColor: '#991b1b' } : ui.primaryBtn} onClick={confirm}>
                  Confirm
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: '22px' }}>
        <div style={ui.label}>Activity</div>
        <ol style={styles.timeline}>
          {proposal.history.map((h, i) => {
            const meta = PROPOSAL_STATUS[h.action] || PROPOSAL_STATUS.sent;
            return (
              <li key={`${h.at}-${i}`} style={styles.timelineItem}>
                <span style={{ ...styles.dot, background: meta.color }} />
                <div style={{ fontSize: '13px', color: colors.navy }}>
                  <strong>{h.by}</strong> {ACTION_LABELS[h.action] || h.action}
                </div>
                <div style={{ fontSize: '11px', color: colors.faint, marginTop: '1px' }}>{formatDate(h.at, true)}</div>
                {h.meta && <div style={{ fontSize: '12px', color: colors.muted, marginTop: '4px' }}>{h.meta}</div>}
                {h.note && i > 0 && <div style={styles.historyNote}>“{h.note}”</div>}
              </li>
            );
          })}
        </ol>
      </div>
    </Modal>
  );
}

function adminActionsFor(status) {
  const sendAnother = {
    id: 'send_another',
    label: 'Send another option',
    icon: FiSend,
    style: 'primary',
    run: ({ proposal, onSendAnother, onClose }) => {
      onClose();
      onSendAnother(proposal);
    },
  };
  const withdraw = { id: 'withdrawn', label: 'Withdraw', icon: FiX, style: 'danger' };

  switch (status) {
    case 'sent':              return [withdraw];
    case 'more_options':      return [sendAnother, withdraw];
    case 'alternative':       return [{ id: 'meeting_requested', label: 'Agree and arrange meeting', icon: FiCheck, style: 'primary' }, sendAnother, withdraw];
    case 'meeting_requested': return [{ id: 'meeting_scheduled', label: 'Mark meeting scheduled', icon: FiCalendar, style: 'primary' }, withdraw];
    default:                  return [];
  }
}

function notePlaceholder(action) {
  switch (action) {
    case 'meeting_requested': return 'Anything the L&D team should prepare before the meeting?';
    case 'more_options':      return 'What should the other options look like? e.g. shorter, online, lower cost';
    case 'alternative':       return 'Why is this course a better fit?';
    case 'declined':          return 'e.g. Budget is already committed this quarter';
    case 'meeting_scheduled': return 'Location or meeting link';
    case 'withdrawn':         return 'Let the head of department know why';
    default:                  return '';
  }
}

function Info({ label, children }) {
  return (
    <div>
      <div style={{ ...ui.label, marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '13px', color: colors.navy }}>{children}</div>
    </div>
  );
}

const styles = {
  topRow:       { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  link:         { background: 'none', border: 'none', color: colors.gold, fontWeight: '700', fontSize: '12.5px', cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  grid:         { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px', padding: '16px', background: colors.soft, border: `1px solid ${colors.border}`, borderRadius: '12px' },
  noteBox:      { marginTop: '14px', padding: '14px 16px', borderLeft: `3px solid ${colors.gold}`, background: '#fffdf8', borderRadius: '0 10px 10px 0' },
  altBox:       { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '14px', padding: '14px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px' },
  actionArea:   { marginTop: '20px', padding: '16px', border: `1px solid ${colors.border}`, borderRadius: '12px' },
  form:         { marginTop: '14px', padding: '14px', background: colors.soft, borderRadius: '10px' },
  error:        { marginTop: '10px', padding: '9px 12px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '12.5px' },
  timeline:     { listStyle: 'none', margin: 0, padding: '0 0 0 18px', borderLeft: `2px solid ${colors.border}` },
  timelineItem: { position: 'relative', padding: '0 0 16px 6px' },
  dot:          { position: 'absolute', left: '-25px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', border: '2px solid #ffffff' },
  historyNote:  { marginTop: '6px', fontSize: '12.5px', color: colors.muted, fontStyle: 'italic', background: colors.soft, padding: '8px 10px', borderRadius: '8px' },
};

export default ProposalDetailModal;
