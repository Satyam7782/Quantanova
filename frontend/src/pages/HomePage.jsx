import { CLUB_IDENTITY, TECHNOLOGY_DOMAINS } from '../utils/constants';

export function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 space-y-16">
      <section className="space-y-6">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#B89A5A]">
          {CLUB_IDENTITY.institution}
        </p>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#F5F5F5]">
          {CLUB_IDENTITY.name}
        </h1>
        <p className="text-lg text-[#D8BD83] font-medium tracking-wide">
          {CLUB_IDENTITY.tagline}
        </p>
        <p className="max-w-2xl text-base leading-relaxed text-[#A3A3A3]">
          {CLUB_IDENTITY.category}. {CLUB_IDENTITY.brandStatement}
        </p>
        <div className="gold-rule w-full" />
      </section>

      <section id="domains" className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-[#F5F5F5]">Research &amp; Technology Domains</h2>
          <p className="text-sm text-[#A3A3A3]">
            Core disciplines supported by the MRU–QuantaNova platform architecture.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TECHNOLOGY_DOMAINS.map((domain) => (
            <div
              key={domain}
              className="rounded-lg border border-[#252525] bg-[#161616] p-5 hover:border-[#B89A5A]/60 transition-colors"
            >
              <h3 className="text-sm font-medium text-[#F5F5F5]">{domain}</h3>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
