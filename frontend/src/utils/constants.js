export const CLUB_IDENTITY = {
  name: 'MRU–QuantaNova',
  institution: 'Malla Reddy University, Hyderabad, Telangana, India',
  category: 'Future and Emerging Technologies Club',
  tagline: 'INNOVATE. RESEARCH. COLLABORATE. LEAD.',
  brandStatement: 'Building the Future, Together.',
};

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
  { label: 'Profile', to: '/portal/profile', icon: 'UserCog' },
];

export const ADMIN_NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [{ label: 'Control Center', to: '/admin', icon: 'Shield' }],
  },
  {
    heading: 'Operations',
    items: [
      { label: 'Applications', to: '/admin/applications', icon: 'ClipboardCheck' },
      { label: 'Members', to: '/admin/members', icon: 'Users' },
      { label: 'Events & Attendance', to: '/admin/events', icon: 'Calendar' },
      { label: 'Teams', to: '/admin/teams', icon: 'Network' },
      { label: 'Contact Inbox', to: '/admin/messages', icon: 'Inbox' },
    ],
  },
  {
    heading: 'Content & Research',
    items: [
      { label: 'Domains & Projects', to: '/admin/projects', icon: 'Cpu' },
      { label: 'Resources', to: '/admin/resources', icon: 'BookOpen' },
      { label: 'Achievements', to: '/admin/achievements', icon: 'Award' },
      { label: 'Announcements', to: '/admin/announcements', icon: 'Megaphone' },
      { label: 'Gallery', to: '/admin/gallery', icon: 'Image' },
      { label: 'Committee', to: '/admin/committee', icon: 'UserCheck' },
    ],
  },
  {
    heading: 'Governance',
    items: [
      { label: 'Users & Roles', to: '/admin/users', icon: 'KeyRound' },
      { label: 'Settings', to: '/admin/settings', icon: 'SlidersHorizontal' },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: 'FileText' },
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
