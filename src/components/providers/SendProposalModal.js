import React, { useEffect, useMemo, useState } from 'react';
import { FiBell, FiMail, FiSend } from 'react-icons/fi';
import api from '../../api';
import { useProposals } from '../../context/ProposalsContext';
import {
  DELIVERY_MODES, FieldLabel, Modal, Monogram, Notice,
  accentFor, colors, formatDays, formatFee, formatRating, providerMark, ui,
} from './ui';

function SendProposalModal({ providerId, courseId, departmentId, followUpOf, onClose }) {
  const { sendProposal } = useProposals();

  const [providers,   setProviders]   = useState([]);
  const [departments, setDepartments] = useState([]);
  const [catalogue,   setCatalogue]   = useState(null);
  const [form, setForm] = useState({
    providerId:   providerId ? String(providerId) : '',
    courseId:     courseId ? String(courseId) : '',
    departmentId: departmentId ? String(departmentId) : '',
    days: '',
    fee: '',
    mode: '',
    note: '',
  });
  const [error,   setError]   = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.getProviders().then(data => Array.isArray(data) && setProviders(data)).catch(() => {});
    api.getDepartments().then(data => Array.isArray(data) && setDepartments(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.providerId) {
      setCatalogue(null);
      return;
    }
    let active = true;
    api.getProvider(form.providerId)
      .then(data => active && !data?.error && setCatalogue(data))
      .catch(() => {});
    return () => { active = false; };
  }, [form.providerId]);

  const course = catalogue?.courses.find(c => String(c.id) === form.courseId);
  const department = departments.find(d => String(d.id) === form.departmentId);

  useEffect(() => {
    if (!course) return;
    setForm(f => ({
      ...f,
      days: String(course.duration_days),
      fee:  String(Number(course.fee)),
      mode: course.delivery_mode,
    }));
  }, [course]);

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => (a.hod || a.name).localeCompare(b.hod || b.name)),
    [departments]
  );

  const set = (key) => (e) => {
    const value = e.target.value;
    setError('');
    setForm(f => ({ ...f, [key]: value, ...(key === 'providerId' ? { courseId: '' } : {}) }));
  };

  const termsChanged = course && (
    Number(form.days) !== Number(course.duration_days) ||
    Number(form.fee) !== Number(course.fee) ||
    form.mode !== course.delivery_mode
  );

  const submit = async () => {
    if (!course) return setError('Select the course you want to propose.');
    if (!department) return setError('Select the head of department who should receive this proposal.');
    if (!(Number(form.days) >= 1)) return setError('Duration must be at least 1 day.');
    if (form.fee === '' || Number(form.fee) < 0) return setError('Enter a valid fee.');

    setSending(true);
    try {
      await sendProposal({
        provider_course_id: course.id,
        department_id: department.id,
        note: form.note.trim(),
        follow_up_of: followUpOf || null,
        proposed_days: Number(form.days),
        proposed_fee: Number(form.fee),
        proposed_mode: form.mode,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
    return null;
  };

  return (
    <Modal
      title={followUpOf ? 'Send another option' : 'Send training proposal'}
      subtitle={followUpOf ? `Follow-up to proposal #${followUpOf}` : 'Recommend a course to a head of department'}
      onClose={onClose}
      width={620}
      footer={(
        <>
          <button style={ui.secondaryBtn} onClick={onClose} disabled={sending}>Cancel</button>
          <button style={{ ...ui.primaryBtn, opacity: sending ? 0.7 : 1 }} onClick={submit} disabled={sending}>
            <FiSend size={13} aria-hidden="true" /> {sending ? 'Sending…' : 'Send proposal'}
          </button>
        </>
      )}
    >
      <div style={styles.two}>
        <div>
          <FieldLabel htmlFor="sp-provider">Training provider</FieldLabel>
          <select id="sp-provider" style={ui.input} value={form.providerId} onChange={set('providerId')}>
            <option value="">Select a provider…</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="sp-course">Course</FieldLabel>
          <select id="sp-course" style={ui.input} value={form.courseId} onChange={set('courseId')} disabled={!catalogue}>
            <option value="">{catalogue ? 'Select a course…' : 'Select a provider first'}</option>
            {catalogue?.courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </div>

      {course && (
        <>
          <div style={styles.preview}>
            <Monogram text={providerMark(catalogue)} accent={accentFor(catalogue.id)} size={40} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy }}>{course.title}</div>
              <div style={{ fontSize: '12px', color: colors.muted, marginTop: '3px' }}>
                {course.trainer_name || 'Trainer not assigned'} · Catalogue: {formatDays(course.duration_days)} · {course.delivery_mode} · {formatFee(course.fee)} per person
              </div>
              {Number(course.rak_runs) > 0 && (
                <div style={{ fontSize: '11.5px', color: '#8a6420', marginTop: '5px' }}>
                  Taken by RAK Properties {course.rak_runs} time{Number(course.rak_runs) === 1 ? '' : 's'} · rated {formatRating(course.rak_rating)} / 5
                </div>
              )}
            </div>
          </div>

          <div style={{ marginTop: '14px' }}>
            <FieldLabel>Proposed terms</FieldLabel>
            <div style={styles.three}>
              <div>
                <label htmlFor="sp-days" style={styles.subLabel}>Duration (days)</label>
                <input id="sp-days" type="number" min="1" style={ui.input} value={form.days} onChange={set('days')} />
              </div>
              <div>
                <label htmlFor="sp-fee" style={styles.subLabel}>Fee per person (AED)</label>
                <input id="sp-fee" type="number" min="0" style={ui.input} value={form.fee} onChange={set('fee')} />
              </div>
              <div>
                <label htmlFor="sp-mode" style={styles.subLabel}>Format</label>
                <select id="sp-mode" style={ui.input} value={form.mode} onChange={set('mode')}>
                  {DELIVERY_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            {termsChanged && (
              <div style={{ fontSize: '11.5px', color: colors.muted, marginTop: '6px' }}>
                These terms differ from the catalogue. Only this proposal uses them.
              </div>
            )}
          </div>
        </>
      )}

      <div style={{ marginTop: '16px' }}>
        <FieldLabel htmlFor="sp-hod">Send to head of department</FieldLabel>
        <select id="sp-hod" style={ui.input} value={form.departmentId} onChange={set('departmentId')}>
          <option value="">Select a head of department…</option>
          {sortedDepartments.map(d => (
            <option key={d.id} value={d.id}>{d.hod || 'No head assigned'} · {d.name}</option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: '16px' }}>
        <FieldLabel htmlFor="sp-note">Why this training? (optional)</FieldLabel>
        <textarea
          id="sp-note"
          style={ui.textarea}
          value={form.note}
          maxLength={600}
          onChange={set('note')}
          placeholder="Explain the skill gap this course covers, who should attend, or any timing you have in mind."
        />
        <div style={{ fontSize: '11px', color: colors.faint, textAlign: 'right', marginTop: '4px' }}>{form.note.length} / 600</div>
      </div>

      {department && (
        <div style={styles.notice}>
          <FiBell size={13} aria-hidden="true" /> <FiMail size={13} aria-hidden="true" />
          <span>{department.hod || 'The head of department'} will get a notification and an email with a link to this proposal.</span>
        </div>
      )}

      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

const styles = {
  two:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' },
  three:    { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' },
  subLabel: { display: 'block', fontSize: '11.5px', color: colors.muted, marginBottom: '4px' },
  preview:  { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '14px', padding: '14px', background: colors.soft, border: `1px solid ${colors.border}`, borderRadius: '10px' },
  notice:   { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', padding: '10px 12px', background: '#eef6fb', color: '#0369a1', borderRadius: '8px', fontSize: '12px' },
};

export default SendProposalModal;
