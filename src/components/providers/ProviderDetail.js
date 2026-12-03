import React from 'react';
import { FiArrowLeft, FiGlobe, FiMail, FiPhone, FiSend, FiStar, FiUser } from 'react-icons/fi';
import { findProvider, providerStats } from '../../data/trainingProviders';
import { OPEN_STATUSES, useProposals } from '../../context/ProposalsContext';
import { Chip, Monogram, PersonAvatar, RakBadge, colors, formatDate, formatFee, ui } from './ui';

function ProviderDetail({ providerId, onBack, onSendProposal, onOpenProposal }) {
  const { proposals, isHod } = useProposals();
  const provider = findProvider(providerId);
  if (!provider) return null;

  const stats = providerStats(provider);
  const trainerName = (id) => provider.trainers.find(t => t.id === id)?.name || '—';
  const openProposals = proposals.filter(p => p.providerId === provider.id && OPEN_STATUSES.includes(p.status));
  const proposalsFor = (courseId) => openProposals.filter(p => p.courseId === courseId);

  const rakTrainers   = provider.trainers.filter(t => t.rak);
  const otherTrainers = provider.trainers.filter(t => !t.rak);
  const rakCourses    = provider.courses.filter(c => c.rak);
  const otherCourses  = provider.courses.filter(c => !c.rak);

  return (
    <div>
      <button style={styles.back} onClick={onBack}>
        <FiArrowLeft size={14} aria-hidden="true" /> All training providers
      </button>

      {isHod && openProposals.length > 0 && (
        <div style={styles.hodBanner}>
          <FiSend size={15} aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <strong>{openProposals.length === 1 ? 'A course from this provider has' : `${openProposals.length} courses from this provider have`} been proposed to your department.</strong>
            <div style={{ fontSize: '12px', marginTop: '2px', opacity: 0.85 }}>Look for the highlighted rows below, or open the proposal to respond.</div>
          </div>
          <button style={{ ...ui.primaryBtn, background: colors.copper }} onClick={() => onOpenProposal(openProposals[0].id)}>
            Open proposal
          </button>
        </div>
      )}

      <div style={styles.hero}>
        <div style={{ ...styles.heroBand, background: `linear-gradient(90deg, ${colors.navy} 0%, ${provider.accent} 160%)` }} />
        <div style={styles.heroMain}>
          <Monogram text={provider.shortName} accent={provider.accent} size={72} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={styles.heroName}>{provider.name}</h2>
              {stats.workedWithRak && <RakBadge />}
            </div>
            <div style={styles.heroMeta}>
              {provider.city} · {provider.accreditation} · Established {provider.founded}
            </div>
            <p style={styles.heroDesc}>{provider.description}</p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {provider.categories.map(c => <Chip key={c} tone="navy">{c}</Chip>)}
            </div>
          </div>
          <div style={styles.contactCard}>
            <div style={ui.label}>Contact</div>
            <div style={{ fontSize: '13px', fontWeight: '700', color: colors.navy }}>{provider.contact.person}</div>
            <div style={{ fontSize: '11.5px', color: colors.muted, marginBottom: '10px' }}>{provider.contact.role}</div>
            <ContactLine icon={FiMail} text={provider.contact.email} />
            <ContactLine icon={FiPhone} text={provider.contact.phone} />
            <ContactLine icon={FiGlobe} text={provider.contact.website} />
            {!isHod && (
              <button style={{ ...ui.primaryBtn, width: '100%', justifyContent: 'center', marginTop: '12px' }} onClick={() => onSendProposal(provider.id)}>
                <FiSend size={13} aria-hidden="true" /> Send proposal
              </button>
            )}
          </div>
        </div>

        <div style={styles.heroStats}>
          {[
            ['Trainers', provider.trainers.length],
            ['Courses offered', provider.courses.length],
            ['Courses taken by RAK', stats.rakCourses],
            ['RAK learners trained', stats.learners],
            ['Average RAK rating', stats.avgRating ? `${stats.avgRating.toFixed(1)} / 5` : '—'],
            ['Last RAK session', formatDate(stats.lastRun)],
          ].map(([label, value]) => (
            <div key={label} style={styles.heroStat}>
              <div style={{ fontSize: '18px', fontWeight: '800', color: colors.navy }}>{value}</div>
              <div style={{ fontSize: '11px', color: colors.muted, marginTop: '2px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <Section title="Trainers" count={provider.trainers.length}>
        <Group title="Have trained RAK Properties staff" count={rakTrainers.length} highlight empty="None of this provider's trainers have worked with RAK Properties yet.">
          <div style={styles.trainerGrid}>
            {rakTrainers.map(t => <TrainerCard key={t.id} trainer={t} />)}
          </div>
        </Group>
        <Group title="Other trainers at this institute" count={otherTrainers.length} empty="All trainers at this institute have worked with RAK Properties.">
          <div style={styles.trainerGrid}>
            {otherTrainers.map(t => <TrainerCard key={t.id} trainer={t} />)}
          </div>
        </Group>
      </Section>

      <Section title="Trainings" count={provider.courses.length}>
        <Group title="Taken by RAK Properties" count={rakCourses.length} highlight empty="RAK Properties has not taken any course from this provider yet.">
          <CourseTable
            courses={rakCourses}
            showHistory
            trainerName={trainerName}
            proposalsFor={proposalsFor}
            isHod={isHod}
            onSend={courseId => onSendProposal(provider.id, courseId)}
            onOpenProposal={onOpenProposal}
          />
        </Group>
        <Group title="Other trainings at this institute" count={otherCourses.length} empty="RAK Properties has taken every course this provider offers.">
          <CourseTable
            courses={otherCourses}
            trainerName={trainerName}
            proposalsFor={proposalsFor}
            isHod={isHod}
            onSend={courseId => onSendProposal(provider.id, courseId)}
            onOpenProposal={onOpenProposal}
          />
        </Group>
      </Section>
    </div>
  );
}

function ContactLine({ icon: Icon, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: colors.muted, padding: '3px 0', wordBreak: 'break-all' }}>
      <Icon size={12} color={colors.gold} aria-hidden="true" style={{ flexShrink: 0 }} /> {text}
    </div>
  );
}

function Section({ title, count, children }) {
  return (
    <section style={{ ...ui.card, padding: '20px 22px', marginTop: '18px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
        <h3 style={ui.sectionTitle}>{title}</h3>
        <span style={{ fontSize: '12px', color: colors.faint }}>{count} in total</span>
      </div>
      {children}
    </section>
  );
}

function Group({ title, count, highlight, empty, children }) {
  return (
    <div style={{ marginTop: '18px' }}>
      <div style={styles.groupHead}>
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: highlight ? colors.gold : '#cbd3db' }} />
        <span style={{ fontSize: '12px', fontWeight: '700', color: colors.navy, textTransform: 'uppercase', letterSpacing: '0.6px' }}>{title}</span>
        <span style={styles.groupCount}>{count}</span>
      </div>
      {count === 0
        ? <div style={styles.empty}>{empty}</div>
        : children}
    </div>
  );
}

function TrainerCard({ trainer }) {
  const worked = Boolean(trainer.rak);
  return (
    <div style={{ ...styles.trainerCard, ...(worked ? styles.trainerCardRak : {}) }}>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <PersonAvatar name={trainer.name} highlight={worked} size={42} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy }}>{trainer.name}</div>
          <div style={{ fontSize: '11.5px', color: colors.muted }}>{trainer.title}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', margin: '12px 0 10px' }}>
        {trainer.expertise.map(e => <Chip key={e}>{e}</Chip>)}
      </div>
      <div style={{ fontSize: '11.5px', color: colors.muted }}>
        {trainer.years} years' experience · {trainer.languages.join(', ')}
      </div>
      {worked && (
        <div style={styles.trainerRak}>
          <span><strong>{trainer.rak.sessions}</strong> RAK session{trainer.rak.sessions === 1 ? '' : 's'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <FiStar size={11} color={colors.gold} aria-hidden="true" /> {trainer.rak.rating.toFixed(1)}
          </span>
          <span>Last: {formatDate(trainer.rak.lastSession)}</span>
        </div>
      )}
    </div>
  );
}

function CourseTable({ courses, showHistory, trainerName, proposalsFor, isHod, onSend, onOpenProposal }) {
  const headers = ['Course', 'Trainer', 'Duration', 'Format', 'Fee per person', ...(showHistory ? ['RAK history'] : []), ''];
  return (
    <div style={{ border: `1px solid ${colors.border}`, borderRadius: '10px', overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '820px' }}>
          <thead>
            <tr>{headers.map(h => <th key={h || 'action'} style={ui.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {courses.map(course => {
              const related = proposalsFor(course.id);
              const proposedToMe = isHod && related.length > 0;
              return (
                <tr key={course.id} className="tp-row" style={proposedToMe ? { background: '#fdf6ea' } : undefined}>
                  <td style={{ ...ui.td, minWidth: '230px' }}>
                    <div style={{ fontWeight: '600' }}>{course.title}</div>
                    <div style={{ fontSize: '11px', color: colors.faint, marginTop: '2px' }}>{course.category}</div>
                    {proposedToMe && (
                      <div style={styles.proposedTag}>
                        <FiSend size={10} aria-hidden="true" /> Proposed to your department by {related[0].sentBy}
                      </div>
                    )}
                  </td>
                  <td style={{ ...ui.td, fontSize: '12.5px', color: colors.muted }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FiUser size={12} aria-hidden="true" /> {trainerName(course.trainerId)}
                    </span>
                  </td>
                  <td style={{ ...ui.td, fontSize: '12.5px' }}>{course.days} day{course.days === 1 ? '' : 's'}</td>
                  <td style={{ ...ui.td, fontSize: '12.5px' }}>{course.mode}</td>
                  <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{formatFee(course.fee)}</td>
                  {showHistory && (
                    <td style={{ ...ui.td, fontSize: '12px', color: colors.muted, whiteSpace: 'nowrap' }}>
                      <div><strong style={{ color: colors.navy }}>{course.rak.runs}</strong> run{course.rak.runs === 1 ? '' : 's'} · {course.rak.learners} learners</div>
                      <div style={{ marginTop: '2px' }}>
                        <FiStar size={11} color={colors.gold} aria-hidden="true" /> {course.rak.rating.toFixed(1)} · last {formatDate(course.rak.lastRun)}
                      </div>
                    </td>
                  )}
                  <td style={{ ...ui.td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {isHod ? (
                      proposedToMe && (
                        <button style={{ ...ui.primaryBtn, padding: '7px 14px', fontSize: '12px', background: colors.copper }} onClick={() => onOpenProposal(related[0].id)}>
                          Review
                        </button>
                      )
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <button style={{ ...ui.secondaryBtn, padding: '7px 14px', fontSize: '12px' }} onClick={() => onSend(course.id)}>
                          <FiSend size={12} aria-hidden="true" /> Send proposal
                        </button>
                        {related.length > 0 && (
                          <span style={{ fontSize: '10.5px', color: colors.muted }}>
                            Open with {related.length} department{related.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  back:          { display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'none', border: 'none', color: colors.muted, fontSize: '13px', fontWeight: '600', cursor: 'pointer', padding: '0 0 14px', fontFamily: 'Inter, sans-serif' },
  hodBanner:     { display: 'flex', alignItems: 'center', gap: '14px', background: '#fbefe9', border: '1px solid #f0d3c7', color: '#7a3b27', borderRadius: '12px', padding: '14px 18px', marginBottom: '16px', fontSize: '13px' },
  hero:          { position: 'relative', background: '#ffffff', border: `1px solid ${colors.border}`, borderRadius: '14px', overflow: 'hidden' },
  heroBand:      { height: '6px' },
  heroMain:      { display: 'flex', gap: '20px', padding: '22px 24px', alignItems: 'flex-start', flexWrap: 'wrap' },
  heroName:      { fontSize: '22px', fontWeight: '800', color: colors.navy, margin: 0, letterSpacing: '-0.3px' },
  heroMeta:      { fontSize: '12.5px', color: colors.muted, marginTop: '4px' },
  heroDesc:      { fontSize: '13px', color: colors.muted, lineHeight: 1.6, margin: '12px 0 14px', maxWidth: '640px' },
  contactCard:   { width: '250px', background: colors.soft, border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '16px' },
  heroStats:     { display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', borderTop: `1px solid ${colors.border}` },
  heroStat:      { padding: '14px 18px', borderRight: `1px solid ${colors.border}` },
  groupHead:     { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' },
  groupCount:    { fontSize: '11px', fontWeight: '700', color: colors.muted, background: '#f2f4f6', padding: '1px 8px', borderRadius: '10px' },
  empty:         { padding: '18px', border: `1px dashed ${colors.border}`, borderRadius: '10px', fontSize: '12.5px', color: colors.faint, textAlign: 'center' },
  trainerGrid:   { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' },
  trainerCard:   { border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '16px', background: '#ffffff' },
  trainerCardRak:{ borderColor: '#f0dfbd', background: '#fffdf8' },
  trainerRak:    { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 10px', whiteSpace: 'nowrap', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f0dfbd', fontSize: '11.5px', color: '#8a6420' },
  proposedTag:   { display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '6px', background: colors.copper, color: '#ffffff', padding: '3px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '600' },
};

export default ProviderDetail;
