import React, { useCallback, useEffect, useState } from 'react';
import { FiArchive, FiArrowLeft, FiEdit2, FiGlobe, FiMail, FiPhone, FiPlus, FiSend, FiStar, FiUser, FiX } from 'react-icons/fi';
import api from '../../api';
import { OPEN_STATUSES, useProposals } from '../../context/ProposalsContext';
import ProviderFormModal, { CatalogueCourseModal, TrainerFormModal } from './ProviderFormModal';
import {
  Chip, LoadingBlock, Modal, Monogram, Notice, PersonAvatar, RakBadge,
  accentFor, colors, formatDate, formatDays, formatFee, formatRating, providerMark, ui,
} from './ui';

function ProviderDetail({ providerId, onBack, onSendProposal, onOpenProposal }) {
  const { proposals, isHod, isAdmin, setToast } = useProposals();
  const [provider, setProvider] = useState(null);
  const [error,    setError]    = useState('');
  const [editing,  setEditing]  = useState(null);
  const [confirm,  setConfirm]  = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getProvider(providerId);
      if (!data || data.error) throw new Error(data?.error || 'Could not load this provider.');
      setProvider(data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [providerId]);

  useEffect(() => { load(); }, [load]);

  if (error && !provider) {
    return (
      <div>
        <BackButton onBack={onBack} />
        <Notice>{error}</Notice>
      </div>
    );
  }
  if (!provider) return <LoadingBlock text="Loading provider…" />;

  const accent = accentFor(provider.id);
  const openProposals = proposals.filter(p => p.provider_id === provider.id && OPEN_STATUSES.includes(p.status));
  const proposalsFor = (courseId) => openProposals.filter(p => p.provider_course_id === courseId);

  const rakTrainers   = provider.trainers.filter(t => Number(t.rak_sessions) > 0);
  const otherTrainers = provider.trainers.filter(t => Number(t.rak_sessions) === 0);
  const rakCourses    = provider.courses.filter(c => Number(c.rak_runs) > 0);
  const otherCourses  = provider.courses.filter(c => Number(c.rak_runs) === 0);
  const meta = [provider.city, provider.accreditation].filter(Boolean).join(' · ');

  const closeEditor = (message) => {
    setEditing(null);
    if (message) setToast(message);
    load();
  };

  const runConfirmed = async () => {
    try {
      const result = await confirm.action();
      if (result?.error) throw new Error(result.error);
      const { afterArchive, done } = confirm;
      setConfirm(null);
      if (afterArchive) {
        setToast(`${provider.name} has been archived.`);
        onBack();
        return;
      }
      setToast(done);
      load();
    } catch (err) {
      setConfirm(c => ({ ...c, error: err.message }));
    }
  };

  const courseTableProps = {
    proposalsFor,
    isHod,
    isAdmin,
    onSend: courseId => onSendProposal(provider.id, courseId),
    onOpenProposal,
    onEdit: course => setEditing({ type: 'course', item: course }),
    onArchive: course => setConfirm({
      title: 'Remove course from catalogue',
      text: `"${course.title}" will no longer be offered for new proposals. Past courses and proposals keep their history.`,
      label: 'Remove course',
      done: 'Course removed from the catalogue.',
      action: () => api.archiveProviderCourse(provider.id, course.id),
    }),
  };

  const trainerProps = {
    isAdmin,
    onEdit: trainer => setEditing({ type: 'trainer', item: trainer }),
    onRemove: trainer => setConfirm({
      title: 'Remove trainer from provider',
      text: `${trainer.name} will be removed from ${provider.name}. Their past sessions remain in your records.`,
      label: 'Remove trainer',
      done: 'Trainer removed from this provider.',
      action: () => api.removeProviderTrainer(provider.id, trainer.id),
    }),
  };

  return (
    <div>
      <BackButton onBack={onBack} />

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
        <div style={{ ...styles.heroBand, background: `linear-gradient(90deg, ${colors.navy} 0%, ${accent} 160%)` }} />
        <div style={styles.heroMain}>
          <Monogram text={providerMark(provider)} accent={accent} size={72} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={styles.heroName}>{provider.name}</h2>
              {Number(provider.rak_runs) > 0 && <RakBadge />}
            </div>
            {meta && <div style={styles.heroMeta}>{meta}</div>}
            <p style={styles.heroDesc}>{provider.description || 'No description added yet.'}</p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(provider.categories || []).map(c => <Chip key={c} tone="navy">{c}</Chip>)}
            </div>
            {isAdmin && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                <button style={{ ...ui.secondaryBtn, padding: '7px 14px', fontSize: '12px' }} onClick={() => setEditing({ type: 'provider' })}>
                  <FiEdit2 size={12} aria-hidden="true" /> Edit provider
                </button>
                <button
                  style={{ ...ui.dangerBtn, padding: '7px 14px', fontSize: '12px' }}
                  onClick={() => setConfirm({
                    title: 'Archive training provider',
                    text: `${provider.name} will be hidden from the providers list. Past courses, proposals and history are kept.`,
                    label: 'Archive provider',
                    afterArchive: true,
                    action: () => api.archiveProvider(provider.id),
                  })}
                >
                  <FiArchive size={12} aria-hidden="true" /> Archive
                </button>
              </div>
            )}
          </div>
          <div style={styles.contactCard}>
            <div style={ui.label}>Contact</div>
            {provider.contact_person || provider.contact_email || provider.contact_phone || provider.website ? (
              <>
                {provider.contact_person && <div style={{ fontSize: '13px', fontWeight: '700', color: colors.navy }}>{provider.contact_person}</div>}
                {provider.contact_role && <div style={{ fontSize: '11.5px', color: colors.muted, marginBottom: '10px' }}>{provider.contact_role}</div>}
                {provider.contact_email && <ContactLine icon={FiMail} text={provider.contact_email} />}
                {provider.contact_phone && <ContactLine icon={FiPhone} text={provider.contact_phone} />}
                {provider.website && <ContactLine icon={FiGlobe} text={provider.website} />}
              </>
            ) : (
              <div style={{ fontSize: '12px', color: colors.faint }}>No contact details yet.</div>
            )}
            {isAdmin && provider.courses.length > 0 && (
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
            ['Courses taken by RAK', provider.rak_courses],
            ['RAK learners trained', provider.rak_learners],
            ['Average RAK rating', provider.rak_rating ? `${formatRating(provider.rak_rating)} / 5` : '—'],
            ['Last RAK session', formatDate(provider.last_run)],
          ].map(([label, value]) => (
            <div key={label} style={styles.heroStat}>
              <div style={{ fontSize: '18px', fontWeight: '800', color: colors.navy }}>{value}</div>
              <div style={{ fontSize: '11px', color: colors.muted, marginTop: '2px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <Section
        title="Trainers"
        count={provider.trainers.length}
        action={isAdmin && (
          <button style={{ ...ui.secondaryBtn, padding: '7px 14px', fontSize: '12px' }} onClick={() => setEditing({ type: 'trainer' })}>
            <FiPlus size={13} aria-hidden="true" /> Add trainer
          </button>
        )}
      >
        <Group title="Have trained RAK Properties staff" count={rakTrainers.length} highlight empty="None of this provider's trainers have worked with RAK Properties yet.">
          <div style={styles.trainerGrid}>
            {rakTrainers.map(t => <TrainerCard key={t.id} trainer={t} {...trainerProps} />)}
          </div>
        </Group>
        <Group title="Other trainers at this institute" count={otherTrainers.length} empty="No other trainers listed for this institute.">
          <div style={styles.trainerGrid}>
            {otherTrainers.map(t => <TrainerCard key={t.id} trainer={t} {...trainerProps} />)}
          </div>
        </Group>
      </Section>

      <Section
        title="Trainings"
        count={provider.courses.length}
        action={isAdmin && (
          <button style={{ ...ui.secondaryBtn, padding: '7px 14px', fontSize: '12px' }} onClick={() => setEditing({ type: 'course' })}>
            <FiPlus size={13} aria-hidden="true" /> Add course
          </button>
        )}
      >
        <Group title="Taken by RAK Properties" count={rakCourses.length} highlight empty="RAK Properties has not taken any course from this provider yet.">
          <CourseTable courses={rakCourses} showHistory {...courseTableProps} />
        </Group>
        <Group title="Other trainings at this institute" count={otherCourses.length} empty="No other courses listed for this institute.">
          <CourseTable courses={otherCourses} {...courseTableProps} />
        </Group>
      </Section>

      {editing?.type === 'provider' && (
        <ProviderFormModal provider={provider} onClose={() => setEditing(null)} onSaved={() => closeEditor('Provider details saved.')} />
      )}
      {editing?.type === 'trainer' && (
        <TrainerFormModal providerId={provider.id} trainer={editing.item} onClose={() => setEditing(null)} onSaved={() => closeEditor('Trainer saved.')} />
      )}
      {editing?.type === 'course' && (
        <CatalogueCourseModal providerId={provider.id} course={editing.item} trainers={provider.trainers} onClose={() => setEditing(null)} onSaved={() => closeEditor('Course saved.')} />
      )}

      {confirm && (
        <Modal
          title={confirm.title}
          onClose={() => setConfirm(null)}
          width={460}
          footer={(
            <>
              <button style={ui.secondaryBtn} onClick={() => setConfirm(null)}>Cancel</button>
              <button style={{ ...ui.dangerBtn, background: '#991b1b', color: '#ffffff', border: '1.5px solid #991b1b' }} onClick={runConfirmed}>{confirm.label}</button>
            </>
          )}
        >
          <p style={{ fontSize: '13.5px', color: colors.muted, lineHeight: 1.6, margin: 0 }}>{confirm.text}</p>
          {confirm.error && <Notice>{confirm.error}</Notice>}
        </Modal>
      )}
    </div>
  );
}

function BackButton({ onBack }) {
  return (
    <button style={styles.back} onClick={onBack}>
      <FiArrowLeft size={14} aria-hidden="true" /> All training providers
    </button>
  );
}

function ContactLine({ icon: Icon, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: colors.muted, padding: '3px 0', wordBreak: 'break-all' }}>
      <Icon size={12} color={colors.gold} aria-hidden="true" style={{ flexShrink: 0 }} /> {text}
    </div>
  );
}

function Section({ title, count, action, children }) {
  return (
    <section style={{ ...ui.card, padding: '20px 22px', marginTop: '18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <h3 style={ui.sectionTitle}>{title}</h3>
          <span style={{ fontSize: '12px', color: colors.faint }}>{count} in total</span>
        </div>
        {action}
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
      {count === 0 ? <div style={styles.empty}>{empty}</div> : children}
    </div>
  );
}

function IconButton({ label, onClick, children, danger }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{ ...styles.iconBtn, color: danger ? '#991b1b' : colors.muted }}
    >
      {children}
    </button>
  );
}

function TrainerCard({ trainer, isAdmin, onEdit, onRemove }) {
  const worked = Number(trainer.rak_sessions) > 0;
  const details = [
    trainer.years_experience ? `${trainer.years_experience} years' experience` : null,
    (trainer.languages || []).join(', ') || null,
  ].filter(Boolean).join(' · ');

  return (
    <div style={{ ...styles.trainerCard, ...(worked ? styles.trainerCardRak : {}) }}>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <PersonAvatar name={trainer.name} highlight={worked} size={42} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy }}>{trainer.name}</div>
          <div style={{ fontSize: '11.5px', color: colors.muted }}>{trainer.title || 'Trainer'}</div>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '2px', alignSelf: 'flex-start' }}>
            <IconButton label={`Edit ${trainer.name}`} onClick={() => onEdit(trainer)}><FiEdit2 size={13} /></IconButton>
            <IconButton label={`Remove ${trainer.name}`} onClick={() => onRemove(trainer)} danger><FiX size={14} /></IconButton>
          </div>
        )}
      </div>
      {(trainer.expertise || []).length > 0 && (
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '12px' }}>
          {trainer.expertise.map(e => <Chip key={e}>{e}</Chip>)}
        </div>
      )}
      {details && <div style={{ fontSize: '11.5px', color: colors.muted, marginTop: '10px' }}>{details}</div>}
      {worked && (
        <div style={styles.trainerRak}>
          <span><strong>{trainer.rak_sessions}</strong> RAK session{Number(trainer.rak_sessions) === 1 ? '' : 's'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <FiStar size={11} color={colors.gold} aria-hidden="true" /> {formatRating(trainer.rak_rating)}
          </span>
          <span>Last: {formatDate(trainer.last_session)}</span>
        </div>
      )}
    </div>
  );
}

function CourseTable({ courses, showHistory, proposalsFor, isHod, isAdmin, onSend, onOpenProposal, onEdit, onArchive }) {
  const headers = ['Course', 'Trainer', 'Duration', 'Format', 'Fee per person', ...(showHistory ? ['RAK history'] : []), ''];
  return (
    <div style={{ border: `1px solid ${colors.border}`, borderRadius: '10px', overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '860px' }}>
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
                    {course.category && <div style={{ fontSize: '11px', color: colors.faint, marginTop: '2px' }}>{course.category}</div>}
                    {proposedToMe && (
                      <div style={styles.proposedTag}>
                        <FiSend size={10} aria-hidden="true" /> Proposed to your department by {related[0].sent_by_name}
                      </div>
                    )}
                  </td>
                  <td style={{ ...ui.td, fontSize: '12.5px', color: colors.muted }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FiUser size={12} aria-hidden="true" /> {course.trainer_name || 'Not assigned'}
                    </span>
                  </td>
                  <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{formatDays(course.duration_days)}</td>
                  <td style={{ ...ui.td, fontSize: '12.5px' }}>{course.delivery_mode}</td>
                  <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{formatFee(course.fee)}</td>
                  {showHistory && (
                    <td style={{ ...ui.td, fontSize: '12px', color: colors.muted, whiteSpace: 'nowrap' }}>
                      <div><strong style={{ color: colors.navy }}>{course.rak_runs}</strong> run{Number(course.rak_runs) === 1 ? '' : 's'} · {course.rak_learners} learners</div>
                      <div style={{ marginTop: '2px' }}>
                        <FiStar size={11} color={colors.gold} aria-hidden="true" /> {formatRating(course.rak_rating)} · last {formatDate(course.last_run)}
                      </div>
                    </td>
                  )}
                  <td style={{ ...ui.td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {isHod && proposedToMe && (
                      <button style={{ ...ui.primaryBtn, padding: '7px 14px', fontSize: '12px', background: colors.copper }} onClick={() => onOpenProposal(related[0].id)}>
                        Review
                      </button>
                    )}
                    {isAdmin && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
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
                        <IconButton label={`Edit ${course.title}`} onClick={() => onEdit(course)}><FiEdit2 size={13} /></IconButton>
                        <IconButton label={`Remove ${course.title}`} onClick={() => onArchive(course)} danger><FiX size={14} /></IconButton>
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
  trainerGrid:   { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' },
  trainerCard:   { border: `1px solid ${colors.border}`, borderRadius: '12px', padding: '16px', background: '#ffffff' },
  trainerCardRak:{ border: '1px solid #f0dfbd', background: '#fffdf8' },
  trainerRak:    { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 10px', whiteSpace: 'nowrap', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f0dfbd', fontSize: '11.5px', color: '#8a6420' },
  proposedTag:   { display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '6px', background: colors.copper, color: '#ffffff', padding: '3px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '600' },
  iconBtn:       { background: 'none', border: 'none', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center' },
};

export default ProviderDetail;
