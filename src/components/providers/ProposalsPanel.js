import React, { useState } from 'react';
import { FiInbox, FiSend } from 'react-icons/fi';
import { OPEN_STATUSES, describeProposal, useProposals } from '../../context/ProposalsContext';
import { Monogram, StatusPill, colors, formatDate, timeAgo, ui } from './ui';

const NEEDS_ADMIN = ['more_options', 'alternative', 'meeting_requested'];

function ProposalsPanel({ onOpen, onNew }) {
  const { proposals, isHod } = useProposals();
  const [filter, setFilter] = useState('all');

  const needsAction = (p) => (isHod ? p.status === 'sent' : NEEDS_ADMIN.includes(p.status));

  const filters = [
    { id: 'all',    label: 'All',               test: () => true },
    { id: 'action', label: isHod ? 'Awaiting your response' : 'Needs your follow-up', test: needsAction },
    { id: 'open',   label: 'In progress',       test: p => OPEN_STATUSES.includes(p.status) },
    { id: 'closed', label: 'Closed',            test: p => !OPEN_STATUSES.includes(p.status) },
  ];
  const active = filters.find(f => f.id === filter);
  const rows = proposals.filter(active.test);

  const counts = {
    total: proposals.length,
    action: proposals.filter(needsAction).length,
    accepted: proposals.filter(p => ['meeting_requested', 'meeting_scheduled'].includes(p.status)).length,
    declined: proposals.filter(p => p.status === 'declined').length,
  };

  return (
    <div>
      <div style={styles.summaryRow}>
        {[
          [isHod ? 'Proposals received' : 'Proposals sent', counts.total],
          [isHod ? 'Awaiting your response' : 'Needs your follow-up', counts.action, colors.copper],
          ['Accepted', counts.accepted, '#15803d'],
          ['Declined', counts.declined, '#991b1b'],
        ].map(([label, value, accent]) => (
          <div key={label} style={styles.summaryTile}>
            <div style={{ ...styles.summaryValue, color: accent || colors.navy }}>{value}</div>
            <div style={styles.summaryLabel}>{label}</div>
          </div>
        ))}
      </div>

      <div style={styles.controls}>
        <div style={styles.segment} role="group" aria-label="Filter proposals">
          {filters.map(f => (
            <button
              key={f.id}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              style={{ ...styles.segmentBtn, ...(filter === f.id ? styles.segmentActive : {}) }}
            >
              {f.label}
            </button>
          ))}
        </div>
        {!isHod && (
          <button style={ui.primaryBtn} onClick={onNew}>
            <FiSend size={13} aria-hidden="true" /> New proposal
          </button>
        )}
      </div>

      <div style={{ ...ui.card, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            <thead>
              <tr>
                {['Training', isHod ? 'From' : 'Sent to', 'Sent', 'Status', 'Latest update', ''].map(h => (
                  <th key={h || 'action'} style={ui.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(p => {
                const { provider, course } = describeProposal(p);
                const unread = isHod ? p.unread.hod : p.unread.admin;
                const last = p.history[p.history.length - 1];
                return (
                  <tr
                    key={p.id}
                    className="tp-row"
                    style={{ cursor: 'pointer', ...(unread ? { background: '#fffbf3' } : {}) }}
                    onClick={() => onOpen(p.id)}
                  >
                    <td style={{ ...ui.td, minWidth: '280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span aria-label={unread ? 'Unread' : undefined} style={{ width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0, background: unread ? colors.copper : 'transparent' }} />
                        <Monogram text={provider.shortName} accent={provider.accent} size={36} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: unread ? '700' : '600' }}>{course.title}</div>
                          <div style={{ fontSize: '11.5px', color: colors.muted, marginTop: '2px' }}>{provider.name}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ ...ui.td, minWidth: '170px' }}>
                      <div style={{ fontWeight: '600', fontSize: '12.5px' }}>{isHod ? p.sentBy : p.hodName}</div>
                      <div style={{ fontSize: '11.5px', color: colors.muted }}>{isHod ? 'Learning & Development' : p.departmentName}</div>
                    </td>
                    <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{formatDate(p.sentAt)}</td>
                    <td style={ui.td}><StatusPill status={p.status} /></td>
                    <td style={{ ...ui.td, fontSize: '12px', color: colors.muted, maxWidth: '240px' }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {last.note || last.meta || '—'}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.faint, marginTop: '2px' }}>{last.by} · {timeAgo(last.at)}</div>
                    </td>
                    <td style={{ ...ui.td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {needsAction(p) ? (
                        <span style={{ ...ui.primaryBtn, padding: '6px 12px', fontSize: '12px', background: colors.copper }}>
                          {isHod ? 'Respond' : 'Follow up'}
                        </span>
                      ) : (
                        <span style={{ ...ui.secondaryBtn, padding: '6px 12px', fontSize: '12px' }}>View</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <div style={{ padding: '48px', textAlign: 'center', color: colors.faint }}>
            <FiInbox size={28} aria-hidden="true" />
            <div style={{ fontSize: '14px', marginTop: '8px' }}>
              {proposals.length === 0
                ? (isHod ? 'No proposals have been sent to your department yet.' : 'You have not sent any proposals yet.')
                : 'No proposals match this filter.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  summaryRow:   { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px', marginBottom: '18px' },
  summaryTile:  { background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '16px 18px' },
  summaryValue: { fontSize: '24px', fontWeight: '800', letterSpacing: '-0.5px' },
  summaryLabel: { fontSize: '11.5px', color: colors.muted, marginTop: '2px' },
  controls:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' },
  segment:      { display: 'flex', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '3px', gap: '2px', flexWrap: 'wrap' },
  segmentBtn:   { padding: '6px 12px', fontSize: '12px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '6px', cursor: 'pointer', color: colors.muted, fontFamily: 'Inter, sans-serif' },
  segmentActive:{ background: colors.navy, color: '#ffffff', fontWeight: '600' },
};

export default ProposalsPanel;
