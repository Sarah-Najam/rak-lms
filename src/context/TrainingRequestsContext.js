import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';

const POLL_INTERVAL = 60000;

const TrainingRequestsContext = createContext(null);

export function TrainingRequestsProvider({ user, children }) {
  const isHod   = user?.role === 'hod';
  const isAdmin = user?.role === 'admin';

  const [requests, setRequests] = useState([]);
  const [unread,   setUnread]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [toast,    setToast]    = useState(null);
  const [focusId,  setFocusId]  = useState(null);

  const refreshUnread = useCallback(async () => {
    if (!isHod && !isAdmin) return;
    try {
      const data = await api.getUnreadTrainingRequests();
      if (Array.isArray(data)) setUnread(data);
    } catch {}
  }, [isHod, isAdmin]);

  const refresh = useCallback(async () => {
    if (!isHod && !isAdmin) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getTrainingRequests();
      if (Array.isArray(data)) setRequests(data);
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

  const markRead = useCallback(async (id) => {
    try {
      await api.markTrainingRequestRead(id);
      setUnread(list => list.filter(r => r.id !== id));
      setRequests(list => list.map(r => (
        r.id === id ? { ...r, [isHod ? 'hod_unread' : 'admin_unread']: false } : r
      )));
    } catch {}
  }, [isHod]);

  const run = useCallback(async (request, message) => {
    const result = await request();
    if (!result || result.error) throw new Error(result?.error || 'Something went wrong. Please try again.');
    if (message) setToast(typeof message === 'function' ? message(result) : message);
    refresh();
    return result;
  }, [refresh]);

  const value = {
    requests,
    unread,
    loading,
    isHod,
    isAdmin,
    refresh,
    markRead,
    run,
    toast,
    setToast,
    focusId,
    setFocusId,
  };

  return <TrainingRequestsContext.Provider value={value}>{children}</TrainingRequestsContext.Provider>;
}

export const useTrainingRequests = () => useContext(TrainingRequestsContext);

export const isUnreadFor = (request, isHod) =>
  Boolean(isHod ? request.hod_unread : request.admin_unread);
