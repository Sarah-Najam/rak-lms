import React, { useCallback, useEffect, useState } from 'react';
import {
  FiCalendar, FiCheck, FiClock, FiEdit3, FiExternalLink, FiFileText, FiList,
  FiSend, FiTarget, FiUsers, FiVideo, FiX, FiXCircle,
} from 'react-icons/fi';
import api from '../../api';
import { useTrainingRequests } from '../../context/TrainingRequestsContext';
import { FieldLabel, LoadingBlock, Modal, Notice, StatusPill, colors, formatDate, formatFee, ui } from '../providers/ui';
import ShareProposalsModal from './ShareProposalsModal';
import {
  EVENT_LABELS, FINAL_SHARE, PRIORITY_STYLE, REQUEST_STATUS, SHARE_STATUS,
  formatDay, formatDuration, formatTimeline,
} from './requestUi';

const HOD_SHARE_ACTIONS = [
  { id: 'accept',          label: 'Accept',              icon: FiCheck, style: 'primary' },
  { id: 'request_changes', label: 'Request changes',     icon: FiEdit3 },
  { id: 'request_meeting', label: 'Meet the trainer',    icon: FiVideo },
  { id: 'reject',          label: 'Reject',              icon: FiX,     style: 'danger' },
];

const PLACEHOLDERS = {
  accept:          'Optional message for L&D',
  reject:          'e.g. The cost is above our budget for this quarter',
  request_changes: 'Describe what should change, e.g. shorter sessions, a later date, a lower cost, more participants',
  request_meeting: 'e.g. I would like to understand the course outline before deciding',
  more:            'e.g. Please include at least one online option',
  cancel:          'e.g. The team has already completed a similar course',
  arranged:        'e.g. Met the trainer on Teams on Tuesday',
};

function RequestDetailModal({ requestId, onClose }) {
  const { isHod, isAdmin, markRead, run } = useTrainingRequests();
  const [request, setRequest] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(null);
  const [sharing, setSharing] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getTrainingRequest(requestId);
      if (!data || data.error) throw new Error(data?.error || 'Could not load this request.');
      setRequest(data);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, [requestId]);

  useEffect(() => {
    load();
    markRead(requestId);
  }, [load, markRead, requestId]);

  if (!request) {
    return (
      <Modal title="Training request" onClose={onClose} width={760}>
        {loadError ? <Notice>{loadError}</Notice> : <LoadingBlock text="Loading request…" />}
      </Modal>
    );
  }

  const open = request.status === 'open';
  const priority = PRIORITY_STYLE[request.priority] || PRIORITY_STYLE.Normal;

  const openForm = (kind, share = null) => setForm({ kind, share, note: '', duration: '', timeline: '', cost: '', error: '', saving: false });
  const setField = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value, error: '' }));

  const submitForm = async () => {
    const { kind, share } = form;
    const note = form.note.trim();
    if (['reject', 'request_changes'].includes(kind) && !note)
      return setForm(f => ({ ...f, error: kind === 'reject' ? 'Add a short reason so L&D understands the decision.' : 'Describe the changes you would like.' }));
    if (kind === 'request_changes' && form.cost !== '' && Number(form.cost) < 0)
      return setForm(f => ({ ...f, error: 'Cost cannot be negative.' }));

    setForm(f => ({ ...f, saving: true }));
    try {
      let result;
      let message;
      if (['accept', 'reject', 'request_changes', 'request_meeting'].includes(kind)) {
        result = await run(() => api.respondToSharedProposal(request.id, share.id, {
          action: kind,
          note,
          change_duration: form.duration.trim(),
          change_timeline: form.timeline.trim(),
          change_cost: form.cost === '' ? null : Number(form.cost),
        }), kind === 'accept' ? 'Proposal accepted. L&D has been notified.' : 'Your response has been sent to L&D.');
      } else if (kind === 'more') {
        result = await run(() => api.trainingRequestAction(request.id, 'request-more', { note }), 'L&D has been asked for more proposals.');
      } else if (kind === 'cancel') {
        result = await run(() => api.trainingRequestAction(request.id, 'cancel', { note }), 'Your request has been cancelled.');
      } else if (kind === 'arranged') {
        message = `${request.requested_by_name || 'The head of department'} has been notified.`;
        result = await run(() => api.updateSharedProposal(request.id, share.id, { note }), message);
      }
      setRequest(result);
      setForm(null);
    } catch (err) {
      setForm(f => ({ ...f, saving: false, error: err.message }));
    }
    return null;
  };

  const formTitle = {
    accept: 'Accept this proposal?',
    reject: 'Reject this proposal',
    request_changes: 'Request changes',
    request_meeting: 'Request a meeting with the trainer',
    more: 'Ask L&D for more proposals',
    cancel: 'Cancel this request?',
    arranged: 'Mark meeting as arranged',
  }[form?.kind];

  const formHint = {
    accept: 'The request will close and any other open proposals will be marked as not selected. This cannot be undone.',
    reject: 'Only this proposal will close. Other proposals stay open for review.',
    cancel: 'All open proposals will close and the request cannot be reopened.',
    arranged: 'The proposal goes back to the head of department for a decision.',
  }[form?.kind];

  return (
    <>
      <Modal title={request.title} subtitle={`Request #${request.id} · ${request.department_name}`} onClose={onClose} width={780}>
        <div style={styles.topRow}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusPill status={request.status} map={REQUEST_STATUS} />
            <span style={{ ...styles.pill, background: priority.bg, color: priority.color }}>{request.priority} priority</span>
            {request.more_requested && open && <span style={{ ...styles.pill, background: '#f3e8ff', color: '#7c3aed' }}>More proposals requested</span>}
          </div>
          <span style={{ fontSize: '12px', color: colors.muted }}>
            Requested by <strong style={{ color: colors.navy }}>{request.requested_by_name}</strong> · {formatDate(request.created_at, true)}
          </span>
        </div>

        <div style={styles.facts}>
          <Fact icon={FiCalendar} label="Timeline" value={formatTimeline(request)} />
          <Fact icon={FiClock} label="Duration" value={formatDuration(request.duration_value, request.duration_unit)} />
          <Fact icon={FiUsers} label="Participants" value={request.participants} />
          <Fact icon={FiVideo} label="Preferred format" value={request.preferred_format || 'No preference'} />
          <Fact icon={FiTarget} label="Target audience" value={request.target_audience || '—'} wide />
        </div>

        <div style={styles.objectives}>
          <div style={ui.label}>Objectives and requirements</div>
          <ol style={{ margin: 0, paddingLeft: '20px' }}>
            {request.objectives.map((o, i) => <li key={i} style={{ fontSize: '13px', color: colors.navy, lineHeight: 1.6 }}>{o}</li>)}
          </ol>
        </div>

        <div style={styles.sectionHead}>
          <h3 style={ui.sectionTitle}>Proposals <span style={{ fontSize: '12px', color: colors.faint, fontWeight: 500 }}>{request.proposals.length}</span></h3>
          {isAdmin && open && (
            <button style={ui.primaryBtn} onClick={() => setSharing({ mode: 'share' })}>
              <FiSend size={13} aria-hidden="true" /> Share proposals
            </button>
          )}
        </div>

        {request.proposals.length === 0 ? (
          <div style={styles.empty}>
            {open
              ? (isHod ? 'L&D has not shared any proposals yet. You will get a notification when they do.' : 'No proposals shared yet. Share one or more proposals from your library.')
              : 'No proposals were shared for this request.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {request.proposals.map((share, index) => {
              const final = FINAL_SHARE.includes(share.status);
              const accepted = share.status === 'accepted';
              const changes = [
                share.change_duration && `Duration: ${share.change_duration}`,
                share.change_timeline && `Timeline: ${share.change_timeline}`,
                share.change_cost !== null && share.change_cost !== undefined && `Cost: ${formatFee(share.change_cost)}`,
              ].filter(Boolean);
              return (
                <div key={share.id} style={{ ...styles.share, ...(accepted ? styles.shareAccepted : {}), ...(final && !accepted ? styles.shareFinal : {}) }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <div style={styles.shareNumber}>#{index + 1}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: colors.navy }}>{share.title}</span>
                        <StatusPill status={share.status} map={SHARE_STATUS} />
                      </div>
                      <div style={{ fontSize: '12px', color: colors.muted, marginTop: '4px' }}>
                        {[
                          share.provider_name,
                          share.training_name && `${share.training_name}${share.training_start ? ` (${formatDay(share.training_start)})` : ''}`,
                          share.cost !== null && share.cost !== undefined && `${formatFee(share.cost)} per person`,
                          share.duration_value && formatDuration(share.duration_value, share.duration_unit),
                        ].filter(Boolean).join(' · ')}
                      </div>
                      {share.notes && <div style={{ fontSize: '12px', color: colors.muted, marginTop: '4px', fontStyle: 'italic' }}>{share.notes}</div>}
                      {share.status === 'changes_requested' && changes.length > 0 && (
                        <div style={styles.changeBox}>Requested: {changes.join(' · ')}</div>
                      )}
                    </div>
                    <a href={share.file_url} target="_blank" rel="noreferrer" style={styles.viewBtn}>
                      <FiFileText size={13} aria-hidden="true" /> View PDF <FiExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>

                  {open && !final && isHod && share.status === 'shared' && (
                    <div style={styles.actions}>
                      {HOD_SHARE_ACTIONS.map(a => {
                        const base = a.style === 'primary' ? ui.primaryBtn : a.style === 'danger' ? ui.dangerBtn : ui.secondaryBtn;
                        return (
                          <button key={a.id} style={{ ...base, padding: '7px 13px', fontSize: '12px' }} onClick={() => openForm(a.id, share)}>
                            <a.icon size={12} aria-hidden="true" /> {a.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {open && isHod && ['changes_requested', 'meeting_requested'].includes(share.status) && (
                    <div style={styles.waiting}>
                      Waiting for L&D to {share.status === 'changes_requested' ? 'share a revised proposal' : 'arrange the meeting'}.
                      <button style={styles.linkBtn} onClick={() => openForm('accept', share)}>Accept anyway</button>
                      <button style={{ ...styles.linkBtn, color: '#991b1b' }} onClick={() => openForm('reject', share)}>Reject</button>
                    </div>
                  )}
                  {open && isAdmin && share.status === 'changes_requested' && (
                    <div style={styles.actions}>
                      <button style={{ ...ui.primaryBtn, padding: '7px 13px', fontSize: '12px' }} onClick={() => setSharing({ mode: 'revise', share })}>
                        <FiSend size={12} aria-hidden="true" /> Share revised proposal
                      </button>
                    </div>
                  )}
                  {open && isAdmin && share.status === 'meeting_requested' && (
                    <div style={styles.actions}>
                      <button style={{ ...ui.primaryBtn, padding: '7px 13px', fontSize: '12px' }} onClick={() => openForm('arranged', share)}>
                        <FiCheck size={12} aria-hidden="true" /> Mark meeting arranged
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {open && isHod && (
          <div style={styles.footerActions}>
            <button style={ui.secondaryBtn} onClick={() => openForm('more')}>
              <FiList size={13} aria-hidden="true" /> Request more proposals
            </button>
            <button style={ui.dangerBtn} onClick={() => openForm('cancel')}>
              <FiXCircle size={13} aria-hidden="true" /> Cancel request
            </button>
          </div>
        )}

        <div style={{ marginTop: '22px' }}>
          <div style={ui.label}>Activity</div>
          <ol style={styles.timeline}>
            {request.events.map(event => (
              <li key={event.id} style={styles.timelineItem}>
                <span style={styles.dot} />
                <div style={{ fontSize: '13px', color: colors.navy }}>
                  <strong>{event.user_name}</strong> {EVENT_LABELS[event.action] || event.action}
                  {event.proposal_title && !['shared', 'revised'].includes(event.action) && <span style={{ color: colors.muted }}> · {event.proposal_title}</span>}
                </div>
                <div style={{ fontSize: '11px', color: colors.faint, marginTop: '1px' }}>{formatDate(event.created_at, true)}</div>
                {event.meta && <div style={{ fontSize: '12px', color: colors.muted, marginTop: '4px' }}>{event.meta}</div>}
                {event.note && <div style={styles.historyNote}>“{event.note}”</div>}
              </li>
            ))}
          </ol>
        </div>
      </Modal>

      {form && (
        <Modal
          title={formTitle}
          subtitle={form.share ? form.share.title : request.title}
          onClose={() => setForm(null)}
          width={520}
          footer={(
            <>
              <button style={ui.secondaryBtn} onClick={() => setForm(null)} disabled={form.saving}>Back</button>
              <button
                style={['reject', 'cancel'].includes(form.kind)
                  ? { ...ui.dangerBtn, background: '#991b1b', color: '#ffffff', border: '1.5px solid #991b1b' }
                  : { ...ui.primaryBtn, opacity: form.saving ? 0.7 : 1 }}
                onClick={submitForm}
                disabled={form.saving}
              >
                {form.saving ? 'Saving…' : 'Confirm'}
              </button>
            </>
          )}
        >
          {formHint && <p style={{ fontSize: '13px', color: colors.muted, lineHeight: 1.6, margin: '0 0 14px' }}>{formHint}</p>}
          {form.kind === 'request_changes' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div>
                <label style={styles.subLabel} htmlFor="rc-duration">Duration</label>
                <input id="rc-duration" style={ui.input} value={form.duration} onChange={setField('duration')} maxLength={100} placeholder="e.g. 1 day" />
              </div>
              <div>
                <label style={styles.subLabel} htmlFor="rc-timeline">Timeline</label>
                <input id="rc-timeline" style={ui.input} value={form.timeline} onChange={setField('timeline')} maxLength={100} placeholder="e.g. Early April" />
              </div>
              <div>
                <label style={styles.subLabel} htmlFor="rc-cost">Cost per person (AED)</label>
                <input id="rc-cost" type="number" min="0" style={ui.input} value={form.cost} onChange={setField('cost')} placeholder="e.g. 2000" />
              </div>
            </div>
          )}
          <FieldLabel htmlFor="rf-note">
            {form.kind === 'reject' ? 'Reason *' : form.kind === 'request_changes' ? 'Describe the changes *' : 'Note (optional)'}
          </FieldLabel>
          <textarea id="rf-note" style={{ ...ui.textarea, minHeight: '80px' }} value={form.note} maxLength={600} onChange={setField('note')} placeholder={PLACEHOLDERS[form.kind]} />
          {form.error && <Notice>{form.error}</Notice>}
        </Modal>
      )}

      {sharing && (
        <ShareProposalsModal
          request={request}
          mode={sharing.mode}
          share={sharing.share}
          onClose={() => setSharing(null)}
          onDone={(result, message) => {
            setSharing(null);
            setRequest(result);
            run(async () => result, message);
          }}
        />
      )}
    </>
  );
}

function Fact({ icon: Icon, label, value, wide }) {
  return (
    <div style={{ gridColumn: wide ? 'span 2' : undefined }}>
      <div style={{ ...ui.label, display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
        <Icon size={11} aria-hidden="true" /> {label}
      </div>
      <div style={{ fontSize: '13px', color: colors.navy, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

const styles = {
  topRow:        { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' },
  pill:          { padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700' },
  facts:         { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px', padding: '16px', background: colors.soft, border: `1px solid ${colors.border}`, borderRadius: '12px' },
  objectives:    { marginTop: '14px', padding: '14px 16px', borderLeft: `3px solid ${colors.gold}`, background: '#fffdf8', borderRadius: '0 10px 10px 0' },
  sectionHead:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '22px 0 12px' },
  empty:         { padding: '22px', border: `1px dashed ${colors.border}`, borderRadius: '10px', fontSize: '13px', color: colors.faint, textAlign: 'center' },
  share:         { border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '14px 16px', background: '#ffffff' },
  shareAccepted: { border: '1.5px solid #86efac', background: '#f0fdf4' },
  shareFinal:    { background: colors.soft, opacity: 0.85 },
  shareNumber:   { width: '34px', height: '34px', borderRadius: '8px', background: colors.navy, color: '#ffffff', fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  changeBox:     { marginTop: '8px', padding: '7px 10px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', fontSize: '12px', color: '#9a3412' },
  viewBtn:       { ...ui.secondaryBtn, padding: '7px 12px', fontSize: '12px', textDecoration: 'none', whiteSpace: 'nowrap' },
  actions:       { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px', paddingTop: '12px', borderTop: `1px solid ${colors.border}` },
  waiting:       { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginTop: '12px', paddingTop: '12px', borderTop: `1px solid ${colors.border}`, fontSize: '12px', color: colors.muted },
  linkBtn:       { background: 'none', border: 'none', padding: 0, color: colors.navy, fontWeight: '700', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'Inter, sans-serif' },
  footerActions: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px' },
  subLabel:      { display: 'block', fontSize: '11.5px', color: colors.muted, marginBottom: '4px' },
  timeline:      { listStyle: 'none', margin: 0, padding: '0 0 0 18px', borderLeft: `2px solid ${colors.border}` },
  timelineItem:  { position: 'relative', padding: '0 0 14px 6px' },
  dot:           { position: 'absolute', left: '-25px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', border: '2px solid #ffffff', background: colors.gold },
  historyNote:   { marginTop: '6px', fontSize: '12.5px', color: colors.muted, fontStyle: 'italic', background: colors.soft, padding: '8px 10px', borderRadius: '8px' },
};

export default RequestDetailModal;
