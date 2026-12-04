import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';

const POLL_INTERVAL = 5 * 60 * 1000;

const ExpiringTrainingsContext = createContext(null);

export function ExpiringTrainingsProvider({ user, children }) {
  const enabled = user?.role === 'admin' || user?.role === 'hod';

  const [items,        setItems]        = useState([]);
  const [alerts,       setAlerts]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [focusId,      setFocusId]      = useState(null);
  const [courseSearch, setCourseSearch] = useState('');

  const refresh = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    try {
      const [list, unread] = await Promise.all([api.getExpiringTrainings(), api.getExpiryAlerts()]);
      if (Array.isArray(list)) setItems(list);
      if (Array.isArray(unread)) setAlerts(unread);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [refresh]);

  const markRead = useCallback(async (courseId) => {
    setAlerts(list => list.filter(a => a.id !== courseId));
    setItems(list => list.map(i => (i.id === courseId ? { ...i, alert_read: true } : i)));
    try {
      await api.markExpiryAlertRead(courseId);
    } catch {}
  }, []);

  const value = {
    enabled,
    items,
    alerts,
    loading,
    refresh,
    markRead,
    focusId,
    setFocusId,
    courseSearch,
    setCourseSearch,
  };

  return <ExpiringTrainingsContext.Provider value={value}>{children}</ExpiringTrainingsContext.Provider>;
}

export const useExpiringTrainings = () => useContext(ExpiringTrainingsContext);

export const formatExpiryDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

export const daysLeftText = (days) => {
  if (days < 0) return `Expired ${Math.abs(days)} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  return `in ${days} days`;
};
