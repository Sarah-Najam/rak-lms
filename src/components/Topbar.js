// ============================================================
// Topbar.js — The top bar that appears on every page
//
// WHAT IT HAS (from the wireframe):
// 1. Page title on the left
// 2. Search bar in the center
// 3. User name + designation + profile photo on the right
//
// WHY A SEPARATE COMPONENT?
// The topbar appears on ALL pages.
// Building it once here means we never repeat code.
// If we want to change it, we change ONE file.
// ============================================================

import React, { useRef, useState } from 'react';
import { FiBell, FiLogOut, FiSettings } from 'react-icons/fi';
import api from '../api';
import { useTrainingRequests } from '../context/TrainingRequestsContext';
import { daysLeftText, formatExpiryDate, useExpiringTrainings } from '../context/ExpiringTrainingsContext';
import { EVENT_LABELS } from './requests/requestUi';

function Topbar({ title, user, onNavigate, onLogout }) {

  const [search, setSearch] = useState('');

  const [accountOpen, setAccountOpen] = useState(false);
  const accountButton = useRef(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState({ loading: false, error: false, courses: [] });
  const notificationButton = useRef(null);
  const { unread: unreadRequests, setFocusId } = useTrainingRequests();
  const { alerts: expiryAlerts, markRead: markExpiryRead, setFocusId: setExpiryFocusId } = useExpiringTrainings();
  const badgeCount = unreadRequests.length + expiryAlerts.length;

  const openExpiry = (id) => {
    setNotificationsOpen(false);
    markExpiryRead(id);
    onNavigate('dashboard');
    setExpiryFocusId(id);
  };

  const openRequest = (id) => {
    setNotificationsOpen(false);
    onNavigate('dashboard');
    setFocusId(id);
  };

  const loadNotifications = async () => {
    setNotifications({ loading: true, error: false, courses: [] });
    try {
      const courses = await api.getCourses();
      if (!Array.isArray(courses)) throw new Error('Courses unavailable');

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);
      const upcoming = courses
        .filter(course => course.status === 'Pending' && course.start_date)
        .map(course => ({ ...course, start: new Date(course.start_date) }))
        .filter(course => course.start >= today && course.start < nextWeek)
        .sort((a, b) => a.start - b.start);
      setNotifications({ loading: false, error: false, courses: upcoming });
    } catch {
      setNotifications({ loading: false, error: true, courses: [] });
    }
  };

  const toggleNotifications = () => {
    if (!notificationsOpen && !notifications.loading) loadNotifications();
    setNotificationsOpen(!notificationsOpen);
  };

  return (
    <div style={styles.topbar}>

      {/* ── LEFT: Page Title ── */}
      <div style={styles.titleWrap}>
        <h2 style={styles.title}>{title}</h2>
      </div>

      {/* ── CENTER: Search Bar ── */}
      <div style={styles.searchWrap}>
        <span style={styles.searchIcon}>🔍</span>
        <input
          style={styles.searchInput}
          placeholder="Search here"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* ── RIGHT: User Info ── */}
      <div style={styles.userWrap}>

        <div
          style={{ position: 'relative' }}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setNotificationsOpen(false);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && notificationsOpen) {
              setNotificationsOpen(false);
              notificationButton.current.focus();
            }
          }}
        >
          <button
            ref={notificationButton}
            type="button"
            style={styles.iconBtn}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-controls="topbar-notifications"
            onClick={toggleNotifications}
          >
            <FiBell size={18} aria-hidden="true" />
            {badgeCount > 0 && (
              <span style={styles.bellBadge} aria-label={`${badgeCount} new notifications`}>
                {badgeCount}
              </span>
            )}
          </button>
          <div id="topbar-notifications" hidden={!notificationsOpen} style={styles.notificationPanel}>
            {unreadRequests.length > 0 && (
              <div style={styles.proposalSection}>
                <h3 style={styles.notificationHeading}>Training requests</h3>
                <ul style={styles.notificationList}>
                  {unreadRequests.map(request => (
                    <li key={request.id}>
                      <button type="button" style={styles.proposalItem} onClick={() => openRequest(request.id)}>
                        <span style={styles.proposalDot} />
                        <span>
                          <strong style={{ display: 'block', color: '#051c2c' }}>{request.title}</strong>
                          <span style={{ color: '#526174' }}>
                            {request.last_by} {EVENT_LABELS[request.last_action] || 'updated this request'}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {expiryAlerts.length > 0 && (
              <div style={styles.proposalSection}>
                <h3 style={styles.notificationHeading}>Expiring trainings</h3>
                <ul style={styles.notificationList}>
                  {expiryAlerts.map(item => (
                    <li key={item.id}>
                      <button type="button" style={styles.proposalItem} onClick={() => openExpiry(item.id)}>
                        <span style={{ ...styles.proposalDot, background: item.days_left < 0 ? '#b91c1c' : '#c8973a' }} />
                        <span>
                          <strong style={{ display: 'block', color: '#051c2c' }}>{item.title} (Mandatory)</strong>
                          <span style={{ color: '#526174' }}>
                            {item.days_left < 0 ? 'Expired on' : 'Expires on'} {formatExpiryDate(item.expiry_date)}
                            {item.days_left >= 0 ? `, ${daysLeftText(item.days_left)}` : ''} · {item.attendees} attendee{item.attendees === 1 ? '' : 's'}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <h3 style={styles.notificationHeading}>Upcoming courses</h3>
            <p style={styles.notificationText}>Scheduled to start in the next 7 days</p>
            <div aria-live="polite">
              {notifications.loading && <p style={styles.notificationText}>Loading courses…</p>}
              {notifications.error && <p style={styles.notificationText}>Could not load upcoming courses.</p>}
              {!notifications.loading && !notifications.error && notifications.courses.length === 0 && (
                <p style={styles.notificationText}>No upcoming courses this week.</p>
              )}
              {notifications.courses.length > 0 && (
                <ul style={styles.notificationList}>
                  {notifications.courses.map(course => (
                    <li key={course.id} style={styles.notificationItem}>
                      <strong>{course.title}</strong>
                      <span>{course.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button type="button" style={styles.accountAction} onClick={() => {
              setNotificationsOpen(false);
              onNavigate('courses');
              notificationButton.current.focus();
            }}>
              View Courses
            </button>
          </div>
        </div>

        {/* User name + designation */}
        <div style={styles.userInfo}>
          <div style={styles.userName}>
            {user?.name || 'Training Manager'}
          </div>
          <div style={styles.userDesig}>
            {/* Small person icon + designation */}
            <span style={styles.desigIcon}>👤</span>
            <span style={styles.desigText}>
              {user?.role || 'Administrator'}
            </span>
          </div>
        </div>

        <div
          style={{ position: 'relative' }}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && accountOpen) {
              setAccountOpen(false);
              accountButton.current.focus();
            }
          }}
        >
          <button
            ref={accountButton}
            type="button"
            style={styles.avatar}
            aria-label="Account options"
            aria-expanded={accountOpen}
            aria-controls="topbar-account-options"
            onClick={() => setAccountOpen(open => !open)}
          >
            {(user?.name || 'TM').split(' ').slice(0, 2).map(word => word[0]).join('').toUpperCase()}
          </button>
          <div id="topbar-account-options" hidden={!accountOpen} style={styles.accountMenu}>
            {user?.role !== 'hod' && (
              <button type="button" style={styles.accountAction} onClick={() => {
                setAccountOpen(false);
                onNavigate('settings');
                accountButton.current.focus();
              }}>
                <FiSettings aria-hidden="true" /> Settings
              </button>
            )}
            <button type="button" style={styles.accountAction} onClick={() => {
              setAccountOpen(false);
              onLogout();
            }}>
              <FiLogOut aria-hidden="true" /> Sign Out
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

const styles = {
  accountMenu: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    minWidth: '150px',
    zIndex: 20,
    background: '#ffffff',
    border: '1px solid #e8ecf0',
    borderRadius: '8px',
    boxShadow: '0 4px 16px rgba(5,28,44,0.16)',
    padding: '4px',
  },
  accountAction: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '9px 10px',
    width: '100%',
    background: 'transparent',
    border: 'none',
    color: '#051c2c',
    textAlign: 'left',
    cursor: 'pointer',
  },
  topbar: {
    height: '64px',
    background: '#ffffff',
    borderBottom: '1px solid #e8ecf0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 28px',
    flexShrink: 0,
    // WHY flexShrink: 0?
    // The topbar should never shrink when the page content
    // is tall. It stays a fixed height always.
    gap: '16px',
  },

  // Left
  titleWrap: { minWidth: '160px' },
  title: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#051c2c',
    margin: 0,
    letterSpacing: '-0.3px',
  },

  // Center search
  searchWrap: {
    flex: 1,
    maxWidth: '420px',
    display: 'flex',
    alignItems: 'center',
    background: '#f2f4f6',
    border: '1.5px solid #e8ecf0',
    borderRadius: '10px',
    padding: '0 14px',
    gap: '8px',
    transition: 'border-color 0.15s',
  },
  searchIcon: { fontSize: '14px', flexShrink: 0 },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: '13.5px',
    color: '#051c2c',
    padding: '10px 0',
    fontFamily: 'Inter, sans-serif',
  },

  // Right user section
  userWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    minWidth: '220px',
    justifyContent: 'flex-end',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    position: 'relative',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
  },
  notificationPanel: {
    position: 'absolute',
    top: 'calc(100% + 12px)',
    right: 0,
    width: 'min(320px, 75vw)',
    zIndex: 20,
    padding: '12px',
    background: '#ffffff',
    border: '1px solid #e8ecf0',
    borderRadius: '8px',
    boxShadow: '0 4px 16px rgba(5,28,44,0.16)',
  },
  bellBadge: {
    position: 'absolute',
    top: '-3px',
    right: '-4px',
    minWidth: '16px',
    height: '16px',
    padding: '0 4px',
    borderRadius: '8px',
    background: '#AF5F46',
    color: '#ffffff',
    fontSize: '10px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    border: '2px solid #ffffff',
  },
  proposalSection: {
    paddingBottom: '10px',
    marginBottom: '10px',
    borderBottom: '1px solid #e8ecf0',
  },
  proposalItem: {
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    width: '100%',
    padding: '8px 6px',
    background: '#fffbf3',
    border: 'none',
    borderRadius: '6px',
    marginBottom: '4px',
    textAlign: 'left',
    fontSize: '12px',
    lineHeight: 1.4,
    cursor: 'pointer',
    fontFamily: 'Inter, sans-serif',
  },
  proposalDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: '#AF5F46',
    marginTop: '5px',
    flexShrink: 0,
  },
  notificationHeading: { fontSize: '14px', marginBottom: '4px', color: '#051c2c' },
  notificationText: { fontSize: '12px', color: '#526174', marginBottom: '8px' },
  notificationList: { listStyle: 'none', maxHeight: '210px', overflowY: 'auto' },
  notificationItem: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '8px 0',
    borderBottom: '1px solid #e8ecf0',
    fontSize: '12px',
  },
  userInfo: { textAlign: 'right' },
  userName: {
    fontSize: '13.5px',
    fontWeight: '700',
    color: '#051c2c',
    lineHeight: 1.2,
  },
  userDesig: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '4px',
    marginTop: '3px',
  },
  desigIcon: { fontSize: '10px' },
  desigText: {
    fontSize: '11px',
    color: '#ffffff',
    background: '#051c2c',
    padding: '2px 8px',
    borderRadius: '4px',
    fontWeight: '500',
  },
  avatar: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    background: '#051c2c',
    border: '2px solid #e8ecf0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '700',
    color: '#ffffff',
    flexShrink: 0,
    cursor: 'pointer',
  },
};

export default Topbar;