import React, { useCallback, useEffect, useState } from 'react';
import { FiCheck, FiCornerUpRight, FiEdit3, FiList, FiRefreshCw, FiSend, FiX } from 'react-icons/fi';
import api from '../../api';
import { PROPOSAL_STATUS, useProposals } from '../../context/ProposalsContext';
import {
  DELIVERY_MODES, FieldLabel, LoadingBlock, Modal, Monogram, Notice, PersonAvatar, StatusPill,
  accentFor, colors, formatDate, formatDays, formatFee, providerMark, ui,
} from './ui';

const HOD_ACTIONS = [
  { id: 'meeting_requested', label: 'Accept and request meeting', icon: FiCheck, style: 'primary' },
  { id: 'changes_requested', label: 'Request changes',            icon: FiEdit3 },
  { id: 'more_options',      label: 'Ask for more options',       icon: FiList },
  { id: 'alternative',       label: 'Suggest an alternative',     icon: FiCornerUpRight },
  { id: 'declined',          label: 'Decline',                    icon: FiX, style: 'danger' },
];

const ACTION_LABELS = {
  sent:              'sent the proposal',
  revised:           'sent an updated proposal',
  meeting_requested: 'accepted and requested a meeting',
  changes_requested: 'requested changes',
  more_options:      'asked for more options',
  alternative:       'suggested an alternative course',
  declined:          'declined the proposal',
  withdrawn:         'withdrew the proposal',
};

const NOTE_PLACEHOLDERS = {
  meeting_requested: 'Optional message, e.g. "Please set up a Teams call this week."',
  changes_requested: 'Describe the changes, e.g. shorter duration, lower cost, online delivery, different dates or number of attendees.',
  more_options:      'What should the other options look like? e.g. shorter, online, lower cost',
  alternative:       'Why is this course a better fit?',
  declined:          'e.g. Budget is already committed this quarter',
  revised:           'Explain what changed, e.g. "The provider agreed to AED 2,000 for a one-day online session."',
  withdrawn:         'Let the head of department know why',
};

const adminActionsFor = (status) => {
  const sendAnother = { id: 'send_another', label: 'Send another option', icon: FiSend, style: 'primary' };
  const withdraw = { id: 'withdrawn', label: 'Withdraw', icon: FiX, style: 'danger' };
  switch (status) {
    case 'sent':              return [withdraw];
    case 'changes_requested': return [{ id: 'revised', label: 'Send updated proposal', icon: FiRefreshCw, style: 'primary' }, withdraw];
    case 'more_options':      return [sendAnother, withdraw];
    case 'alternative':       return [{ id: 'meeting_requested', label: 'Agree and request meeting', icon: FiCheck, style: 'primary' }, sendAnother, withdraw];
    case 'meeting_requested': return [withdraw];
    default:                  return [];
  }
};

const termsText = (days, fee, mode) =>
  [days ? formatDays(days) : null, fee !== null && fee !== undefined ? `${formatFee(fee)} per person` : null, mode]
    .filter(Boolean)
    .join(' · ');

function ProposalDetailModal({ proposalId, onClose, onSendAnother, onOpenProvider }) {
  const { isHod, respond, markRead } = useProposals();
  const [proposal, setProposal] = useState(null);
  const [loadError, setLoadError] = useState('');

  const [action, setAction] = useState(null);
  const [note,   setNote]   = useState('');
  const [terms,  setTerms]  = useState({ days: '', fee: '', mode: '' });
  const [alt,    setAlt]    = useState({ providerId: '', courseId: '' });
  const [providers,  setProviders]  = useState([]);
  const [altCourses, setAltCourses] = useState([]);
  const [error,  setError]  = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.getProposal(proposalId);
      if (!data || data.error) throw new Error(data?.error || 'Could not load this proposal.');
      setProposal(data);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, [proposalId]);

  useEffect(() => {
    load();
    markRead(proposalId);
  }, [load, markRead, proposalId]);

  useEffect(() => {
    if (action !== 'alternative' || providers.length) return;
    api.getProviders().then(data => {
      if (!Array.isArray(data)) return;
      setProviders(data);
      setAlt(a => ({ ...a, providerId: a.providerId || String(proposal?.provider_id || data[0]?.id || '') }));
    }).catch(() => {});
  }, [action, providers.length, proposal]);

  useEffect(() => {
    if (!alt.providerId) return;
    api.getProvider(alt.providerId)
      .then(data => !data?.error && setAltCourses(data.courses))
      .catch(() => {});
  }, [alt.providerId]);

  if (!proposal) {
    return (
      <Modal title="Proposal" onClose={onClose} width={680}>
        {loadError ? <Notice>{loadError}</Notice> : <LoadingBlock text="Loading proposal…" />}
      </Modal>
    );
  }

  const actions = isHod ? (proposal.status === 'sent' ? HOD_ACTIONS : []) : adminActionsFor(proposal.status);
  const requestedTerms = termsText(proposal.requested_days, proposal.requested_fee, proposal.requested_mode);

  const choose = (item) => {
    if (item.id === 'send_another') {
      onClose();
      onSendAnother(proposal);
      return;
    }
    setError('');
    setNote('');
    if (action === item.id) {
      setAction(null);
      return;
    }
    setAction(item.id);
    if (item.id === 'changes_requested') setTerms({ days: '', fee: '', mode: '' });
    if (item.id === 'revised') {
      setTerms({
        days: String(proposal.requested_days || proposal.duration_days),
        fee:  String(Number(proposal.requested_fee ?? proposal.fee)),
        mode: proposal.requested_mode || proposal.delivery_mode,
      });
    }
  };

  const confirm = async () => {
    const payload = { action, note: note.trim() };

    if (['declined', 'changes_requested'].includes(action) && !payload.note) {
      return setError(action === 'declined'
        ? 'Add a short reason so the sender understands the decision.'
        : 'Describe the changes you would like.');
    }
    if (action === 'alternative') {
      if (!alt.courseId) return setError('Select the course you would prefer.');
      payload.alternative_course_id = Number(alt.courseId);
    }
    if (action === 'changes_requested') {
      if (terms.days !== '' && !(Number(terms.days) >= 1)) return setError('Duration must be at least 1 day.');
      if (terms.fee !== '' && Number(terms.fee) < 0) return setError('Cost cannot be negative.');
      Object.assign(payload, {
        requested_days: terms.days === '' ? null : Number(terms.days),
        requested_fee:  terms.fee === '' ? null : Number(terms.fee),
        requested_mode: terms.mode || null,
      });
    }
    if (action === 'revised') {
      if (!(Number(terms.days) >= 1)) return setError('Duration must be at least 1 day.');
      if (terms.fee === '' || Number(terms.fee) < 0) return setError('Enter a valid fee.');
      Object.assign(payload, {
        proposed_days: Number(terms.days),
        proposed_fee:  Number(terms.fee),
        proposed_mode: terms.mode,
      });
    }

    setSaving(true);
    try {
      await respond(proposal.id, payload);
      setAction(null);
      setNote('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    return null;
  };

  const setTerm = (key) => (e) => setTerms(t => ({ ...t, [key]: e.target.value }));

  return (
    <Modal title={proposal.course_title} subtitle={`Proposal #${proposal.id} · ${proposal.provider_name}`} onClose={onClose} width={700}>
      <div style={styles.topRow}>
        <StatusPill status={proposal.status} />
        <button style={styles.link} onClick={() => onOpenProvider(proposal.provider_id)}>View provider</button>
      </div>

      <div style={styles.grid}>
        <Info label={isHod ? 'From' : 'Sent to'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PersonAvatar name={(isHod ? proposal.sent_by_name : proposal.hod_name) || proposal.department_name} size={28} />
            <div>
              <div style={{ fontWeight: '600' }}>{isHod ? proposal.sent_by_name : (proposal.hod_name || 'Head of Department')}</div>
              <div style={{ fontSize: '11px', color: colors.muted }}>{isHod ? 'Learning & Development' : proposal.department_name}</div>
            </div>
          </div>
        </Info>
        <Info label="Sent on">{formatDate(proposal.created_at, true)}</Info>
        <Info label="Trainer">{proposal.trainer_name || '—'}</Info>
        <Info label="Duration">{formatDays(proposal.duration_days)}</Info>
        <Info label="Format">{proposal.delivery_mode}</Info>
        <Info label="Fee per person">
          {formatFee(proposal.fee)}
          {Number(proposal.fee) !== Number(proposal.catalogue_fee) && (
            <div style={{ fontSize: '11px', color: colors.faint }}>Catalogue: {formatFee(proposal.catalogue_fee)}</div>
          )}
        </Info>
      </div>

      {proposal.note && (
        <div style={styles.noteBox}>
          <div style={ui.label}>Note from {proposal.sent_by_name}</div>
          <div style={{ fontSize: '13px', color: colors.navy, lineHeight: 1.6 }}>{proposal.note}</div>
        </div>
      )}

      {proposal.status === 'changes_requested' && (
        <div style={{ ...styles.infoBox, background: '#fff7ed', border: '1px solid #fed7aa' }}>
          <FiEdit3 size={18} color="#c2410c" aria-hidden="true" />
          <div>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#c2410c', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Changes requested</div>
            <div style={{ fontSize: '13px', color: colors.navy, marginTop: '3px' }}>{requestedTerms || 'See the note in the activity below.'}</div>
          </div>
        </div>
      )}

      {proposal.alternative_title && (
        <div style={styles.infoBox}>
          <Monogram text={providerMark({ name: proposal.alternative_provider_name })} accent={accentFor(proposal.alternative_provider_id)} size={38} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Suggested alternative</div>
            <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy, marginTop: '2px' }}>{proposal.alternative_title}</div>
            <div style={{ fontSize: '12px', color: colors.muted }}>{proposal.alternative_provider_name}</div>
          </div>
        </div>
      )}

      {proposal.status === 'meeting_requested' && (
        <div style={{ ...styles.infoBox, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <FiCheck size={18} color="#15803d" aria-hidden="true" />
          <div style={{ fontSize: '12.5px', color: colors.navy, lineHeight: 1.5 }}>
            {isHod
              ? `${proposal.sent_by_name} has been asked to arrange a meeting with you.`
              : 'The head of department would like to meet. Arrange the meeting on Teams, then enrol learners from Courses once the training is confirmed.'}
          </div>
        </div>
      )}

      {actions.length > 0 && (
        <div style={styles.actionArea}>
          <div style={ui.label}>{isHod ? 'Your response' : 'Next step'}</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {actions.map(a => {
              const base = a.style === 'primary' ? ui.primaryBtn : a.style === 'danger' ? ui.dangerBtn : ui.secondaryBtn;
              return (
                <button
                  key={a.id}
                  aria-pressed={action === a.id}
                  style={{ ...base, ...(action === a.id ? { boxShadow: `0 0 0 3px ${colors.gold}55` } : {}) }}
                  onClick={() => choose(a)}
                >
                  <a.icon size={13} aria-hidden="true" /> {a.label}
                </button>
              );
            })}
          </div>

          {action && (
            <div style={styles.form}>
              {(action === 'changes_requested' || action === 'revised') && (
                <div style={{ marginBottom: '12px' }}>
                  <FieldLabel>{action === 'revised' ? 'Updated terms' : 'Requested terms (fill in what you want changed)'}</FieldLabel>
                  <div style={styles.three}>
                    <div>
                      <label htmlFor="pd-days" style={styles.subLabel}>Duration (days)</label>
                      <input id="pd-days" type="number" min="1" style={styles.input} value={terms.days} onChange={setTerm('days')} placeholder={String(proposal.duration_days)} />
                    </div>
                    <div>
                      <label htmlFor="pd-fee" style={styles.subLabel}>{action === 'revised' ? 'Fee per person (AED)' : 'Cost per person (AED)'}</label>
                      <input id="pd-fee" type="number" min="0" style={styles.input} value={terms.fee} onChange={setTerm('fee')} placeholder={String(Number(proposal.fee))} />
                    </div>
                    <div>
                      <label htmlFor="pd-mode" style={styles.subLabel}>Format</label>
                      <select id="pd-mode" style={styles.input} value={terms.mode} onChange={setTerm('mode')}>
                        {action === 'changes_requested' && <option value="">No change</option>}
                        {DELIVERY_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {action === 'alternative' && (
                <div style={{ ...styles.two, marginBottom: '12px' }}>
                  <div>
                    <FieldLabel htmlFor="pd-alt-provider">Provider</FieldLabel>
                    <select id="pd-alt-provider" style={styles.input} value={alt.providerId} onChange={e => setAlt({ providerId: e.target.value, courseId: '' })}>
                      {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="pd-alt-course">Course you would prefer</FieldLabel>
                    <select id="pd-alt-course" style={styles.input} value={alt.courseId} onChange={e => setAlt(a => ({ ...a, courseId: e.target.value }))}>
                      <option value="">Select a course…</option>
                      {altCourses.filter(c => c.id !== proposal.provider_course_id).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <FieldLabel htmlFor="pd-note">
                {['declined', 'changes_requested'].includes(action) ? (action === 'declined' ? 'Reason *' : 'Describe the changes *') : 'Note (optional)'}
              </FieldLabel>
              <textarea id="pd-note" style={{ ...ui.textarea, minHeight: '70px', background: '#ffffff' }} value={note} maxLength={600} onChange={e => setNote(e.target.value)} placeholder={NOTE_PLACEHOLDERS[action]} />
              {error && <Notice>{error}</Notice>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button style={ui.secondaryBtn} onClick={() => setAction(null)} disabled={saving}>Cancel</button>
                <button
                  style={action === 'declined' || action === 'withdrawn'
                    ? { ...ui.dangerBtn, background: '#991b1b', color: '#ffffff', border: '1.5px solid #991b1b' }
                    : { ...ui.primaryBtn, opacity: saving ? 0.7 : 1 }}
                  onClick={confirm}
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Confirm'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: '22px' }}>
        <div style={ui.label}>Activity</div>
        <ol style={styles.timeline}>
          {proposal.events.map((event, i) => {
            const meta = PROPOSAL_STATUS[event.action] || PROPOSAL_STATUS.sent;
            return (
              <li key={event.id} style={styles.timelineItem}>
                <span style={{ ...styles.dot, background: meta.color }} />
                <div style={{ fontSize: '13px', color: colors.navy }}>
                  <strong>{event.user_name}</strong> {ACTION_LABELS[event.action] || event.action}
                </div>
                <div style={{ fontSize: '11px', color: colors.faint, marginTop: '1px' }}>{formatDate(event.created_at, true)}</div>
                {event.meta && <div style={{ fontSize: '12px', color: colors.muted, marginTop: '4px' }}>{event.meta}</div>}
                {event.note && i > 0 && <div style={styles.historyNote}>“{event.note}”</div>}
              </li>
            );
          })}
        </ol>
      </div>
    </Modal>
  );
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
  infoBox:      { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '14px', padding: '14px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px' },
  actionArea:   { marginTop: '20px', padding: '16px', border: `1px solid ${colors.border}`, borderRadius: '12px' },
  form:         { marginTop: '14px', padding: '14px', background: colors.soft, borderRadius: '10px' },
  two:          { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  three:        { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' },
  subLabel:     { display: 'block', fontSize: '11.5px', color: colors.muted, marginBottom: '4px' },
  input:        { ...ui.input, background: '#ffffff' },
  timeline:     { listStyle: 'none', margin: 0, padding: '0 0 0 18px', borderLeft: `2px solid ${colors.border}` },
  timelineItem: { position: 'relative', padding: '0 0 16px 6px' },
  dot:          { position: 'absolute', left: '-25px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', border: '2px solid #ffffff' },
  historyNote:  { marginTop: '6px', fontSize: '12.5px', color: colors.muted, fontStyle: 'italic', background: colors.soft, padding: '8px 10px', borderRadius: '8px' },
};

export default ProposalDetailModal;
