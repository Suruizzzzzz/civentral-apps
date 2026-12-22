export interface ServiceCatalogItem {
  id: string;
  title: string;
  category: 'EDUCATION' | 'BARANGAY' | 'BUSINESS' | 'TREASURY' | 'HEALTH' | 'SOCIAL' | 'DISASTER' | 'HOUSING' | 'TRANSPORT' | 'FACILITIES';
  description: string;
  iconName: string;
  iconBg: string;
  iconColor: string;
  badgeLabel: string;
  badgeVariant: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
  route: string;
  url?: string;
  isExternal?: boolean;
  status?: 'active' | 'coming_soon' | 'external';
}

export const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'All Services',
  BARANGAY: 'Citizen & Community',
  BUSINESS: 'Business & Licensing',
  SOCIAL: 'Social Services',
  HEALTH: 'Health & Sanitation',
  EDUCATION: 'Education',
  DISASTER: 'Emergency & Advisories',
  HOUSING: 'Urban & Housing',
  TREASURY: 'Treasury & Revenue',
  TRANSPORT: 'Transport & Mobility',
  FACILITIES: 'Infrastructure & Utilities',
};

export const CATEGORIES = [
  'ALL',
  'EDUCATION',
  'BARANGAY',
  'BUSINESS',
  'SOCIAL',
  'HEALTH',
  'DISASTER',
  'HOUSING',
  'TREASURY',
  'TRANSPORT',
  'FACILITIES',
] as const;

export const SERVICES_CATALOG: ServiceCatalogItem[] = [
  // Education
  {
    id: 'SVC-EDU',
    title: 'Scholarship Portal',
    category: 'EDUCATION',
    description: 'Apply for city scholarships, upload requirements, and track stipend status.',
    iconName: 'book.closed.fill',
    iconBg: '#EFF6FF',
    iconColor: '#1E3A8A',
    badgeLabel: 'Active',
    badgeVariant: 'success',
    route: '/education',
    status: 'active',
  },

  // ID Issuance
  {
    id: 'SVC-BRG',
    title: 'ID Issuance',
    category: 'BARANGAY',
    description: 'Apply for and verify your official citizen identification.',
    iconName: 'person.text.rectangle.fill',
    iconBg: '#EFF6FF',
    iconColor: '#1E3A8A',
    badgeLabel: 'Active',
    badgeVariant: 'success',
    route: '/(auth)/verify-citizen',
    status: 'active',
  },

  // Certificate & Documents Request
  {
    id: 'SVC-BRG-CERT',
    title: 'Certificate & Documents Request',
    category: 'BARANGAY',
    description: 'Request barangay clearance, residency, indigency, and civil documents.',
    iconName: 'doc.text.fill',
    iconBg: '#E0E7FF',
    iconColor: '#4338CA',
    badgeLabel: 'DOCUMENTS',
    badgeVariant: 'info',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // AICS (Assistance to Individuals in Crisis)
  {
    id: 'SVC-SWD-AICS',
    title: 'AICS (Assistance to Individuals in Crisis)',
    category: 'SOCIAL',
    description: 'Request emergency medical, burial, transportation, or crisis financial aid.',
    iconName: 'heart.text.square.fill',
    iconBg: '#FEE2E2',
    iconColor: '#DC2626',
    badgeLabel: 'CRISIS AID',
    badgeVariant: 'danger',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // PWD and Senior Citizen Services
  {
    id: 'SVC-SWD-PWDSENIOR',
    title: 'PWD and Senior Citizen Services',
    category: 'SOCIAL',
    description: 'Manage PWD and Senior Citizen IDs, benefits, and welfare assistance.',
    iconName: 'person.2.fill',
    iconBg: '#FEF3C7',
    iconColor: '#B45309',
    badgeLabel: 'WELFARE',
    badgeVariant: 'warning',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // Solo Parent and Child Welfare Support
  {
    id: 'SVC-SWD-SOLOPARENT',
    title: 'Solo Parent and Child Welfare Support',
    category: 'SOCIAL',
    description: 'Access solo parent registration, subsidies, and child protection programs.',
    iconName: 'shield.fill',
    iconBg: '#FCE7F3',
    iconColor: '#BE185D',
    badgeLabel: 'FAMILY AID',
    badgeVariant: 'info',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // Livelihood and Training Program
  {
    id: 'SVC-SWD-LIVELIHOOD',
    title: 'Livelihood and Training Program',
    category: 'SOCIAL',
    description: 'Enroll in skills training, employment grants, and community livelihood support.',
    iconName: 'sparkles',
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    badgeLabel: 'LIVELIHOOD',
    badgeVariant: 'success',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // Transport and Mobility Portal
  {
    id: 'SVC-TRN',
    title: 'Transport and Mobility Portal',
    category: 'TRANSPORT',
    description: 'Access tricycle franchises, traffic advisories, and public mobility services.',
    iconName: 'car.fill',
    iconBg: '#ECFDF5',
    iconColor: '#047857',
    badgeLabel: 'TRANSPORT',
    badgeVariant: 'success',
    route: '/transport',
    status: 'coming_soon',
  },

  // Permits & Licensing Portal
  {
    id: 'SVC-BPLO',
    title: 'Permits & Licensing Portal',
    category: 'BUSINESS',
    description: 'Apply for and renew business permits, occupational licenses, and clearances.',
    iconName: 'briefcase.fill',
    iconBg: '#E0E7FF',
    iconColor: '#4338CA',
    badgeLabel: 'LICENSING',
    badgeVariant: 'info',
    route: '/business',
    status: 'coming_soon',
  },

  // Health Appointment
  {
    id: 'SVC-HLT-APPT',
    title: 'Health Appointment',
    category: 'HEALTH',
    description: 'Schedule barangay health center visits, medical consultations, and checkups.',
    iconName: 'cross.case.fill',
    iconBg: '#FEE2E2',
    iconColor: '#B91C1C',
    badgeLabel: 'APPOINTMENT',
    badgeVariant: 'danger',
    route: '/health',
    status: 'coming_soon',
  },

  // Sanitation Permit
  {
    id: 'SVC-HLT-SANITATION',
    title: 'Sanitation Permit',
    category: 'HEALTH',
    description: 'Apply for and renew sanitary clearances, food handler, and health permits.',
    iconName: 'checkmark.seal.fill',
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
    badgeLabel: 'PERMIT',
    badgeVariant: 'success',
    route: '/health',
    status: 'coming_soon',
  },

  // Waste Water Services
  {
    id: 'SVC-HLT-WASTEWATER',
    title: 'Waste Water Services',
    category: 'HEALTH',
    description: 'Request wastewater inspection, septic/drainage compliance, and environmental sanitation.',
    iconName: 'wrench.and.screwdriver.fill',
    iconBg: '#E0F2FE',
    iconColor: '#0369A1',
    badgeLabel: 'SANITATION',
    badgeVariant: 'info',
    route: '/health',
    status: 'coming_soon',
  },

  // Report Health
  {
    id: 'SVC-HLT-REPORT',
    title: 'Report Health',
    category: 'HEALTH',
    description: 'Report public health concerns, sanitation violations, and community health hazards.',
    iconName: 'exclamationmark.triangle.fill',
    iconBg: '#FFEDD5',
    iconColor: '#C2410C',
    badgeLabel: 'REPORT',
    badgeVariant: 'warning',
    route: '/health',
    status: 'coming_soon',
  },

  // Citizen & Community
  {
    id: 'SVC-BRG-CONCERN',
    title: 'Report a Concern',
    category: 'BARANGAY',
    description: 'Submit neighborhood issues, complaints, and community incident reports.',
    iconName: 'megaphone.fill',
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    badgeLabel: 'COMMUNITY',
    badgeVariant: 'warning',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },
  {
    id: 'SVC-BRG-SURVEY',
    title: 'Public Surveys & Consultation',
    category: 'BARANGAY',
    description: 'Participate in local polls, town halls, and community consultations.',
    iconName: 'chart.bar.fill',
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
    badgeLabel: 'SURVEYS',
    badgeVariant: 'info',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },
  {
    id: 'SVC-BRG-FEEDBACK',
    title: 'Community Feedback & Rating',
    category: 'BARANGAY',
    description: 'Rate local public services and share suggestions for improvement.',
    iconName: 'star.fill',
    iconBg: '#FEF9C3',
    iconColor: '#CA8A04',
    badgeLabel: 'FEEDBACK',
    badgeVariant: 'neutral',
    route: '/(tabs)/services',
    status: 'coming_soon',
  },

  // Emergency & Advisories
  {
    id: 'SVC-DRR',
    title: 'Emergency Alerts and Announcements',
    category: 'DISASTER',
    description: 'View real-time disaster advisories, evacuation updates, and emergency hotlines.',
    iconName: 'exclamationmark.triangle.fill',
    iconBg: '#FFEDD5',
    iconColor: '#C2410C',
    badgeLabel: 'EMERGENCY',
    badgeVariant: 'danger',
    route: '/emergency',
    status: 'coming_soon',
  },

  // Urban & Housing
  {
    id: 'SVC-HOU',
    title: 'Urban Planning and Housing',
    category: 'HOUSING',
    description: 'Check socialized housing programs, zoning clearances, and land use services.',
    iconName: 'building.2.fill',
    iconBg: '#E0F2FE',
    iconColor: '#0369A1',
    badgeLabel: 'HOUSING',
    badgeVariant: 'info',
    route: '/housing',
    status: 'coming_soon',
  },

  // Treasury & Revenue
  {
    id: 'SVC-RPT',
    title: 'Revenue Collection and Treasury Services',
    category: 'TREASURY',
    description: 'Assess and settle real property taxes, local fees, and official receipts.',
    iconName: 'banknote.fill',
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
    badgeLabel: 'TREASURY',
    badgeVariant: 'success',
    route: '/(tabs)/tracker',
    status: 'coming_soon',
  },

  // Infrastructure & Utilities
  {
    id: 'SVC-FAC',
    title: 'Assets Inventory and Water Supply & Drainage Request',
    category: 'FACILITIES',
    description: 'Request drainage declogging, water supply maintenance, and public asset repairs.',
    iconName: 'wrench.and.screwdriver.fill',
    iconBg: '#F5F3FF',
    iconColor: '#6D28D9',
    badgeLabel: 'UTILITIES',
    badgeVariant: 'neutral',
    route: '/facilities',
    status: 'coming_soon',
  },
];

export interface ServiceBannerConfig {
  darkImage: any;
  lightImage: any;
  iconName: string;
  iconColorDark: string;
  iconColorLight: string;
  title: string;
  subtitle: string;
}

export const SERVICE_BANNER_CONFIG: Record<string, ServiceBannerConfig> = {
  'SVC-EDU': {
    darkImage: require('@/assets/images/education-dark.png'),
    lightImage: require('@/assets/images/education-light.png'),
    iconName: 'book.closed.fill',
    iconColorDark: '#C084FC',
    iconColorLight: '#7E22CE',
    title: "Education & Scholarship",
    subtitle: "Manage applications, renewals, grants and scholar services.",
  },
  'SVC-BRG': {
    darkImage: require('../../../assets/images/id-issuance-dark.png'),
    lightImage: require('../../../assets/images/id-issuance-light.png'),
    iconName: 'person.text.rectangle.fill',
    iconColorDark: '#38BDF8',
    iconColorLight: '#0284C7',
    title: "ID Issuance",
    subtitle: "Apply for and verify your official citizen identification.",
  },
};
