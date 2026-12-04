import React, { useEffect, useState } from 'react';
import { FiCheckCircle, FiChevronRight, FiInbox, FiPlus } from 'react-icons/fi';
import { isUnreadFor, useTrainingRequests } from '../../context/TrainingRequestsContext';
import { StatusPill, colors, timeAgo, ui } from '../providers/ui';
import RequestDetailModal from './RequestDetailModal';
import RequestTrainingModal from './RequestTrainingModal';
import { PRIORITY_STYLE, REQUEST_STATUS, formatDuration, formatTimeline } from './requestUi';
import '../providers/providers.css';

const PRIORITY_ORDER = { Urgent: 0, Normal: 1, Low: 2 };

const progressFor = (request, isHod) => {
  if (request.status === 'cancelled') return { text: 'Cancelled', tone: 'muted' };
  if (request.status === 'closed') return { text: 'Proposal accepted', tone: 'done' };
  const awaitingReview = Number(request.awaiting_review);
  const awaitingLd = Number(request.awaiting_ld);
  if (isHod) {
    if (awaitingReview > 0) return { text: `${awaitingReview} proposal${awaitingReview === 1 ? '' : 's'} to review`, tone: 'action' };
    if (awaitingLd > 0 || request.more_requested) return { text: 'Waiting for L&D', tone: 'muted' };
    return { text: Number(request.proposal_count) ? 'Waiting for L&D' : 'Waiting for proposals', tone: 'muted' };
  }
  if (request.more_requested) return { text: 'More proposals requested', tone: 'action' };
  if (awaitingLd > 0) return { text: `${awaitingLd} proposal${awaitingLd === 1 ? '' : 's'} need${awaitingLd === 1 ? 's' : ''} your update`, tone: 'action' };
  if (Number(request.proposal_count) === 0) return { text: 'New · share proposals', tone: 'action' };
  if (awaitingReview === 0) return { text: 'No open proposals · share more', tone: 'action' };
  return { text: `${awaitingReview} with the head of department`, tone: 'muted' };
};

function TrainingRequestsPanel() {
  const { requests, loading, isHod, isAdmin, focusId, setFocusId, toast } = useTrainingRequests();
  const [filter,  setFilter]  = useState('open');
  const [openId,  setOpenId]  = useState(null);
  const [asking,  setAsking]  = useState(false);

  useEffect(() => {
    if (!focusId) return;
    setOpenId(focusId);
    setFocusId(null);
  }, [focusId, setFocusId]);

  if (!isHod && !isAdmin) return null;

  const rows = requests
    .filter(r => (filter === 'open' ? r.status === 'open' : r.status !== 'open'))
    .sort((a, b) => {
      if (filter !== 'open') return new Date(b.updated_at) - new Date(a.updated_at);
      const ua = isUnreadFor(a, isHod) ? 0 : 1;
      const ub = isUnreadFor(b, isHod) ? 0 : 1;
      if (ua !== ub) return ua - ub;
      const pa = PRIORITY_ORDER[a.priority] ?? 1;
      const pb = PRIORITY_ORDER[b.priority] ?? 1;
      if (pa !== pb) return pa - pb;
      return new Date(b.created_at) - new Date(a.created_at);
    });

  const openCount = requests.filter(r => r.status === 'open').length;
  const actionCount = requests.filter(r => r.status === 'open' && progressFor(r, isHod).tone === 'action').length;

  return (
    <section style={styles.card} aria-label="Training requests">
      <div style={styles.head}>
        <div>
          <h2 style={styles.title}>{isHod ? 'Training requests' : 'Training Requests'}</h2>
          <div style={styles.subtitle}>
            {isHod
              ? 'Ask L&D for a training and review the proposals they share with you.'
              : 'Requests from heads of department. Share proposals and follow up on their responses.'}
          </div>
        </div>
        {isHod && (
          <button style={styles.requestBtn} onClick={() => setAsking(true)}>
            <FiPlus size={15} aria-hidden="true" /> Request a Training
          </button>
        )}
      </div>

      <div style={styles.toolbar}>
        <div style={styles.segment} role="group" aria-label="Filter requests">
          {[['open', `Open (${openCount})`], ['closed', 'Closed']].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              style={{ ...styles.segmentBtn, ...(filter === id ? styles.segmentActive : {}) }}
            >
              {label}
            </button>
          ))}
        </div>
        {actionCount > 0 && (
          <span style={styles.actionBadge}>{actionCount} need{actionCount === 1 ? 's' : ''} your attention</span>
        )}
      </div>

      {loading ? (
        <div style={styles.empty}>Loading requests…</div>
      ) : rows.length === 0 ? (
        <div style={styles.empty}>
          {filter === 'open' ? <FiInbox size={24} aria-hidden="true" /> : <FiCheckCircle size={24} aria-hidden="true" />}
          <div style={{ marginTop: '6px' }}>
            {filter === 'open'
              ? (isHod ? 'No open requests. Use "Request a Training" to ask L&D for one.' : 'No open training requests right now.')
              : 'No closed requests yet.'}
          </div>
        </div>
      ) : (
        <div style={styles.list}>
          {rows.map(request => {
            const unread = isUnreadFor(request, isHod);
            const progress = progressFor(request, isHod);
            const priority = PRIORITY_STYLE[request.priority] || PRIORITY_STYLE.Normal;
            return (
              <button key={request.id} className="tp-row" style={{ ...styles.row, ...(unread ? styles.rowUnread : {}) }} onClick={() => setOpenId(request.id)}>
                <span aria-label={unread ? 'New update' : undefined} style={{ ...styles.dot, background: unread ? colors.copper : 'transparent' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14px', fontWeight: unread ? 800 : 700, color: colors.navy }}>{request.title}</span>
                    {request.priority !== 'Normal' && (
                      <span style={{ ...styles.pill, background: priority.bg, color: priority.color }}>{request.priority}</span>
                    )}
                    {request.status !== 'open' && <StatusPill status={request.status} map={REQUEST_STATUS} />}
                  </div>
                  <div style={styles.meta}>
                    {!isHod && `${request.department_name} · ${request.requested_by_name} · `}
                    {formatTimeline(request)} · {formatDuration(request.duration_value, request.duration_unit)} · {request.participants} participants
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ ...styles.progress, ...(progress.tone === 'action' ? styles.progressAction : progress.tone === 'done' ? styles.progressDone : {}) }}>
                    {progress.text}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.faint, marginTop: '3px' }}>
                    {request.last_at ? `${request.last_by} · ${timeAgo(request.last_at)}` : timeAgo(request.created_at)}
                  </div>
                </div>
                <FiChevronRight size={16} color={colors.faint} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      {asking && <RequestTrainingModal onClose={() => setAsking(false)} />}
      {openId && <RequestDetailModal requestId={openId} onClose={() => setOpenId(null)} />}

      {toast && (
        <div className="tp-toast" role="status" style={styles.toast}>
          <FiCheckCircle size={16} color="#4ade80" aria-hidden="true" /> {toast}
        </div>
      )}
    </section>
  );
}

const styles = {
  card:          { background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '14px', padding: '20px 22px', marginBottom: '20px', fontFamily: 'Inter, sans-serif' },
  head:          { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' },
  title:         { fontSize: '17px', fontWeight: '800', color: colors.navy, margin: 0 },
  subtitle:      { fontSize: '12.5px', color: colors.muted, marginTop: '3px' },
  requestBtn:    { ...ui.primaryBtn, padding: '11px 20px', fontSize: '14px', background: colors.copper, boxShadow: '0 6px 16px rgba(175,95,70,0.25)' },
  toolbar:       { display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0 12px' },
  segment:       { display: 'flex', background: colors.soft, border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '3px', gap: '2px' },
  segmentBtn:    { padding: '5px 12px', fontSize: '12px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '6px', cursor: 'pointer', color: colors.muted, fontFamily: 'Inter, sans-serif' },
  segmentActive: { background: colors.navy, color: '#ffffff', fontWeight: '600' },
  actionBadge:   { fontSize: '11.5px', fontWeight: '700', color: colors.copper, background: '#fbefe9', padding: '4px 10px', borderRadius: '20px' },
  empty:         { padding: '28px', textAlign: 'center', color: colors.faint, fontSize: '13px', border: `1px dashed ${colors.border}`, borderRadius: '10px' },
  list:          { display: 'flex', flexDirection: 'column', border: `1px solid ${colors.border}`, borderRadius: '10px', overflow: 'hidden' },
  row:           { display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 16px', background: '#ffffff', border: 'none', borderBottom: `1px solid ${colors.border}`, textAlign: 'left', cursor: 'pointer', width: '100%', fontFamily: 'Inter, sans-serif' },
  rowUnread:     { background: '#fffbf3' },
  dot:           { width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0 },
  pill:          { padding: '2px 8px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '700' },
  meta:          { fontSize: '12px', color: colors.muted, marginTop: '3px' },
  progress:      { fontSize: '12px', fontWeight: '600', color: colors.muted },
  progressAction:{ color: colors.copper, fontWeight: '700' },
  progressDone:  { color: '#15803d', fontWeight: '700' },
  toast:         { position: 'fixed', bottom: '24px', right: '24px', zIndex: 1200, display: 'flex', alignItems: 'center', gap: '10px', maxWidth: '420px', background: colors.navy, color: '#ffffff', padding: '13px 18px', borderRadius: '10px', fontSize: '13px', boxShadow: '0 12px 32px rgba(5,28,44,0.3)' },
};

export default TrainingRequestsPanel;
