import React, { useCallback, useEffect, useState } from 'react';
import { FiArchive, FiExternalLink, FiFileText, FiSearch, FiUpload } from 'react-icons/fi';
import api from '../../api';
import { useTrainingRequests } from '../../context/TrainingRequestsContext';
import { LoadingBlock, Modal, Notice, colors, formatDate, formatFee, ui } from '../providers/ui';
import UploadProposalModal from './UploadProposalModal';
import { formatDay, formatDuration, formatFileSize } from './requestUi';

function ProposalLibrary() {
  const { setToast } = useTrainingRequests();
  const [documents, setDocuments] = useState(null);
  const [error,     setError]     = useState('');
  const [search,    setSearch]    = useState('');
  const [uploading, setUploading] = useState(false);
  const [removing,  setRemoving]  = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getProposalDocuments();
      if (!Array.isArray(data)) throw new Error(data?.error || 'Could not load the proposal library.');
      setDocuments(data);
      setError('');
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

  const remove = async () => {
    try {
      const result = await api.archiveProposalDocument(removing.id);
      if (!result || result.error) throw new Error(result?.error || 'Could not remove the proposal.');
      setRemoving(null);
      setToast('Proposal removed from the library.');
      load();
    } catch (err) {
      setRemoving(r => ({ ...r, error: err.message }));
    }
  };

  return (
    <div>
      <div style={styles.controls}>
        <div style={styles.searchWrap}>
          <FiSearch size={14} color={colors.faint} aria-hidden="true" />
          <input style={styles.searchInput} placeholder="Search by title, training or provider" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search proposals" />
        </div>
        <button style={ui.primaryBtn} onClick={() => setUploading(true)}>
          <FiUpload size={13} aria-hidden="true" /> Upload proposal
        </button>
      </div>

      {error && <Notice>{error}</Notice>}

      {documents === null ? (
        <LoadingBlock text="Loading proposal library…" />
      ) : visible.length === 0 ? (
        <div style={styles.empty}>
          {documents.length === 0
            ? 'No proposals uploaded yet. Upload a provider\'s proposal PDF and link it to a training from the Training Calendar.'
            : 'No proposals match your search.'}
        </div>
      ) : (
        <div style={{ ...ui.card, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
              <thead>
                <tr>
                  {['Proposal', 'Training', 'Provider', 'Cost', 'Duration', 'Shared with', 'Uploaded', ''].map(h => (
                    <th key={h || 'actions'} style={ui.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map(doc => (
                  <tr key={doc.id} className="tp-row">
                    <td style={{ ...ui.td, minWidth: '220px' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <FiFileText size={18} color={colors.copper} aria-hidden="true" style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: '600' }}>{doc.title}</div>
                          <div style={{ fontSize: '11px', color: colors.faint }}>{doc.file_name}{doc.file_size ? ` · ${formatFileSize(doc.file_size)}` : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ ...ui.td, fontSize: '12.5px' }}>
                      <div>{doc.training_name}</div>
                      {doc.training_start && <div style={{ fontSize: '11px', color: colors.faint }}>{formatDay(doc.training_start)}</div>}
                    </td>
                    <td style={{ ...ui.td, fontSize: '12.5px', color: doc.provider_name ? colors.navy : colors.faint }}>{doc.provider_name || 'Not listed'}</td>
                    <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{doc.cost !== null ? formatFee(doc.cost) : '—'}</td>
                    <td style={{ ...ui.td, fontSize: '12.5px', whiteSpace: 'nowrap' }}>{doc.duration_value ? formatDuration(doc.duration_value, doc.duration_unit) : '—'}</td>
                    <td style={{ ...ui.td, fontSize: '12.5px' }}>{Number(doc.share_count) ? `${doc.share_count} request${Number(doc.share_count) === 1 ? '' : 's'}` : 'Not shared yet'}</td>
                    <td style={{ ...ui.td, fontSize: '12px', color: colors.muted, whiteSpace: 'nowrap' }}>{formatDate(doc.created_at)}</td>
                    <td style={{ ...ui.td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <a href={doc.file_url} target="_blank" rel="noreferrer" style={{ ...ui.secondaryBtn, padding: '6px 11px', fontSize: '12px', textDecoration: 'none' }}>
                        View <FiExternalLink size={11} aria-hidden="true" />
                      </a>
                      <button aria-label={`Remove ${doc.title}`} title="Remove from library" style={styles.iconBtn} onClick={() => setRemoving(doc)}>
                        <FiArchive size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {uploading && (
        <UploadProposalModal
          onClose={() => setUploading(false)}
          onUploaded={(doc) => {
            setUploading(false);
            setToast(`"${doc.title}" added to the library.`);
            load();
          }}
        />
      )}

      {removing && (
        <Modal
          title="Remove from library?"
          subtitle={removing.title}
          onClose={() => setRemoving(null)}
          width={460}
          footer={(
            <>
              <button style={ui.secondaryBtn} onClick={() => setRemoving(null)}>Cancel</button>
              <button style={{ ...ui.dangerBtn, background: '#991b1b', color: '#ffffff', border: '1.5px solid #991b1b' }} onClick={remove}>Remove</button>
            </>
          )}
        >
          <p style={{ fontSize: '13.5px', color: colors.muted, lineHeight: 1.6, margin: 0 }}>
            The proposal will no longer appear in the library or be available to share. Requests it was already shared with keep it in their history.
          </p>
          {removing.error && <Notice>{removing.error}</Notice>}
        </Modal>
      )}
    </div>
  );
}

const styles = {
  controls:    { display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: '16px' },
  searchWrap:  { display: 'flex', alignItems: 'center', background: '#ffffff', border: `1.5px solid ${colors.border}`, borderRadius: '8px', padding: '0 12px', gap: '8px', flex: '1 1 260px', maxWidth: '380px' },
  searchInput: { border: 'none', outline: 'none', fontSize: '13px', padding: '10px 0', width: '100%', background: 'transparent', fontFamily: 'Inter, sans-serif' },
  empty:       { background: '#ffffff', padding: '48px', border: `1px dashed ${colors.border}`, borderRadius: '12px', fontSize: '13.5px', color: colors.faint, textAlign: 'center' },
  iconBtn:     { background: 'none', border: 'none', cursor: 'pointer', padding: '6px 8px', color: colors.muted, display: 'inline-flex', verticalAlign: 'middle', marginLeft: '4px' },
};

export default ProposalLibrary;
