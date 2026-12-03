import React, { useMemo, useState } from 'react';
import { FiBell, FiMail, FiSend } from 'react-icons/fi';
import { TRAINING_PROVIDERS, findProvider } from '../../data/trainingProviders';
import { useProposals } from '../../context/ProposalsContext';
import { FieldLabel, Modal, Monogram, colors, formatFee, ui } from './ui';

function SendProposalModal({ providerId, courseId, departmentId, followUpOf, onClose, onSent }) {
  const { departments, sendProposal } = useProposals();

  const [form, setForm] = useState({
    providerId: providerId || TRAINING_PROVIDERS[0].id,
    courseId: courseId || '',
    departmentId: departmentId ? String(departmentId) : '',
    note: '',
  });
  const [error, setError] = useState('');

  const provider = findProvider(form.providerId);
  const course = provider?.courses.find(c => c.id === form.courseId);
  const trainer = course && provider.trainers.find(t => t.id === course.trainerId);
  const department = departments.find(d => String(d.id) === form.departmentId);

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => (a.hod || a.name).localeCompare(b.hod || b.name)),
    [departments]
  );

  const set = (key, value) => {
    setError('');
    setForm(f => ({ ...f, [key]: value, ...(key === 'providerId' ? { courseId: '' } : {}) }));
  };

  const submit = () => {
    if (!course) return setError('Select the course you want to propose.');
    if (!department) return setError('Select the head of department who should receive this proposal.');
    const proposal = sendProposal({ providerId: provider.id, courseId: course.id, department, note: form.note.trim() });
    onSent?.(proposal);
    onClose();
    return null;
  };

  return (
    <Modal
      title={followUpOf ? 'Send another option' : 'Send training proposal'}
      subtitle={followUpOf ? `Follow-up to ${followUpOf}` : 'Recommend a course to a head of department'}
      onClose={onClose}
      width={600}
      footer={(
        <>
          <button style={ui.secondaryBtn} onClick={onClose}>Cancel</button>
          <button style={ui.primaryBtn} onClick={submit}>
            <FiSend size={13} aria-hidden="true" /> Send proposal
          </button>
        </>
      )}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
        <div>
          <FieldLabel htmlFor="sp-provider">Training provider</FieldLabel>
          <select id="sp-provider" style={ui.input} value={form.providerId} onChange={e => set('providerId', e.target.value)}>
            {TRAINING_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="sp-course">Course</FieldLabel>
          <select id="sp-course" style={ui.input} value={form.courseId} onChange={e => set('courseId', e.target.value)}>
            <option value="">Select a course…</option>
            {provider?.courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </div>

      {course && (
        <div style={styles.preview}>
          <Monogram text={provider.shortName} accent={provider.accent} size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13.5px', fontWeight: '700', color: colors.navy }}>{course.title}</div>
            <div style={{ fontSize: '12px', color: colors.muted, marginTop: '3px' }}>
              {trainer?.name} · {course.days} day{course.days === 1 ? '' : 's'} · {course.mode} · {formatFee(course.fee)} per person
            </div>
            {course.rak && (
              <div style={{ fontSize: '11.5px', color: '#8a6420', marginTop: '5px' }}>
                Taken by RAK Properties {course.rak.runs} time{course.rak.runs === 1 ? '' : 's'} · rated {course.rak.rating.toFixed(1)} / 5
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ marginTop: '16px' }}>
        <FieldLabel htmlFor="sp-hod">Send to head of department</FieldLabel>
        <select id="sp-hod" style={ui.input} value={form.departmentId} onChange={e => set('departmentId', e.target.value)}>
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
          onChange={e => set('note', e.target.value)}
          placeholder="Explain the skill gap this course covers, who should attend, or any timing you have in mind."
        />
        <div style={{ fontSize: '11px', color: colors.faint, textAlign: 'right', marginTop: '4px' }}>{form.note.length} / 600</div>
      </div>

      {department && (
        <div style={styles.notice}>
          <FiBell size={13} aria-hidden="true" /> <FiMail size={13} aria-hidden="true" />
          <span>{department.hod || 'The head of department'} will get a bell notification and an email with a link to this proposal.</span>
        </div>
      )}

      {error && <div role="alert" style={styles.error}>{error}</div>}
    </Modal>
  );
}

const styles = {
  preview: { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '14px', padding: '14px', background: colors.soft, border: `1px solid ${colors.border}`, borderRadius: '10px' },
  notice:  { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', padding: '10px 12px', background: '#eef6fb', color: '#0369a1', borderRadius: '8px', fontSize: '12px' },
  error:   { marginTop: '12px', padding: '10px 12px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '12.5px' },
};

export default SendProposalModal;
