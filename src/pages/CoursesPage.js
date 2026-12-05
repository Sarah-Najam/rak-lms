import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { pdf } from '@react-pdf/renderer';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import api from '../api';
import Pagination from '../components/Pagination';
import { CertificatePDF } from '../components/CertificateTemplate';
import { formatCertDate, safeFileName } from '../utils/certificateUtils';
import { useExpiringTrainings } from '../context/ExpiringTrainingsContext';
import { formatHours, formatTotalHours, roundHours } from '../utils/hours';

const ITEMS_PER_PAGE = 20;

function CoursesPage({ user, dashboardPeriod, onClearDashboardPeriod }) {

  const isHod = user?.role === 'hod';

  const [courses,          setCourses]          = useState([]);
  const [trainers,         setTrainers]         = useState([]);
  const [departments,      setDepartments]      = useState([]);
  const [showAdd,          setShowAdd]          = useState(false);
  const [selected,         setSelected]         = useState(null);
  const [editCourse,       setEditCourse]       = useState(null);
  const [searchTitle,      setSearchTitle]      = useState('');
  const [filterDeptId,     setFilterDeptId]     = useState('');
  const [filterStartDate,  setFilterStartDate]  = useState('');
  const [filterEndDate,    setFilterEndDate]    = useState('');
  const [loading,          setLoading]          = useState(true);
  const [currentPage,      setCurrentPage]      = useState(1);
  const [enrolledLearners, setEnrolledLearners] = useState([]);
  const [enrollLoading,    setEnrollLoading]    = useState(false);
  const [profileLearner,   setProfileLearner]   = useState(null);
  const [trainerPopup,     setTrainerPopup]     = useState(null);
  const [deptFilter,       setDeptFilter]       = useState('');
  const [feedbackPopup,    setFeedbackPopup]    = useState(null);
  const [feedbackList,     setFeedbackList]     = useState([]);
  const [feedbackLoading,  setFeedbackLoading]  = useState(false);
  const [manualOverride,   setManualOverride]   = useState(false);
  const [manualValue,      setManualValue]      = useState(0);
  const [devCollapsed,     setDevCollapsed]     = useState(true);
  const [mandCollapsed,    setMandCollapsed]    = useState(true);
  const [deptCourseIds,    setDeptCourseIds]    = useState(null);
  const [deptFilterLoading,setDeptFilterLoading]= useState(false);
const [qrPopup,          setQrPopup]          = useState(null);
  const [courseTab,        setCourseTab]         = useState('overview');
  const [certLoading,      setCertLoading]       = useState(false);
  const [certStatus,       setCertStatus]        = useState('');
  const [certHistory,      setCertHistory]       = useState([]);
  const [certHistLoading,  setCertHistLoading]   = useState(false);

  // Signatory — update with real HOD/HR name
  const SIGNATORY = {
    title: 'Head of Human Resources',
    name:  'Shaikha Al Suwaidi',
  };
const [materials, setMaterials] = useState([]);
const [materialsLoading, setMaterialsLoading] = useState(false);
const [uploadingMaterials, setUploadingMaterials] = useState(false);

  const emptyForm = {
    title: '', description: '', duration: '', institute: '',
    hours: '', cost: '', budgetRealized: '', startDate: '',
    endDate: '', type: 'External', status: 'Pending',
    tableOfContents: '', maxLearners: '', trainer: '',
    po: '', pr: '', venue: '', stars: 0, trainingType: 'Developmental',
    certExpires: false, expiryDate: '', expiryAlert: false, alertDays: 60,
  };
  const [form,     setForm]     = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  const { courseSearch, setCourseSearch, refresh: refreshExpiring } = useExpiringTrainings();

  useEffect(() => {
    if (!courseSearch) return;
    setSearchTitle(courseSearch);
    setCurrentPage(1);
    setCourseSearch('');
  }, [courseSearch, setCourseSearch]);

  useEffect(() => {
    loadCourses();
    api.getTrainers().then(data => { if (Array.isArray(data)) setTrainers(data); });
    api.getDepartments().then(data => { if (Array.isArray(data)) setDepartments(data); });
  }, []);

  useEffect(() => {
    if (!filterDeptId) { setDeptCourseIds(null); return; }
    setDeptFilterLoading(true);
    (async () => {
      try {
        const allLearners = await api.getLearners();
        const deptLearnerIds = new Set(
          (Array.isArray(allLearners) ? allLearners : [])
            .filter(l => String(l.department_id) === String(filterDeptId))
            .map(l => l.id)
        );
        const results = await Promise.all(
          courses.map(c => api.getEnrollmentsByCourse(c.id).then(data => ({
            courseId: c.id,
            hasDeptLearner: Array.isArray(data) && data.some(l => deptLearnerIds.has(l.id)),
          })).catch(() => ({ courseId: c.id, hasDeptLearner: false })))
        );
        const matchingIds = new Set(results.filter(r => r.hasDeptLearner).map(r => r.courseId));
        setDeptCourseIds(matchingIds);
      } catch (err) {
        setDeptCourseIds(new Set());
      }
      setDeptFilterLoading(false);
    })();
  }, [filterDeptId, courses]);

  const loadCourses = () => {
    api.getCourses()
      .then(data => {
        if (Array.isArray(data)) setCourses(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const upcomingDevelopmental = courses.filter(c =>
    (c.status === 'Pending' || c.status === 'Ongoing') &&
    (c.training_type || 'Developmental') === 'Developmental'
  );

  const upcomingMandatory = courses.filter(c =>
    (c.status === 'Pending' || c.status === 'Ongoing') &&
    c.training_type === 'Mandatory'
  );

  const totalCourses     = courses.length;
  const ongoingCourses   = courses.filter(c => c.status === 'Ongoing').length;
  const completedCourses = courses.filter(c => c.status === 'Completed').length;
  const avgParticipation = courses.length > 0
    ? Math.round(
        courses.reduce((s, c) => {
          const enr = +c.enrolled_count || 0;
          const att = +c.attended_count || 0;
          return s + (enr > 0 ? att / enr : 0);
        }, 0) / courses.length * 100
      )
    : 0;

  const filtered = courses.filter(c => {
    const matchSearch = c.title.toLowerCase().includes(searchTitle.toLowerCase());
    const courseDate  = c.start_date || c.end_date;
    let matchDateRange = true;
    if (filterStartDate && courseDate) matchDateRange = matchDateRange && new Date(courseDate) >= new Date(filterStartDate);
    if (filterEndDate && courseDate)   matchDateRange = matchDateRange && new Date(courseDate) <= new Date(filterEndDate);
    const matchDept = !filterDeptId || deptCourseIds === null || deptCourseIds.has(c.id);
    if (dashboardPeriod) {
      const { year, firstMonth, monthCount, ratedOnly } = dashboardPeriod;
      const periodDate = ratedOnly ? c.end_date || c.start_date || c.created_at : courseDate;
      const date = periodDate ? new Date(periodDate) : null;
      if (!date || date.getFullYear() !== year || date.getMonth() < firstMonth ||
          date.getMonth() >= firstMonth + monthCount || (ratedOnly && !(Number(c.stars) > 0))) {
        return false;
      }
    }
    return matchSearch && matchDateRange && matchDept;
  });

  const totalFiltered = filtered.length;
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

 const openDetail = async (course) => {
  setSelected(course);
  setDeptFilter('');
  setCourseTab('overview');
  setEnrollLoading(true);
  setEnrolledLearners([]);
  setMaterials([]);
  setCertHistory([]);
  setCertStatus('');
  try {
    const data = await api.getEnrollmentsByCourse(course.id);
    if (Array.isArray(data)) setEnrolledLearners(data);
  } catch (err) {
    setEnrolledLearners([]);
  }
  setEnrollLoading(false);
  loadMaterials(course.id);
  loadCertHistory(course.id);
};

const loadMaterials = async (courseId) => {
  setMaterialsLoading(true);
  try {
    const data = await api.getMaterials(courseId);
    if (Array.isArray(data)) setMaterials(data);
  } catch (err) {
    setMaterials([]);
  }
  setMaterialsLoading(false);
};

const handleUploadMaterials = async (files) => {
  if (!files || files.length === 0) return;
  setUploadingMaterials(true);
  try {
    const fileArray = Array.from(files);
    const errors = [];
    for (const file of fileArray) {
      const result = await api.uploadMaterial(selected.id, file);
      if (result.error) errors.push(`${file.name}: ${result.error}`);
    }
    loadMaterials(selected.id);
    if (errors.length > 0) alert('Some files failed to upload:\n' + errors.join('\n'));
  } catch (err) {
    alert('Error uploading materials.');
  }
  setUploadingMaterials(false);
};

const handleDeleteMaterial = async (materialId) => {
  if (!window.confirm('Delete this file?')) return;
  try {
    await api.deleteMaterial(materialId);
    setMaterials(prev => prev.filter(m => m.id !== materialId));
  } catch (err) {
    alert('Error deleting file.');
  }
};
// ── CERTIFICATES ──────────────────────────────────────────

  const loadCertHistory = async (courseId) => {
    setCertHistLoading(true);
    try {
      const data = await api.getCertificatesByCourse(courseId);
      if (Array.isArray(data)) setCertHistory(data);
      else setCertHistory([]);
    } catch (err) {
      setCertHistory([]);
    }
    setCertHistLoading(false);
  };

  const generateOneCertificate = async (learner, course, sequence) => {
    // Issue record in DB first (idempotent)
    const record = await api.issueCertificate(learner.id, course.id);
    const certNo = record.certificate_no || `RAK-CERT-${new Date().getFullYear()}-${String(sequence).padStart(5, '0')}`;

    const blob = await pdf(
      <CertificatePDF
        learnerName={learner.name}
        courseTitle={course.title}
        startDate={formatCertDate(course.start_date)}
        endDate={formatCertDate(course.end_date)}
        signatoryTitle={SIGNATORY.title}
        signatoryName={SIGNATORY.name}
        certificateNo={certNo}
      />
    ).toBlob();

    return { blob, certNo, fileName: safeFileName(learner.name, course.title) };
  };

  const handleGenerateOneCert = async (learner) => {
    if (!learner.attended) {
      alert('This learner has not attended the course and is not eligible for a certificate.');
      return;
    }
    setCertLoading(true);
    setCertStatus('Generating certificate...');
    try {
      const { blob, fileName } = await generateOneCertificate(learner, selected, 1);
      saveAs(blob, fileName);
      setCertStatus('✅ Certificate downloaded!');
      loadCertHistory(selected.id);
    } catch (err) {
      setCertStatus('❌ Error generating certificate.');
    }
    setCertLoading(false);
    setTimeout(() => setCertStatus(''), 3000);
  };

  const handleGenerateAllCerts = async () => {
    const eligible = enrolledLearners.filter(l => l.attended);
    if (eligible.length === 0) {
      alert('No attended learners found. Certificates can only be generated for learners who attended.');
      return;
    }
    setCertLoading(true);
    setCertStatus(`Generating ${eligible.length} certificate(s)...`);
    try {
      const zip = new JSZip();
      for (let i = 0; i < eligible.length; i++) {
        const learner = eligible[i];
        setCertStatus(`Generating ${i + 1} of ${eligible.length}: ${learner.name}...`);
        const { blob, fileName } = await generateOneCertificate(learner, selected, i + 1);
        zip.file(fileName, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `${selected.title} — Certificates.zip`);
      setCertStatus(`✅ ${eligible.length} certificate(s) downloaded as ZIP!`);
      loadCertHistory(selected.id);
    } catch (err) {
      setCertStatus('❌ Error generating certificates.');
    }
    setCertLoading(false);
    setTimeout(() => setCertStatus(''), 4000);
  };

const fileIcon = (type) => {
  if (!type) return '📄';
  if (type.includes('presentation') || type.includes('powerpoint')) return '📊';
  if (type.includes('pdf')) return '📕';
  if (type.includes('word') || type.includes('document')) return '📘';
  if (type.includes('sheet') || type.includes('excel')) return '📗';
  if (type.includes('zip') || type.includes('compressed')) return '🗜️';
  if (type.includes('image')) return '🖼️';
  return '📄';
};

const fmtFileSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

  const openTrainerPopup = (trainerName) => {
    if (!trainerName) return;
    const trainer = trainers.find(t => t.name.toLowerCase() === trainerName.toLowerCase());
    if (trainer) setTrainerPopup(trainer);
    else setTrainerPopup({ name: trainerName, notFound: true });
  };

  const openFeedbackPopup = async (course) => {
    setFeedbackPopup(course);
    setFeedbackLoading(true);
    setManualOverride(course.stars_is_manual !== false);
    setManualValue(course.stars || 0);
    try {
      const data = await api.getFeedbackByCourse(course.id);
      if (Array.isArray(data)) setFeedbackList(data);
    } catch (err) {
      setFeedbackList([]);
    }
    setFeedbackLoading(false);
  };

  const handleSendFeedback = async (course) => {
    const result = await api.sendFeedbackLinks(course.id);
    if (result.links && result.links.length > 0) {
      const linkList = result.links.map(l => `${l.learner_name}: ${l.link}`).join('\n\n');
      alert(`✅ Feedback links generated for ${result.links.length} learners!\n\nLinks:\n\n${linkList}`);
    } else if (result.links) {
      alert((+course.attended_count || 0) > 0
        ? 'Everyone who attended this course has already given feedback. No links were needed.'
        : 'No learners have attended this course yet, so there is no one to ask for feedback.');
    } else {
      alert(result.error || 'Could not create feedback links. Please try again.');
    }
  };

  const handleToggleManual = async (isManual) => {
    const result = await api.toggleManualSatisfaction(feedbackPopup.id, isManual, isManual ? manualValue : null);
    if (result.id) { setManualOverride(isManual); loadCourses(); setFeedbackPopup(result); }
  };

  const handleSaveManualValue = async () => {
    const result = await api.toggleManualSatisfaction(feedbackPopup.id, true, manualValue);
    if (result.id) { loadCourses(); setFeedbackPopup(result); alert('Satisfaction rate updated.'); }
  };

  const handleSave = async () => {
    if (!form.title) { alert('Course title is required.'); return; }
    const expiryError = checkExpiry(form);
    if (expiryError) { alert(expiryError); return; }
    try {
      const newCourse = await api.addCourse({
        title: form.title, description: form.description, institute: form.institute,
        trainer_name: form.trainer, venue: form.venue,
        start_date: form.startDate || null, end_date: form.endDate || null,
        duration_hours: +form.hours || 0, duration_days: +form.duration || 0,
        cost_estimated: +form.cost || 0, budget_realized: +form.budgetRealized || 0,
        type: form.type, status: form.status, max_learners: +form.maxLearners || null,
        po_number: form.po, pr_number: form.pr, table_of_contents: form.tableOfContents,
        stars: +form.stars || 0, training_type: form.trainingType,
        ...expiryPayload(form),
      });
      if (newCourse.id) { loadCourses(); refreshExpiring(); setForm(emptyForm); setShowAdd(false); }
      else alert(newCourse.error || 'Could not save course.');
    } catch (err) { alert('Error connecting to server.'); }
  };

  const handleEditSave = async () => {
    if (!editForm.title) { alert('Course title is required.'); return; }
    const expiryError = checkExpiry(editForm);
    if (expiryError) { alert(expiryError); return; }
    try {
      const updated = await api.updateCourse(editCourse.id, {
        title: editForm.title, description: editForm.description, institute: editForm.institute,
        trainer_name: editForm.trainer, venue: editForm.venue,
        start_date: editForm.startDate || null, end_date: editForm.endDate || null,
        duration_hours: +editForm.hours || 0, duration_days: +editForm.duration || 0,
        cost_estimated: +editForm.cost || 0, budget_realized: +editForm.budgetRealized || 0,
        type: editForm.type, status: editForm.status, max_learners: +editForm.maxLearners || null,
        po_number: editForm.po, pr_number: editForm.pr, table_of_contents: editForm.tableOfContents,
        stars: +editForm.stars || 0, training_type: editForm.trainingType,
        ...expiryPayload(editForm),
      });
      if (updated.id) { loadCourses(); refreshExpiring(); setEditCourse(null); }
      else alert(updated.error || 'Could not update course.');
    } catch (err) { alert('Error connecting to server.'); }
  };

  const openEdit = (course) => {
    setEditForm({
      title: course.title || '', description: course.description || '',
      duration: course.duration_days || '', institute: course.institute || '',
      hours: course.duration_hours ? roundHours(course.duration_hours) : '', cost: course.cost_estimated || '',
      budgetRealized: course.budget_realized || '',
      startDate: course.start_date ? course.start_date.split('T')[0] : '',
      endDate: course.end_date ? course.end_date.split('T')[0] : '',
      type: course.type || 'External', status: course.status || 'Pending',
      tableOfContents: course.table_of_contents || '', maxLearners: course.max_learners || '',
      trainer: course.trainer_name || '', po: course.po_number || '',
      pr: course.pr_number || '', venue: course.venue || '',
      stars: course.stars || 0, trainingType: course.training_type || 'Developmental',
      certExpires: Boolean(course.certificate_expiry_date), expiryDate: course.certificate_expiry_date || '',
      expiryAlert: Boolean(course.expiry_alert), alertDays: course.expiry_alert_days || 60,
    });
    setEditCourse(course);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try { await api.deleteCourse(id); loadCourses(); refreshExpiring(); }
    catch (err) { alert('Error deleting course.'); }
  };

  const fmtDate = d => d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

  const enrolledDepts = [...new Set(enrolledLearners.map(l => l.department_name).filter(Boolean))];
  const filteredEnrolled = deptFilter ? enrolledLearners.filter(l => l.department_name === deptFilter) : enrolledLearners;
  const deptBreakdown = enrolledDepts.map(dept => {
    const deptLearners = enrolledLearners.filter(l => l.department_name === dept);
    return { dept, total: deptLearners.length, attended: deptLearners.filter(l => l.attended).length };
  }).sort((a, b) => b.total - a.total);

  const StatusBadge = ({ status }) => {
    const colors = {
      Completed: { bg: '#dcfce7', color: '#15803d' },
      Ongoing:   { bg: '#dbeafe', color: '#1d4ed8' },
      Pending:   { bg: '#fef9c3', color: '#a16207' },
      Attended:  { bg: '#dcfce7', color: '#15803d' },
      Enrolled:  { bg: '#f0f9ff', color: '#0369a1' },
    };
    const c = colors[status] || { bg: '#f1f5f9', color: '#475569' };
    return <span style={{ background: c.bg, color: c.color, padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' }}>{status}</span>;
  };

  const TrainingTypeIcon = ({ type }) => (
    <div title={type === 'Mandatory' ? 'Mandatory' : 'Developmental'}
      style={{
        width: '32px', height: '32px', borderRadius: '8px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: type === 'Mandatory' ? 'rgba(190,200,190,0.3)' : 'rgba(175,95,70,0.12)',
        fontSize: '16px', fontWeight: '900', margin: '0 auto',
        color: type === 'Mandatory' ? '#5a8060' : '#AF5F46',
      }}
    >
      {type === 'Mandatory' ? '■' : '▲'}
    </div>
  );

  const Stars = ({ value, showPct = false }) => {
    const pct = Math.round((+value / 5) * 100);
    if (showPct) return (
      <span style={{
        background: pct >= 80 ? '#dcfce7' : pct >= 60 ? '#fef9c3' : '#fee2e2',
        color: pct >= 80 ? '#15803d' : pct >= 60 ? '#a16207' : '#991b1b',
        padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700',
      }}>{pct}%</span>
    );
    return (
      <span>
        {[1,2,3,4,5].map(i => (
          <span key={i} style={{ color: i <= Math.round(value) ? '#c8973a' : '#d4d9dd', fontSize: '13px' }}>★</span>
        ))}
        {+value > 0 && <span style={{ fontSize: '11px', color: '#9baabb', marginLeft: '3px' }}>{value}/5</span>}
      </span>
    );
  };

  const renderUpcomingCard = (course) => (
    <div key={course.id} style={styles.upcomingCard}>
      <div style={styles.upcomingCardHeader}>
        <span style={{
          padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600',
          background: course.status === 'Ongoing' ? '#dbeafe' : '#fef9c3',
          color: course.status === 'Ongoing' ? '#1d4ed8' : '#a16207',
        }}>{course.status}</span>
        <span style={{ fontSize: '11px', color: '#9baabb' }}>{course.type || 'External'}</span>
      </div>
      <div style={styles.upcomingCardTitle}>{course.title}</div>
      <div style={styles.upcomingCardMeta}>
        <div style={styles.upcomingMetaItem}>
          <span style={styles.upcomingMetaIcon}>👤</span>
          <button style={{ background: 'none', border: 'none', padding: 0, fontSize: '12px', color: '#0369a1', cursor: 'pointer', fontFamily: 'Inter, sans-serif', textDecoration: 'underline' }}
            onClick={() => openTrainerPopup(course.trainer_name)}>
            {course.trainer_name || '—'}
          </button>
        </div>
        <div style={styles.upcomingMetaItem}><span style={styles.upcomingMetaIcon}>📅</span><span>{fmtDate(course.start_date)}</span></div>
        <div style={styles.upcomingMetaItem}><span style={styles.upcomingMetaIcon}>📍</span><span>{course.venue || '—'}</span></div>
        <div style={styles.upcomingMetaItem}><span style={styles.upcomingMetaIcon}>👥</span><span>{course.enrolled_count || 0} enrolled</span></div>
      </div>
      <button style={styles.upcomingViewBtn} onClick={() => openDetail(course)}>View Details →</button>
    </div>
  );

  const qrUrl = qrPopup ? `${window.location.origin}/course-checkin?course=${qrPopup.id}` : '';

  return (
    <div style={styles.page}>
      {dashboardPeriod && (
        <div className="lms-period-filter">
          <span>{dashboardPeriod.ratedOnly ? 'Rated courses' : 'Courses'} · {dashboardPeriod.label} {dashboardPeriod.year}</span>
          <button type="button" style={styles.clearFilterBtn} onClick={() => {
            onClearDashboardPeriod();
            setCurrentPage(1);
          }}>Clear period</button>
        </div>
      )}

      {isHod && (
        <div style={styles.hodBanner}>
          👁 You are viewing your department's courses in read-only mode.
        </div>
      )}

      {/* ── STAT CARDS ── */}
      <div style={styles.statGrid}>
        <div style={styles.statCard}><div style={styles.statIcon}>📚</div><div style={styles.statNum}>{totalCourses}</div><div style={styles.statLbl}>Total Courses</div><div style={styles.statSub}>Including active, completed</div></div>
        <div style={styles.statCard}><div style={styles.statIcon}>⏳</div><div style={styles.statNum}>{ongoingCourses}</div><div style={styles.statLbl}>Ongoing Courses</div><div style={styles.statSub}>{ongoingCourses} in session now</div></div>
        <div style={styles.statCard}><div style={styles.statIcon}>✅</div><div style={styles.statNum}>{completedCourses}</div><div style={styles.statLbl}>Completed Courses</div><div style={styles.statSub}>&nbsp;</div></div>
        <div style={styles.statCard}><div style={styles.statIcon}>📅</div><div style={styles.statNum}>{upcomingDevelopmental.length + upcomingMandatory.length}</div><div style={styles.statLbl}>Upcoming Courses</div>
          <div style={styles.statSub}>
            <span style={{ color: '#AF5F46', fontWeight: '700' }}>▲</span> {upcomingDevelopmental.length} Dev ·
            <span style={{ color: '#5a8060', fontWeight: '700' }}> ■</span> {upcomingMandatory.length} Mandatory
          </div>
        </div>
        <div style={styles.statCard}><div style={styles.statIcon}>👥</div><div style={styles.statNum}>{avgParticipation}%</div><div style={styles.statLbl}>Participation Rate</div><div style={styles.statSub}>Attended ÷ Enrolled</div></div>
      </div>

      {/* ── UPCOMING COURSES — COLLAPSIBLE ── */}
      <div style={styles.upcomingSplitGrid}>
        <div style={styles.upcomingSection}>
          <button style={styles.collapseHeader} onClick={() => setDevCollapsed(!devCollapsed)}>
            <span style={styles.upcomingTitle}><span style={{ color: '#AF5F46' }}>▲</span> Upcoming Developmental Courses</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#9baabb' }}>{upcomingDevelopmental.length}</span>
              <span style={{ fontSize: '12px', color: '#5a6878' }}>{devCollapsed ? '▼' : '▲'}</span>
            </span>
          </button>
          {!devCollapsed && (
            upcomingDevelopmental.length > 0
              ? <div style={styles.upcomingGridSingle}>{upcomingDevelopmental.map(renderUpcomingCard)}</div>
              : <div style={styles.upcomingEmpty}>No upcoming developmental courses.</div>
          )}
        </div>
        <div style={{ ...styles.upcomingSection, borderColor: '#bfdbfe' }}>
          <button style={styles.collapseHeader} onClick={() => setMandCollapsed(!mandCollapsed)}>
            <span style={styles.upcomingTitle}><span style={{ color: '#5a8060' }}>■</span> Upcoming Mandatory Courses</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#9baabb' }}>{upcomingMandatory.length}</span>
              <span style={{ fontSize: '12px', color: '#5a6878' }}>{mandCollapsed ? '▼' : '▲'}</span>
            </span>
          </button>
          {!mandCollapsed && (
            upcomingMandatory.length > 0
              ? <div style={styles.upcomingGridSingle}>{upcomingMandatory.map(renderUpcomingCard)}</div>
              : <div style={styles.upcomingEmpty}>No upcoming mandatory courses.</div>
          )}
        </div>
      </div>

      {/* ── CONTROLS ── */}
      <div style={styles.controls}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={styles.searchWrap}>
            <span>🔍</span>
            <input style={styles.searchInput} placeholder="Search by Course Title" value={searchTitle}
              onChange={e => { setSearchTitle(e.target.value); setCurrentPage(1); }} />
          </div>
          {!isHod && (
            <select value={filterDeptId} onChange={e => { setFilterDeptId(e.target.value); setCurrentPage(1); }} style={styles.filterSelect}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}
          {deptFilterLoading && <span style={{ fontSize: '11px', color: '#9baabb' }}>Filtering...</span>}
          <div style={styles.dateFilterPair}>
            <input type="date" value={filterStartDate} onChange={e => { setFilterStartDate(e.target.value); setCurrentPage(1); }} style={styles.dateInputSmall} />
            <span style={{ fontSize: '12px', color: '#9baabb' }}>to</span>
            <input type="date" value={filterEndDate} onChange={e => { setFilterEndDate(e.target.value); setCurrentPage(1); }} style={styles.dateInputSmall} />
          </div>
          {(filterDeptId || filterStartDate || filterEndDate) && (
            <button onClick={() => { setFilterDeptId(''); setFilterStartDate(''); setFilterEndDate(''); setCurrentPage(1); }} style={styles.clearFilterBtn}>
              ✕ Clear Filters
            </button>
          )}
        </div>
        {!isHod && <button style={styles.addBtn} onClick={() => setShowAdd(true)}>Add Course</button>}
      </div>

      {/* ── TABLE ── */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#9baabb' }}>Loading courses...</div>
      ) : (
        <div style={styles.tableWrap}>
          <div style={styles.tableTitle}>
            Courses
            <span style={{ fontSize: '11px', fontWeight: '400', marginLeft: '10px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#AF5F46', fontWeight: '900', fontSize: '14px' }}>▲</span>
              <span style={{ color: '#5a6878' }}>Developmental</span>
              <span style={{ color: '#5a8060', fontWeight: '900', fontSize: '14px', marginLeft: '8px' }}>■</span>
              <span style={{ color: '#5a6878' }}>Mandatory</span>
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ ...styles.table, minWidth: '1100px' }}>
              <thead>
                <tr style={styles.theadRow}>
                  {['No.', '', 'Name', 'Institute', 'Trainer', 'Start Date', 'End Date',
                    'Training Classification', 'Status', 'Enrolled', 'Attended', 'Participation Rate',
                    'Total Learning Hours', 'Satisfaction Rate',
                    ...(isHod ? [] : [''])
                  ].map((h, i) => (
                    <th key={i} style={{ ...styles.th, ...(h === '' ? { width: '48px', padding: '11px 6px' } : {}) }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((course, i) => {
                  const enrolled   = +course.enrolled_count || 0;
                  const attended   = +course.attended_count || 0;
                  const totalHours = (+course.duration_hours || 0) * attended;
                  const attRate    = enrolled > 0 ? Math.round(attended / enrolled * 100) + '%' : '—';
                  return (
                    <tr key={course.id} className="lms-action-row" style={styles.tr}>
                      <td style={styles.td}>{(currentPage - 1) * ITEMS_PER_PAGE + i + 1}</td>
                      <td style={{ ...styles.td, width: '48px', padding: '8px 6px', textAlign: 'center' }}>
                        <TrainingTypeIcon type={course.training_type || 'Developmental'} />
                      </td>
                      <td style={{ ...styles.td, minWidth: '200px' }}>
                        <button style={styles.courseNameBtn} onClick={() => openDetail(course)}>
                          {course.title}
                        </button>
                      </td>
                      <td style={{ ...styles.td, color: '#5a6878', fontSize: '12px' }}>{course.institute || '—'}</td>
                      <td style={{ ...styles.td, minWidth: '130px' }}>
                        {course.trainer_name
                          ? <button style={styles.trainerNameBtn} onClick={() => openTrainerPopup(course.trainer_name)}>{course.trainer_name}</button>
                          : '—'}
                      </td>
                      <td style={{ ...styles.td, fontSize: '12px', color: '#5a6878', whiteSpace: 'nowrap' }}>{fmtDate(course.start_date)}</td>
                      <td style={{ ...styles.td, fontSize: '12px', color: '#5a6878', whiteSpace: 'nowrap' }}>{fmtDate(course.end_date)}</td>
                      <td style={styles.td}>
                        <span style={{ ...styles.typeBadge, background: course.type === 'Internal' ? '#f0f9ff' : '#fdf4ff', color: course.type === 'Internal' ? '#0369a1' : '#7c3aed' }}>
                          {course.type || 'External'}
                        </span>
                      </td>
                      <td style={styles.td}><StatusBadge status={course.status} /></td>
                      <td style={{ ...styles.td, fontWeight: 600 }}>{enrolled}</td>
                      <td style={{ ...styles.td, fontWeight: 600, color: '#15803d' }}>{attended}</td>
                      <td style={styles.td}>
                        <span style={{
                          background: attended === 0 ? '#f1f5f9' : attended / Math.max(enrolled, 1) >= 0.9 ? '#dcfce7' : attended / Math.max(enrolled, 1) >= 0.7 ? '#fef9c3' : '#fee2e2',
                          color: attended === 0 ? '#475569' : attended / Math.max(enrolled, 1) >= 0.9 ? '#15803d' : attended / Math.max(enrolled, 1) >= 0.7 ? '#a16207' : '#991b1b',
                          padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700',
                        }}>{attRate}</span>
                      </td>
                      <td style={{ ...styles.td, fontWeight: 600 }}>{totalHours > 0 ? formatTotalHours(totalHours) : '—'}</td>
                      <td style={styles.td}>
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                          onClick={() => openFeedbackPopup(course)}>
                          {+course.stars > 0
                            ? <Stars value={course.stars} showPct={true} />
                            : <span style={{ color: '#9baabb', fontSize: '12px', textDecoration: 'underline' }}>Rate now</span>
                          }
                        </button>
                      </td>
                      {!isHod && (
                        <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button style={styles.actionBtn} onClick={() => openEdit(course)} title="Edit">✏️</button>
                            <button style={{ ...styles.actionBtn, background: '#fee2e2' }} onClick={() => handleDelete(course.id)} title="Delete">🗑️</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9baabb', fontSize: '14px' }}>
              {courses.length === 0 ? 'No courses yet.' : 'No courses found.'}
            </div>
          )}
          <Pagination currentPage={currentPage} totalItems={totalFiltered} itemsPerPage={ITEMS_PER_PAGE} onPageChange={setCurrentPage} />
        </div>
      )}

      {/* ── ADD COURSE MODAL ── */}
      {showAdd && !isHod && (
        <div style={styles.overlay} onClick={() => setShowAdd(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Add Course</span>
              <button style={styles.modalClose} onClick={() => setShowAdd(false)}>×</button>
            </div>
            <div style={styles.modalBody}><CourseForm f={form} setF={setForm} trainers={trainers} /></div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setShowAdd(false)}>Cancel</button>
              <button style={styles.saveBtn} onClick={handleSave}>Add</button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT COURSE MODAL ── */}
      {editCourse && !isHod && (
        <div style={styles.overlay} onClick={() => setEditCourse(null)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Edit Course</span>
              <button style={styles.modalClose} onClick={() => setEditCourse(null)}>×</button>
            </div>
            <div style={styles.modalBody}><CourseForm f={editForm} setF={setEditForm} trainers={trainers} /></div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setEditCourse(null)}>Cancel</button>
              <button style={styles.saveBtn} onClick={handleEditSave}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* ── COURSE DETAIL POPUP ── */}
      {selected && (
        <div style={styles.overlay} onClick={() => { setSelected(null); setProfileLearner(null); setDeptFilter(''); }}>
          <div style={{ ...styles.modal, maxWidth: '860px' }} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <span style={styles.modalTitle}>{selected.title}</span>
                <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrainingTypeIcon type={selected.training_type || 'Developmental'} />
                  <span style={{ fontSize: '12px', color: '#5a6878' }}>
                    {selected.training_type || 'Developmental'}
                  </span>
                </div>
              </div>
              <button style={styles.modalClose} onClick={() => { setSelected(null); setProfileLearner(null); setDeptFilter(''); }}>×</button>
            </div>
            <div style={{ display: 'flex', gap: '4px', padding: '0 24px', borderBottom: '1px solid #e8ecf0', background: '#f8f9fa' }}>
  {[
    { key: 'overview',      label: 'Overview' },
    { key: 'learners',      label: 'Learners' },
    { key: 'materials',     label: `Materials (${materials.length})` },
    { key: 'certificates',  label: `Certificates (${certHistory.length})` },
  ].map(({ key, label }) => (
    <button key={key} onClick={() => setCourseTab(key)} style={{
      padding: '12px 16px', background: 'none', border: 'none',
      borderBottom: courseTab === key ? '2px solid #051c2c' : '2px solid transparent',
      fontSize: '13px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
      color: courseTab === key ? '#051c2c' : '#9baabb',
    }}>
      {label}
    </button>
  ))}
</div>

<div style={styles.modalBody}>

              {courseTab === 'overview' && (<>

              <div style={styles.coverImg}>
                {selected.course_photo
                  ? <img src={selected.course_photo} alt={selected.title} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
                  : <div style={{ fontSize: '40px' }}>📚</div>
                }
                {!isHod && (
                  <label style={{ position: 'absolute', bottom: '8px', right: '8px', background: '#051c2c', color: '#ffffff', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
                    📷 Change Photo
                    <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        const result = await api.uploadCoursePhoto(selected.id, file);
                        if (result.url) { setSelected(prev => ({ ...prev, course_photo: result.url })); loadCourses(); }
                        else alert(result.error || 'Upload failed.');
                      }} />
                  </label>
                )}
              </div>

              <div style={styles.infoBar}>
                {[
                  ['Start Date', fmtDate(selected.start_date)],
                  ['End Date', fmtDate(selected.end_date)],
                  ['Training Hours', formatHours(selected.duration_hours)],
                  ['Enrolled', selected.enrolled_count || 0],
                  ['Attended', selected.attended_count || 0],
                  ['Participation Rate', selected.enrolled_count > 0 ? Math.round((+selected.attended_count || 0) / (+selected.enrolled_count) * 100) + '%' : '—'],
                  ['Total Learning Hours', formatTotalHours((+selected.duration_hours || 0) * (+selected.attended_count || 0))],
                  ['Status', selected.status],
                ].map(([k, v]) => (
                  <div key={k} style={styles.infoBarItem}>
                    <div style={styles.infoBarLabel}>{k}</div>
                    <div style={{ ...styles.infoBarValue, color: k === 'Attended' ? '#15803d' : '#051c2c' }}>{v}</div>
                  </div>
                ))}
              </div>

              {(+selected.enrolled_count || 0) > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#051c2c' }}>Enrolled vs Attended</span>
                    <span style={{ fontSize: '12px', color: '#5a6878' }}>{selected.attended_count || 0} of {selected.enrolled_count} attended</span>
                  </div>
                  <div style={{ height: '8px', background: '#e8ecf0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: Math.round((+selected.attended_count || 0) / (+selected.enrolled_count) * 100) + '%', background: '#051c2c', borderRadius: '4px' }} />
                  </div>
                </div>
              )}

              <div style={styles.detailGrid}>
                {[
                  ['Description', selected.description || '—'],
                  ['Duration', (selected.duration_days || '—') + ' days'],
                  ['Training Type', selected.type || 'External'],
                  ['Max Learners', selected.max_learners || '—'],
                  ['Cost (AED)', 'AED ' + (+selected.cost_estimated || 0).toLocaleString()],
                  ['Budget Realized', selected.budget_realized ? 'AED ' + (+selected.budget_realized).toLocaleString() : '—'],
                  ['Venue', selected.venue || '—'],
                  ['PO #', selected.po_number || '—'],
                  ['PR #', selected.pr_number || '—'],
                  ['Institute', selected.institute || '—'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{k}</div>
                    <div style={{ fontSize: '13px', fontWeight: '500', color: '#051c2c' }}>{v}</div>
                  </div>
                ))}
                <div>
                  <div style={{ fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Trainer</div>
                  {selected.trainer_name
                    ? <button style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0369a1', fontFamily: 'Inter, sans-serif', textDecoration: 'underline' }} onClick={() => openTrainerPopup(selected.trainer_name)}>{selected.trainer_name}</button>
                    : '—'}
                </div>
                <div>
                  <div style={{ fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Satisfaction Rate</div>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => openFeedbackPopup(selected)}>
                    {+selected.stars > 0
                      ? <Stars value={selected.stars} showPct={true} />
                      : <span style={{ color: '#9baabb', fontSize: '13px', textDecoration: 'underline' }}>Rate now</span>}
                  </button>
                </div>
              </div>

              </>)}

              {courseTab === 'learners' && (<>

              {!enrollLoading && deptBreakdown.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={styles.sectionLabel}>Department Breakdown</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                    <button onClick={() => setDeptFilter('')} style={{ padding: '5px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif', background: deptFilter === '' ? '#051c2c' : '#f2f4f6', color: deptFilter === '' ? '#ffffff' : '#5a6878' }}>
                      All ({enrolledLearners.length})
                    </button>
                    {deptBreakdown.map(({ dept, total, attended }) => (
                      <button key={dept} onClick={() => setDeptFilter(dept === deptFilter ? '' : dept)} style={{ padding: '5px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif', background: deptFilter === dept ? '#051c2c' : '#f2f4f6', color: deptFilter === dept ? '#ffffff' : '#5a6878' }}>
                        {dept} ({total}) {attended > 0 && `· ${attended} attended`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginTop: '8px' }}>
                <div style={styles.sectionLabel}>
                  Enrolled Learners
                  <span style={{ fontSize: '11px', color: '#9baabb', fontWeight: '400', marginLeft: '8px' }}>
                    {filteredEnrolled.length} {deptFilter ? `from ${deptFilter}` : 'total'} · {filteredEnrolled.filter(l => l.attended).length} attended
                  </span>
                </div>
                {enrollLoading ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#9baabb', fontSize: '13px' }}>Loading learners...</div>
                ) : filteredEnrolled.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '550px' }}>
                      <thead>
                        <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e8ecf0' }}>
                          {['Name', 'Emp ID', 'Department', 'Status', 'Feedback', 'Enrolled On'].map(h => (
                            <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEnrolled.map(learner => (
                          <tr key={learner.id} style={{ borderBottom: '1px solid #f0f2f4' }}>
                            <td style={{ padding: '10px 12px' }}>
                              <button style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#051c2c', padding: 0, fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setProfileLearner(learner)}>
                                <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#051c2c', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: '700', flexShrink: 0 }}>
                                  {learner.name.split(' ').slice(0,2).map(w => w[0]).join('')}
                                </div>
                                {learner.name}
                              </button>
                            </td>
                            <td style={{ padding: '10px 12px', fontSize: '12px', fontFamily: 'monospace', color: '#5a6878' }}>{learner.emp_id || '—'}</td>
                            <td style={{ padding: '10px 12px', fontSize: '12px', color: '#5a6878' }}>
                              {learner.department_name ? <span style={{ background: '#f0f9ff', color: '#0369a1', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' }}>{learner.department_name}</span> : '—'}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ background: learner.attended ? '#dcfce7' : '#f0f9ff', color: learner.attended ? '#15803d' : '#0369a1', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' }}>
                                {learner.attended ? 'Attended' : 'Enrolled'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {learner.attended
                                ? <span style={{ background: learner.feedback_submitted ? '#dcfce7' : '#fef9c3', color: learner.feedback_submitted ? '#15803d' : '#a16207', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' }}>
                                    {learner.feedback_submitted ? '✓ Submitted' : 'Pending'}
                                  </span>
                                : <span style={{ color: '#9baabb', fontSize: '11px' }}>—</span>}
                            </td>
                            <td style={{ padding: '10px 12px', fontSize: '12px', color: '#9baabb', whiteSpace: 'nowrap' }}>
                              {learner.enrolled_at ? new Date(learner.enrolled_at).toLocaleDateString('en-GB') : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e8ecf0', textAlign: 'center', fontSize: '13px', color: '#9baabb' }}>
                    {deptFilter ? `No learners from ${deptFilter} enrolled in this course.` : 'No learners enrolled in this course yet.'}
                  </div>
                )}
              </div>

</>)}

              {courseTab === 'materials' && (
                <div>
                  {!isHod && (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#051c2c', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '18px' }}>
                      {uploadingMaterials ? '⏳ Uploading...' : '⬆️ Upload Training Material'}
                      <input type="file" multiple style={{ display: 'none' }} disabled={uploadingMaterials}
                        onChange={e => { handleUploadMaterials(e.target.files); e.target.value = ''; }} />
                    </label>
                  )}
                  {materialsLoading ? (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#9baabb', fontSize: '13px' }}>Loading materials...</div>
                  ) : materials.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {materials.map(m => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e8ecf0', background: '#f8f9fa' }}>
                          <span style={{ fontSize: '22px' }}>{fileIcon(m.file_type)}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#051c2c', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.file_name}</div>
                            <div style={{ fontSize: '11px', color: '#9baabb', marginTop: '2px' }}>
                              {fmtFileSize(m.file_size)} · {m.uploaded_at ? new Date(m.uploaded_at).toLocaleDateString('en-GB') : '—'}
                            </div>
                          </div>
                          {['PDF','JPG','JPEG','PNG'].includes((m.file_type || '').toUpperCase()) ? (
  <a href={m.file_url} target="_blank" rel="noopener noreferrer"
    style={{ background: '#dcfce7', color: '#15803d', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', textDecoration: 'none' }}>
    👁 View
  </a>
) : (
  <a href={`https://docs.google.com/gview?url=${encodeURIComponent(m.file_url)}&embedded=true`} target="_blank" rel="noopener noreferrer"
    style={{ background: '#dcfce7', color: '#15803d', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', textDecoration: 'none' }}>
    👁 View
  </a>
)}
<a href={m.file_url} target="_blank" rel="noopener noreferrer" download
  style={{ background: '#dbeafe', color: '#1d4ed8', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', textDecoration: 'none' }}>
  ⬇ Download
</a>
                          {!isHod && (
                            <button onClick={() => handleDeleteMaterial(m.id)}
                              style={{ background: '#fee2e2', color: '#991b1b', border: 'none', borderRadius: '6px', padding: '6px 10px', fontSize: '12px', cursor: 'pointer' }}>
                              🗑️
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '30px', textAlign: 'center', color: '#9baabb', fontSize: '13px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e8ecf0' }}>
                      No training material uploaded yet.
                    </div>
                  )}
                </div>
              )}
{courseTab === 'certificates' && !isHod && (
                <div>
                  {/* Generate buttons */}
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      onClick={handleGenerateAllCerts}
                      disabled={certLoading || enrolledLearners.filter(l => l.attended).length === 0}
                      style={{
                        background: certLoading ? '#f2f4f6' : '#051c2c',
                        color: certLoading ? '#9baabb' : '#ffffff',
                        border: 'none', borderRadius: '8px', padding: '10px 18px',
                        fontSize: '13px', fontWeight: '600', cursor: certLoading ? 'default' : 'pointer',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {certLoading ? '⏳ Generating...' : `🎓 Generate All (${enrolledLearners.filter(l => l.attended).length} eligible)`}
                    </button>
                    {certStatus && (
                      <span style={{ fontSize: '13px', color: certStatus.startsWith('✅') ? '#15803d' : certStatus.startsWith('❌') ? '#dc2626' : '#5a6878' }}>
                        {certStatus}
                      </span>
                    )}
                  </div>

                  {/* Per-learner list */}
                  <div style={styles.sectionLabel}>
                    Eligible Learners
                    <span style={{ fontSize: '11px', color: '#9baabb', fontWeight: '400', marginLeft: '8px' }}>
                      only attended learners can receive certificates
                    </span>
                  </div>

                  {enrollLoading ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb' }}>Loading learners...</div>
                  ) : enrolledLearners.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb', fontSize: '13px' }}>No learners enrolled in this course.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                      {enrolledLearners.map(learner => {
                        const alreadyIssued = certHistory.some(c => c.learner_name === learner.name);
                        return (
                          <div key={learner.id} style={{
                            display: 'flex', alignItems: 'center', gap: '12px',
                            padding: '12px 14px', borderRadius: '8px',
                            border: `1px solid ${learner.attended ? '#86efac' : '#e8ecf0'}`,
                            background: learner.attended ? '#f0fdf4' : '#f8f9fa',
                          }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#051c2c', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: '700', flexShrink: 0 }}>
                              {learner.name.split(' ').slice(0,2).map(w => w[0]).join('')}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: '#051c2c' }}>{learner.name}</div>
                              <div style={{ fontSize: '11px', color: '#9baabb', marginTop: '2px' }}>
                                {learner.emp_id || '—'} · {learner.department_name || '—'}
                                {learner.was_transferred && (
  <div style={{ marginTop: '3px' }}>
    {learner.dept_name_at_enrollment && learner.dept_name_at_enrollment !== learner.department_name ? (
      <span style={{ background: '#fef9c3', color: '#a16207', padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: '600' }}>
        📁 Attended from {learner.dept_name_at_enrollment} · now in {learner.department_name}
      </span>
    ) : null}
  </div>
)}
                              </div>
                            </div>
                            {learner.attended ? (
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                {alreadyIssued && (
                                  <span style={{ fontSize: '11px', color: '#15803d', background: '#dcfce7', padding: '2px 8px', borderRadius: '10px', fontWeight: '600' }}>
                                    ✓ Issued
                                  </span>
                                )}
                                <button
                                  onClick={() => handleGenerateOneCert(learner)}
                                  disabled={certLoading}
                                  style={{ background: '#051c2c', color: '#ffffff', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', cursor: certLoading ? 'default' : 'pointer', fontFamily: 'Inter, sans-serif' }}
                                >
                                  {alreadyIssued ? '🔄 Regenerate' : '🎓 Generate'}
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '11px', color: '#9baabb', fontStyle: 'italic' }}>
                                Not eligible — absent
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Certificate history */}
                  <div style={styles.sectionLabel}>
                    Certificate History
                    <span style={{ fontSize: '11px', color: '#9baabb', fontWeight: '400', marginLeft: '8px' }}>
                      {certHistory.length} issued
                    </span>
                  </div>
                  {certHistLoading ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb' }}>Loading...</div>
                  ) : certHistory.length > 0 ? (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e8ecf0' }}>
                            {['Learner', 'Emp ID', 'Certificate No', 'Issued On', 'Issued By'].map(h => (
                              <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {certHistory.map(cert => (
                            <tr key={cert.id} style={{ borderBottom: '1px solid #f0f2f4' }}>
                              <td style={{ padding: '10px 12px', fontSize: '13px', fontWeight: '600', color: '#051c2c' }}>{cert.learner_name}</td>
                              <td style={{ padding: '10px 12px', fontSize: '12px', fontFamily: 'monospace', color: '#5a6878' }}>{cert.emp_id}</td>
                              <td style={{ padding: '10px 12px', fontSize: '12px', fontFamily: 'monospace', color: '#0369a1', fontWeight: '600' }}>{cert.certificate_no}</td>
                              <td style={{ padding: '10px 12px', fontSize: '12px', color: '#5a6878' }}>
                                {cert.issued_at ? new Date(cert.issued_at).toLocaleDateString('en-GB') : '—'}
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: '12px', color: '#5a6878' }}>{cert.issued_by_name || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb', fontSize: '13px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e8ecf0' }}>
                      No certificates issued yet for this course.
                    </div>
                  )}
                </div>
              )}
            </div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => { setSelected(null); setProfileLearner(null); setDeptFilter(''); }}>Close</button>              {!isHod && (
                <>
                  <button
  style={{ ...styles.cancelBtn, background: '#f0fdf4', color: '#15803d', border: 'none' }}
  onClick={() => setQrPopup(selected)}
>
  📱 Show QR Code
</button>
                  <button
                    style={{ ...styles.cancelBtn, background: '#dbeafe', color: '#1d4ed8', border: 'none' }}
                    onClick={async () => {
                      const result = await api.sendCheckinLinks(selected.id);
                      if (result.links && result.links.length > 0) {
                        alert(`✅ Check-in links generated for ${result.links.length} learners!\n\n${result.links.map(l => `${l.learner_name}: ${l.link}`).join('\n\n')}`);
                      } else if (result.links) {
                        alert((+selected.enrolled_count || 0) > 0
                          ? 'Everyone enrolled in this course has already checked in. No links were needed.'
                          : 'No learners are enrolled in this course yet.');
                      } else {
                        alert(result.error || 'Could not create check-in links. Please try again.');
                      }
                    }}
                  >
                    📧 Send Check-in Links
                  </button>
                  <button
                    style={{ ...styles.cancelBtn, background: (+selected.attended_count || 0) > 0 ? '#dcfce7' : '#f1f5f9', color: (+selected.attended_count || 0) > 0 ? '#15803d' : '#9baabb', border: 'none', cursor: (+selected.attended_count || 0) > 0 ? 'pointer' : 'not-allowed' }}
                    disabled={(+selected.attended_count || 0) === 0}
                    onClick={() => handleSendFeedback(selected)}
                  >
                    📝 Send Feedback Form
                  </button>
{selected.type === 'Internal' && (+selected.attended_count || 0) > 0 && (
                    <button
                      onClick={() => setCourseTab('certificates')}
                      style={{ ...styles.cancelBtn, background: '#fef9c3', color: '#a16207', border: 'none' }}
                    >
                      🎓 Certificates
                    </button>
                  )}
                  <button style={styles.saveBtn} onClick={() => { setSelected(null); openEdit(selected); }}>Edit Course</button>                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── LEARNER MINI PROFILE ── */}
      {profileLearner && (
        <div style={{ ...styles.overlay, zIndex: 1100 }} onClick={() => setProfileLearner(null)}>
          <div style={{ ...styles.modal, maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Learner Profile</span>
              <button style={styles.modalClose} onClick={() => setProfileLearner(null)}>×</button>
            </div>
            <div style={styles.modalBody}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8ecf0', marginBottom: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#051c2c', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '700', flexShrink: 0 }}>
                  {profileLearner.name.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#051c2c' }}>{profileLearner.name}</div>
                  <div style={{ fontSize: '12px', color: '#5a6878', marginTop: '2px' }}>{profileLearner.designation || '—'}</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {[
                  ['Emp ID', profileLearner.emp_id || '—'],
                  ['Department', profileLearner.department_name || '—'],
                  ['Email', profileLearner.email || '—'],
                  ['Nationality', profileLearner.nationality || '—'],
                  ['Gender', profileLearner.gender || '—'],
                  ['Status', profileLearner.enrollment_status || '—'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{k}</div>
                    <div style={{ fontSize: '13px', fontWeight: '500', color: '#051c2c' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setProfileLearner(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── TRAINER POPUP ── */}
      {trainerPopup && (
        <div style={{ ...styles.overlay, zIndex: 1100 }} onClick={() => setTrainerPopup(null)}>
          <div style={{ ...styles.modal, maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Trainer Profile</span>
              <button style={styles.modalClose} onClick={() => setTrainerPopup(null)}>×</button>
            </div>
            <div style={styles.modalBody}>
              {trainerPopup.notFound ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb' }}>
                  Trainer <strong>{trainerPopup.name}</strong> is not in the system yet.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8ecf0', marginBottom: '16px' }}>
                    <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#051c2c', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '700', flexShrink: 0 }}>
                      {trainerPopup.photo_url
                        ? <img src={trainerPopup.photo_url} alt={trainerPopup.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                        : trainerPopup.name.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase()
                      }
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '16px', fontWeight: '700', color: '#051c2c' }}>{trainerPopup.name}</div>
                      <div style={{ fontSize: '12px', color: '#5a6878', marginTop: '2px' }}>{trainerPopup.institute || '—'}</div>
                      <div style={{ marginTop: '6px' }}><Stars value={trainerPopup.rating} /></div>
                    </div>
                  </div>
                  {trainerPopup.bio && (
                    <div style={{ fontSize: '13px', color: '#5a6878', lineHeight: 1.65, padding: '12px 16px', background: '#f8f9fa', borderRadius: '8px', borderLeft: '3px solid #051c2c', marginBottom: '16px' }}>
                      {trainerPopup.bio}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    {[['Phone', trainerPopup.phone || '—'], ['Email', trainerPopup.email || '—']].map(([k, v]) => (
                      <div key={k}>
                        <div style={{ fontSize: '10px', fontWeight: '700', color: '#9baabb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{k}</div>
                        <div style={{ fontSize: '13px', fontWeight: '500', color: '#051c2c' }}>{v}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setTrainerPopup(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── FEEDBACK POPUP ── */}
      {feedbackPopup && (
        <div style={{ ...styles.overlay, zIndex: 1100 }} onClick={() => setFeedbackPopup(null)}>
          <div style={{ ...styles.modal, maxWidth: '620px' }} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Satisfaction Rate — {feedbackPopup.title}</span>
              <button style={styles.modalClose} onClick={() => setFeedbackPopup(null)}>×</button>
            </div>
            <div style={styles.modalBody}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8ecf0', marginBottom: '18px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#051c2c' }}>
                    {manualOverride ? 'Manually Set' : 'Auto-calculated from feedback'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#9baabb', marginTop: '2px' }}>
                    {manualOverride ? 'Admin has overridden the satisfaction rate' : `Based on ${feedbackList.length} feedback response${feedbackList.length !== 1 ? 's' : ''}`}
                  </div>
                </div>
                {!isHod && (
                  <div style={styles.periodToggleSmall}>
                    <button onClick={() => handleToggleManual(false)} style={{ ...styles.periodBtnSmall, ...(!manualOverride ? styles.periodBtnActiveSmall : {}) }}>Auto</button>
                    <button onClick={() => handleToggleManual(true)}  style={{ ...styles.periodBtnSmall, ...(manualOverride  ? styles.periodBtnActiveSmall : {}) }}>Manual</button>
                  </div>
                )}
              </div>
              {manualOverride && !isHod && (
                <div style={{ marginBottom: '18px', padding: '14px 16px', background: '#fef9c3', borderRadius: '10px', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#92400e', marginBottom: '8px' }}>Set Manual Satisfaction Rate</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[1,2,3,4,5].map(star => (
                        <button key={star} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '26px', padding: '2px', color: star <= manualValue ? '#c8973a' : '#d4d9dd' }} onClick={() => setManualValue(star)}>★</button>
                      ))}
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: '#c8973a' }}>{Math.round((manualValue / 5) * 100)}%</span>
                    <button onClick={handleSaveManualValue} style={{ marginLeft: 'auto', background: '#051c2c', color: '#ffffff', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>Save</button>
                  </div>
                </div>
              )}
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <Stars value={feedbackPopup.stars} />
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#c8973a', marginTop: '6px' }}>
                  {Math.round((+feedbackPopup.stars / 5) * 100)}%
                </div>
              </div>
              <div style={styles.sectionLabel}>Feedback Responses ({feedbackList.length})</div>
              {feedbackLoading ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#9baabb', fontSize: '13px' }}>Loading...</div>
              ) : feedbackList.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                  {feedbackList.map((f, i) => (
                    <div key={i} style={{ padding: '12px 14px', borderRadius: '8px', border: '1px solid #e8ecf0', background: '#f8f9fa' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#051c2c' }}>{f.learner_name}</span>
                        <span style={{ fontSize: '11px', color: '#9baabb' }}>{f.submitted_at ? new Date(f.submitted_at).toLocaleDateString('en-GB') : '—'}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#5a6878', marginBottom: '6px' }}>{f.department_name || '—'} · {f.emp_id || '—'}</div>
                      <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
                        <span>Satisfaction: <strong style={{ color: '#c8973a' }}>{f.satisfaction}/5</strong></span>
                        <span>Recommend: <strong style={{ color: '#c8973a' }}>{f.would_recommend}/5</strong></span>
                      </div>
                      {f.testimonial && (
                        <div style={{ fontSize: '12px', color: '#5a6878', marginTop: '8px', fontStyle: 'italic', borderTop: '1px solid #e8ecf0', paddingTop: '8px' }}>"{f.testimonial}"</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e8ecf0', textAlign: 'center', fontSize: '13px', color: '#9baabb' }}>
                  No feedback responses yet.
                </div>
              )}
            </div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setFeedbackPopup(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── QR CODE POPUP ── */}
      {qrPopup && (
        <div style={{ ...styles.overlay, zIndex: 1100 }} onClick={() => setQrPopup(null)}>
          <div style={{ ...styles.modal, maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <span style={styles.modalTitle}>Course Check-In QR Code</span>
              <button style={styles.modalClose} onClick={() => setQrPopup(null)}>×</button>
            </div>
            <div style={styles.modalBody}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '13px', color: '#5a6878', marginBottom: '20px', lineHeight: 1.6 }}>
                  Project or print this QR code during the training.<br />
                  Learners scan it and enter their work email to check in.
                </div>
                <div style={{ background: '#f8f9fa', border: '2px solid #e8ecf0', borderRadius: '12px', padding: '24px', display: 'inline-block', marginBottom: '16px' }}>
                  <QRCodeSVG
                    value={qrUrl}
                    size={200}
                    bgColor="#f8f9fa"
                    fgColor="#051c2c"
                    level="M"
                    data-qr-svg="true"

                  />
                </div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#051c2c', marginBottom: '6px' }}>
                  {qrPopup.title}
                </div>
                <div style={{ fontSize: '11px', color: '#9baabb', fontFamily: 'monospace', wordBreak: 'break-all', padding: '8px 12px', background: '#f8f9fa', borderRadius: '6px', margin: '10px 0', border: '1px solid #e8ecf0' }}>
                  {qrUrl}
                </div>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '12px' }}>
                  <button
                    onClick={() => { navigator.clipboard.writeText(qrUrl); alert('Link copied!'); }}
                    style={{ background: '#f2f4f6', color: '#051c2c', border: '1px solid #e8ecf0', borderRadius: '8px', padding: '9px 16px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}
                  >
                    📋 Copy Link
                  </button>
                  <button
                    onClick={() => {
                      const svg = document.querySelector('[data-qr-svg]');
                      const svgContent = svg ? svg.outerHTML : '';
                      const printWindow = window.open('', '_blank');
                      printWindow.document.write(`
                        <html><head><title>QR Code — ${escapeHtml(qrPopup.title)}</title>
                        <style>
                          body { font-family: Inter, sans-serif; text-align: center; padding: 60px 40px; background: white; color: #051c2c; }
                          h1 { font-size: 24px; margin-bottom: 8px; }
                          p { color: #5a6878; margin-bottom: 32px; font-size: 14px; }
                          .qr-wrap { border: 2px solid #e8ecf0; border-radius: 16px; padding: 32px; display: inline-block; margin-bottom: 24px; }
                          .url { font-family: monospace; font-size: 11px; color: #9baabb; word-break: break-all; margin-top: 16px; padding: 10px; background: #f8f9fa; border-radius: 6px; }
                          .instructions { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 16px 24px; margin-top: 24px; font-size: 14px; color: #0369a1; max-width: 400px; margin-left: auto; margin-right: auto; }
                          @media print { body { padding: 20px; } }
                        </style></head>
                        <body>
                          <h1>Training Check-In</h1>
                          <p>${escapeHtml(qrPopup.title)}</p>
                          <div class="qr-wrap">${svgContent}</div>
                          <div class="url">${escapeHtml(qrUrl)}</div>
                          <div class="instructions">
                            📱 Scan this QR code with your phone camera<br><br>
                            Then enter your <strong>work email</strong> to record your attendance
                          </div>
                        </body></html>
                      `);
                      printWindow.document.close();
                      setTimeout(() => printWindow.print(), 500);
                    }}
                    style={{ background: '#051c2c', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '9px 16px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}
                  >
                    🖨️ Print QR
                  </button>
                </div>
              </div>
            </div>
            <div style={styles.modalFooter}>
              <button style={styles.cancelBtn} onClick={() => setQrPopup(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function CourseForm({ f, setF, trainers }) {
  const [hoverStar, setHoverStar] = React.useState(0);
  return (
    <>
      <div style={styles.photoRow}>
        <div style={styles.photoBox}>
          <div style={{ fontSize: '24px' }}>🖼</div>
          <div style={{ fontSize: '10px', color: '#9baabb', marginTop: '4px' }}>Photo</div>
        </div>
        <div style={{ flex: 1 }}>
          <F label="Course Title *" value={f.title} onChange={v => setF({...f, title: v})} placeholder="e.g. Advanced Negotiation Skills" />
        </div>
      </div>
      <div style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5a6878', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '5px' }}>Description</label>
        <textarea value={f.description} onChange={e => setF({...f, description: e.target.value})} placeholder="What will participants learn?"
          style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e8ecf0', borderRadius: '8px', fontSize: '13px', outline: 'none', background: '#f8f9fa', color: '#051c2c', fontFamily: 'Inter, sans-serif', minHeight: '70px', resize: 'vertical', boxSizing: 'border-box' }} />
      </div>
      <div style={{ marginBottom: '14px' }}>
        <F label="Training Classification *" value={f.trainingType} onChange={v => setF({...f, trainingType: v})} type="select" options={['Developmental', 'Mandatory']} />
      </div>
      {f.trainingType === 'Mandatory' && <ExpirySection f={f} setF={setF} />}
      <div style={styles.formGrid}>
        <F label="Duration (Days)"       value={f.duration}       onChange={v => setF({...f, duration: v})}       placeholder="e.g. 3"     type="number" />
        <F label="Institute"             value={f.institute}      onChange={v => setF({...f, institute: v})}      placeholder="e.g. RERA Academy" />
        <F label="Training Hours *"      value={f.hours}          onChange={v => setF({...f, hours: v})}          placeholder="e.g. 24"    type="number" />
        <F label="Cost (AED) Estimated"  value={f.cost}           onChange={v => setF({...f, cost: v})}           placeholder="e.g. 15000" type="number" />
        <F label="Budget Realized (AED)" value={f.budgetRealized} onChange={v => setF({...f, budgetRealized: v})} placeholder="e.g. 13000" type="number" />
        <F label="Start Date"            value={f.startDate}      onChange={v => setF({...f, startDate: v})}      type="date" />
        <F label="End Date"              value={f.endDate}        onChange={v => setF({...f, endDate: v})}        type="date" />
        <F label="Training Type"         value={f.type}           onChange={v => setF({...f, type: v})}           type="select" options={['External','Internal']} />
        <F label="Status"                value={f.status}         onChange={v => setF({...f, status: v})}         type="select" options={['Pending','Ongoing','Completed','Deactivated']} />
        <F label="No. of Learners"       value={f.maxLearners}    onChange={v => setF({...f, maxLearners: v})}    placeholder="e.g. 20"    type="number" />
        <F label="Trainer"               value={f.trainer}        onChange={v => setF({...f, trainer: v})}
          type="select" options={trainers.length > 0 ? trainers.map(t => ({ label: t.name, value: t.name })) : [{ label: 'No trainers yet', value: '' }]} />
        <F label="PO #"                  value={f.po}             onChange={v => setF({...f, po: v})}             placeholder="e.g. PO-2025-001" />
        <F label="Purchase Request #"    value={f.pr}             onChange={v => setF({...f, pr: v})}             placeholder="e.g. PR-2025-001" />
        <F label="Venue"                 value={f.venue}          onChange={v => setF({...f, venue: v})}          placeholder="e.g. Dubai HQ" />
      </div>
      <div style={{ marginTop: '16px', padding: '16px', background: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8ecf0' }}>
        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5a6878', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '10px' }}>Satisfaction Rate</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '4px' }}>
            {[1,2,3,4,5].map(star => (
              <button key={star} type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '30px', padding: '2px', lineHeight: 1, color: star <= (hoverStar || +f.stars || 0) ? '#c8973a' : '#d4d9dd', transition: 'color 0.1s' }}
                onMouseEnter={() => setHoverStar(star)} onMouseLeave={() => setHoverStar(0)}
                onClick={() => setF({...f, stars: star})}>★</button>
            ))}
          </div>
          {+f.stars > 0 && <span style={{ fontSize: '15px', fontWeight: '700', color: '#c8973a' }}>{Math.round((+f.stars / 5) * 100)}%</span>}
          {+f.stars > 0 && <button type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', color: '#9baabb', textDecoration: 'underline', fontFamily: 'Inter, sans-serif' }} onClick={() => setF({...f, stars: 0})}>Clear</button>}
        </div>
      </div>
    </>
  );
}

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const ALERT_OPTIONS = [
  { label: '30 days before', value: 30 },
  { label: '60 days (2 months) before', value: 60 },
  { label: '90 days (3 months) before', value: 90 },
];

const usesExpiry = (f) => f.trainingType === 'Mandatory' && f.certExpires;

const checkExpiry = (f) => {
  if (!usesExpiry(f)) return null;
  if (!f.expiryDate) return 'Enter the certificate expiry date, or turn off "Certificate expires".';
  const courseEnd = f.endDate || f.startDate;
  if (courseEnd && f.expiryDate <= courseEnd) return 'The certificate expiry date must be after the course end date.';
  return null;
};

const expiryPayload = (f) => usesExpiry(f)
  ? { certificate_expiry_date: f.expiryDate, expiry_alert: f.expiryAlert, expiry_alert_days: f.expiryAlert ? +f.alertDays : null }
  : { certificate_expiry_date: null, expiry_alert: false, expiry_alert_days: null };

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div style={styles.toggleRow}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        style={{ ...styles.toggleTrack, background: checked ? '#051c2c' : '#d4d9dd' }}
      >
        <span style={{ ...styles.toggleKnob, transform: checked ? 'translateX(18px)' : 'translateX(0)' }} />
      </button>
      <div>
        <div style={styles.toggleLabel}>{label}</div>
        {hint && <div style={styles.toggleHint}>{hint}</div>}
      </div>
    </div>
  );
}

function ExpirySection({ f, setF }) {
  const minDate = f.endDate || f.startDate || '';
  return (
    <div style={styles.expiryBox}>
      <div style={styles.expiryTitle}>Certificate expiry</div>
      <Toggle
        checked={f.certExpires}
        onChange={v => setF({ ...f, certExpires: v, ...(v ? {} : { expiryDate: '', expiryAlert: false }) })}
        label="Certificate expires"
        hint="Turn on for trainings that must be repeated, e.g. First Aid or Fire Safety."
      />
      {f.certExpires && (
        <>
          <div style={{ ...styles.formGrid, marginTop: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <label htmlFor="course-expiry-date" style={styles.expiryLabel}>Expiry Date *</label>
              <input
                id="course-expiry-date"
                type="date"
                min={minDate}
                value={f.expiryDate}
                onChange={e => setF({ ...f, expiryDate: e.target.value })}
                style={styles.expiryInput}
              />
            </div>
          </div>
          <div style={{ marginTop: '14px' }}>
            <Toggle
              checked={f.expiryAlert}
              onChange={v => setF({ ...f, expiryAlert: v })}
              label="Alert me before expiry"
              hint="You will see it on the bell and the dashboard, and by email once email is set up."
            />
          </div>
          {f.expiryAlert && (
            <div style={{ ...styles.formGrid, marginTop: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label htmlFor="course-alert-days" style={styles.expiryLabel}>Alert me</label>
                <select id="course-alert-days" value={f.alertDays} onChange={e => setF({ ...f, alertDays: +e.target.value })} style={styles.expiryInput}>
                  {ALERT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function F({ label, value, onChange, placeholder, type = 'text', options = [] }) {
  const inputStyle = { width: '100%', padding: '9px 12px', border: '1.5px solid #e8ecf0', borderRadius: '8px', fontSize: '13px', outline: 'none', background: '#f8f9fa', color: '#051c2c', fontFamily: 'Inter, sans-serif' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <label style={{ fontSize: '11px', fontWeight: '700', color: '#5a6878', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      {type === 'select' ? (
        <select value={value} onChange={e => onChange(e.target.value)} style={inputStyle}>
          <option value="">Select...</option>
          {options.map(o => typeof o === 'object' ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} style={inputStyle} />
      )}
    </div>
  );
}

const styles = {
  expiryBox:            { marginBottom: '14px', padding: '16px', background: '#fffdf8', borderRadius: '10px', border: '1px solid #f1e3c4' },
  expiryTitle:          { fontSize: '11px', fontWeight: '700', color: '#a16207', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' },
  expiryLabel:          { fontSize: '11px', fontWeight: '700', color: '#5a6878', textTransform: 'uppercase', letterSpacing: '0.5px' },
  expiryInput:          { width: '100%', padding: '9px 12px', border: '1.5px solid #e8ecf0', borderRadius: '8px', fontSize: '13px', outline: 'none', background: '#ffffff', color: '#051c2c', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' },
  toggleRow:            { display: 'flex', alignItems: 'flex-start', gap: '12px' },
  toggleTrack:          { position: 'relative', width: '40px', height: '22px', borderRadius: '11px', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0, transition: 'background 0.15s' },
  toggleKnob:           { position: 'absolute', top: '3px', left: '3px', width: '16px', height: '16px', borderRadius: '50%', background: '#ffffff', transition: 'transform 0.15s', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' },
  toggleLabel:          { fontSize: '13px', fontWeight: '600', color: '#051c2c' },
  toggleHint:           { fontSize: '11.5px', color: '#5a6878', marginTop: '2px', lineHeight: 1.4 },
  page:                 { padding: '30px', minHeight: '100vh', background: '#f2f4f6', fontFamily: 'Inter, sans-serif' },
  hodBanner:            { background: '#fef9c3', border: '1px solid #fde68a', color: '#92400e', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '500', marginBottom: '16px' },
  statGrid:             { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px', marginBottom: '20px' },
  statCard:             { background: '#051c2c', color: '#ffffff', borderRadius: '12px', padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: '4px' },
  statIcon:             { fontSize: '20px', marginBottom: '4px' },
  statNum:              { fontSize: '28px', fontWeight: '800', color: '#ffffff', lineHeight: 1 },
  statLbl:              { fontSize: '12px', fontWeight: '600', color: '#b6bdc2' },
  statSub:              { fontSize: '11px', color: 'rgba(182,189,194,0.6)' },
  upcomingSplitGrid:    { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' },
  upcomingSection:      { background: '#ffffff', borderRadius: '12px', border: '1px solid #e8ecf0', overflow: 'hidden' },
  collapseHeader:       { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 18px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  upcomingTitle:        { fontSize: '14px', fontWeight: '700', color: '#051c2c' },
  upcomingGridSingle:   { display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto', padding: '0 18px 18px' },
  upcomingEmpty:        { padding: '0 18px 18px', textAlign: 'center', color: '#9baabb', fontSize: '13px' },
  upcomingCard:         { background: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8ecf0', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' },
  upcomingCardHeader:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  upcomingCardTitle:    { fontSize: '13px', fontWeight: '700', color: '#051c2c', lineHeight: 1.4 },
  upcomingCardMeta:     { display: 'flex', flexDirection: 'column', gap: '5px' },
  upcomingMetaItem:     { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#5a6878' },
  upcomingMetaIcon:     { fontSize: '12px', flexShrink: 0 },
  upcomingViewBtn:      { background: 'none', border: '1px solid #e8ecf0', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', color: '#051c2c', fontFamily: 'Inter, sans-serif', alignSelf: 'flex-start' },
  controls:             { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' },
  searchWrap:           { display: 'flex', alignItems: 'center', background: '#ffffff', border: '1.5px solid #e8ecf0', borderRadius: '8px', padding: '0 12px', gap: '6px' },
  searchInput:          { border: 'none', outline: 'none', fontSize: '13px', padding: '9px 0', width: '200px', fontFamily: 'Inter, sans-serif', background: 'transparent' },
  filterSelect:         { padding: '9px 12px', border: '1.5px solid #e8ecf0', borderRadius: '8px', fontSize: '13px', outline: 'none', background: '#ffffff', color: '#051c2c', fontFamily: 'Inter, sans-serif', cursor: 'pointer' },
  dateFilterPair:       { display: 'flex', alignItems: 'center', gap: '8px', background: '#ffffff', border: '1.5px solid #e8ecf0', borderRadius: '8px', padding: '0 10px' },
  dateInputSmall:       { border: 'none', outline: 'none', fontSize: '12px', padding: '8px 0', fontFamily: 'Inter, sans-serif', color: '#051c2c', background: 'transparent' },
  clearFilterBtn:       { background: '#fee2e2', color: '#991b1b', border: 'none', borderRadius: '8px', padding: '9px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  addBtn:               { background: '#051c2c', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  tableWrap:            { background: '#ffffff', borderRadius: '12px', border: '1px solid #e8ecf0', overflow: 'hidden' },
  tableTitle:           { fontSize: '16px', fontWeight: '700', color: '#051c2c', padding: '16px 20px', borderBottom: '1px solid #e8ecf0' },
  table:                { width: '100%', borderCollapse: 'collapse' },
  theadRow:             { background: '#051c2c' },
  th:                   { padding: '11px 14px', textAlign: 'left', fontSize: '10px', fontWeight: '700', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' },
  tr:                   { borderBottom: '1px solid #f0f2f4' },
  td:                   { padding: '12px 14px', fontSize: '13px', color: '#051c2c', verticalAlign: 'middle' },
  courseNameBtn:        { background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#051c2c', textAlign: 'left', padding: 0, fontFamily: 'Inter, sans-serif', textDecoration: 'underline', textDecorationColor: '#e8ecf0' },
  trainerNameBtn:       { background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: '#0369a1', textAlign: 'left', padding: 0, fontFamily: 'Inter, sans-serif', textDecoration: 'underline' },
  typeBadge:            { padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  actionBtn:            { background: '#051c2c', border: 'none', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' },
  overlay:              { position: 'fixed', inset: 0, background: 'rgba(5,28,44,0.55)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' },
  modal:                { background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '660px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(5,28,44,0.25)' },
  modalHeader:          { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '20px 24px', borderBottom: '1px solid #e8ecf0', position: 'sticky', top: 0, background: '#ffffff', zIndex: 1 },
  modalTitle:           { fontSize: '18px', fontWeight: '700', color: '#051c2c' },
  modalClose:           { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#9baabb' },
  modalBody:            { padding: '20px 24px' },
  photoRow:             { display: 'flex', gap: '16px', marginBottom: '16px', alignItems: 'flex-start' },
  photoBox:             { width: '90px', height: '90px', border: '2px dashed #e8ecf0', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  formGrid:             { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' },
  modalFooter:          { padding: '14px 24px', borderTop: '1px solid #e8ecf0', display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' },
  cancelBtn:            { padding: '9px 16px', background: 'none', border: '1.5px solid #e8ecf0', borderRadius: '8px', fontSize: '12.5px', cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
  saveBtn:              { padding: '9px 20px', background: '#051c2c', border: 'none', borderRadius: '8px', fontSize: '12.5px', fontWeight: '600', cursor: 'pointer', color: '#ffffff', fontFamily: 'Inter, sans-serif' },
  coverImg:             { width: '100%', height: '100px', background: '#f2f4f6', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', position: 'relative', overflow: 'hidden' },
  infoBar:              { display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '8px', background: '#f8f9fa', borderRadius: '10px', padding: '14px', marginBottom: '16px', border: '1px solid #e8ecf0' },
  infoBarItem:          { textAlign: 'center' },
  infoBarLabel:         { fontSize: '9px', color: '#9baabb', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '4px' },
  infoBarValue:         { fontSize: '13px', fontWeight: '700', color: '#051c2c' },
  detailGrid:           { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' },
  sectionLabel:         { fontSize: '12px', fontWeight: '700', color: '#051c2c', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #e8ecf0' },
  periodToggleSmall:    { display: 'flex', background: '#f2f4f6', borderRadius: '6px', padding: '2px', gap: '2px' },
  periodBtnSmall:       { padding: '5px 12px', fontSize: '11px', fontWeight: '600', border: 'none', background: 'none', borderRadius: '4px', cursor: 'pointer', color: '#5a6878', fontFamily: 'Inter, sans-serif' },
  periodBtnActiveSmall: { background: '#051c2c', color: '#ffffff' },
};

export default CoursesPage;