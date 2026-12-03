import React, { useEffect } from 'react';
import { PROPOSAL_STATUS } from '../../context/ProposalsContext';

export const colors = {
  navy: '#051c2c',
  gold: '#c8973a',
  copper: '#AF5F46',
  text: '#051c2c',
  muted: '#5a6878',
  faint: '#9baabb',
  border: '#e8ecf0',
  soft: '#f8f9fa',
  page: '#f2f4f6',
};

export const formatDate = (value, withTime = false) => {
  if (!value) return '—';
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  if (withTime) Object.assign(options, { hour: '2-digit', minute: '2-digit' });
  return new Date(value).toLocaleDateString('en-GB', options);
};

export const timeAgo = (value) => {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
};

export const formatFee = (fee) => `AED ${Number(fee || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const formatDays = (days) => `${days} day${Number(days) === 1 ? '' : 's'}`;

export const formatRating = (rating) => (rating === null || rating === undefined ? '—' : Number(rating).toFixed(1));

export const DELIVERY_MODES = ['Classroom', 'Live Online', 'In-House', 'Blended'];

export const PROVIDER_CATEGORIES = [
  'Leadership',
  'Sales',
  'Compliance',
  'Finance',
  'Health & Safety',
  'Customer Experience',
  'Digital Skills',
  'Real Estate',
  'Technical',
  'HR',
];

const ACCENTS = ['#c8973a', '#0369a1', '#7c3aed', '#15803d', '#AF5F46', '#0e7490', '#be185d', '#4f46e5'];

export const accentFor = (id) => ACCENTS[Math.abs(Number(id) || 0) % ACCENTS.length];

export const providerMark = (provider) => {
  if (provider?.short_name) return provider.short_name.toUpperCase().slice(0, 5);
  const words = (provider?.name || '').split(/\s+/).filter(w => w && !['of', 'and', '&', 'the'].includes(w.toLowerCase()));
  return words.slice(0, 3).map(w => w[0]).join('').toUpperCase() || '—';
};

export const initials = (name = '') =>
  name.replace(/^Dr\.\s*/, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

export function StatusPill({ status }) {
  const meta = PROPOSAL_STATUS[status] || PROPOSAL_STATUS.sent;
  return (
    <span style={{ background: meta.bg, color: meta.color, padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
      {meta.label}
    </span>
  );
}

export function RakBadge({ children = 'Worked with RAK Properties' }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#fdf6ea', color: '#8a6420', border: '1px solid #f0dfbd', padding: '3px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '700', whiteSpace: 'nowrap' }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: colors.gold }} />
      {children}
    </span>
  );
}

export function Chip({ children, tone = 'neutral' }) {
  const tones = {
    neutral: { background: '#f2f4f6', color: colors.muted },
    navy: { background: '#eef2f6', color: colors.navy },
  };
  return (
    <span style={{ ...tones[tone], padding: '3px 9px', borderRadius: '6px', fontSize: '11px', fontWeight: '500', whiteSpace: 'nowrap' }}>
      {children}
    </span>
  );
}

export function Monogram({ text, accent, size = 48 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size / 4, flexShrink: 0,
      background: colors.navy, color: '#ffffff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size / 3.6, fontWeight: '800', letterSpacing: '0.5px',
      boxShadow: `inset 0 -3px 0 ${accent || colors.gold}`,
    }}>
      {text}
    </div>
  );
}

export function PersonAvatar({ name, highlight, size = 38 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: highlight ? colors.navy : '#e8ecf0',
      color: highlight ? '#ffffff' : colors.navy,
      border: highlight ? `2px solid ${colors.gold}` : '2px solid #ffffff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size / 3.2, fontWeight: '700',
    }}>
      {initials(name)}
    </div>
  );
}

export function Modal({ title, subtitle, onClose, width = 560, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div style={ui.overlay} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} style={{ ...ui.modal, maxWidth: width }} onClick={e => e.stopPropagation()}>
        <div style={ui.modalHeader}>
          <div>
            <div style={ui.modalTitle}>{title}</div>
            {subtitle && <div style={{ fontSize: '12px', color: colors.muted, marginTop: '2px' }}>{subtitle}</div>}
          </div>
          <button style={ui.modalClose} onClick={onClose} aria-label="Close">×</button>
        </div>
        <div style={ui.modalBody}>{children}</div>
        {footer && <div style={ui.modalFooter}>{footer}</div>}
      </div>
    </div>
  );
}

export function Notice({ tone = 'error', children }) {
  const tones = {
    error: { background: '#fee2e2', color: '#991b1b' },
    info:  { background: '#eef6fb', color: '#0369a1' },
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} style={{ ...tones[tone], padding: '10px 12px', borderRadius: '8px', fontSize: '12.5px', marginTop: '12px' }}>
      {children}
    </div>
  );
}

export function LoadingBlock({ text = 'Loading…' }) {
  return (
    <div style={{ background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '48px', textAlign: 'center', color: colors.faint, fontSize: '13px' }}>
      {text}
    </div>
  );
}

export function FieldLabel({ children, htmlFor }) {
  return <label htmlFor={htmlFor} style={ui.label}>{children}</label>;
}

export const ui = {
  overlay:     { position: 'fixed', inset: 0, background: 'rgba(5,28,44,0.55)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' },
  modal:       { background: '#ffffff', borderRadius: '16px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(5,28,44,0.25)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '20px 24px', borderBottom: `1px solid ${colors.border}`, position: 'sticky', top: 0, background: '#ffffff', zIndex: 1 },
  modalTitle:  { fontSize: '18px', fontWeight: '700', color: colors.navy },
  modalClose:  { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: colors.faint, lineHeight: 1 },
  modalBody:   { padding: '20px 24px' },
  modalFooter: { padding: '14px 24px', borderTop: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' },
  label:       { fontSize: '11px', fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' },
  input:       { width: '100%', padding: '9px 12px', border: `1.5px solid ${colors.border}`, borderRadius: '8px', fontSize: '13px', outline: 'none', background: colors.soft, color: colors.navy, fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' },
  textarea:    { width: '100%', padding: '9px 12px', border: `1.5px solid ${colors.border}`, borderRadius: '8px', fontSize: '13px', outline: 'none', background: colors.soft, color: colors.navy, fontFamily: 'Inter, sans-serif', minHeight: '90px', resize: 'vertical', boxSizing: 'border-box' },
  primaryBtn:  { padding: '9px 20px', background: colors.navy, border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', color: '#ffffff', fontFamily: 'Inter, sans-serif', display: 'inline-flex', alignItems: 'center', gap: '7px' },
  secondaryBtn:{ padding: '9px 18px', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', color: colors.navy, fontFamily: 'Inter, sans-serif', display: 'inline-flex', alignItems: 'center', gap: '7px' },
  dangerBtn:   { padding: '9px 18px', background: '#fff5f5', border: '1.5px solid #fecaca', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', color: '#991b1b', fontFamily: 'Inter, sans-serif', display: 'inline-flex', alignItems: 'center', gap: '7px' },
  card:        { background: '#ffffff', borderRadius: '12px', border: `1px solid ${colors.border}` },
  sectionTitle:{ fontSize: '15px', fontWeight: '700', color: colors.navy, margin: 0 },
  th:          { padding: '11px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap', background: colors.navy },
  td:          { padding: '12px 16px', fontSize: '13px', color: colors.navy, verticalAlign: 'middle', borderBottom: '1px solid #f0f2f4' },
};
