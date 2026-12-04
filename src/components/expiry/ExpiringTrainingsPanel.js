import React, { useEffect, useRef, useState } from 'react';
import { FiAlertTriangle, FiBell, FiBellOff, FiCheckCircle, FiChevronRight } from 'react-icons/fi';
import { daysLeftText, formatExpiryDate, useExpiringTrainings } from '../../context/ExpiringTrainingsContext';
import { colors } from '../providers/ui';
import '../providers/providers.css';

const FILTERS = [
  { id: '30',      label: '30 days' },
  { id: '60',      label: '60 days' },
  { id: '90',      label: '90 days' },
  { id: 'expired', label: 'Expired' },
];

const matches = (item, filter) => (
  filter === 'expired' ? item.days_left < 0 : item.days_left >= 0 && item.days_left <= Number(filter)
);

const toneFor = (item) => {
  if (item.days_left < 0) return 'expired';
  if (item.alert_active || item.days_left <= 30) return 'soon';
  return 'later';
};

function ExpiringTrainingsPanel({ user, onNavigate }) {
  const { enabled, items, loading, markRead, focusId, setFocusId, setCourseSearch } = useExpiringTrainings();
  const isHod = user?.role === 'hod';
  const [filter, setFilter] = useState('60');
  const [highlightId, setHighlightId] = useState(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!focusId) return;
    const item = items.find(i => i.id === focusId);
    if (item) setFilter(item.days_left < 0 ? 'expired' : item.days_left <= 30 ? '30' : item.days_left <= 60 ? '60' : '90');
    setHighlightId(focusId);
    setFocusId(null);
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const timer = setTimeout(() => setHighlightId(null), 4000);
    return () => clearTimeout(timer);
  }, [focusId, items, setFocusId]);

  if (!enabled) return null;

  const counts = Object.fromEntries(FILTERS.map(f => [f.id, items.filter(i => matches(i, f.id)).length]));
  const rows = items.filter(i => matches(i, filter));

  const openCourse = (item) => {
    if (item.alert_active && !item.alert_read) markRead(item.id);
    setCourseSearch(item.title);
    onNavigate('courses');
  };

  return (
    <section ref={cardRef} style={styles.card} aria-label="Expiring mandatory trainings">
      <div style={styles.head}>
        <div>
          <h2 style={styles.title}>Expiring Mandatory Trainings</h2>
          <div style={styles.subtitle}>
            {isHod
              ? 'Mandatory training certificates of your department that expire soon.'
              : 'Mandatory training certificates that expire soon, so you can plan refresher sessions.'}
          </div>
        </div>
      </div>

      <div style={styles.toolbar}>
        <div style={styles.segment} role="group" aria-label="Filter expiring trainings">
          {FILTERS.map(f => (
            <button
              key={f.id}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              style={{ ...styles.segmentBtn, ...(filter === f.id ? styles.segmentActive : {}) }}
            >
              {f.id === 'expired' ? f.label : `Next ${f.label}`} ({counts[f.id]})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={styles.empty}>Loading…</div>
      ) : rows.length === 0 ? (
        <div style={styles.empty}>
          <FiCheckCircle size={24} aria-hidden="true" />
          <div style={{ marginTop: '6px' }}>
            {filter === 'expired'
              ? 'No mandatory trainings expired in the last 90 days.'
              : `No mandatory trainings expire in the next ${filter} days.`}
          </div>
        </div>
      ) : (
        <div style={styles.list}>
          {rows.map(item => {
            const tone = toneFor(item);
            const unread = item.alert_active && !item.alert_read;
            return (
              <button
                key={item.id}
                className="tp-row"
                style={{ ...styles.row, ...(unread ? styles.rowUnread : {}), ...(highlightId === item.id ? styles.rowHighlight : {}) }}
                onClick={() => openCourse(item)}
              >
                <span aria-label={unread ? 'New alert' : undefined} style={{ ...styles.dot, background: unread ? colors.copper : 'transparent' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: unread ? 800 : 700, color: colors.navy }}>{item.title}</div>
                  <div style={styles.meta}>
                    Expires {formatExpiryDate(item.expiry_date)} · {item.attendees} attendee{item.attendees === 1 ? '' : 's'}
                    {isHod ? ' from your department' : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ ...styles.days, ...styles[`days_${tone}`] }}>
                    {tone === 'expired' && <FiAlertTriangle size={12} aria-hidden="true" style={{ marginRight: '4px', verticalAlign: '-1px' }} />}
                    {daysLeftText(item.days_left)}
                  </div>
                  {!isHod && (
                    <div style={styles.alertNote}>
                      {item.expiry_alert
                        ? <><FiBell size={11} aria-hidden="true" /> Alert {item.expiry_alert_days} days before</>
                        : <><FiBellOff size={11} aria-hidden="true" /> No alert</>}
                    </div>
                  )}
                </div>
                <FiChevronRight size={16} color={colors.faint} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

const styles = {
  card:          { background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '14px', padding: '20px 22px', marginBottom: '20px', fontFamily: 'Inter, sans-serif', scrollMarginTop: '16px' },
  head:          { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' },
  title:         { fontSize: '17px', fontWeight: '800', color: colors.navy, margin: 0 },
  subtitle:      { fontSize: '12.5px', color: colors.muted, marginTop: '3px' },
  toolbar:       { display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0 12px', flexWrap: 'wrap' },
  segment:       { display: 'flex', background: colors.soft, border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '3px', gap: '2px', flexWrap: 'wrap' },
  segmentBtn:    { padding: '5px 12px', fontSize: '12px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '6px', cursor: 'pointer', color: colors.muted, fontFamily: 'Inter, sans-serif' },
  segmentActive: { background: colors.navy, color: '#ffffff', fontWeight: '600' },
  empty:         { padding: '28px', textAlign: 'center', color: colors.faint, fontSize: '13px', border: `1px dashed ${colors.border}`, borderRadius: '10px' },
  list:          { display: 'flex', flexDirection: 'column', border: `1px solid ${colors.border}`, borderRadius: '10px', overflow: 'hidden' },
  row:           { display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 16px', background: '#ffffff', border: 'none', borderBottom: `1px solid ${colors.border}`, textAlign: 'left', cursor: 'pointer', width: '100%', fontFamily: 'Inter, sans-serif', transition: 'background 0.3s' },
  rowUnread:     { background: '#fffbf3' },
  rowHighlight:  { background: '#fdf3d7', boxShadow: `inset 3px 0 0 ${colors.gold}` },
  dot:           { width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0 },
  meta:          { fontSize: '12px', color: colors.muted, marginTop: '3px' },
  days:          { display: 'inline-block', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px' },
  days_expired:  { background: '#fee2e2', color: '#991b1b' },
  days_soon:     { background: '#fef3c7', color: '#a16207' },
  days_later:    { background: '#f1f5f9', color: colors.muted },
  alertNote:     { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', fontSize: '11px', color: colors.faint, marginTop: '4px' },
};

export default ExpiringTrainingsPanel;
