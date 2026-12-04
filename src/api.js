const BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://rak-lms-backend.onrender.com/api'
  : 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');

const headers = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`,
});

const api = {

  // ── AUTH ──────────────────────────────────────────────────
  login: (email, password) =>
    fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(r => r.json()),

  getUsers: () =>
    fetch(`${BASE_URL}/auth/users`, { headers: headers() }).then(r => r.json()),

  inviteUser: (data) =>
    fetch(`${BASE_URL}/auth/invite`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  verifyInvite: (token) =>
    fetch(`${BASE_URL}/auth/verify-invite/${token}`).then(r => r.json()),
forgotPassword: (email) =>
    fetch(`${BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).then(r => r.json()),

  deleteUser: (userId) =>
    fetch(`${BASE_URL}/auth/users/${userId}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json().then(data => ({ ok: r.ok, ...data }))),

  getExpiringTrainings: () =>
    fetch(`${BASE_URL}/expiring-trainings`, { headers: headers() }).then(r => r.json()),

  getExpiryAlerts: () =>
    fetch(`${BASE_URL}/expiring-trainings/alerts`, { headers: headers() }).then(r => r.json()),

  markExpiryAlertRead: (courseId) =>
    fetch(`${BASE_URL}/expiring-trainings/${courseId}/read`, {
      method: 'POST',
      headers: headers(),
    }).then(r => r.json()),

  getAccessLink: (userId) =>
    fetch(`${BASE_URL}/auth/users/${userId}/access-link`, {
      method: 'POST',
      headers: headers(),
    }).then(r => r.json()),

  verifyReset: (token) =>
    fetch(`${BASE_URL}/auth/verify-reset/${token}`).then(r => r.json()),
  setPassword: (token, password) =>
    fetch(`${BASE_URL}/auth/set-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    }).then(r => r.json()),

  // ── LEARNERS ──────────────────────────────────────────────
  getLearners: () =>
    fetch(`${BASE_URL}/learners`, { headers: headers() }).then(r => r.json()),

  addLearner: (data) =>
    fetch(`${BASE_URL}/learners`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateLearner: (id, data) =>
    fetch(`${BASE_URL}/learners/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deleteLearner: (id) =>
    fetch(`${BASE_URL}/learners/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  // ── COURSES ───────────────────────────────────────────────
  getCourses: () =>
    fetch(`${BASE_URL}/courses`, { headers: headers() }).then(r => r.json()),

  addCourse: (data) =>
    fetch(`${BASE_URL}/courses`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateCourse: (id, data) =>
    fetch(`${BASE_URL}/courses/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deleteCourse: (id) =>
    fetch(`${BASE_URL}/courses/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  // ── DEPARTMENTS ───────────────────────────────────────────
  getDepartments: () =>
    fetch(`${BASE_URL}/departments`, { headers: headers() }).then(r => r.json()),

  addDepartment: (data) =>
    fetch(`${BASE_URL}/departments`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateDepartment: (id, data) =>
    fetch(`${BASE_URL}/departments/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deleteDepartment: (id) =>
    fetch(`${BASE_URL}/departments/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  // ── TRAINERS ──────────────────────────────────────────────
  getTrainers: () =>
    fetch(`${BASE_URL}/trainers`, { headers: headers() }).then(r => r.json()),

  addTrainer: (data) =>
    fetch(`${BASE_URL}/trainers`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateTrainer: (id, data) =>
    fetch(`${BASE_URL}/trainers/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deleteTrainer: (id) =>
    fetch(`${BASE_URL}/trainers/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  getTrainerSatisfactionById: (id, period) =>
    fetch(`${BASE_URL}/trainers/${id}/satisfaction?period=${period}`, {
      headers: headers(),
    }).then(r => r.json()),

  getTrainerSatisfactionByName: (name, period) =>
    fetch(`${BASE_URL}/trainers/by-name/satisfaction?name=${encodeURIComponent(name)}&period=${period}`, {
      headers: headers(),
    }).then(r => r.json()),

  // ── CALENDAR ──────────────────────────────────────────────
  getCalendar: () =>
    fetch(`${BASE_URL}/calendar`, { headers: headers() }).then(r => r.json()),

  addCalendarEntry: (data) =>
    fetch(`${BASE_URL}/calendar`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateCalendarEntry: (id, data) =>
    fetch(`${BASE_URL}/calendar/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deleteCalendarEntry: (id) =>
    fetch(`${BASE_URL}/calendar/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  // ── REPORTS ───────────────────────────────────────────────
  getReports: (params = {}) => {
    const query = new URLSearchParams();
    if (params.year)      query.append('year', params.year);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate)   query.append('endDate', params.endDate);
    const qs = query.toString();
    return fetch(`${BASE_URL}/reports${qs ? `?${qs}` : ''}`, {
      headers: headers(),
    }).then(r => r.json());
  },

  // ── ENROLLMENTS ───────────────────────────────────────────
  getEnrollmentsByLearner: (id) =>
    fetch(`${BASE_URL}/enrollments/learner/${id}`, {
      headers: headers(),
    }).then(r => r.json()),

  getEnrollmentsByCourse: (id) =>
    fetch(`${BASE_URL}/enrollments/course/${id}`, {
      headers: headers(),
    }).then(r => r.json()),

  enrollLearner: (learner_id, course_id) =>
    fetch(`${BASE_URL}/enrollments`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ learner_id, course_id }),
    }).then(r => r.json()),

  unenrollLearner: (learner_id, course_id) =>
    fetch(`${BASE_URL}/enrollments`, {
      method: 'DELETE',
      headers: headers(),
      body: JSON.stringify({ learner_id, course_id }),
    }).then(r => r.json()),

  sendCheckinLinks: (courseId) =>
    fetch(`${BASE_URL}/enrollments/send-checkin/${courseId}`, {
      method: 'POST',
      headers: headers(),
    }).then(r => r.json()),

  // ── FEEDBACK ──────────────────────────────────────────────
  sendFeedbackLinks: (courseId) =>
    fetch(`${BASE_URL}/enrollments/send-feedback/${courseId}`, {
      method: 'POST',
      headers: headers(),
    }).then(r => r.json()),

  verifyFeedbackToken: (token) =>
    fetch(`${BASE_URL}/enrollments/feedback/${token}`).then(r => r.json()),

  submitFeedback: (data) =>
    fetch(`${BASE_URL}/enrollments/feedback/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),

  getFeedbackByCourse: (courseId) =>
    fetch(`${BASE_URL}/enrollments/feedback/course/${courseId}`, {
      headers: headers(),
    }).then(r => r.json()),

  toggleManualSatisfaction: (courseId, is_manual, manual_value) =>
    fetch(`${BASE_URL}/enrollments/feedback/toggle-manual/${courseId}`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ is_manual, manual_value }),
    }).then(r => r.json()),

    getCourseCheckinInfo: (courseId) =>
    fetch(`${BASE_URL}/enrollments/course-checkin/${courseId}`).then(r => r.json()),

  submitCourseCheckin: (courseId, empId) =>
    fetch(`${BASE_URL}/enrollments/course-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ course_id: courseId, emp_id: empId }),
    }).then(r => r.json()),
// ── UPLOAD ────────────────────────────────────────────────
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: formData,
    });
    return response.json();
  },

  uploadLearnerPhoto: async (learnerId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${BASE_URL}/upload/learner/${learnerId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: formData,
    });
    return response.json();
  },

  uploadTrainerPhoto: async (trainerId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${BASE_URL}/upload/trainer/${trainerId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: formData,
    });
    return response.json();
  },

  uploadCoursePhoto: async (courseId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${BASE_URL}/upload/course/${courseId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: formData,
    });
    return response.json();
  },
  getCourseMaterials: (courseId) =>
  fetch(`${BASE_URL}/upload/course/${courseId}/materials`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
  }).then(r => r.json()),

uploadCourseMaterials: (courseId, files) => {
  const formData = new FormData();
  Array.from(files).forEach(file => formData.append('files', file));
  return fetch(`${BASE_URL}/upload/course/${courseId}/materials`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: formData,
  }).then(r => r.json());
},

deleteCourseMaterial: (materialId) =>
  fetch(`${BASE_URL}/upload/materials/${materialId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
  }).then(r => r.json()),
  removeLearnerPhoto: (learnerId) =>
    fetch(`${BASE_URL}/upload/learner/${learnerId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` },
    }).then(r => r.json()),

  removeTrainerPhoto: (trainerId) =>
    fetch(`${BASE_URL}/upload/trainer/${trainerId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` },
    }).then(r => r.json()),

  removeCoursePhoto: (courseId) =>
    fetch(`${BASE_URL}/upload/course/${courseId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` },
    }).then(r => r.json()),
  // ── COMPLIANCE ────────────────────────────────────────────
  getCompliance: (year) =>
    fetch(`${BASE_URL}/compliance${year ? `?year=${year}` : ''}`, {
      headers: headers(),
    }).then(r => r.json()),
    // ── MATERIALS ─────────────────────────────────────────────
  getMaterials: (courseId) =>
    fetch(`${BASE_URL}/materials/${courseId}`, {
      headers: headers(),
    }).then(r => r.json()),

  uploadMaterial: async (courseId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${BASE_URL}/materials/${courseId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: formData,
    });
    return response.json();
  },
  // ── CERTIFICATES ──────────────────────────────────────────
  getCertificatesByCourse: (courseId) =>
    fetch(`${BASE_URL}/certificates/course/${courseId}`, {
      headers: headers(),
    }).then(r => r.json()),

  getCertificatesByLearner: (learnerId) =>
    fetch(`${BASE_URL}/certificates/learner/${learnerId}`, {
      headers: headers(),
    }).then(r => r.json()),

  issueCertificate: (learnerId, courseId) =>
    fetch(`${BASE_URL}/certificates`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ learner_id: learnerId, course_id: courseId }),
    }).then(r => r.json()),

  regenerateCertificate: (learnerId, courseId) =>
    fetch(`${BASE_URL}/certificates/regenerate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ learner_id: learnerId, course_id: courseId }),
    }).then(r => r.json()),

  deleteMaterial: (materialId) =>
    fetch(`${BASE_URL}/materials/${materialId}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

    // ── BUDGET ────────────────────────────────────────────────
  getBudget: (year) =>
    fetch(`${BASE_URL}/budget${year ? `?year=${year}` : ''}`, {
      headers: headers(),
    }).then(r => r.json()),

  setBudget: (year, amount, notes) =>
    fetch(`${BASE_URL}/budget`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ year, amount, notes }),
    }).then(r => r.json()),

    getAuditLogs: (params = {}) => {
    const query = new URLSearchParams();
    if (params.page)     query.append('page',     params.page);
    if (params.limit)    query.append('limit',    params.limit);
    if (params.action)   query.append('action',   params.action);
    if (params.entity)   query.append('entity',   params.entity);
    if (params.userId)   query.append('userId',   params.userId);
    if (params.dateFrom) query.append('dateFrom', params.dateFrom);
    if (params.dateTo)   query.append('dateTo',   params.dateTo);
    if (params.search)   query.append('search',   params.search);
    const qs = query.toString();
    return fetch(`${BASE_URL}/audit${qs ? '?' + qs : ''}`, {
      headers: headers(),
    }).then(r => r.json());
  },

  getAuditActions: () =>
    fetch(`${BASE_URL}/audit/actions`, {
      headers: headers(),
    }).then(r => r.json()),

  getAuditUsers: () =>
    fetch(`${BASE_URL}/audit/users`, {
      headers: headers(),
    }).then(r => r.json()),

    transferLearner: (learnerId, data) =>
    fetch(`${BASE_URL}/learners/${learnerId}/transfer`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  getLearnerTransferHistory: (learnerId) =>
    fetch(`${BASE_URL}/learners/${learnerId}/transfer-history`, {
      headers: headers(),
    }).then(r => r.json()),

  // ── TRAINING PROVIDERS ────────────────────────────────────
  getProviders: () =>
    fetch(`${BASE_URL}/providers`, { headers: headers() }).then(r => r.json()),

  getProvider: (id) =>
    fetch(`${BASE_URL}/providers/${id}`, { headers: headers() }).then(r => r.json()),

  addProvider: (data) =>
    fetch(`${BASE_URL}/providers`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateProvider: (id, data) =>
    fetch(`${BASE_URL}/providers/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  archiveProvider: (id) =>
    fetch(`${BASE_URL}/providers/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  saveProviderTrainer: (providerId, trainerId, data) =>
    fetch(`${BASE_URL}/providers/${providerId}/trainers${trainerId ? `/${trainerId}` : ''}`, {
      method: trainerId ? 'PUT' : 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  removeProviderTrainer: (providerId, trainerId) =>
    fetch(`${BASE_URL}/providers/${providerId}/trainers/${trainerId}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  saveProviderCourse: (providerId, courseId, data) =>
    fetch(`${BASE_URL}/providers/${providerId}/courses${courseId ? `/${courseId}` : ''}`, {
      method: courseId ? 'PUT' : 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  archiveProviderCourse: (providerId, courseId) =>
    fetch(`${BASE_URL}/providers/${providerId}/courses/${courseId}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),

  // ── TRAINING REQUESTS ─────────────────────────────────────
  getTrainingRequests: () =>
    fetch(`${BASE_URL}/training-requests`, { headers: headers() }).then(r => r.json()),

  getUnreadTrainingRequests: () =>
    fetch(`${BASE_URL}/training-requests/unread`, { headers: headers() }).then(r => r.json()),

  getTrainingRequest: (id) =>
    fetch(`${BASE_URL}/training-requests/${id}`, { headers: headers() }).then(r => r.json()),

  createTrainingRequest: (data) =>
    fetch(`${BASE_URL}/training-requests`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  markTrainingRequestRead: (id) =>
    fetch(`${BASE_URL}/training-requests/${id}/read`, {
      method: 'POST',
      headers: headers(),
    }).then(r => r.json()),

  trainingRequestAction: (id, action, data = {}) =>
    fetch(`${BASE_URL}/training-requests/${id}/${action}`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  respondToSharedProposal: (requestId, shareId, data) =>
    fetch(`${BASE_URL}/training-requests/${requestId}/proposals/${shareId}/respond`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updateSharedProposal: (requestId, shareId, data) =>
    fetch(`${BASE_URL}/training-requests/${requestId}/proposals/${shareId}/update`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  // ── PROPOSAL LIBRARY ──────────────────────────────────────
  getProposalDocuments: () =>
    fetch(`${BASE_URL}/proposal-documents`, { headers: headers() }).then(r => r.json()),

  uploadProposalDocument: (file, details) => {
    const form = new FormData();
    form.append('file', file);
    Object.entries(details).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') form.append(key, value);
    });
    return fetch(`${BASE_URL}/proposal-documents`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body: form,
    }).then(r => r.json());
  },

  updateProposalDocument: (id, data) =>
    fetch(`${BASE_URL}/proposal-documents/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  archiveProposalDocument: (id) =>
    fetch(`${BASE_URL}/proposal-documents/${id}`, {
      method: 'DELETE',
      headers: headers(),
    }).then(r => r.json()),
};


export default api;