import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { DUMMY_DEPARTMENTS } from '../dummyData';
import { findCourse, findProvider } from '../data/trainingProviders';

const STORAGE_KEY = 'rak-lms-proposals';

export const PROPOSAL_STATUS = {
  sent:              { label: 'Awaiting response',       bg: '#fef9c3', color: '#a16207' },
  meeting_requested: { label: 'Accepted · Meeting requested', bg: '#dcfce7', color: '#15803d' },
  meeting_scheduled: { label: 'Meeting scheduled',       bg: '#dbeafe', color: '#1d4ed8' },
  more_options:      { label: 'More options requested',  bg: '#f3e8ff', color: '#7c3aed' },
  alternative:       { label: 'Alternative suggested',   bg: '#e0f2fe', color: '#0369a1' },
  declined:          { label: 'Declined',                bg: '#fee2e2', color: '#991b1b' },
  withdrawn:         { label: 'Withdrawn',               bg: '#f1f5f9', color: '#64748b' },
};

export const OPEN_STATUSES = ['sent', 'more_options', 'alternative', 'meeting_requested'];

const ProposalsContext = createContext(null);

const readStored = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const daysAgo = (days, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
};

const buildSeed = (departments) => {
  const pick = (i) => departments[i % departments.length];
  const entry = (id, providerId, courseId, dept, sentDaysAgo, note, extra = {}) => ({
    id,
    providerId,
    courseId,
    departmentId: dept.id,
    departmentName: dept.name,
    hodName: dept.hod || 'Head of Department',
    sentBy: 'Umar',
    sentAt: daysAgo(sentDaysAgo),
    note,
    status: 'sent',
    unread: { hod: true, admin: false },
    history: [{ at: daysAgo(sentDaysAgo), by: 'Umar', action: 'sent', note }],
    ...extra,
  });

  return [
    entry('P-1001', 'gsa', 'gsa-c2', pick(0), 1,
      'The team closed fewer off-plan deals last quarter. This programme worked well for us in June and the new joiners have not attended it yet.'),
    entry('P-1002', 'hct', 'hct-c3', pick(5), 6,
      'The new data protection law applies to tenant and buyer records. A one-day session would cover what the team needs.',
      {
        status: 'meeting_requested',
        unread: { hod: false, admin: true },
        meeting: { preferred: 'Next Tuesday or Wednesday morning' },
        history: [
          { at: daysAgo(6), by: 'Umar', action: 'sent', note: 'The new data protection law applies to tenant and buyer records. A one-day session would cover what the team needs.' },
          { at: daysAgo(2, 14), by: pick(5).hod || 'Head of Department', action: 'meeting_requested', note: 'Agreed, this is a priority. Let us meet to agree dates and numbers.', meta: 'Preferred: Next Tuesday or Wednesday morning' },
        ],
      }),
    entry('P-1003', 'agfa', 'agfa-c3', pick(3), 9,
      'Useful before the year-end audit, especially for the lease accounting team.',
      {
        status: 'more_options',
        unread: { hod: false, admin: true },
        history: [
          { at: daysAgo(9), by: 'Umar', action: 'sent', note: 'Useful before the year-end audit, especially for the lease accounting team.' },
          { at: daysAgo(4, 11), by: pick(3).hod || 'Head of Department', action: 'more_options', note: 'Good topic, but can you find an online option? The team cannot leave the office during closing.' },
        ],
      }),
    entry('P-1004', 'falcon', 'fsa-c2', pick(7), 14,
      'Complaint volumes went up after the handover season. This course focuses on calm, empathetic conversations.',
      {
        status: 'alternative',
        unread: { hod: false, admin: false },
        alternative: { providerId: 'gsa', courseId: 'gsa-c5' },
        history: [
          { at: daysAgo(14), by: 'Umar', action: 'sent', note: 'Complaint volumes went up after the handover season. This course focuses on calm, empathetic conversations.' },
          { at: daysAgo(11, 16), by: pick(7).hod || 'Head of Department', action: 'alternative', note: 'Two days is too long for the call centre. The one-day Gulf Skills course looks like a better fit.', meta: 'Suggested: Handling Difficult Customer Conversations' },
        ],
      }),
    entry('P-1005', 'dlh', 'dlh-c4', pick(6), 20,
      'Covers paid campaigns for property launches.',
      {
        status: 'declined',
        unread: { hod: false, admin: false },
        history: [
          { at: daysAgo(20), by: 'Umar', action: 'sent', note: 'Covers paid campaigns for property launches.' },
          { at: daysAgo(18, 9), by: pick(6).hod || 'Head of Department', action: 'declined', note: 'We already have an agency handling paid media this year.' },
        ],
      }),
  ];
};

export function ProposalsProvider({ user, children }) {
  const [proposals,   setProposals]   = useState(() => readStored() || []);
  const [departments, setDepartments] = useState([]);
  const [toast,       setToast]       = useState(null);
  const [focusId,     setFocusId]     = useState(null);

  useEffect(() => {
    let active = true;
    api.getDepartments()
      .then(data => {
        if (!active) return;
        setDepartments(Array.isArray(data) && data.length ? data : DUMMY_DEPARTMENTS);
      })
      .catch(() => active && setDepartments(DUMMY_DEPARTMENTS));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!departments.length || readStored()) return;
    setProposals(buildSeed(departments));
  }, [departments]);

  useEffect(() => {
    if (proposals.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(proposals));
  }, [proposals]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const isHod = user?.role === 'hod';

  const visible = useMemo(() => {
    const list = isHod
      ? proposals.filter(p => String(p.departmentId) === String(user?.department_id))
      : proposals;
    return [...list].sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
  }, [proposals, isHod, user]);

  const unreadFor = useMemo(
    () => visible.filter(p => (isHod ? p.unread.hod : p.unread.admin)),
    [visible, isHod]
  );

  const update = useCallback((id, changer) => {
    setProposals(list => list.map(p => (p.id === id ? changer(p) : p)));
  }, []);

  const sendProposal = useCallback(({ providerId, courseId, department, note }) => {
    const now = new Date().toISOString();
    const sender = user?.name || 'L&D Manager';
    const proposal = {
      id: `P-${Date.now().toString().slice(-6)}`,
      providerId,
      courseId,
      departmentId: department.id,
      departmentName: department.name,
      hodName: department.hod || 'Head of Department',
      sentBy: sender,
      sentAt: now,
      note,
      status: 'sent',
      unread: { hod: true, admin: false },
      history: [{ at: now, by: sender, action: 'sent', note }],
    };
    setProposals(list => [proposal, ...list]);
    setToast(`Proposal sent to ${proposal.hodName}. They will get a notification and an email.`);
    return proposal;
  }, [user]);

  const respond = useCallback((id, action, { note = '', meta, alternative, meeting } = {}) => {
    const now = new Date().toISOString();
    const by = user?.name || (isHod ? 'Head of Department' : 'L&D Manager');
    update(id, p => ({
      ...p,
      status: action,
      ...(alternative ? { alternative } : {}),
      ...(meeting ? { meeting: { ...p.meeting, ...meeting } } : {}),
      unread: isHod ? { hod: false, admin: true } : { hod: true, admin: false },
      history: [...p.history, { at: now, by, action, note, meta }],
    }));
    const target = proposals.find(p => p.id === id);
    if (target) {
      setToast(isHod
        ? `${target.sentBy} has been notified of your response.`
        : `${target.hodName} has been notified.`);
    }
  }, [update, user, isHod, proposals]);

  const markRead = useCallback((id) => {
    update(id, p => {
      const key = isHod ? 'hod' : 'admin';
      return p.unread[key] ? { ...p, unread: { ...p.unread, [key]: false } } : p;
    });
  }, [update, isHod]);

  const hasOpenProposal = useCallback((providerId, courseId) =>
    visible.find(p =>
      p.providerId === providerId &&
      p.courseId === courseId &&
      OPEN_STATUSES.includes(p.status)
    ), [visible]);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setProposals(buildSeed(departments.length ? departments : DUMMY_DEPARTMENTS));
    setToast('Demo proposals have been reset.');
  }, [departments]);

  const value = {
    proposals: visible,
    unread: unreadFor,
    departments,
    isHod,
    sendProposal,
    respond,
    markRead,
    hasOpenProposal,
    resetDemo,
    toast,
    setToast,
    focusId,
    setFocusId,
  };

  return <ProposalsContext.Provider value={value}>{children}</ProposalsContext.Provider>;
}

export const useProposals = () => useContext(ProposalsContext);

export const describeProposal = (proposal) => ({
  provider: findProvider(proposal.providerId),
  course: findCourse(proposal.providerId, proposal.courseId),
});
