import { sanitizeSafeHref } from './urlSecurity';

export const CLUB_IDENTITY = {
  name: 'MRU-QUANTANOVA CLUB',
  shortName: 'MRU–QuantaNova',
  institution: 'Malla Reddy University, Hyderabad, Telangana, India',
  category: 'Future & Emerging Technologies Club',
  tagline: 'INNOVATE. RESEARCH. COLLABORATE. LEAD.',
  brandStatement: 'BUILDING THE FUTURE, TOGETHER.',
  copyright: '© MRU-QuantaNova Club. All rights reserved.',
};

export const OFFICIAL_CONTACT = {
  email: 'mruquantanovaclub@gmail.com',
  instagramHandle: '@mru_quanta_nova',
  instagramUrl: 'https://www.instagram.com/mru_quanta_nova/',
  linkedinLabel: 'MRU-QuantaNova Admin',
  linkedinUrl: 'https://www.linkedin.com/in/mru-quantanova-admin-408582423',
};

const isLegacyPlaceholder = (value, legacyDefaults = []) => {
  if (!value || typeof value !== 'string') return true;
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.includes('placeholder')) return true;
  return legacyDefaults.includes(normalized);
};

export function resolveOfficialContact(siteSettings = {}) {
  const email = !isLegacyPlaceholder(siteSettings.officialContactEmail, ['quantanova@mru.edu.in'])
    ? siteSettings.officialContactEmail.trim()
    : OFFICIAL_CONTACT.email;

  const phone = !isLegacyPlaceholder(siteSettings.officialContactPhone, ['+91-000-000-0000'])
    ? siteSettings.officialContactPhone.trim()
    : '';

  const instagramUrl =
    !isLegacyPlaceholder(siteSettings.socialInstagramUrl) &&
    sanitizeSafeHref(siteSettings.socialInstagramUrl)
      ? sanitizeSafeHref(siteSettings.socialInstagramUrl)
      : OFFICIAL_CONTACT.instagramUrl;

  const linkedinLabel =
    siteSettings.socialLinkedinLabel && siteSettings.socialLinkedinLabel.trim()
      ? siteSettings.socialLinkedinLabel.trim()
      : OFFICIAL_CONTACT.linkedinLabel;

  const linkedinUrl =
    !isLegacyPlaceholder(siteSettings.socialLinkedinUrl) &&
    sanitizeSafeHref(siteSettings.socialLinkedinUrl)
      ? sanitizeSafeHref(siteSettings.socialLinkedinUrl)
      : OFFICIAL_CONTACT.linkedinUrl;

  const githubUrl =
    !isLegacyPlaceholder(siteSettings.socialGithubUrl) &&
    sanitizeSafeHref(siteSettings.socialGithubUrl)
      ? sanitizeSafeHref(siteSettings.socialGithubUrl)
      : '';

  const banner = siteSettings.homepageAnnouncementBanner
    ? siteSettings.homepageAnnouncementBanner.replace(/\s+\?\s+/g, ' · ').trim()
    : '';

  return {
    email,
    phone,
    instagramHandle: OFFICIAL_CONTACT.instagramHandle,
    instagramUrl,
    linkedinLabel,
    linkedinUrl,
    githubUrl,
    banner,
  };
}

export const PUBLIC_SECTIONS = [
  { label: 'Home', to: '/', primary: true },
  { label: 'About Us', to: '/about', primary: true },
  { label: 'Domains', to: '/domains', primary: true },
  { label: 'Events', to: '/events', primary: true },
  { label: 'Projects & Research', to: '/projects', primary: true },
  { label: 'Membership', to: '/membership', primary: true },
  { label: 'Our Team', to: '/team', primary: false },
  { label: 'Collaborations', to: '/collaborations', primary: false },
  { label: 'Resources', to: '/resources', primary: false },
  { label: 'Gallery', to: '/gallery', primary: false },
  { label: 'Achievements', to: '/achievements', primary: false },
  { label: 'Contact Us', to: '/contact', primary: false },
];

export const STUDENT_NAV_ITEMS = [
  { label: 'Dashboard', to: '/portal', icon: 'LayoutDashboard' },
  { label: 'Membership', to: '/portal/membership', icon: 'IdCard' },
  { label: 'Events', to: '/portal/events', icon: 'Calendar' },
  { label: 'My Teams', to: '/portal/teams', icon: 'Users' },
  { label: 'My Profile', to: '/portal/profile', icon: 'User' },
];

export const ADMIN_ROLE_PERMISSIONS = {
  SUPER_ADMIN: [
    'USERS_MANAGE', 'SETTINGS_MANAGE', 'AUDIT_LOGS_READ', 'APPLICATIONS_REVIEW',
    'MEMBERS_READ', 'MEMBERS_MANAGE', 'EVENTS_MANAGE', 'ATTENDANCE_EXPORT',
    'TEAMS_MANAGE', 'TECHNICAL_CONTENT_MANAGE', 'COMMITTEE_MANAGE',
    'ANNOUNCEMENTS_MANAGE', 'GALLERY_MANAGE', 'CONTACT_MANAGE',
  ],
  PRESIDENT: [
    'AUDIT_LOGS_READ', 'APPLICATIONS_REVIEW', 'MEMBERS_READ', 'MEMBERS_MANAGE',
    'EVENTS_MANAGE', 'ATTENDANCE_EXPORT', 'TEAMS_MANAGE', 'TECHNICAL_CONTENT_MANAGE',
    'COMMITTEE_MANAGE', 'ANNOUNCEMENTS_MANAGE', 'GALLERY_MANAGE', 'CONTACT_MANAGE',
  ],
  VICE_PRESIDENT: [
    'AUDIT_LOGS_READ', 'APPLICATIONS_REVIEW', 'MEMBERS_READ', 'MEMBERS_MANAGE',
    'EVENTS_MANAGE', 'ATTENDANCE_EXPORT', 'TEAMS_MANAGE', 'TECHNICAL_CONTENT_MANAGE',
    'COMMITTEE_MANAGE', 'ANNOUNCEMENTS_MANAGE', 'GALLERY_MANAGE', 'CONTACT_MANAGE',
  ],
  TECHNICAL_ADMIN: ['MEMBERS_READ', 'TECHNICAL_CONTENT_MANAGE', 'ANNOUNCEMENTS_MANAGE', 'CONTACT_MANAGE'],
  EVENT_ADMIN: ['MEMBERS_READ', 'EVENTS_MANAGE', 'ATTENDANCE_EXPORT', 'TEAMS_MANAGE', 'ANNOUNCEMENTS_MANAGE', 'GALLERY_MANAGE', 'CONTACT_MANAGE'],
  MEDIA_ADMIN: ['MEMBERS_READ', 'ANNOUNCEMENTS_MANAGE', 'GALLERY_MANAGE', 'CONTACT_MANAGE'],
};

export function hasAdminPermission(role, permission) {
  if (!role || !permission) return false;
  return (ADMIN_ROLE_PERMISSIONS[role] || []).includes(permission);
}

/**
 * Normalizes and validates a committee LinkedIn profile URL to HTTPS.
 * Returns empty string for empty, scheme-exploiting, or untrusted domains.
 */
export function normalizeTrustedLinkedInUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return '';
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed.replace(/^http:\/\//i, 'https://')
    : `https://${trimmed.replace(/^\/+/, '')}`;
  try {
    const parsed = new URL(withScheme);
    const host = parsed.hostname.toLowerCase();
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Filters out obvious random keyboard-mash test captions (e.g., long vowel-starved consonant tokens)
 * without suppressing legitimate short labels, technical acronyms, or normal descriptions.
 */
export function isReadableCaption(caption) {
  if (!caption || typeof caption !== 'string') return false;
  const trimmed = caption.trim();
  if (!trimmed) return false;
  const tokens = trimmed
    .split(/[^A-Za-z0-9]+/)
    .filter((token) => /^[A-Za-z]{6,}$/.test(token));
  if (tokens.length >= 1) {
    const gibberishTokens = tokens.filter((token) => {
      const vowels = (token.match(/[aeiouy]/gi) || []).length;
      const consonantRun = /[bcdfghjklmnpqrstvwxz]{6,}/i.test(token);
      return consonantRun && (vowels === 0 || (token.length >= 10 && vowels / token.length < 0.15));
    });
    if (gibberishTokens.length >= Math.ceil(tokens.length * 0.6)) {
      return false;
    }
  }
  return true;
}

export const ADMIN_NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [{ label: 'Control Center', to: '/admin', icon: 'Shield' }],
  },
  {
    heading: 'Operations',
    items: [
      { label: 'Applications', to: '/admin/applications', icon: 'ClipboardCheck', permissions: ['APPLICATIONS_REVIEW'] },
      { label: 'Members', to: '/admin/members', icon: 'Users', permissions: ['MEMBERS_READ'] },
      { label: 'Events & Attendance', to: '/admin/events', icon: 'Calendar', permissions: ['EVENTS_MANAGE', 'ATTENDANCE_EXPORT'] },
      { label: 'Teams', to: '/admin/teams', icon: 'Network', permissions: ['TEAMS_MANAGE', 'EVENTS_MANAGE'] },
      { label: 'Contact Inbox', to: '/admin/messages', icon: 'Inbox', permissions: ['CONTACT_MANAGE'] },
    ],
  },
  {
    heading: 'Content & Research',
    items: [
      { label: 'Domains & Projects', to: '/admin/projects', icon: 'Cpu', permissions: ['TECHNICAL_CONTENT_MANAGE'] },
      { label: 'Resources', to: '/admin/resources', icon: 'BookOpen', permissions: ['TECHNICAL_CONTENT_MANAGE'] },
      { label: 'Achievements', to: '/admin/achievements', icon: 'Award', permissions: ['ANNOUNCEMENTS_MANAGE'] },
      { label: 'Announcements', to: '/admin/announcements', icon: 'Megaphone', permissions: ['ANNOUNCEMENTS_MANAGE'] },
      { label: 'Gallery', to: '/admin/gallery', icon: 'Image', permissions: ['GALLERY_MANAGE'] },
      { label: 'Committee', to: '/admin/committee', icon: 'UserCheck', permissions: ['COMMITTEE_MANAGE'] },
    ],
  },
  {
    heading: 'Governance',
    items: [
      { label: 'Users & Roles', to: '/admin/users', icon: 'KeyRound', permissions: ['USERS_MANAGE'] },
      { label: 'Settings', to: '/admin/settings', icon: 'SlidersHorizontal', permissions: ['SETTINGS_MANAGE'] },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: 'FileText', permissions: ['AUDIT_LOGS_READ'] },
    ],
  },
  {
    heading: 'Account',
    items: [
      { label: 'My Profile', to: '/admin/profile', icon: 'User' },
    ],
  },
];

export const TECHNOLOGY_DOMAINS = [
  'Quantum Computing',
  'Quantum Technologies',
  'Artificial Intelligence',
  'Machine Learning',
  'Robotics and Automation',
  'Cybersecurity',
  'Cloud Computing',
  'Internet of Things',
  'Blockchain Technology',
  'Emerging Technologies',
  'Research and Innovation',
];

export const GALLERY_CATEGORIES = [
  'Events',
  'Workshops',
  'Seminars',
  'Hackathons',
  'Competitions',
  'Club Activities',
  'Achievements',
  'Other',
];

export const COMMITTEE_DESIGNATIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Joint Secretary',
  'Treasurer',
  'Technical Lead',
  'Domain Lead',
  'Event Coordinator',
  'Research Lead',
  'Media & Design Lead',
  'Marketing & Outreach Lead',
  'Member',
];

export const COMMITTEE_DOMAIN_FOCUS_OPTIONS = [
  'Quantum Computing',
  'Artificial Intelligence',
  'Machine Learning',
  'Robotics & Automation',
  'Cybersecurity',
  'Cloud Computing',
  'Internet of Things (IoT)',
  'Blockchain',
  'Emerging Technologies',
  'Research & Innovation',
  'General',
];
