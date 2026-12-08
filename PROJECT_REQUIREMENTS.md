# PROJECT REQUIREMENTS SPECIFICATION — MRU–QuantaNova

## 1. Identity & Institutional Context

- **Official Name:** MRU–QuantaNova
- **Institution:** Malla Reddy University, Hyderabad, Telangana, India
- **Category:** Future and Emerging Technologies Club
- **Tagline:** INNOVATE. RESEARCH. COLLABORATE. LEAD.
- **Brand Statement:** Building the Future, Together.

## 2. Core System Scope

### A. Public Website (12 Required Sections)
1. Home
2. About Us
3. Domains
4. Events
5. Our Team
6. Membership
7. Projects and Research
8. Collaborations
9. Resources
10. Gallery
11. Achievements
12. Contact Us

### B. Technology Domains (11 Tracks)
Beginner-friendly introductions, learning opportunities, activities, and resources for:
1. Quantum Computing
2. Quantum Technologies
3. Artificial Intelligence
4. Machine Learning
5. Robotics and Automation
6. Cybersecurity
7. Cloud Computing
8. Internet of Things
9. Blockchain Technology
10. Emerging Technologies
11. Research and Innovation

### C. Student Portal & Membership System
- Public student account creation (`STUDENT` role only) and authentication.
- Membership application collecting: Full name, University email, Student ID, Department, Academic year, Contact info, Areas of interest, Skills & experience, Membership category.
- Admin review workflow (`PENDING` -> `APPROVED` / `REJECTED`) with membership confirmation and member directory provisioning.
- **Fee Policy Constraint:** Proposed ₹500 annual membership fee is **NOT officially approved**. Payment processing is disabled and strictly gated behind configurable system settings (`MEMBERSHIP_FEE_ENABLED=false`).

### D. Event Management
- Individual and team registration (supporting 6–7 participants where configured).
- Typical event capacities of 50–60 participants with live seat tracking.
- Registration deadlines, duplicate registration prevention, configurable cancellation rules, attendance marking, participant lists, and CSV export.

### E. Administration System
- Six configurable backend-enforced roles: `SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`.
- No public admin registration.

## 3. Non-Functional & Operational Constraints

- **Visual Design:** Deep Black (`#101010`), Charcoal (`#252525`), Metallic Gold (`#B89A5A`), Champagne Gold (`#D8BD83`), Off White (`#F5F5F5`), Neutral Grey (`#A3A3A3`). Research-institution tone; zero rainbow gradients, neon clutter, or excessive glassmorphism.
- **Data Integrity:** Zero fake API responses, mock auth, or hardcoded statistics presented as live data.
- **Budget:** ₹0 constraint — open-source tools, local development, free-tier compatible architecture.
- **Approvals Required Before:** Paid services, public deployment, real email delivery, real student data collection, destructive DB changes, official university info edits, or enabling membership payments.
