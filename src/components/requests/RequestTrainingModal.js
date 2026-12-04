import React, { useState } from 'react';
import { FiPlus, FiSend, FiX } from 'react-icons/fi';
import api from '../../api';
import { useTrainingRequests } from '../../context/TrainingRequestsContext';
import { FieldLabel, Modal, Notice, colors, ui } from '../providers/ui';
import { FORMATS } from './requestUi';

const pad = (n) => String(n).padStart(2, '0');

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const thisMonth = () => today().slice(0, 7);

function RequestTrainingModal({ onClose }) {
  const { run } = useTrainingRequests();
  const [form, setForm] = useState({
    title: '',
    timeline_type: 'month',
    month: '',
    date: '',
    duration_value: '',
    duration_unit: 'days',
    objectives: ['', ''],
    participants: '',
    preferred_format: '',
    priority: 'Normal',
    target_audience: '',
  });
  const [error,  setError]  = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    setError('');
    setForm(f => ({ ...f, [key]: e.target.value }));
  };

  const setObjective = (index, value) => {
    setError('');
    setForm(f => ({ ...f, objectives: f.objectives.map((o, i) => (i === index ? value : o)) }));
  };

  const addObjective = () => setForm(f => ({ ...f, objectives: [...f.objectives, ''] }));
  const removeObjective = (index) => setForm(f => ({ ...f, objectives: f.objectives.filter((_, i) => i !== index) }));

  const submit = async () => {
    const objectives = form.objectives.map(o => o.trim()).filter(Boolean);
    const timeline = form.timeline_type === 'month' ? form.month : form.date;

    if (!form.title.trim()) return setError('Enter the training name.');
    if (!timeline) return setError(form.timeline_type === 'month' ? 'Choose the month for the training.' : 'Choose the date for the training.');
    if (!(Number(form.duration_value) > 0)) return setError('Enter the duration.');
    if (objectives.length < 2) return setError('Add at least 2 objectives or specific requirements.');
    if (!(Number(form.participants) >= 1)) return setError('Enter the expected number of participants.');

    setSaving(true);
    try {
      await run(() => api.createTrainingRequest({
        title: form.title.trim(),
        timeline_type: form.timeline_type,
        timeline,
        duration_value: Number(form.duration_value),
        duration_unit: form.duration_unit,
        objectives,
        participants: Number(form.participants),
        preferred_format: form.preferred_format || null,
        priority: form.priority,
        target_audience: form.target_audience.trim() || null,
      }), 'Your training request has been sent to L&D.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    return null;
  };

  return (
    <Modal
      title="Request a Training"
      subtitle="L&D will review your request and share proposals with you"
      onClose={onClose}
      width={660}
      footer={(
        <>
          <button style={ui.secondaryBtn} onClick={onClose} disabled={saving}>Cancel</button>
          <button style={{ ...ui.primaryBtn, opacity: saving ? 0.7 : 1 }} onClick={submit} disabled={saving}>
            <FiSend size={13} aria-hidden="true" /> {saving ? 'Submitting…' : 'Submit request'}
          </button>
        </>
      )}
    >
      <div style={styles.field}>
        <FieldLabel htmlFor="rt-title">Training name *</FieldLabel>
        <input id="rt-title" style={ui.input} value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. Advanced negotiation for sales agents" />
      </div>

      <div style={styles.row}>
        <div style={{ flex: 3, minWidth: '260px' }}>
          <FieldLabel>Timeline *</FieldLabel>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={styles.segment} role="group" aria-label="Timeline type">
              {[['month', 'Month'], ['date', 'Date']].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={form.timeline_type === value}
                  onClick={() => setForm(f => ({ ...f, timeline_type: value }))}
                  style={{ ...styles.segmentBtn, ...(form.timeline_type === value ? styles.segmentActive : {}) }}
                >
                  {label}
                </button>
              ))}
            </div>
            {form.timeline_type === 'month' ? (
              <input aria-label="Month" type="month" min={thisMonth()} style={{ ...ui.input, flex: 1 }} value={form.month} onChange={set('month')} />
            ) : (
              <input aria-label="Date" type="date" min={today()} style={{ ...ui.input, flex: 1 }} value={form.date} onChange={set('date')} />
            )}
          </div>
          <div style={styles.hint}>Select the approximate month or date when you want this training to take place.</div>
        </div>
        <div style={{ flex: 2, minWidth: '200px' }}>
          <FieldLabel htmlFor="rt-duration">Duration *</FieldLabel>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input id="rt-duration" type="number" min="0.5" step="0.5" style={{ ...ui.input, flex: 1 }} value={form.duration_value} onChange={set('duration_value')} placeholder="e.g. 2" />
            <select aria-label="Duration unit" style={{ ...ui.input, width: '96px' }} value={form.duration_unit} onChange={set('duration_unit')}>
              <option value="days">Days</option>
              <option value="hours">Hours</option>
            </select>
          </div>
        </div>
      </div>

      <div style={styles.field}>
        <FieldLabel>Specific requirements or training objectives * (at least 2)</FieldLabel>
        {form.objectives.map((objective, index) => (
          <div key={index} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
            <span style={styles.bullet}>{index + 1}</span>
            <input
              aria-label={`Objective ${index + 1}`}
              style={{ ...ui.input, flex: 1 }}
              value={objective}
              maxLength={500}
              onChange={e => setObjective(index, e.target.value)}
              placeholder={index === 0 ? 'e.g. Handle price objections confidently' : index === 1 ? 'e.g. Close off-plan deals faster' : 'Another objective'}
            />
            {form.objectives.length > 2 && (
              <button type="button" aria-label={`Remove objective ${index + 1}`} style={styles.iconBtn} onClick={() => removeObjective(index)}>
                <FiX size={14} />
              </button>
            )}
          </div>
        ))}
        {form.objectives.length < 15 && (
          <button type="button" style={styles.addBtn} onClick={addObjective}>
            <FiPlus size={13} aria-hidden="true" /> Add another
          </button>
        )}
      </div>

      <div style={styles.row}>
        <div style={{ flex: 1 }}>
          <FieldLabel htmlFor="rt-participants">Expected participants *</FieldLabel>
          <input id="rt-participants" type="number" min="1" style={ui.input} value={form.participants} onChange={set('participants')} placeholder="e.g. 15" />
        </div>
        <div style={{ flex: 1 }}>
          <FieldLabel htmlFor="rt-format">Preferred format</FieldLabel>
          <select id="rt-format" style={ui.input} value={form.preferred_format} onChange={set('preferred_format')}>
            <option value="">No preference</option>
            {FORMATS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <FieldLabel htmlFor="rt-priority">Priority</FieldLabel>
          <select id="rt-priority" style={ui.input} value={form.priority} onChange={set('priority')}>
            {['Urgent', 'Normal', 'Low'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div style={styles.field}>
        <FieldLabel htmlFor="rt-audience">Target audience</FieldLabel>
        <input id="rt-audience" style={ui.input} value={form.target_audience} onChange={set('target_audience')} maxLength={200} placeholder="e.g. New sales agents joined in the last 6 months" />
        <div style={styles.hint}>Mention the departments or designations you want included, e.g. Sales – Property Consultants, Team Leaders.</div>
      </div>

      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

const styles = {
  field:         { marginBottom: '16px' },
  row:           { display: 'flex', gap: '14px', marginBottom: '16px', flexWrap: 'wrap' },
  segment:       { display: 'flex', background: colors.soft, border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '3px', gap: '2px', flexShrink: 0 },
  segmentBtn:    { padding: '5px 12px', fontSize: '12px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '6px', cursor: 'pointer', color: colors.muted, fontFamily: 'Inter, sans-serif' },
  segmentActive: { background: colors.navy, color: '#ffffff', fontWeight: '600' },
  bullet:        { width: '24px', height: '24px', borderRadius: '50%', background: '#eef2f6', color: colors.navy, fontSize: '11px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  iconBtn:       { background: 'none', border: 'none', cursor: 'pointer', color: colors.muted, padding: '6px', display: 'inline-flex' },
  hint:          { fontSize: '11.5px', color: colors.muted, marginTop: '6px', lineHeight: 1.4 },
  addBtn:        { display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: colors.gold, fontWeight: '700', fontSize: '12.5px', cursor: 'pointer', padding: '4px 0', fontFamily: 'Inter, sans-serif' },
};

export default RequestTrainingModal;
