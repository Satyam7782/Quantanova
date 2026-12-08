export const SOCIAL_PLACEHOLDERS = [
  { label: 'LinkedIn', handle: '@mru-quantanova [Placeholder]', to: '/contact?channel=linkedin' },
  { label: 'GitHub', handle: 'github.com/mru-quantanova [Placeholder]', to: '/contact?channel=github' },
  { label: 'X / Twitter', handle: '@mru_quantanova [Placeholder]', to: '/contact?channel=x' },
  { label: 'YouTube', handle: 'MRU–QuantaNova Channel [Placeholder]', to: '/contact?channel=youtube' },
];

export const ABOUT_CONTENT = {
  introduction:
    'MRU–QuantaNova is the official Future and Emerging Technologies Club at Malla Reddy University, Hyderabad. Built as a student-led research and engineering collective, the club bridges classroom theory with hands-on experimentation across quantum computing, artificial intelligence, robotics, cybersecurity, and frontier computing.',
  history: [
    {
      period: 'Foundational Charter [Sample Milestone]',
      title: 'Interdisciplinary Club Proposal',
      detail:
        'Conceptualized by engineering students and faculty mentors at Malla Reddy University to unify emerging technology tracks under one research-oriented banner.',
    },
    {
      period: 'Platform Architecture [2026]',
      title: 'Digital Research & Governance System',
      detail:
        'Established a structured digital platform connecting public discovery, student membership workflows, event capacity management, and transparent club administration.',
    },
    {
      period: 'Upcoming Cycles',
      title: 'Symposiums, Labs & Publications',
      detail:
        'Expanding cross-department cohorts, open-source engineering repositories, and student-led research symposia.',
    },
  ],
  vision:
    'To cultivate a rigorous, inclusive, and globally relevant undergraduate research and deep-technology community at Malla Reddy University.',
  mission:
    'To empower students across all academic years with beginner-friendly technical foundations, collaborative project teams, faculty and industry mentorship, and real-world research execution.',
  objectives: [
    'Demystify quantum computing, AI/ML, robotics, and emerging domains for beginners through structured learning paths.',
    'Promote interdisciplinary team projects that move beyond tutorials toward working prototypes and publications.',
    'Host transparent, high-caliber workshops, hackathons, technical competitions, and expert colloquia.',
    'Maintain institutional standards of integrity, open knowledge sharing, and ethical technology engineering.',
  ],
  coreValues: [
    { title: 'Scientific Rigor', description: 'Evidence-driven inquiry, reproducible code, and disciplined engineering.' },
    { title: 'Collaborative Inclusion', description: 'Welcoming first-year beginners alongside senior student researchers.' },
    { title: 'Ethical Leadership', description: 'Responsible development of AI, security, and quantum-era technologies.' },
    { title: 'Zero-Barrier Access', description: 'Prioritizing open-source tools, public documentation, and accessible learning.' },
  ],
  activities: [
    'Weekly domain study circles and guided beginner labs',
    'Hands-on workshops, 24-hour hackathons, and technical competitions',
    'Guest lectures and industry expert sessions',
    'Student research presentations and paper-reading clinics',
  ],
  opportunities: [
    'Lead or contribute to multi-semester technical projects',
    'Participate in 6–7 member hackathon and competition squads',
    'Present research prototypes at institutional showcases',
    'Develop technical leadership within domain and operations teams',
  ],
};

export const DOMAIN_DETAILS = [
  {
    slug: 'quantum-computing',
    name: 'Quantum Computing',
    tagline: 'Qubits, quantum gates, superposition, and variational algorithms',
    introduction:
      'Introduces students to quantum information processing—moving step by step from linear algebra intuition and Bloch sphere states to writing quantum circuits on simulators.',
    applications: ['Optimization & logistics modeling', 'Quantum chemistry simulation', 'Quantum machine learning research'],
    learningOpportunities: ['Linear algebra & Dirac notation primer', 'Beginner Qiskit circuit labs', 'Quantum algorithm study circles'],
    activities: ['Quantum circuit coding jams', 'Simulator benchmark challenges', 'Paper-reading sessions'],
    learningResources: ['Qiskit Textbook (Open Source)', 'IBM Quantum Learning Modules', 'MIT OCW Linear Algebra'],
  },
  {
    slug: 'quantum-technologies',
    name: 'Quantum Technologies',
    tagline: 'Quantum sensing, communication, hardware modalities, and post-quantum readiness',
    introduction:
      'Explores the physical and engineering side of quantum systems—covering superconducting, trapped-ion, and photonic architectures alongside quantum key distribution.',
    applications: ['Quantum Key Distribution (QKD)', 'Precision metrology & sensing', 'Post-quantum cryptography migration'],
    learningOpportunities: ['Quantum hardware comparative seminars', 'Post-quantum security briefings', 'Optics & photonics primers'],
    activities: ['Hardware architecture case studies', 'Expert colloquia', 'Standards analysis workshops'],
    learningResources: ['NIST Post-Quantum Cryptography Docs', 'Quantum Open Source Foundation Guides'],
  },
  {
    slug: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    tagline: 'Search, knowledge representation, reasoning, and autonomous agents',
    introduction:
      'Covers the foundations of intelligent systems—heuristic search, planning, reasoning under uncertainty, and responsible agentic system design.',
    applications: ['Automated scheduling & planning', 'Natural language interfaces', 'Decision-support systems'],
    learningOpportunities: ['Foundations of AI problem solving', 'Prompt & agent evaluation clinics', 'AI ethics & safety discussions'],
    activities: ['AI prototyping sprints', 'Agent architecture reviews', 'Interdisciplinary ideation labs'],
    learningResources: ['CS50 AI (OpenCourseWare)', 'Stanford AI Reading Lists'],
  },
  {
    slug: 'machine-learning',
    name: 'Machine Learning',
    tagline: 'Statistical modeling, neural networks, and reproducible ML pipelines',
    introduction:
      'Guides beginners from Python data preparation and classical regression/classification into deep learning, model evaluation, and error analysis.',
    applications: ['Computer vision diagnostics', 'Predictive campus analytics', 'Signal & time-series classification'],
    learningOpportunities: ['Python & scikit-learn bootcamps', 'PyTorch deep learning labs', 'Dataset curation & evaluation clinics'],
    activities: ['Model benchmarking challenges', 'Kaggle-style internal sprints', 'Research reproduction projects'],
    learningResources: ['fast.ai Practical Deep Learning', 'scikit-learn User Guide', 'Google ML Crash Course'],
  },
  {
    slug: 'robotics-and-automation',
    name: 'Robotics and Automation',
    tagline: 'Kinematics, control theory, ROS, and autonomous navigation',
    introduction:
      'Connects mechanical design, embedded sensors, and software control loops so students can simulate and build autonomous robotic platforms.',
    applications: ['Autonomous campus rovers', 'Industrial pick-and-place automation', 'Drone navigation & SLAM'],
    learningOpportunities: ['Microcontroller & motor control basics', 'ROS 2 simulation tutorials', 'PID & path-planning labs'],
    activities: ['Line-follower & rover build sprints', 'Gazebo simulation trials', 'Hardware showcase demos'],
    learningResources: ['ROS 2 Official Documentation', 'Modern Robotics (Northwestern Open Text)'],
  },
  {
    slug: 'cybersecurity',
    name: 'Cybersecurity',
    tagline: 'Defensive engineering, application security, cryptography, and CTF clinics',
    introduction:
      'Equips students with practical defensive security skills—from web vulnerability analysis (OWASP Top 10) and Linux hardening to applied cryptography.',
    applications: ['Secure REST API engineering', 'Network traffic inspection', 'Vulnerability assessment & incident triage'],
    learningOpportunities: ['Beginner CTF workshops', 'OWASP secure coding clinics', 'Applied cryptography sessions'],
    activities: ['Internal Capture The Flag events', 'Code security audit drills', 'Security architecture reviews'],
    learningResources: ['OWASP Top 10 Documentation', 'PortSwigger Web Security Academy (Free)'],
  },
  {
    slug: 'cloud-computing',
    name: 'Cloud Computing',
    tagline: 'Containers, distributed systems, CI/CD, and resilient infrastructure',
    introduction:
      'Teaches modern cloud-native engineering—Linux networking, Docker containerization, automated testing pipelines, and free-tier deployment patterns.',
    applications: ['Scalable web platform hosting', 'Automated CI/CD workflows', 'Containerized microservices'],
    learningOpportunities: ['Linux & networking fundamentals', 'Docker & compose labs', 'Zero-budget cloud deployment clinics'],
    activities: ['Infrastructure-as-code workshops', 'System reliability drills', 'Deployment hack nights'],
    learningResources: ['The Twelve-Factor App', 'Docker Official Get Started', 'CNCF Cloud Native Glossary'],
  },
  {
    slug: 'internet-of-things',
    name: 'Internet of Things',
    tagline: 'Embedded sensors, edge telemetry, and low-power wireless protocols',
    introduction:
      'Bridges physical sensors and cloud dashboards using ESP32/Arduino microcontrollers, MQTT telemetry, and edge data filtering.',
    applications: ['Smart-campus energy monitoring', 'Environmental telemetry nodes', 'Predictive equipment alerts'],
    learningOpportunities: ['Breadboarding & sensor interfacing', 'MQTT & REST edge integration', 'Low-power firmware basics'],
    activities: ['Smart-campus prototyping', 'Sensor calibration labs', 'Hardware-to-cloud hackathons'],
    learningResources: ['ESP-IDF & Arduino Core Docs', 'MQTT Essentials Guide'],
  },
  {
    slug: 'blockchain-technology',
    name: 'Blockchain Technology',
    tagline: 'Cryptographic ledgers, consensus protocols, and verifiable credentials',
    introduction:
      'Focuses on the computer science behind distributed ledgers—hash chains, Merkle trees, consensus safety, and auditable smart-contract patterns without hype.',
    applications: ['Tamper-evident academic credentials', 'Supply-chain provenance', 'Decentralized audit trails'],
    learningOpportunities: ['Cryptographic hashing & signatures', 'Consensus mechanism walkthroughs', 'Smart contract security primers'],
    activities: ['Protocol whitepaper reviews', 'Local testnet labs', 'Credential verification prototypes'],
    learningResources: ['Bitcoin & Ethereum Technical Docs', 'MIT OCW Blockchain and Money'],
  },
  {
    slug: 'emerging-technologies',
    name: 'Emerging Technologies',
    tagline: 'Spatial computing, edge AI, neuromorphic hardware, and tech radar',
    introduction:
      'Tracks rapidly evolving interdisciplinary fields that sit at the intersection of hardware, human-computer interaction, and next-generation compute.',
    applications: ['AR/VR educational labs', 'TinyML on microcontrollers', 'Brain-computer interface exploration'],
    learningOpportunities: ['Monthly technology radar briefings', 'Cross-domain ideation sessions', 'Prototype feasibility studies'],
    activities: ['Student lightning talks', 'Demo days', 'Inter-club technical roundtables'],
    learningResources: ['MIT Technology Review Briefings', 'TinyML Foundation Open Resources'],
  },
  {
    slug: 'research-and-innovation',
    name: 'Research and Innovation',
    tagline: 'Literature synthesis, experimental design, and academic publishing',
    introduction:
      'Trains students in structured scientific inquiry—forming testable hypotheses, conducting literature reviews, running controlled experiments, and writing technical papers.',
    applications: ['Undergraduate conference papers', 'Patent & prototype disclosures', 'Open-source benchmark datasets'],
    learningOpportunities: ['LaTeX & academic writing clinics', 'Experimental methodology workshops', 'Faculty-mentored research cohorts'],
    activities: ['Annual student research symposium', 'Peer-review circles', 'Poster presentation prep'],
    learningResources: ['arXiv Open Preprints', 'IEEE Author Center Guides', 'Overleaf LaTeX Learn'],
  },
];

export const MEMBERSHIP_CONTENT = {
  introduction:
    'MRU–QuantaNova membership connects motivated Malla Reddy University students with structured domain mentorship, collaborative project squads, and priority access to workshops and research cohorts.',
  eligibility: [
    'Currently enrolled undergraduate or postgraduate student at Malla Reddy University.',
    'Demonstrated curiosity in any of the club’s emerging technology domains (no prior research experience required).',
    'Commitment to collaborative conduct and academic integrity.',
  ],
  benefits: [
    'Access to beginner-to-advanced domain tracks and guided technical bootcamps.',
    'Eligibility to join club project squads and 6–7 member competition teams.',
    'Mentorship from faculty coordinators, senior leads, and visiting speakers.',
    'Verified digital membership record in the MRU–QuantaNova Student Portal.',
  ],
  categories: [
    {
      name: 'General Member',
      description: 'Ideal for beginners exploring domains, workshops, and foundational learning paths.',
    },
    {
      name: 'Technical Member',
      description: 'Focused on hands-on software, hardware, cybersecurity, and competition build teams.',
    },
    {
      name: 'Research Associate',
      description: 'Geared toward literature reviews, experimental prototyping, and student publications.',
    },
    {
      name: 'Volunteer & Operations',
      description: 'Supports event logistics, community coordination, and media/documentation workflows.',
    },
  ],
  process: [
    { step: '01', title: 'Create Student Account', detail: 'Register through the Student Portal using your university details.' },
    { step: '02', title: 'Submit Application', detail: 'Share your domain interests, skills, and preferred membership category.' },
    { step: '03', title: 'Committee Review', detail: 'Authorized club leadership reviews applications transparently.' },
    { step: '04', title: 'Confirmation', detail: 'Approved applicants receive active member status and portal credentials.' },
  ],
  feeNotice: {
    proposedAmount: '₹500 / year',
    status: 'Provisional — Subject to Official University Approval',
    detail:
      'The proposed annual membership fee of ₹500 is NOT officially approved yet. Online fee collection is disabled; no payment is required to register or apply.',
  },
};

export const COLLABORATIONS_CONTENT = {
  tracks: [
    {
      title: 'Industry Partnerships',
      description:
        'Technical workshops, problem-statement sponsorships, and engineering toolchains co-hosted with technology organizations.',
    },
    {
      title: 'University Collaborations',
      description:
        'Joint hackathons, shared research seminars, and inter-institutional student exchanges across academic departments.',
    },
    {
      title: 'Guest Speakers',
      description:
        'Distinguished practitioners, researchers, and alumni sharing insights on quantum systems, AI engineering, and hardware.',
    },
    {
      title: 'Mentorship Opportunities',
      description:
        'Structured project reviews and career guidance connecting industry/faculty mentors with student research squads.',
    },
    {
      title: 'Research Partnerships',
      description:
        'Co-authored undergraduate papers, dataset benchmarks, and open-source prototype collaborations.',
    },
  ],
};

export const LEARNING_PATHS = [
  {
    level: 'Track 01 · Beginner Foundation',
    title: 'Zero-to-One Technical Onboarding',
    steps: ['Git & Linux essentials', 'Python programming & linear algebra basics', 'First mini-project in a domain study circle'],
  },
  {
    level: 'Track 02 · Quantum Entry',
    title: 'Quantum Computing Starter Path',
    steps: ['Complex numbers & vector spaces', 'Single-qubit gates & superposition', 'Bell states & Grover search in Qiskit'],
  },
  {
    level: 'Track 03 · Applied AI & Systems',
    title: 'AI, ML & Cloud Engineering Path',
    steps: ['Data cleaning & classical ML evaluation', 'Neural network baselines in PyTorch', 'Containerizing inference APIs with Docker'],
  },
];

export const RECOMMENDED_PLATFORMS = [
  { name: 'IBM Quantum Learning & Qiskit', category: 'Quantum Computing', cost: 'Free / Open Source', url: 'https://learning.quantum.ibm.com/' },
  { name: 'MIT OpenCourseWare', category: 'Mathematics & CS Foundations', cost: 'Free', url: 'https://ocw.mit.edu/' },
  { name: 'fast.ai Practical Deep Learning', category: 'Machine Learning', cost: 'Free', url: 'https://course.fast.ai/' },
  { name: 'PortSwigger Web Security Academy', category: 'Cybersecurity', cost: 'Free', url: 'https://portswigger.net/web-security' },
  { name: 'ROS 2 Documentation', category: 'Robotics & Automation', cost: 'Free / Open Source', url: 'https://docs.ros.org/' },
  { name: 'arXiv.org Preprint Archive', category: 'Research Papers', cost: 'Free', url: 'https://arxiv.org/' },
];

export const CONTACT_INFO = {
  emailPlaceholder: 'contact@quantanova.mru.edu.in [Placeholder — Official Address Pending]',
  university: 'Malla Reddy University',
  location: 'Maisammaguda, Dulapally, Hyderabad, Telangana 500100, India',
  officeHours: 'Academic Weekdays · Student Innovation Block [Placeholder]',
};
