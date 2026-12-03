import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';

export const PROPOSAL_STATUS = {
  sent:              { label: 'Awaiting response',            bg: '#fef9c3', color: '#a16207' },
  meeting_requested: { label: 'Accepted · Meeting requested', bg: '#dcfce7', color: '#15803d' },
  changes_requested: { label: 'Changes requested',            bg: '#ffedd5', color: '#c2410c' },
  more_options:      { label: 'More options requested',       bg: '#f3e8ff', color: '#7c3aed' },
  alternative:       { label: 'Alternative suggested',        bg: '#e0f2fe', color: '#0369a1' },
  declined:          { label: 'Declined',                     bg: '#fee2e2', color: '#991b1b' },
  withdrawn:         { label: 'Withdrawn',                    bg: '#f1f5f9', color: '#64748b' },
};

export const OPEN_STATUSES = ['sent', 'changes_requested', 'more_options', 'alternative', 'meeting_requested'];

const POLL_INTERVAL = 60000;

const ProposalsContext = createContext(null);

export function ProposalsProvider({ user, children }) {
  const isHod   = user?.role === 'hod';
  const isAdmin = user?.role === 'admin';

  const [proposals, setProposals] = useState([]);
  const [unread,    setUnread]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [toast,     setToast]     = useState(null);
  const [focusId,   setFocusId]   = useState(null);

  const refreshUnread = useCallback(async () => {
    if (!isHod && !isAdmin) return;
    try {
      const data = await api.getUnreadProposals();
      if (Array.isArray(data)) setUnread(data);
    } catch {}
  }, [isHod, isAdmin]);

  const refresh = useCallback(async () => {
    if (!isHod && !isAdmin) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getProposals();
      if (Array.isArray(data)) setProposals(data);
    } catch {
    } finally {
      setLoading(false);
    }
    refreshUnread();
  }, [isHod, isAdmin, refreshUnread]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refreshUnread, POLL_INTERVAL);
    const onFocus = () => refreshUnread();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh, refreshUnread]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const sendProposal = useCallback(async (payload) => {
    const result = await api.sendProposal(payload);
    if (result?.error) throw new Error(result.error);
    setToast(`Proposal sent to ${result.hod_name || result.department_name}.`);
    await refresh();
    return result;
  }, [refresh]);

  const respond = useCallback(async (id, payload) => {
    const result = await api.respondToProposal(id, payload);
    if (result?.error) throw new Error(result.error);
    setToast(isHod
      ? `${result.sent_by_name || 'The sender'} has been notified of your response.`
      : `${result.hod_name || result.department_name} has been notified.`);
    await refresh();
    return result;
  }, [refresh, isHod]);

  const markRead = useCallback(async (id) => {
    try {
      await api.markProposalRead(id);
      setUnread(list => list.filter(p => p.id !== id));
      setProposals(list => list.map(p => (
        p.id === id ? { ...p, [isHod ? 'hod_unread' : 'sender_unread']: false } : p
      )));
    } catch {}
  }, [isHod]);

  const value = {
    proposals,
    unread,
    loading,
    isHod,
    isAdmin,
    refresh,
    sendProposal,
    respond,
    markRead,
    toast,
    setToast,
    focusId,
    setFocusId,
  };

  return <ProposalsContext.Provider value={value}>{children}</ProposalsContext.Provider>;
}

export const useProposals = () => useContext(ProposalsContext);

export const isUnreadFor = (proposal, isHod) =>
  Boolean(isHod ? proposal.hod_unread : proposal.sender_unread);
