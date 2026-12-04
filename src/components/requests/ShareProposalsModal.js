import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiExternalLink, FiFileText, FiSearch, FiSend, FiUpload } from 'react-icons/fi';
import api from '../../api';
import { FieldLabel, LoadingBlock, Modal, Notice, colors, formatFee, ui } from '../providers/ui';
import UploadProposalModal from './UploadProposalModal';
import { formatDay, formatDuration } from './requestUi';

function ShareProposalsModal({ request, mode = 'share', share, onClose, onDone }) {
  const revising = mode === 'revise';
  const [documents, setDocuments] = useState(null);
  const [selected,  setSelected]  = useState([]);
  const [search,    setSearch]    = useState('');
  const [note,      setNote]      = useState('');
  const [uploading, setUploading] = useState(false);
  const [error,     setError]     = useState('');
  const [saving,    setSaving]    = useState(false);

  const alreadyShared = useMemo(
    () => new Set((request.proposals || []).map(p => p.proposal_id)),
    [request.proposals]
  );

  const load = useCallback(async () => {
    try {
      const data = await api.getProposalDocuments();
      if (!Array.isArray(data)) throw new Error(data?.error || 'Could not load the proposal library.');
      setDocuments(data);
    } catch (err) {
      setError(err.message);
      setDocuments([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = (documents || []).filter(d => {
    const term = search.trim().toLowerCase();
    return !term
      || d.title.toLowerCase().includes(term)
      || (d.training_name || '').toLowerCase().includes(term)
      || (d.provider_name || '').toLowerCase().includes(term);
  });

  const toggle = (id) => {
    setError('');
    if (revising) {
      setSelected([id]);
      return;
    }
    setSelected(list => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]));
  };

  const submit = async () => {
    if (selected.length === 0)
      return setError(revising ? 'Select the revised proposal.' : 'Select at least one proposal to share.');
    setSaving(true);
    try {
      const result = revising
        ? await api.updateSharedProposal(request.id, share.id, { proposal_id: selected[0], note: note.trim() })
        : await api.trainingRequestAction(request.id, 'share', { proposal_ids: selected, note: note.trim() });
      if (!result || result.error) throw new Error(result?.error || 'Could not share. Please try again.');
      onDone(result, revising
        ? 'The revised proposal has been shared with the head of department.'
        : `${selected.length === 1 ? 'Proposal' : `${selected.length} proposals`} shared with ${request.requested_by_name || 'the head of department'}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    return null;
  };

  return (
    <>
      <Modal
        title={revising ? 'Share revised proposal' : 'Share proposals'}
        subtitle={revising ? `Replaces "${share.title}" for: ${request.title}` : `For: ${request.title} · ${request.department_name}`}
        onClose={onClose}
        width={720}
        footer={(
          <>
            <button style={ui.secondaryBtn} onClick={onClose} disabled={saving}>Cancel</button>
            <button style={{ ...ui.primaryBtn, opacity: saving ? 0.7 : 1 }} onClick={submit} disabled={saving}>
              <FiSend size={13} aria-hidden="true" />
              {saving ? 'Sharing…' : revising ? 'Share revised proposal' : `Share${selected.length ? ` ${selected.length}` : ''}`}
            </button>
          </>
        )}
      >
        {revising && share && (share.change_duration || share.change_timeline || share.change_cost !== null) && (
          <div style={styles.changes}>
            <div style={{ ...ui.label, color: '#c2410c' }}>Requested changes</div>
            <div style={{ fontSize: '13px', color: colors.navy }}>
              {[
                share.change_duration && `Duration: ${share.change_duration}`,
                share.change_timeline && `Timeline: ${share.change_timeline}`,
                share.change_cost !== null && share.change_cost !== undefined && `Cost: ${formatFee(share.change_cost)}`,
              ].filter(Boolean).join(' · ')}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
          <div style={styles.searchWrap}>
            <FiSearch size={14} color={colors.faint} aria-hidden="true" />
            <input style={styles.searchInput} placeholder="Search by title, training or provider" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search proposals" />
          </div>
          <button style={ui.secondaryBtn} onClick={() => setUploading(true)}>
            <FiUpload size={13} aria-hidden="true" /> Upload new
          </button>
        </div>

        {documents === null ? (
          <LoadingBlock text="Loading proposal library…" />
        ) : visible.length === 0 ? (
          <div style={styles.empty}>
            {documents.length === 0 ? 'Your proposal library is empty. Upload the first proposal PDF.' : 'No proposals match your search.'}
          </div>
        ) : (
          <div style={styles.list} role="list">
            {visible.map(doc => {
              const shared = alreadyShared.has(doc.id);
              const checked = selected.includes(doc.id);
              return (
                <label
                  key={doc.id}
                  role="listitem"
                  style={{ ...styles.item, ...(checked ? styles.itemChecked : {}), ...(shared ? styles.itemDisabled : {}) }}
                >
                  <input
                    type={revising ? 'radio' : 'checkbox'}
                    name="proposal"
                    checked={checked}
                    disabled={shared}
                    onChange={() => toggle(doc.id)}
                    style={{ marginTop: '3px', accentColor: colors.navy }}
                  />
                  <FiFileText size={18} color={colors.copper} aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: colors.navy }}>{doc.title}</div>
                    <div style={{ fontSize: '11.5px', color: colors.muted, marginTop: '2px' }}>
                      {doc.training_name}{doc.training_start ? ` · ${formatDay(doc.training_start)}` : ''}
                      {doc.provider_name ? ` · ${doc.provider_name}` : ''}
                    </div>
                    <div style={{ fontSize: '11.5px', color: colors.muted, marginTop: '2px' }}>
                      {[doc.cost !== null && `${formatFee(doc.cost)} per person`, doc.duration_value && formatDuration(doc.duration_value, doc.duration_unit)].filter(Boolean).join(' · ') || 'No cost or duration added'}
                      {shared && <strong style={{ color: colors.copper }}> · Already shared with this request</strong>}
                    </div>
                  </div>
                  <a href={doc.file_url} target="_blank" rel="noreferrer" style={styles.view} onClick={e => e.stopPropagation()}>
                    View <FiExternalLink size={11} aria-hidden="true" />
                  </a>
                </label>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: '14px' }}>
          <FieldLabel htmlFor="sh-note">Note to the head of department (optional)</FieldLabel>
          <textarea id="sh-note" style={{ ...ui.textarea, minHeight: '60px' }} value={note} maxLength={600} onChange={e => setNote(e.target.value)} placeholder={revising ? 'e.g. The provider agreed to one day at AED 2,000.' : 'e.g. Two options for March. Option 1 includes a follow-up session.'} />
        </div>

        {error && <Notice>{error}</Notice>}
      </Modal>

      {uploading && (
        <UploadProposalModal
          request={request}
          onClose={() => setUploading(false)}
          onUploaded={async (doc) => {
            setUploading(false);
            await load();
            setSelected(list => (revising ? [doc.id] : [...list, doc.id]));
          }}
        />
      )}
    </>
  );
}

const styles = {
  changes:      { padding: '12px 14px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px', marginBottom: '14px' },
  searchWrap:   { display: 'flex', alignItems: 'center', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '0 12px', gap: '8px', flex: 1 },
  searchInput:  { border: 'none', outline: 'none', fontSize: '13px', padding: '9px 0', width: '100%', background: 'transparent', fontFamily: 'Inter, sans-serif' },
  list:         { display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' },
  item:         { display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', border: `1px solid ${colors.border}`, borderRadius: '10px', cursor: 'pointer', background: '#ffffff' },
  itemChecked:  { border: `1px solid ${colors.navy}`, background: '#f5f7fa' },
  itemDisabled: { opacity: 0.6, cursor: 'not-allowed' },
  view:         { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '700', color: colors.gold, textDecoration: 'none', whiteSpace: 'nowrap' },
  empty:        { padding: '28px', border: `1px dashed ${colors.border}`, borderRadius: '10px', fontSize: '13px', color: colors.faint, textAlign: 'center' },
};

export default ShareProposalsModal;
