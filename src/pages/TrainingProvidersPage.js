import React, { useEffect, useState } from 'react';
import { FiCheckCircle, FiGrid, FiSend } from 'react-icons/fi';
import { useProposals } from '../context/ProposalsContext';
import ProviderDirectory from '../components/providers/ProviderDirectory';
import ProviderDetail from '../components/providers/ProviderDetail';
import ProposalsPanel from '../components/providers/ProposalsPanel';
import SendProposalModal from '../components/providers/SendProposalModal';
import ProposalDetailModal from '../components/providers/ProposalDetailModal';
import { colors } from '../components/providers/ui';
import '../components/providers/providers.css';

function TrainingProvidersPage() {
  const { unread, isHod, focusId, setFocusId, toast, resetDemo } = useProposals();

  const [tab,        setTab]        = useState(isHod && unread.length ? 'proposals' : 'providers');
  const [providerId, setProviderId] = useState(null);
  const [sendDraft,  setSendDraft]  = useState(null);
  const [proposalId, setProposalId] = useState(null);

  useEffect(() => {
    if (!focusId) return;
    setTab('proposals');
    setProposalId(focusId);
    setFocusId(null);
  }, [focusId, setFocusId]);

  const openProvider = (id) => {
    setProposalId(null);
    setTab('providers');
    setProviderId(id);
  };

  const tabs = [
    { id: 'providers', label: 'Training Providers', icon: FiGrid },
    { id: 'proposals', label: 'Proposals', icon: FiSend, badge: unread.length },
  ];

  return (
    <div style={styles.page}>
      <div style={styles.tabBar} role="tablist">
        {tabs.map(t => (
          <button
            key={t.id}
            role="tab"
            className="tp-tab"
            aria-selected={tab === t.id}
            onClick={() => { setTab(t.id); if (t.id === 'providers') setProviderId(null); }}
            style={{ ...styles.tab, ...(tab === t.id ? styles.tabActive : {}) }}
          >
            <t.icon size={14} aria-hidden="true" /> {t.label}
            {t.badge > 0 && <span style={styles.badge}>{t.badge}</span>}
          </button>
        ))}
      </div>

      {tab === 'providers' && !providerId && <ProviderDirectory onOpen={setProviderId} />}

      {tab === 'providers' && providerId && (
        <ProviderDetail
          providerId={providerId}
          onBack={() => setProviderId(null)}
          onSendProposal={(pid, cid) => setSendDraft({ providerId: pid, courseId: cid })}
          onOpenProposal={setProposalId}
        />
      )}

      {tab === 'proposals' && (
        <>
          <ProposalsPanel onOpen={setProposalId} onNew={() => setSendDraft({})} />
          {!isHod && (
            <div style={{ textAlign: 'right', marginTop: '12px' }}>
              <button style={styles.resetBtn} onClick={resetDemo}>Reset sample proposals</button>
            </div>
          )}
        </>
      )}

      {sendDraft && (
        <SendProposalModal
          {...sendDraft}
          onClose={() => setSendDraft(null)}
        />
      )}

      {proposalId && (
        <ProposalDetailModal
          proposalId={proposalId}
          onClose={() => setProposalId(null)}
          onOpenProvider={openProvider}
          onSendAnother={p => setSendDraft({ providerId: p.providerId, departmentId: p.departmentId, followUpOf: p.id })}
        />
      )}

      {toast && (
        <div className="tp-toast" role="status" style={styles.toast}>
          <FiCheckCircle size={16} color="#4ade80" aria-hidden="true" /> {toast}
        </div>
      )}
    </div>
  );
}

const styles = {
  page:      { padding: '30px', minHeight: '100%', background: colors.page, fontFamily: 'Inter, sans-serif' },
  tabBar:    { display: 'flex', gap: '4px', borderBottom: `1px solid ${colors.border}`, marginBottom: '22px' },
  tab:       { display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'none', border: 'none', borderBottom: '2px solid transparent', marginBottom: '-1px', fontSize: '13.5px', fontWeight: '500', color: colors.muted, cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  tabActive: { color: colors.navy, fontWeight: '700', borderBottomColor: colors.navy },
  badge:     { minWidth: '18px', height: '18px', padding: '0 5px', borderRadius: '9px', background: colors.copper, color: '#ffffff', fontSize: '10.5px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' },
  resetBtn:  { background: 'none', border: 'none', color: colors.faint, fontSize: '11.5px', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'Inter, sans-serif' },
  toast:     { position: 'fixed', bottom: '24px', right: '24px', zIndex: 1200, display: 'flex', alignItems: 'center', gap: '10px', maxWidth: '420px', background: colors.navy, color: '#ffffff', padding: '13px 18px', borderRadius: '10px', fontSize: '13px', boxShadow: '0 12px 32px rgba(5,28,44,0.3)' },
};

export default TrainingProvidersPage;
