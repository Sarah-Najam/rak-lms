export const PROVIDER_CATEGORIES = [
  'Leadership',
  'Sales',
  'Compliance',
  'Finance',
  'Health & Safety',
  'Customer Experience',
  'Digital Skills',
  'Real Estate',
];

export const TRAINING_PROVIDERS = [
  {
    id: 'gsa',
    name: 'Gulf Skills Academy',
    shortName: 'GSA',
    city: 'Dubai',
    founded: 2009,
    accreditation: 'KHDA Licensed',
    categories: ['Leadership', 'Sales', 'Customer Experience'],
    description: 'Corporate training institute focused on leadership, sales and service skills for GCC businesses. Delivers in-house, classroom and live online programmes in English and Arabic.',
    contact: { person: 'Hind Al Zarooni', role: 'Corporate Partnerships Manager', email: 'partnerships@gulfskills.ae', phone: '+971 4 312 8800', website: 'gulfskills.ae' },
    accent: '#c8973a',
    trainers: [
      { id: 'gsa-t1', name: 'Dr. Rania Haddad', title: 'Senior Leadership Coach', expertise: ['Leadership', 'Change Management'], years: 18, languages: ['English', 'Arabic'], rak: { sessions: 4, lastSession: '2026-09-14', rating: 4.8 } },
      { id: 'gsa-t2', name: 'Mark Fernandes', title: 'Sales Performance Trainer', expertise: ['Negotiation', 'Consultative Selling'], years: 14, languages: ['English'], rak: { sessions: 3, lastSession: '2026-06-22', rating: 4.6 } },
      { id: 'gsa-t3', name: 'Huda Al Ali', title: 'Customer Experience Consultant', expertise: ['Service Excellence', 'Complaint Handling'], years: 11, languages: ['English', 'Arabic'], rak: null },
      { id: 'gsa-t4', name: 'Imran Siddiqui', title: 'Presentation Skills Trainer', expertise: ['Public Speaking', 'Storytelling'], years: 9, languages: ['English', 'Urdu'], rak: null },
      { id: 'gsa-t5', name: 'Claire Mitchell', title: 'Team Effectiveness Facilitator', expertise: ['Team Building', 'Coaching'], years: 15, languages: ['English'], rak: { sessions: 1, lastSession: '2025-11-03', rating: 4.3 } },
    ],
    courses: [
      { id: 'gsa-c1', title: 'Leading High-Performance Teams', category: 'Leadership', trainerId: 'gsa-t1', days: 2, mode: 'Classroom', fee: 3200, rak: { runs: 3, lastRun: '2026-09-14', learners: 54, rating: 4.8 } },
      { id: 'gsa-c2', title: 'Consultative Selling for Property Professionals', category: 'Sales', trainerId: 'gsa-t2', days: 2, mode: 'Classroom', fee: 2800, rak: { runs: 2, lastRun: '2026-06-22', learners: 41, rating: 4.6 } },
      { id: 'gsa-c3', title: 'Advanced Negotiation Skills', category: 'Sales', trainerId: 'gsa-t2', days: 1, mode: 'Live Online', fee: 1500, rak: { runs: 1, lastRun: '2026-03-10', learners: 18, rating: 4.5 } },
      { id: 'gsa-c4', title: 'Service Excellence and Client Retention', category: 'Customer Experience', trainerId: 'gsa-t3', days: 2, mode: 'Classroom', fee: 2600, rak: null },
      { id: 'gsa-c5', title: 'Handling Difficult Customer Conversations', category: 'Customer Experience', trainerId: 'gsa-t3', days: 1, mode: 'In-House', fee: 1400, rak: null },
      { id: 'gsa-c6', title: 'Executive Presentation Skills', category: 'Leadership', trainerId: 'gsa-t4', days: 1, mode: 'Classroom', fee: 1800, rak: null },
      { id: 'gsa-c7', title: 'Coaching Skills for Line Managers', category: 'Leadership', trainerId: 'gsa-t5', days: 2, mode: 'In-House', fee: 3000, rak: { runs: 1, lastRun: '2025-11-03', learners: 16, rating: 4.3 } },
    ],
  },
  {
    id: 'eire',
    name: 'Emirates Institute of Real Estate',
    shortName: 'EIRE',
    city: 'Abu Dhabi',
    founded: 2006,
    accreditation: 'RERA Approved',
    categories: ['Real Estate', 'Compliance', 'Sales'],
    description: 'Specialist real estate institute running broker certification, property law and valuation programmes approved by UAE property regulators.',
    contact: { person: 'Yousef Al Hosani', role: 'Training Director', email: 'training@eire.ae', phone: '+971 2 645 1200', website: 'eire.ae' },
    accent: '#0369a1',
    trainers: [
      { id: 'eire-t1', name: 'Ahmad Al Farsi', title: 'Licensed Broker Trainer', expertise: ['Brokerage', 'Property Law'], years: 20, languages: ['English', 'Arabic'], rak: { sessions: 6, lastSession: '2026-10-05', rating: 4.7 } },
      { id: 'eire-t2', name: 'Muhammad Al Marri', title: 'Valuation Specialist (MRICS)', expertise: ['Valuation', 'Appraisal'], years: 16, languages: ['English', 'Arabic'], rak: { sessions: 2, lastSession: '2026-02-20', rating: 4.8 } },
      { id: 'eire-t3', name: 'Natalia Petrova', title: 'Property Management Trainer', expertise: ['Leasing', 'Owners Associations'], years: 12, languages: ['English', 'Russian'], rak: null },
      { id: 'eire-t4', name: 'Saeed Al Mehairi', title: 'Off-Plan Sales Specialist', expertise: ['Off-Plan Sales', 'Escrow Rules'], years: 10, languages: ['English', 'Arabic'], rak: null },
    ],
    courses: [
      { id: 'eire-c1', title: 'Certified Real Estate Broker Programme', category: 'Real Estate', trainerId: 'eire-t1', days: 3, mode: 'Classroom', fee: 4500, rak: { runs: 4, lastRun: '2026-10-05', learners: 92, rating: 4.7 } },
      { id: 'eire-c2', title: 'UAE Property Law Essentials', category: 'Compliance', trainerId: 'eire-t1', days: 1, mode: 'Live Online', fee: 1200, rak: { runs: 2, lastRun: '2026-05-18', learners: 37, rating: 4.6 } },
      { id: 'eire-c3', title: 'Property Valuation and Appraisal Methods', category: 'Real Estate', trainerId: 'eire-t2', days: 3, mode: 'Classroom', fee: 5200, rak: { runs: 1, lastRun: '2026-02-20', learners: 19, rating: 4.8 } },
      { id: 'eire-c4', title: 'Owners Association Management', category: 'Real Estate', trainerId: 'eire-t3', days: 2, mode: 'Classroom', fee: 2900, rak: null },
      { id: 'eire-c5', title: 'Leasing and Tenancy Contracts', category: 'Real Estate', trainerId: 'eire-t3', days: 1, mode: 'In-House', fee: 1300, rak: null },
      { id: 'eire-c6', title: 'Selling Off-Plan Projects Responsibly', category: 'Sales', trainerId: 'eire-t4', days: 1, mode: 'Classroom', fee: 1600, rak: null },
    ],
  },
  {
    id: 'hct',
    name: 'Horizon Compliance Training',
    shortName: 'HCT',
    city: 'Dubai',
    founded: 2014,
    accreditation: 'CPD Certified',
    categories: ['Compliance', 'Finance'],
    description: 'Regulatory and compliance training covering AML, data protection, governance and internal controls for regulated and semi-regulated companies.',
    contact: { person: 'Priya Menon', role: 'Client Relations Lead', email: 'clients@horizoncompliance.ae', phone: '+971 4 455 9020', website: 'horizoncompliance.ae' },
    accent: '#7c3aed',
    trainers: [
      { id: 'hct-t1', name: 'Fatema Al Balushi', title: 'AML Compliance Specialist', expertise: ['AML', 'KYC'], years: 13, languages: ['English', 'Arabic'], rak: { sessions: 3, lastSession: '2026-08-11', rating: 4.5 } },
      { id: 'hct-t2', name: 'Richard Owens', title: 'Data Protection Officer Trainer', expertise: ['Data Protection', 'Information Security'], years: 17, languages: ['English'], rak: null },
      { id: 'hct-t3', name: 'Mona Saleh', title: 'Corporate Governance Advisor', expertise: ['Governance', 'Board Reporting'], years: 21, languages: ['English', 'Arabic', 'French'], rak: null },
    ],
    courses: [
      { id: 'hct-c1', title: 'Anti-Money Laundering for Real Estate', category: 'Compliance', trainerId: 'hct-t1', days: 1, mode: 'Live Online', fee: 950, rak: { runs: 3, lastRun: '2026-08-11', learners: 112, rating: 4.5 } },
      { id: 'hct-c2', title: 'KYC and Customer Due Diligence', category: 'Compliance', trainerId: 'hct-t1', days: 1, mode: 'Live Online', fee: 900, rak: null },
      { id: 'hct-c3', title: 'UAE Data Protection Law in Practice', category: 'Compliance', trainerId: 'hct-t2', days: 1, mode: 'Classroom', fee: 1400, rak: null },
      { id: 'hct-c4', title: 'Corporate Governance and Board Reporting', category: 'Finance', trainerId: 'hct-t3', days: 2, mode: 'Classroom', fee: 3800, rak: null },
      { id: 'hct-c5', title: 'Internal Controls and Fraud Prevention', category: 'Finance', trainerId: 'hct-t3', days: 2, mode: 'In-House', fee: 3400, rak: null },
    ],
  },
  {
    id: 'agfa',
    name: 'Arabian Gulf Finance Academy',
    shortName: 'AGFA',
    city: 'Sharjah',
    founded: 2011,
    accreditation: 'ACCA Approved Learning Partner',
    categories: ['Finance', 'Digital Skills'],
    description: 'Finance and analytics academy offering financial modelling, budgeting, IFRS and data visualisation programmes for finance and strategy teams.',
    contact: { person: 'Omar Haidar', role: 'Business Development Manager', email: 'corporate@agfa.ae', phone: '+971 6 552 3344', website: 'agfa.ae' },
    accent: '#15803d',
    trainers: [
      { id: 'agfa-t1', name: 'Khalid Al Hammadi', title: 'Financial Modelling Trainer (CFA)', expertise: ['Financial Modelling', 'Feasibility'], years: 15, languages: ['English', 'Arabic'], rak: { sessions: 2, lastSession: '2026-04-28', rating: 4.9 } },
      { id: 'agfa-t2', name: 'Anjali Rao', title: 'IFRS Specialist', expertise: ['IFRS 16', 'Reporting'], years: 12, languages: ['English', 'Hindi'], rak: null },
      { id: 'agfa-t3', name: 'Tom Becker', title: 'Power BI Trainer', expertise: ['Power BI', 'Data Visualisation'], years: 8, languages: ['English', 'German'], rak: { sessions: 1, lastSession: '2026-07-21', rating: 4.4 } },
    ],
    courses: [
      { id: 'agfa-c1', title: 'Financial Modelling for Real Estate Projects', category: 'Finance', trainerId: 'agfa-t1', days: 3, mode: 'Classroom', fee: 4200, rak: { runs: 2, lastRun: '2026-04-28', learners: 33, rating: 4.9 } },
      { id: 'agfa-c2', title: 'Budgeting and Forecasting', category: 'Finance', trainerId: 'agfa-t1', days: 2, mode: 'Live Online', fee: 2400, rak: null },
      { id: 'agfa-c3', title: 'IFRS 16 Leases for Property Companies', category: 'Finance', trainerId: 'agfa-t2', days: 1, mode: 'Classroom', fee: 1700, rak: null },
      { id: 'agfa-c4', title: 'Power BI Dashboards for Managers', category: 'Digital Skills', trainerId: 'agfa-t3', days: 2, mode: 'Live Online', fee: 2100, rak: { runs: 1, lastRun: '2026-07-21', learners: 22, rating: 4.4 } },
      { id: 'agfa-c5', title: 'Advanced Excel for Analysts', category: 'Digital Skills', trainerId: 'agfa-t3', days: 1, mode: 'Classroom', fee: 1100, rak: null },
    ],
  },
  {
    id: 'cshi',
    name: 'Coastal Safety & HSE Institute',
    shortName: 'CSHI',
    city: 'Ras Al Khaimah',
    founded: 2012,
    accreditation: 'NEBOSH & IOSH Accredited',
    categories: ['Health & Safety'],
    description: 'Health, safety and environment training for construction, facilities and site teams, including internationally recognised certifications.',
    contact: { person: 'Ravi Kumar', role: 'Centre Manager', email: 'info@coastalhse.ae', phone: '+971 7 228 6610', website: 'coastalhse.ae' },
    accent: '#AF5F46',
    trainers: [
      { id: 'cshi-t1', name: 'Mariam Al Suwaidi', title: 'Chartered Safety Practitioner', expertise: ['Site Safety', 'Risk Assessment'], years: 16, languages: ['English', 'Arabic'], rak: { sessions: 5, lastSession: '2026-10-19', rating: 4.5 } },
      { id: 'cshi-t2', name: 'Peter Doyle', title: 'Fire Safety Trainer', expertise: ['Fire Safety', 'Emergency Response'], years: 22, languages: ['English'], rak: { sessions: 2, lastSession: '2026-03-02', rating: 4.2 } },
      { id: 'cshi-t3', name: 'Ali Raza', title: 'First Aid Instructor', expertise: ['First Aid', 'CPR'], years: 7, languages: ['English', 'Urdu'], rak: null },
    ],
    courses: [
      { id: 'cshi-c1', title: 'IOSH Managing Safely', category: 'Health & Safety', trainerId: 'cshi-t1', days: 4, mode: 'Classroom', fee: 3600, rak: { runs: 3, lastRun: '2026-10-19', learners: 71, rating: 4.5 } },
      { id: 'cshi-c2', title: 'Fire Warden Training', category: 'Health & Safety', trainerId: 'cshi-t2', days: 1, mode: 'In-House', fee: 750, rak: { runs: 2, lastRun: '2026-03-02', learners: 46, rating: 4.2 } },
      { id: 'cshi-c3', title: 'First Aid at Work', category: 'Health & Safety', trainerId: 'cshi-t3', days: 1, mode: 'In-House', fee: 650, rak: null },
      { id: 'cshi-c4', title: 'NEBOSH International General Certificate', category: 'Health & Safety', trainerId: 'cshi-t1', days: 10, mode: 'Classroom', fee: 6900, rak: null },
    ],
  },
  {
    id: 'dlh',
    name: 'DigitalEdge Learning Hub',
    shortName: 'DLH',
    city: 'Dubai',
    founded: 2017,
    accreditation: 'Microsoft Learning Partner',
    categories: ['Digital Skills', 'Sales'],
    description: 'Technology training for business teams: CRM, Microsoft 365, AI tools at work and digital marketing for property sales.',
    contact: { person: 'Sana Qureshi', role: 'Account Manager', email: 'hello@digitaledge.ae', phone: '+971 4 390 7711', website: 'digitaledge.ae' },
    accent: '#0e7490',
    trainers: [
      { id: 'dlh-t1', name: 'Noor Al Mazrouei', title: 'CRM Solutions Trainer', expertise: ['Salesforce', 'Pipeline Management'], years: 9, languages: ['English', 'Arabic'], rak: { sessions: 2, lastSession: '2026-03-25', rating: 4.4 } },
      { id: 'dlh-t2', name: 'Ethan Clarke', title: 'AI at Work Specialist', expertise: ['Generative AI', 'Productivity'], years: 6, languages: ['English'], rak: null },
      { id: 'dlh-t3', name: 'Layla Al Shamsi', title: 'Digital Marketing Trainer', expertise: ['Social Media', 'Paid Ads'], years: 10, languages: ['English', 'Arabic'], rak: null },
    ],
    courses: [
      { id: 'dlh-c1', title: 'Salesforce for Property Sales Teams', category: 'Digital Skills', trainerId: 'dlh-t1', days: 2, mode: 'Live Online', fee: 2200, rak: { runs: 2, lastRun: '2026-03-25', learners: 48, rating: 4.4 } },
      { id: 'dlh-c2', title: 'Using AI Tools Safely at Work', category: 'Digital Skills', trainerId: 'dlh-t2', days: 1, mode: 'Live Online', fee: 900, rak: null },
      { id: 'dlh-c3', title: 'Microsoft 365 Productivity', category: 'Digital Skills', trainerId: 'dlh-t2', days: 1, mode: 'In-House', fee: 800, rak: null },
      { id: 'dlh-c4', title: 'Digital Marketing for Real Estate', category: 'Sales', trainerId: 'dlh-t3', days: 2, mode: 'Classroom', fee: 2300, rak: null },
    ],
  },
  {
    id: 'falcon',
    name: 'Falcon Service Academy',
    shortName: 'FSA',
    city: 'Abu Dhabi',
    founded: 2015,
    accreditation: 'CPD Certified',
    categories: ['Customer Experience', 'Leadership'],
    description: 'Hospitality-inspired customer service academy that trains front-line and supervisory teams on service standards, etiquette and emotional intelligence.',
    contact: { person: 'Jamal Al Ketbi', role: 'Programme Coordinator', email: 'programmes@falconservice.ae', phone: '+971 2 667 4500', website: 'falconservice.ae' },
    accent: '#be185d',
    trainers: [
      { id: 'fsa-t1', name: 'Grace Thompson', title: 'Service Culture Coach', expertise: ['Service Standards', 'Etiquette'], years: 19, languages: ['English'], rak: null },
      { id: 'fsa-t2', name: 'Rashed Al Dhaheri', title: 'Emotional Intelligence Trainer', expertise: ['Emotional Intelligence', 'Resilience'], years: 12, languages: ['English', 'Arabic'], rak: null },
    ],
    courses: [
      { id: 'fsa-c1', title: 'Front-Line Service Standards', category: 'Customer Experience', trainerId: 'fsa-t1', days: 1, mode: 'In-House', fee: 1000, rak: null },
      { id: 'fsa-c2', title: 'Emotional Intelligence for Customer-Facing Roles', category: 'Customer Experience', trainerId: 'fsa-t2', days: 2, mode: 'Classroom', fee: 2100, rak: null },
      { id: 'fsa-c3', title: 'Supervising Service Teams', category: 'Leadership', trainerId: 'fsa-t1', days: 2, mode: 'Classroom', fee: 2500, rak: null },
    ],
  },
];

export const findProvider = (providerId) =>
  TRAINING_PROVIDERS.find(p => p.id === providerId);

export const findCourse = (providerId, courseId) =>
  findProvider(providerId)?.courses.find(c => c.id === courseId);

export const findTrainer = (providerId, trainerId) =>
  findProvider(providerId)?.trainers.find(t => t.id === trainerId);

export const providerStats = (provider) => {
  const rakCourses  = provider.courses.filter(c => c.rak);
  const rakTrainers = provider.trainers.filter(t => t.rak);
  const learners    = rakCourses.reduce((sum, c) => sum + c.rak.learners, 0);
  const rated       = rakCourses.filter(c => c.rak.rating);
  const avgRating   = rated.length
    ? rated.reduce((sum, c) => sum + c.rak.rating, 0) / rated.length
    : null;
  const lastRun = rakCourses
    .map(c => c.rak.lastRun)
    .sort()
    .pop() || null;
  return {
    rakCourses: rakCourses.length,
    rakTrainers: rakTrainers.length,
    learners,
    avgRating,
    lastRun,
    workedWithRak: rakCourses.length > 0,
  };
};
