/**
 * Clean institutional SVG technical diagram depicting the 3 connected MRU-QuantaNova systems.
 */
export function TechnicalDiagram({ className = '' }) {
  return (
    <div className={`rounded-xl border border-[#252525] bg-[#141414] p-5 ${className}`}>
      <svg
        viewBox="0 0 640 220"
        fill="none"
        role="img"
        aria-label="MRU-QuantaNova three-tier system architecture diagram"
        className="w-full h-auto"
      >
        {/* Top tier: Three interfaces */}
        <rect x="20" y="20" width="176" height="58" rx="8" fill="#101010" stroke="#252525" />
        <text x="108" y="46" textAnchor="middle" fill="#F5F5F5" fontSize="12" fontWeight="600">
          Public Website
        </text>
        <text x="108" y="64" textAnchor="middle" fill="#A3A3A3" fontSize="10">
          12 Sections · 11 Domains
        </text>

        <rect x="232" y="20" width="176" height="58" rx="8" fill="#101010" stroke="#B89A5A" strokeOpacity="0.6" />
        <text x="320" y="46" textAnchor="middle" fill="#D8BD83" fontSize="12" fontWeight="600">
          Student Portal
        </text>
        <text x="320" y="64" textAnchor="middle" fill="#A3A3A3" fontSize="10">
          Membership · Events · Teams
        </text>

        <rect x="444" y="20" width="176" height="58" rx="8" fill="#101010" stroke="#252525" />
        <text x="532" y="46" textAnchor="middle" fill="#F5F5F5" fontSize="12" fontWeight="600">
          Admin Dashboard
        </text>
        <text x="532" y="64" textAnchor="middle" fill="#A3A3A3" fontSize="10">
          6 RBAC Roles · Audit Logs
        </text>

        {/* Connectors */}
        <path d="M108 78 V108 H320 M320 78 V108 M532 78 V108 H320" stroke="#B89A5A" strokeOpacity="0.55" strokeWidth="1.25" />
        <circle cx="320" cy="108" r="3" fill="#D8BD83" />

        {/* Middle tier: Spring Boot API */}
        <rect x="140" y="114" width="360" height="42" rx="8" fill="#181818" stroke="#B89A5A" />
        <text x="320" y="139" textAnchor="middle" fill="#F5F5F5" fontSize="12" fontWeight="600">
          Spring Boot 3.4 REST API · Spring Security 6
        </text>

        {/* Connector to DB */}
        <line x1="320" y1="156" x2="320" y2="174" stroke="#B89A5A" strokeOpacity="0.55" strokeWidth="1.25" />

        {/* Bottom tier: MySQL */}
        <rect x="200" y="174" width="240" height="34" rx="6" fill="#101010" stroke="#252525" />
        <text x="320" y="195" textAnchor="middle" fill="#D8BD83" fontSize="11" fontWeight="600">
          MySQL 8.0 (quantanova_db)
        </text>
      </svg>
    </div>
  );
}
