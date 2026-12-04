import React, { useEffect, useMemo, useState } from 'react';
import { FiCalendar, FiFileText, FiPlus, FiUpload } from 'react-icons/fi';
import api from '../../api';
import { FieldLabel, Modal, Notice, colors, ui } from '../providers/ui';
import { formatDay, formatFileSize } from './requestUi';

const CALENDAR_STATUSES = ['Planned', 'Scheduled', 'Ongoing', 'Completed', 'Postponed', 'On hold', 'Cancelled'];
const CALENDAR_DELIVERY = ['Classroom', 'Online', 'Hybrid', 'E-Learning', 'Workshop', 'Conference', 'Training'];
const CALENDAR_TYPES    = ['Mandatory', 'Developmental'];
const MAX_SIZE = 20 * 1024 * 1024;

function UploadProposalModal({ request, onClose, onUploaded }) {
  const [trainings,   setTrainings]   = useState([]);
  const [providers,   setProviders]   = useState([]);
  const [departments, setDepartments] = useState([]);
  const [file,   setFile]   = useState(null);
  const [form,   setForm]   = useState({
    title: '',
    calendar_entry_id: '',
    provider_id: '',
    cost: '',
    duration_value: '',
    duration_unit: 'days',
    notes: '',
  });
  const [adding,   setAdding]   = useState(false);
  const [training, setTraining] = useState({
    training_name: request?.title || '',
    department_id: request?.department_id ? String(request.department_id) : '',
    status: 'Planned',
    start_date: '',
    end_date: '',
    mode_of_delivery: 'Classroom',
    type: 'Developmental',
    training_hours: '',
  });
  const [error,  setError]  = useState('');
  const [saving, setSaving] = useState(false);

  const loadTrainings = () =>
    api.getCalendar().then(data => Array.isArray(data) && setTrainings(data)).catch(() => {});

  useEffect(() => {
    loadTrainings();
    api.getProviders().then(data => Array.isArray(data) && setProviders(data)).catch(() => {});
    api.getDepartments().then(data => Array.isArray(data) && setDepartments(data)).catch(() => {});
  }, []);

  const sortedTrainings = useMemo(
    () => [...trainings].sort((a, b) => (a.training_name || '').localeCompare(b.training_name || '')),
    [trainings]
  );

  const set = (key) => (e) => {
    setError('');
    setForm(f => ({ ...f, [key]: e.target.value }));
  };
  const setTrainingField = (key) => (e) => {
    setError('');
    setTraining(t => ({ ...t, [key]: e.target.value }));
  };

  const chooseFile = (e) => {
    const chosen = e.target.files?.[0];
    setError('');
    if (!chosen) return;
    if (chosen.type !== 'application/pdf') {
      setFile(null);
      setError('Only PDF files can be uploaded as proposals.');
      return;
    }
    if (chosen.size > MAX_SIZE) {
      setFile(null);
      setError('The PDF must be 20 MB or smaller.');
      return;
    }
    setFile(chosen);
    if (!form.title) setForm(f => ({ ...f, title: chosen.name.replace(/\.pdf$/i, '') }));
  };

  const addTraining = async () => {
    const t = training;
    if (!t.training_name.trim() || !t.department_id || !t.start_date || !t.end_date || !t.training_hours)
      return setError('Fill in the training name, department, dates and hours to add it to the calendar.');
    if (t.end_date < t.start_date) return setError('The end date cannot be before the start date.');
    setSaving(true);
    try {
      const created = await api.addCalendarEntry({ ...t, training_name: t.training_name.trim() });
      if (!created || created.error) throw new Error(created?.error || 'Could not add the training to the calendar.');
      await loadTrainings();
      setForm(f => ({ ...f, calendar_entry_id: String(created.id) }));
      setAdding(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    return null;
  };

  const submit = async () => {
    if (!file) return setError('Attach the proposal PDF.');
    if (!form.title.trim()) return setError('Enter a title for the proposal.');
    if (!form.calendar_entry_id) return setError('Select the training from the Training Calendar. Add it to the calendar first if it is not there.');
    if (form.cost !== '' && Number(form.cost) < 0) return setError('Cost must be zero or more.');
    if (form.duration_value !== '' && !(Number(form.duration_value) > 0)) return setError('Duration must be more than zero.');

    setSaving(true);
    try {
      const result = await api.uploadProposalDocument(file, {
        title: form.title.trim(),
        calendar_entry_id: form.calendar_entry_id,
        provider_id: form.provider_id,
        cost: form.cost,
        duration_value: form.duration_value,
        duration_unit: form.duration_value ? form.duration_unit : '',
        notes: form.notes.trim(),
      });
      if (!result || result.error) throw new Error(result?.error || 'Could not upload the proposal.');
      onUploaded(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    return null;
  };

  return (
    <Modal
      title="Upload proposal"
      subtitle="Add a provider's proposal PDF to your library"
      onClose={onClose}
      width={660}
      footer={(
        <>
          <button style={ui.secondaryBtn} onClick={onClose} disabled={saving}>Cancel</button>
          <button style={{ ...ui.primaryBtn, opacity: saving || adding ? 0.6 : 1 }} onClick={submit} disabled={saving || adding}>
            <FiUpload size={13} aria-hidden="true" /> {saving && !adding ? 'Uploading…' : 'Upload proposal'}
          </button>
        </>
      )}
    >
      <label style={{ ...styles.drop, ...(file ? styles.dropFilled : {}) }}>
        <input type="file" accept="application/pdf" onChange={chooseFile} style={{ display: 'none' }} />
        <FiFileText size={22} color={file ? colors.navy : colors.faint} aria-hidden="true" />
        <div>
          <div style={{ fontSize: '13px', fontWeight: '700', color: colors.navy }}>{file ? file.name : 'Choose the proposal PDF'}</div>
          <div style={{ fontSize: '11.5px', color: colors.muted }}>{file ? formatFileSize(file.size) : 'PDF only, up to 20 MB'}</div>
        </div>
        <span style={{ ...ui.secondaryBtn, marginLeft: 'auto', padding: '6px 12px', fontSize: '12px' }}>{file ? 'Change' : 'Browse'}</span>
      </label>

      <div style={styles.field}>
        <FieldLabel htmlFor="up-training">Training (from the Training Calendar) *</FieldLabel>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select id="up-training" style={{ ...ui.input, flex: 1 }} value={form.calendar_entry_id} onChange={set('calendar_entry_id')} disabled={adding}>
            <option value="">Select a training…</option>
            {sortedTrainings.map(t => (
              <option key={t.id} value={t.id}>
                {t.training_name || 'Untitled'}{t.start_date ? ` · ${formatDay(t.start_date)}` : ''}{t.department_name ? ` · ${t.department_name}` : ''}
              </option>
            ))}
          </select>
          {!adding && (
            <button type="button" style={{ ...ui.secondaryBtn, whiteSpace: 'nowrap' }} onClick={() => setAdding(true)}>
              <FiPlus size={13} aria-hidden="true" /> Add to calendar
            </button>
          )}
        </div>
      </div>

      {adding && (
        <div style={styles.calendarBox}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '13px', fontWeight: '700', color: colors.navy }}>
            <FiCalendar size={14} aria-hidden="true" /> Add a training to the Training Calendar
          </div>
          <div style={styles.grid}>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={styles.subLabel} htmlFor="ct-name">Training name *</label>
              <input id="ct-name" style={styles.input} value={training.training_name} onChange={setTrainingField('training_name')} />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={styles.subLabel} htmlFor="ct-dept">Department *</label>
              <select id="ct-dept" style={styles.input} value={training.department_id} onChange={setTrainingField('department_id')}>
                <option value="">Select…</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label style={styles.subLabel} htmlFor="ct-start">Start date *</label>
              <input id="ct-start" type="date" style={styles.input} value={training.start_date} onChange={setTrainingField('start_date')} />
            </div>
            <div>
              <label style={styles.subLabel} htmlFor="ct-end">End date *</label>
              <input id="ct-end" type="date" style={styles.input} value={training.end_date} min={training.start_date || undefined} onChange={setTrainingField('end_date')} />
            </div>
            <div>
              <label style={styles.subLabel} htmlFor="ct-hours">Training hours *</label>
              <input id="ct-hours" type="number" min="1" style={styles.input} value={training.training_hours} onChange={setTrainingField('training_hours')} />
            </div>
            <div>
              <label style={styles.subLabel} htmlFor="ct-status">Status *</label>
              <select id="ct-status" style={styles.input} value={training.status} onChange={setTrainingField('status')}>
                {CALENDAR_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={styles.subLabel} htmlFor="ct-mode">Mode of delivery *</label>
              <select id="ct-mode" style={styles.input} value={training.mode_of_delivery} onChange={setTrainingField('mode_of_delivery')}>
                {CALENDAR_DELIVERY.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={styles.subLabel} htmlFor="ct-type">Training classification *</label>
              <select id="ct-type" style={styles.input} value={training.type} onChange={setTrainingField('type')}>
                {CALENDAR_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" style={ui.secondaryBtn} onClick={() => setAdding(false)} disabled={saving}>Cancel</button>
            <button type="button" style={ui.primaryBtn} onClick={addTraining} disabled={saving}>
              {saving ? 'Adding…' : 'Add to calendar'}
            </button>
          </div>
        </div>
      )}

      <div style={styles.field}>
        <FieldLabel htmlFor="up-title">Proposal title *</FieldLabel>
        <input id="up-title" style={ui.input} value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. Gulf Skills Academy – Negotiation, 2 days" />
      </div>

      <div style={styles.row}>
        <div style={{ flex: 2, minWidth: '200px' }}>
          <FieldLabel htmlFor="up-provider">Training provider</FieldLabel>
          <select id="up-provider" style={ui.input} value={form.provider_id} onChange={set('provider_id')}>
            <option value="">Not listed</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '130px' }}>
          <FieldLabel htmlFor="up-cost">Cost / person (AED)</FieldLabel>
          <input id="up-cost" type="number" min="0" style={ui.input} value={form.cost} onChange={set('cost')} />
        </div>
        <div style={{ flex: 1.4, minWidth: '170px' }}>
          <FieldLabel htmlFor="up-duration">Duration</FieldLabel>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input id="up-duration" type="number" min="0.5" step="0.5" style={{ ...ui.input, flex: 1 }} value={form.duration_value} onChange={set('duration_value')} />
            <select aria-label="Duration unit" style={{ ...ui.input, width: '84px' }} value={form.duration_unit} onChange={set('duration_unit')}>
              <option value="days">Days</option>
              <option value="hours">Hours</option>
            </select>
          </div>
        </div>
      </div>

      <div style={styles.field}>
        <FieldLabel htmlFor="up-notes">Notes</FieldLabel>
        <textarea id="up-notes" style={{ ...ui.textarea, minHeight: '64px' }} value={form.notes} onChange={set('notes')} maxLength={1000} placeholder="Anything worth knowing, e.g. discount offered, dates available" />
      </div>

      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

const styles = {
  field:       { marginBottom: '16px' },
  row:         { display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' },
  drop:        { display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', border: `1.5px dashed ${colors.border}`, borderRadius: '10px', cursor: 'pointer', marginBottom: '16px', background: colors.soft },
  dropFilled:  { border: `1.5px solid ${colors.gold}`, background: '#fffdf8' },
  calendarBox: { border: `1px solid ${colors.border}`, background: colors.soft, borderRadius: '10px', padding: '14px', marginBottom: '16px' },
  grid:        { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' },
  subLabel:    { display: 'block', fontSize: '11.5px', color: colors.muted, marginBottom: '4px' },
  input:       { ...ui.input, background: '#ffffff' },
};

export default UploadProposalModal;
