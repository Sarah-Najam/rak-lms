import React, { useState } from 'react';
import { FiCheckCircle, FiFileText, FiGrid } from 'react-icons/fi';
import { useTrainingRequests } from '../context/TrainingRequestsContext';
import ProviderDirectory from '../components/providers/ProviderDirectory';
import ProviderDetail from '../components/providers/ProviderDetail';
import ProposalLibrary from '../components/requests/ProposalLibrary';
import { colors } from '../components/providers/ui';
import '../components/providers/providers.css';

function TrainingProvidersPage() {
  const { isAdmin, toast } = useTrainingRequests();

  const [tab,        setTab]        = useState('providers');
  const [providerId, setProviderId] = useState(null);

  const tabs = [
    { id: 'providers', label: 'Training Providers', icon: FiGrid },
    ...(isAdmin ? [{ id: 'library', label: 'Proposal Library', icon: FiFileText }] : []),
  ];

  return (
    <div style={styles.page}>
      {tabs.length > 1 && (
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
            </button>
          ))}
        </div>
      )}

      {tab === 'providers' && !providerId && <ProviderDirectory isAdmin={isAdmin} onOpen={setProviderId} />}
      {tab === 'providers' && providerId && <ProviderDetail providerId={providerId} onBack={() => setProviderId(null)} />}
      {tab === 'library' && isAdmin && <ProposalLibrary />}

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
  tab:       { display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'none', borderWidth: '0 0 2px', borderStyle: 'solid', borderColor: 'transparent', marginBottom: '-1px', fontSize: '13.5px', fontWeight: '500', color: colors.muted, cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  tabActive: { color: colors.navy, fontWeight: '700', borderColor: `transparent transparent ${colors.navy}` },
  toast:     { position: 'fixed', bottom: '24px', right: '24px', zIndex: 1200, display: 'flex', alignItems: 'center', gap: '10px', maxWidth: '420px', background: colors.navy, color: '#ffffff', padding: '13px 18px', borderRadius: '10px', fontSize: '13px', boxShadow: '0 12px 32px rgba(5,28,44,0.3)' },
};

export default TrainingProvidersPage;
