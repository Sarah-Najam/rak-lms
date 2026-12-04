import React, { useState, useEffect } from 'react';
import api from '../api';
import TrainingRequestsPanel from '../components/requests/TrainingRequestsPanel';
import ExpiringTrainingsPanel from '../components/expiry/ExpiringTrainingsPanel';
import { formatTotalHours } from '../utils/hours';

function DashboardPage({ user, onNavigate }) {
  const canOpenCalendar = user?.role !== 'hod';

  const [stats,        setStats]        = useState(null);
  const [nationalityCounts, setNationalityCounts] = useState(null);
  const [courses,      setCourses]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [calView,      setCalView]      = useState('Monthly');
  const [satView,      setSatView]      = useState('Monthly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    loadData(selectedYear);
  }, [selectedYear]);

  const loadData = (year) => {
    setLoading(true);
    Promise.all([
      api.getReports({ year }),

      api.getCourses(),
      api.getLearners().catch(() => null),
    ]).then(([s, c, learners]) => {
      setNationalityCounts(Array.isArray(learners) ? countNationalities(learners) : null);
      setStats(s);
      if (Array.isArray(c)) setCourses(c);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  const isCurrentYear = stats?.isCurrentYear !== false;

  // Filter courses for the selected year
  const coursesThisYear = courses.filter(c => {
    const d = c.start_date || c.end_date || c.created_at;
    if (!d) return false;
    return new Date(d).getFullYear() === selectedYear;
  });

  const developmentalUpcoming = coursesThisYear
    .filter(c => isCurrentYear
      ? (c.status === 'Pending' || c.status === 'Ongoing') && (c.training_type || 'Developmental') === 'Developmental'
      : c.status === 'Completed' && (c.training_type || 'Developmental') === 'Developmental'
    )
    .slice(0, 5);

  const mandatoryUpcoming = coursesThisYear
    .filter(c => isCurrentYear
      ? (c.status === 'Pending' || c.status === 'Ongoing') && c.training_type === 'Mandatory'
      : c.status === 'Completed' && c.training_type === 'Mandatory'
    )
    .slice(0, 5);

  const fmtDate = d => d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    : '—';

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun',
                  'Jul','Aug','Sep','Oct','Nov','Dec'];

  const coursesByMonth = MONTHS.map((month, i) => ({
    label: month,
    value: coursesThisYear.filter(c => {
      const d = c.start_date || c.end_date;
      if (!d) return false;
      return new Date(d).getMonth() === i;
    }).length,
  }));

  const coursesByQuarter = ['Q1','Q2','Q3','Q4'].map((q, i) => ({
    label: q,
    value: coursesThisYear.filter(c => {
      const d = c.start_date || c.end_date;
      if (!d) return false;
      return Math.floor(new Date(d).getMonth() / 3) === i;
    }).length,
  }));

  const calData  = calView === 'Monthly' ? coursesByMonth : coursesByQuarter;
  const maxCal   = Math.max(...calData.map(d => d.value), 1);

  const trendData  = satView === 'Monthly'
    ? (stats?.satisfactionTrend     || [])
    : (stats?.satisfactionQuarterly || []);
  const trendKey   = satView === 'Monthly' ? 'month' : 'quarter';
  const overallPct = stats?.overallSatisfaction || 0;
  const hasTrend   = trendData.some(d => d.score > 0);

  const openCoursesForPeriod = (label, index, view, ratedOnly = false) => {
    const monthCount = view === 'Monthly' ? 1 : 3;
    onNavigate('courses', {
      year: selectedYear, label, firstMonth: index * monthCount, monthCount, ratedOnly,
    });
  };

  const availableYears = stats?.availableYears || [new Date().getFullYear()];

  if (loading) return (
    <div style={{ padding: '40px', textAlign: 'center', color: '#9baabb', fontSize: '14px' }}>
      Loading dashboard...
    </div>
  );

  return (
    <div style={styles.page}>

      {/* ── HEADER WITH YEAR SELECTOR ── */}
      <div style={styles.pageHeader}>
        <div style={{ fontSize: '20px', fontWeight: '700', color: '#051c2c' }}>
          Training Summary
          {!isCurrentYear && (
            <span style={styles.pastYearTag}>Viewing {selectedYear} (archived)</span>
          )}
        </div>
        <div style={styles.yearSelectWrap}>
          <span style={{ fontSize: '12px', color: '#5a6878', fontWeight: '600' }}>Year</span>
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(+e.target.value)}
            style={styles.yearSelect}
          >
            {availableYears.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <style>{dashboardGridStyles}</style>
      <div className="lms-dashboard-grid">

        {/* ── LEFT COLUMN ── */}
        <div className="lms-dashboard-group">

          {/* ── 2×2 STAT CARDS ── */}
          <div className="lms-dashboard-group">

            <div className="lms-interactive-card" style={{ ...styles.statCard, gridArea: 'learners', background: '#051C2C' }}>
              <button type="button" className="lms-card-action" aria-label="Open Learners" onClick={() => onNavigate('learners')} />
              <div style={styles.statIcon}>🎓</div>
              <div style={styles.statNum}>{stats?.totalLearners || 0}</div>
              <div style={styles.statLabel}>Total Learners</div>
              <div style={styles.statSub}>As of end of {selectedYear}</div>
              {nationalityCounts && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: '10px', fontSize: '12px', color: '#fff' }}>
                  <span>Emirati: <strong>{nationalityCounts.emirati}</strong></span>
                  <span>Non-Emirati: <strong>{nationalityCounts.nonEmirati}</strong></span>
                  {nationalityCounts.unknown > 0 && (
                    <span>Unspecified: <strong>{nationalityCounts.unknown}</strong></span>
                  )}
                </div>
              )}
            </div>

            <div className="lms-interactive-card" style={{ ...styles.statCard, gridArea: 'courses', background: '#AF5F46' }}>
              <button type="button" className="lms-card-action" aria-label="Open Courses" onClick={() => onNavigate('courses')} />
              <div style={styles.statIcon}>📚</div>
              <div style={styles.statNum}>{stats?.totalCourses || 0}</div>
              <div style={styles.statLabel}>Total Courses</div>
              <div style={styles.statSub}>As of end of {selectedYear}</div>
            </div>

            <div className="lms-interactive-card" style={{ ...styles.statCard, gridArea: 'trained', background: '#6a9ea8' }}>
              <button type="button" className="lms-card-action" aria-label="Open Reports for learners trained" onClick={() => onNavigate('reports')} />
              <div style={styles.statIcon}>🏆</div>
              <div style={styles.statNum}>{stats?.totalLearnersTrainedThisYear || 0}</div>
              <div style={styles.statLabel}>Learners Trained</div>
              <div style={styles.statSub}>
                {isCurrentYear ? `Jan 1 – Today ${selectedYear}` : `Full year ${selectedYear}`}
              </div>
            </div>

            <div className="lms-interactive-card" style={{ ...styles.statCard, gridArea: 'hours', background: '#7a9e7a' }}>
              <button type="button" className="lms-card-action" aria-label="Open Reports for training hours" onClick={() => onNavigate('reports')} />
              <div style={styles.statIcon}>⏱️</div>
              <div style={styles.statNum}>{formatTotalHours(stats?.totalTrainingHours)}</div>
              <div style={styles.statLabel}>Total Training Hours</div>
              <div style={styles.statSub}>{selectedYear}</div>
            </div>

          </div>

          {/* ── CHARTS ROW ── */}
          <div className="lms-dashboard-group">

            {/* Satisfaction Trend */}
            <div className="lms-interactive-card" style={{ ...styles.chartCard, gridArea: 'trend' }}>
              <div style={styles.chartHeader}>
                <span style={styles.chartTitle}>Satisfaction Trend</span>
                <div style={styles.toggleGroup}>
                  {['Monthly','Quarterly'].map(v => (
                    <button
                      key={v}
                      aria-pressed={satView === v}
                      onClick={() => setSatView(v)}
                      style={{
                        ...styles.toggleBtn,
                        ...(satView === v ? styles.toggleActive : {}),
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              {hasTrend ? (
                <MiniBarChart
                  data={trendData.map(d => ({
                    label: d[trendKey],
                    value: d.score,
                  }))}
                  maxVal={100}
                  color="#051c2c"
                  suffix="%"
                  onSelect={(label, index) => openCoursesForPeriod(label, index, satView, true)}
                />
              ) : (
                <div style={styles.noData}>
                  No data yet for {selectedYear}.
                  <br />
                  <span style={{ fontSize: '11px' }}>
                    Rate courses on the Courses page to see the trend.
                  </span>
                </div>
              )}
              <div style={styles.chartSub}>
                Cumulative avg satisfaction % — {selectedYear}
              </div>
            </div>

            {/* Satisfaction Analytics */}
            <div className="lms-interactive-card" style={{ ...styles.chartCard, gridArea: 'analytics' }}>
              <button type="button" className="lms-card-action" aria-label="Open Reports for satisfaction analytics" onClick={() => onNavigate('reports')} />
              <div style={styles.chartHeader}>
                <span style={styles.chartTitle}>Satisfaction Analytics</span>
              </div>
              {overallPct > 0 ? (
                <div style={{
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: '10px', padding: '8px 0',
                }}>
                  <div style={{ position: 'relative', width: '110px', height: '110px' }}>
                    <svg
                      viewBox="0 0 110 110"
                      style={{ width: '110px', height: '110px', transform: 'rotate(-90deg)' }}
                    >
                      <circle
                        cx="55" cy="55" r="46"
                        fill="none" stroke="#e8ecf0" strokeWidth="10"
                      />
                      <circle
                        cx="55" cy="55" r="46"
                        fill="none" stroke="#051c2c" strokeWidth="10"
                        strokeDasharray={`${2 * Math.PI * 46 * overallPct / 100} ${2 * Math.PI * 46}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div style={{
                      position: 'absolute', inset: 0,
                      display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span style={{ fontSize: '20px', fontWeight: '800', color: '#051c2c', lineHeight: 1 }}>
                        {overallPct}%
                      </span>
                      <span style={{ fontSize: '12px', color: '#c8973a', marginTop: '2px' }}>
                        {'★'.repeat(Math.round(overallPct / 20))}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#051c2c', textAlign: 'center' }}>
                    Overall Score
                  </div>
                  <div style={{ fontSize: '11px', color: '#9baabb', textAlign: 'center' }}>
                    {(overallPct / 100 * 5).toFixed(1)} / 5 stars — {selectedYear}
                  </div>
                </div>
              ) : (
                <div style={styles.noData}>
                  No data yet for {selectedYear}.
                  <br />
                  <span style={{ fontSize: '11px' }}>Rate courses to see the overall score.</span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="lms-dashboard-group">

          {/* Upcoming/Completed Developmental Trainings */}
          <div className="lms-interactive-card" style={{ ...styles.calCard, gridArea: 'developmental' }}>
            {canOpenCalendar && <button type="button" className="lms-card-action" aria-label="Open Training Calendar for developmental trainings" onClick={() => onNavigate('calendar')} />}
            <div style={{
              fontSize: '14px', fontWeight: '700',
              color: '#ffffff', marginBottom: '14px',
            }}>
              📅 {isCurrentYear ? 'Upcoming' : 'Completed'} Developmental Trainings
            </div>
            {developmentalUpcoming.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {developmentalUpcoming.map(course => (
                  <TrainingRow key={course.id} course={course} fmtDate={fmtDate} />
                ))}
              </div>
            ) : (
              <div style={{ color: 'rgba(182,189,194,0.6)', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>
                No {isCurrentYear ? 'upcoming' : 'completed'} developmental courses{!isCurrentYear ? ` in ${selectedYear}` : ''}.
              </div>
            )}
          </div>

          {/* Mandatory Trainings */}
          <div className="lms-interactive-card" style={{ ...styles.calCard, gridArea: 'mandatory', background: '#AF5F46' }}>
            <button type="button" className="lms-card-action" aria-label="Open Mandatory Training Compliance" onClick={() => onNavigate('compliance')} />
            <div style={{
              fontSize: '14px', fontWeight: '700',
              color: '#ffffff', marginBottom: '14px',
            }}>
              ⚠️ {isCurrentYear ? 'Mandatory Trainings' : 'Completed Mandatory Trainings'} — {selectedYear}
            </div>
            {mandatoryUpcoming.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {mandatoryUpcoming.map(course => (
                  <TrainingRow key={course.id} course={course} fmtDate={fmtDate} />
                ))}
              </div>
            ) : (
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>
                No mandatory training {isCurrentYear ? 'scheduled' : 'completed'} in {selectedYear}.
              </div>
            )}
          </div>

          {/* Courses by Period */}
          <div className="lms-interactive-card" style={{ ...styles.chartCard, gridArea: 'period' }}>
            <div style={styles.chartHeader}>
              <span style={styles.chartTitle}>Total Courses by Period</span>
              <div style={styles.toggleGroup}>
                {['Monthly','Quarterly'].map(v => (
                  <button
                    key={v}
                    aria-pressed={calView === v}
                    onClick={() => setCalView(v)}
                    style={{
                      ...styles.toggleBtn,
                      ...(calView === v ? styles.toggleActive : {}),
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <MiniBarChart
              data={calData}
              maxVal={maxCal}
              color="#051c2c"
              suffix=""
              onSelect={(label, index) => openCoursesForPeriod(label, index, calView)}
            />
          </div>

        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <TrainingRequestsPanel />
        <ExpiringTrainingsPanel user={user} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function countNationalities(learners) {
  const counts = { emirati: 0, nonEmirati: 0, unknown: 0 };
  for (const learner of learners) {
    const nationality = learner.nationality?.trim().toLowerCase();
    if (!nationality) counts.unknown++;
    else if (nationality === 'emirati' || nationality === 'emarati') counts.emirati++;
    else counts.nonEmirati++;
  }
  return counts;
}

const dashboardGridStyles = `
  .lms-dashboard-grid {
    display: grid;
    gap: 16px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-areas:
      "learners courses developmental"
      "trained hours mandatory"
      "trend analytics period";
  }
  .lms-dashboard-group { display: contents; }
  .lms-dashboard-grid > *, .lms-dashboard-group > * { min-width: 0; }
  @media (max-width: 1200px) {
    .lms-dashboard-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-areas: "learners courses" "trained hours" "developmental mandatory"
        "trend analytics" "period period";
    }
  }
  @media (max-width: 700px) {
    .lms-dashboard-grid {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "learners" "courses" "trained" "hours" "developmental"
        "mandatory" "trend" "analytics" "period";
    }
  }
`;

function TrainingRow({ course, fmtDate }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '10px',
      padding: '9px 10px', borderRadius: '8px',
      background: 'rgba(255,255,255,0.08)',
      border: '1px solid rgba(255,255,255,0.1)',
    }}>
      <div style={{
        minWidth: '38px', height: '38px', borderRadius: '8px',
        background: 'rgba(255,255,255,0.12)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontWeight: '600', lineHeight: 1 }}>
          {fmtDate(course.start_date).split(' ')[1] || '—'}
        </span>
        <span style={{ fontSize: '13px', color: '#ffffff', fontWeight: '700', lineHeight: 1.2 }}>
          {fmtDate(course.start_date).split(' ')[0] || '—'}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '12px', fontWeight: '600', color: '#ffffff',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {course.title}
        </div>
        <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
          {course.trainer_name || '—'}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: '700', color: '#ffffff' }}>
          {course.enrolled_count || 0}
        </div>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)' }}>
          enrolled
        </div>
      </div>
    </div>
  );
}

function MiniBarChart({ data, maxVal, color, suffix, onSelect }) {
  const max = Math.max(maxVal, 1);
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-end',
      gap: '3px', height: '110px', padding: '0 2px',
    }}>
      {data.map((d, i) => {
        const pct = Math.round((d.value / max) * 100);
        const valueLabel = suffix === '%' && !d.value
          ? `${d.label}: No ratings`
          : `${d.label}: ${d.value}${suffix}`;
        return (
          <button
            key={d.label}
            type="button"
            className="lms-chart-bar"
            data-value={valueLabel}
            aria-label={`${valueLabel}. View ${suffix ? "rated " : ""}courses`}
            onClick={() => onSelect(d.label, i)}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '3px',
              height: '100%', justifyContent: 'flex-end',
            }}
          >
            {d.value > 0 && (
              <span style={{ fontSize: '9px', fontWeight: '700', color: '#5a6878', lineHeight: 1 }}>
                {d.value}{suffix}
              </span>
            )}
            <span
              style={{
                width: '100%',
                borderRadius: '3px 3px 0 0',
                background: d.value > 0 ? color : '#e8ecf0',
                height: d.value > 0 ? `${Math.max(pct, 8)}%` : '4px',
                transition: 'height 0.3s ease',
                minHeight: '4px',
              }}
            />
            <span style={{
              fontSize: '9px', color: '#9baabb',
              whiteSpace: 'nowrap', overflow: 'hidden',
              textOverflow: 'ellipsis', maxWidth: '100%',
              textAlign: 'center',
            }}>
              {d.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const styles = {
  page:           { padding: '30px', minHeight: '100vh', background: '#f2f4f6', fontFamily: 'Inter, sans-serif' },
  pageHeader:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' },
  pastYearTag:    { display: 'inline-block', marginLeft: '12px', fontSize: '12px', fontWeight: '600', color: '#a16207', background: '#fef9c3', padding: '3px 10px', borderRadius: '20px', verticalAlign: 'middle' },
  yearSelectWrap: { display: 'flex', alignItems: 'center', gap: '8px', background: '#ffffff', border: '1.5px solid #e8ecf0', borderRadius: '8px', padding: '6px 12px' },
  yearSelect:     { border: 'none', outline: 'none', fontSize: '14px', fontWeight: '700', color: '#051c2c', background: 'transparent', fontFamily: 'Inter, sans-serif', cursor: 'pointer' },
  statCard:       { borderRadius: '14px', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '6px' },
  statIcon:       { fontSize: '22px', marginBottom: '2px' },
  statNum:        { fontSize: '36px', fontWeight: '800', color: '#ffffff', lineHeight: 1, letterSpacing: '-1px' },
  statLabel:      { fontSize: '13px', color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  statSub:        { fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginTop: '1px' },
  chartCard:      { background: '#ffffff', border: '1.5px solid #e8ecf0', borderRadius: '12px', padding: '18px 20px' },
  chartHeader:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' },
  chartTitle:     { fontSize: '13px', fontWeight: '600', color: '#051c2c' },
  chartSub:       { fontSize: '11px', color: '#9baabb', textAlign: 'center', marginTop: '8px' },
  toggleGroup:    { display: 'flex', background: '#f2f4f6', borderRadius: '6px', padding: '2px', gap: '2px' },
  toggleBtn:      { padding: '3px 10px', fontSize: '11px', fontWeight: '500', border: 'none', background: 'none', borderRadius: '4px', cursor: 'pointer', color: '#5a6878', fontFamily: 'Inter, sans-serif' },
  toggleActive:   { background: '#051c2c', color: '#ffffff' },
  calCard:        { background: '#051c2c', borderRadius: '12px', padding: '20px', color: '#ffffff' },
  noData:         { padding: '20px 16px', textAlign: 'center', color: '#9baabb', fontSize: '12px', lineHeight: 1.6, background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e8ecf0' },
};

export default DashboardPage;