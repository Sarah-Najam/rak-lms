import React, { useMemo, useState } from 'react';
import { FiArrowRight, FiBookOpen, FiMapPin, FiSearch, FiStar, FiUsers } from 'react-icons/fi';
import { PROVIDER_CATEGORIES, TRAINING_PROVIDERS, providerStats } from '../../data/trainingProviders';
import { Chip, Monogram, RakBadge, colors, ui } from './ui';

const FILTERS = [
  { id: 'all', label: 'All providers' },
  { id: 'rak', label: 'Worked with RAK Properties' },
  { id: 'new', label: 'Not used yet' },
];

function ProviderDirectory({ onOpen }) {
  const [search,   setSearch]   = useState('');
  const [category, setCategory] = useState('');
  const [filter,   setFilter]   = useState('all');

  const providers = useMemo(() => TRAINING_PROVIDERS.map(p => ({ ...p, stats: providerStats(p) })), []);

  const summary = useMemo(() => ({
    providers: providers.length,
    partners: providers.filter(p => p.stats.workedWithRak).length,
    courses: providers.reduce((sum, p) => sum + p.courses.length, 0),
    trainers: providers.reduce((sum, p) => sum + p.trainers.length, 0),
  }), [providers]);

  const visible = providers.filter(p => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term
      || p.name.toLowerCase().includes(term)
      || p.courses.some(c => c.title.toLowerCase().includes(term))
      || p.trainers.some(t => t.name.toLowerCase().includes(term));
    const matchesCategory = !category || p.categories.includes(category);
    const matchesFilter = filter === 'all'
      || (filter === 'rak' && p.stats.workedWithRak)
      || (filter === 'new' && !p.stats.workedWithRak);
    return matchesSearch && matchesCategory && matchesFilter;
  });

  return (
    <div>
      <div style={styles.summaryRow}>
        {[
          ['Training providers', summary.providers],
          ['Worked with RAK Properties', summary.partners],
          ['Courses available', summary.courses],
          ['Trainers listed', summary.trainers],
        ].map(([label, value]) => (
          <div key={label} style={styles.summaryTile}>
            <div style={styles.summaryValue}>{value}</div>
            <div style={styles.summaryLabel}>{label}</div>
          </div>
        ))}
      </div>

      <div style={styles.controls}>
        <div style={styles.searchWrap}>
          <FiSearch size={14} color={colors.faint} aria-hidden="true" />
          <input
            style={styles.searchInput}
            placeholder="Search providers, courses or trainers"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search training providers"
          />
        </div>
        <select style={{ ...ui.input, width: '200px', background: '#ffffff' }} value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {PROVIDER_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div style={styles.segment} role="group" aria-label="Filter by history">
          {FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              style={{ ...styles.segmentBtn, ...(filter === f.id ? styles.segmentActive : {}) }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div style={{ ...ui.card, padding: '48px', textAlign: 'center', color: colors.faint, fontSize: '14px' }}>
          No training providers match your search.
        </div>
      ) : (
        <div style={styles.grid}>
          {visible.map(provider => (
            <ProviderCard key={provider.id} provider={provider} onOpen={() => onOpen(provider.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProviderCard({ provider, onOpen }) {
  const { stats } = provider;
  return (
    <button className="tp-card" style={styles.card} onClick={onOpen} aria-label={`Open ${provider.name}`}>
      <div style={{ ...styles.cardBand, background: `linear-gradient(90deg, ${colors.navy} 0%, ${provider.accent} 140%)` }} />

      <div style={styles.cardTop}>
        <Monogram text={provider.shortName} accent={provider.accent} size={52} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={styles.cardName}>{provider.name}</div>
          <div style={styles.cardMeta}>
            <FiMapPin size={11} aria-hidden="true" /> {provider.city} · {provider.accreditation}
          </div>
        </div>
      </div>

      <div style={{ minHeight: '24px', marginBottom: '12px' }}>
        {stats.workedWithRak
          ? <RakBadge>Worked with RAK Properties</RakBadge>
          : <span style={styles.newBadge}>New to RAK Properties</span>}
      </div>

      <p style={styles.cardDesc}>{provider.description}</p>

      <div style={styles.chipRow}>
        {provider.categories.map(c => <Chip key={c}>{c}</Chip>)}
      </div>

      <div style={styles.statsRow}>
        <Stat icon={FiUsers} value={provider.trainers.length} label="Trainers" />
        <Stat icon={FiBookOpen} value={provider.courses.length} label="Courses" />
        <Stat icon={FiStar} value={stats.avgRating ? stats.avgRating.toFixed(1) : '—'} label="RAK rating" />
      </div>

      <div style={styles.cardFooter}>
        <span style={{ fontSize: '11.5px', color: colors.muted }}>
          {stats.workedWithRak
            ? `${stats.rakCourses} course${stats.rakCourses === 1 ? '' : 's'} taken · ${stats.learners} learners`
            : 'No RAK Properties history yet'}
        </span>
        <span className="tp-card-cta" style={styles.cta}>
          View <FiArrowRight size={13} aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

function Stat({ icon: Icon, value, label }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px', fontWeight: '700', color: colors.navy }}>
        <Icon size={13} color={colors.gold} aria-hidden="true" /> {value}
      </div>
      <div style={{ fontSize: '10.5px', color: colors.faint, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>{label}</div>
    </div>
  );
}

const styles = {
  summaryRow:   { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px', marginBottom: '18px' },
  summaryTile:  { background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '16px 18px' },
  summaryValue: { fontSize: '24px', fontWeight: '800', color: colors.navy, letterSpacing: '-0.5px' },
  summaryLabel: { fontSize: '11.5px', color: colors.muted, marginTop: '2px' },
  controls:     { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '18px' },
  searchWrap:   { display: 'flex', alignItems: 'center', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '0 12px', gap: '8px', flex: '1 1 260px', maxWidth: '360px' },
  searchInput:  { border: 'none', outline: 'none', fontSize: '13px', padding: '10px 0', width: '100%', background: 'transparent', fontFamily: 'Inter, sans-serif' },
  segment:      { display: 'flex', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '3px', gap: '2px', marginLeft: 'auto' },
  segmentBtn:   { padding: '6px 12px', fontSize: '12px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '6px', cursor: 'pointer', color: colors.muted, fontFamily: 'Inter, sans-serif' },
  segmentActive:{ background: colors.navy, color: '#ffffff', fontWeight: '600' },
  grid:         { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '18px' },
  card:         { position: 'relative', textAlign: 'left', background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '14px', padding: '22px 20px 16px', cursor: 'pointer', overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif' },
  cardBand:     { position: 'absolute', top: 0, left: 0, right: 0, height: '4px' },
  cardTop:      { display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' },
  cardName:     { fontSize: '15.5px', fontWeight: '700', color: colors.navy, lineHeight: 1.3 },
  cardMeta:     { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: colors.muted, marginTop: '4px' },
  newBadge:     { display: 'inline-block', background: '#f2f4f6', color: colors.muted, padding: '3px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '600' },
  cardDesc:     { fontSize: '12.5px', color: colors.muted, lineHeight: 1.55, margin: '0 0 14px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '58px' },
  chipRow:      { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' },
  statsRow:     { display: 'flex', gap: '10px', padding: '14px 0', borderTop: `1px solid ${colors.border}`, borderBottom: `1px solid ${colors.border}`, marginTop: 'auto' },
  cardFooter:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' },
  cta:          { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: '700', color: colors.gold },
};

export default ProviderDirectory;
