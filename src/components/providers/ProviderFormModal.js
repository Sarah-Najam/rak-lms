import React, { useState } from 'react';
import api from '../../api';
import { DELIVERY_MODES, FieldLabel, Modal, Notice, PROVIDER_CATEGORIES, colors, ui } from './ui';

const splitList = (value) => value.split(',').map(v => v.trim()).filter(Boolean);

function useSaver(onSaved) {
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const save = async (request) => {
    setSaving(true);
    setError('');
    try {
      const result = await request();
      if (!result || result.error) throw new Error(result?.error || 'Could not save. Please try again.');
      onSaved(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return { saving, error, setError, save };
}

function Footer({ onClose, onSave, saving, label }) {
  return (
    <>
      <button style={ui.secondaryBtn} onClick={onClose} disabled={saving}>Cancel</button>
      <button style={{ ...ui.primaryBtn, opacity: saving ? 0.7 : 1 }} onClick={onSave} disabled={saving}>
        {saving ? 'Saving…' : label}
      </button>
    </>
  );
}

function Field({ id, label, children, span = 1 }) {
  return (
    <div style={{ gridColumn: `span ${span}` }}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
    </div>
  );
}

function ProviderFormModal({ provider, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:           provider?.name || '',
    short_name:     provider?.short_name || '',
    city:           provider?.city || '',
    accreditation:  provider?.accreditation || '',
    description:    provider?.description || '',
    categories:     provider?.categories || [],
    contact_person: provider?.contact_person || '',
    contact_role:   provider?.contact_role || '',
    contact_email:  provider?.contact_email || '',
    contact_phone:  provider?.contact_phone || '',
    website:        provider?.website || '',
  });
  const { saving, error, setError, save } = useSaver(onSaved);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const toggleCategory = (category) => setForm(f => ({
    ...f,
    categories: f.categories.includes(category)
      ? f.categories.filter(c => c !== category)
      : [...f.categories, category],
  }));

  const submit = () => {
    if (!form.name.trim()) return setError('Provider name is required.');
    return save(() => (provider ? api.updateProvider(provider.id, form) : api.addProvider(form)));
  };

  return (
    <Modal
      title={provider ? 'Edit training provider' : 'Add training provider'}
      onClose={onClose}
      width={680}
      footer={<Footer onClose={onClose} onSave={submit} saving={saving} label={provider ? 'Save changes' : 'Add provider'} />}
    >
      <div style={styles.grid}>
        <Field id="pf-name" label="Provider name *" span={2}>
          <input id="pf-name" style={ui.input} value={form.name} onChange={set('name')} maxLength={150} />
        </Field>
        <Field id="pf-short" label="Short name">
          <input id="pf-short" style={ui.input} value={form.short_name} onChange={set('short_name')} maxLength={5} placeholder="e.g. GSA" />
        </Field>
        <Field id="pf-city" label="City">
          <input id="pf-city" style={ui.input} value={form.city} onChange={set('city')} maxLength={80} />
        </Field>
        <Field id="pf-accreditation" label="Accreditation" span={2}>
          <input id="pf-accreditation" style={ui.input} value={form.accreditation} onChange={set('accreditation')} maxLength={150} placeholder="e.g. KHDA Licensed" />
        </Field>
        <Field id="pf-description" label="Description" span={4}>
          <textarea id="pf-description" style={ui.textarea} value={form.description} onChange={set('description')} maxLength={2000} />
        </Field>
        <div style={{ gridColumn: 'span 4' }}>
          <FieldLabel>Categories</FieldLabel>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {PROVIDER_CATEGORIES.map(c => {
              const active = form.categories.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCategory(c)}
                  style={{ ...styles.toggle, ...(active ? styles.toggleActive : {}) }}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
        <div style={styles.sectionLabel}>Contact</div>
        <Field id="pf-person" label="Contact person" span={2}>
          <input id="pf-person" style={ui.input} value={form.contact_person} onChange={set('contact_person')} maxLength={100} />
        </Field>
        <Field id="pf-role" label="Role" span={2}>
          <input id="pf-role" style={ui.input} value={form.contact_role} onChange={set('contact_role')} maxLength={100} />
        </Field>
        <Field id="pf-email" label="Email" span={2}>
          <input id="pf-email" type="email" style={ui.input} value={form.contact_email} onChange={set('contact_email')} maxLength={150} />
        </Field>
        <Field id="pf-phone" label="Phone">
          <input id="pf-phone" style={ui.input} value={form.contact_phone} onChange={set('contact_phone')} maxLength={30} />
        </Field>
        <Field id="pf-website" label="Website">
          <input id="pf-website" style={ui.input} value={form.website} onChange={set('website')} maxLength={150} />
        </Field>
      </div>
      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

export function TrainerFormModal({ providerId, trainer, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:             trainer?.name || '',
    title:            trainer?.title || '',
    expertise:        (trainer?.expertise || []).join(', '),
    years_experience: trainer?.years_experience ?? '',
    languages:        (trainer?.languages || []).join(', '),
    email:            trainer?.email || '',
    phone:            trainer?.phone || '',
    bio:              trainer?.bio || '',
  });
  const { saving, error, setError, save } = useSaver(onSaved);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = () => {
    if (!form.name.trim()) return setError('Trainer name is required.');
    const payload = {
      ...form,
      expertise: splitList(form.expertise),
      languages: splitList(form.languages),
    };
    return save(() => api.saveProviderTrainer(providerId, trainer?.id, payload));
  };

  return (
    <Modal
      title={trainer ? 'Edit trainer' : 'Add trainer'}
      onClose={onClose}
      width={600}
      footer={<Footer onClose={onClose} onSave={submit} saving={saving} label={trainer ? 'Save changes' : 'Add trainer'} />}
    >
      <div style={styles.grid}>
        <Field id="tf-name" label="Full name *" span={2}>
          <input id="tf-name" style={ui.input} value={form.name} onChange={set('name')} maxLength={100} />
        </Field>
        <Field id="tf-title" label="Job title" span={2}>
          <input id="tf-title" style={ui.input} value={form.title} onChange={set('title')} maxLength={120} />
        </Field>
        <Field id="tf-expertise" label="Expertise (comma separated)" span={3}>
          <input id="tf-expertise" style={ui.input} value={form.expertise} onChange={set('expertise')} placeholder="e.g. Negotiation, Coaching" />
        </Field>
        <Field id="tf-years" label="Years' experience">
          <input id="tf-years" type="number" min="0" style={ui.input} value={form.years_experience} onChange={set('years_experience')} />
        </Field>
        <Field id="tf-languages" label="Languages (comma separated)" span={4}>
          <input id="tf-languages" style={ui.input} value={form.languages} onChange={set('languages')} placeholder="e.g. English, Arabic" />
        </Field>
        <Field id="tf-email" label="Email" span={2}>
          <input id="tf-email" type="email" style={ui.input} value={form.email} onChange={set('email')} maxLength={150} />
        </Field>
        <Field id="tf-phone" label="Phone" span={2}>
          <input id="tf-phone" style={ui.input} value={form.phone} onChange={set('phone')} maxLength={20} />
        </Field>
        <Field id="tf-bio" label="Bio" span={4}>
          <textarea id="tf-bio" style={ui.textarea} value={form.bio} onChange={set('bio')} maxLength={2000} />
        </Field>
      </div>
      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

export function CatalogueCourseModal({ providerId, course, trainers, onClose, onSaved }) {
  const [form, setForm] = useState({
    title:         course?.title || '',
    category:      course?.category || '',
    trainer_id:    course?.trainer_id ? String(course.trainer_id) : '',
    duration_days: course?.duration_days ?? 1,
    delivery_mode: course?.delivery_mode || 'Classroom',
    fee:           course?.fee ?? '',
    description:   course?.description || '',
  });
  const { saving, error, setError, save } = useSaver(onSaved);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = () => {
    if (!form.title.trim()) return setError('Course title is required.');
    if (!(Number(form.duration_days) >= 1)) return setError('Duration must be at least 1 day.');
    if (form.fee !== '' && Number(form.fee) < 0) return setError('Fee cannot be negative.');
    return save(() => api.saveProviderCourse(providerId, course?.id, {
      ...form,
      trainer_id: form.trainer_id || null,
      fee: form.fee === '' ? 0 : form.fee,
    }));
  };

  return (
    <Modal
      title={course ? 'Edit course' : 'Add course to catalogue'}
      onClose={onClose}
      width={600}
      footer={<Footer onClose={onClose} onSave={submit} saving={saving} label={course ? 'Save changes' : 'Add course'} />}
    >
      <div style={styles.grid}>
        <Field id="cf-title" label="Course title *" span={4}>
          <input id="cf-title" style={ui.input} value={form.title} onChange={set('title')} maxLength={200} />
        </Field>
        <Field id="cf-category" label="Category" span={2}>
          <select id="cf-category" style={ui.input} value={form.category} onChange={set('category')}>
            <option value="">Select…</option>
            {PROVIDER_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field id="cf-trainer" label="Trainer" span={2}>
          <select id="cf-trainer" style={ui.input} value={form.trainer_id} onChange={set('trainer_id')}>
            <option value="">Not assigned</option>
            {trainers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <Field id="cf-days" label="Duration (days)">
          <input id="cf-days" type="number" min="1" style={ui.input} value={form.duration_days} onChange={set('duration_days')} />
        </Field>
        <Field id="cf-mode" label="Format">
          <select id="cf-mode" style={ui.input} value={form.delivery_mode} onChange={set('delivery_mode')}>
            {DELIVERY_MODES.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field id="cf-fee" label="Fee per person (AED)" span={2}>
          <input id="cf-fee" type="number" min="0" style={ui.input} value={form.fee} onChange={set('fee')} />
        </Field>
        <Field id="cf-description" label="Description" span={4}>
          <textarea id="cf-description" style={ui.textarea} value={form.description} onChange={set('description')} maxLength={2000} />
        </Field>
      </div>
      {error && <Notice>{error}</Notice>}
    </Modal>
  );
}

const styles = {
  grid:         { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' },
  sectionLabel: { gridColumn: 'span 4', fontSize: '13px', fontWeight: '700', color: colors.navy, paddingTop: '6px', borderTop: `1px solid ${colors.border}`, marginTop: '4px' },
  toggle:       { padding: '5px 11px', borderRadius: '20px', border: `1.5px solid ${colors.border}`, background: '#ffffff', fontSize: '12px', color: colors.muted, cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  toggleActive: { background: colors.navy, border: `1.5px solid ${colors.navy}`, color: '#ffffff', fontWeight: '600' },
};

export default ProviderFormModal;
