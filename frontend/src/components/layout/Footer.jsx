import { Instagram, Linkedin, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicService } from '../../services/publicService';
import { CLUB_IDENTITY, PUBLIC_SECTIONS, resolveOfficialContact } from '../../utils/constants';
import { CircuitCorners } from '../quantum/CircuitCorners';
import { ClubEmblem } from '../quantum/ClubEmblem';

export function Footer() {
  const firstHalf = PUBLIC_SECTIONS.slice(0, 6);
  const secondHalf = PUBLIC_SECTIONS.slice(6);
  const [siteSettings, setSiteSettings] = useState({});

  useEffect(() => {
    let mounted = true;
    publicService
      .getPublicConfig()
      .then((res) => {
        if (mounted && res?.data?.siteSettings) {
          setSiteSettings(res.data.siteSettings);
        }
      })
      .catch(() => null);
    return () => {
      mounted = false;
    };
  }, []);

  const {
    email: contactEmail,
    instagramUrl,
    instagramHandle,
    linkedinLabel,
    linkedinUrl: linkedinHref,
  } = resolveOfficialContact(siteSettings);

  return (
    <footer className="relative overflow-hidden border-t border-[#D4AF37]/30 bg-[#000000] text-[#B8B8B8]">
      <CircuitCorners opacityClass="opacity-35" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Identity & Crest */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <ClubEmblem size={44} animated={false} decorative />
              <div>
                <span className="block font-display text-sm font-bold tracking-wider uppercase text-[#FFFFFF]">
                  MRU-<span className="text-[#F5B041]">QUANTANOVA CLUB</span>
                </span>
                <span className="block text-[11px] text-[#B8B8B8]">{CLUB_IDENTITY.category}</span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-[#B8B8B8] max-w-xs">{CLUB_IDENTITY.institution}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B041]">
              {CLUB_IDENTITY.brandStatement}
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF] mb-3.5">
              Platform
            </h3>
            <ul className="space-y-2.5 text-xs">
              {firstHalf.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-[#F5B041] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF] mb-3.5">
              Community
            </h3>
            <ul className="space-y-2.5 text-xs">
              {secondHalf.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-[#F5B041] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Dedicated CONNECT WITH US Contact Block */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.22em] text-[#F5B041]">
              CONNECT WITH US
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex items-center gap-3 text-[#FFFFFF] hover:text-[#F5B041] transition-colors group"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] text-[#F5B041] group-hover:border-[#F5B041]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="break-all">{contactEmail}</span>
                </a>
              </li>

              <li>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 text-[#FFFFFF] hover:text-[#F5B041] transition-colors group"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] text-[#F5B041] group-hover:border-[#F5B041]">
                    <Instagram className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{instagramHandle}</span>
                </a>
              </li>

              <li>
                {linkedinHref ? (
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 text-[#FFFFFF] hover:text-[#F5B041] transition-colors group"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] text-[#F5B041] group-hover:border-[#F5B041]">
                      <Linkedin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{linkedinLabel}</span>
                  </a>
                ) : (
                  <div className="inline-flex items-center gap-3 text-[#FFFFFF]">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] text-[#F5B041]">
                      <Linkedin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{linkedinLabel}</span>
                  </div>
                )}
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#B8B8B8]">
              <Link to="/portal" className="hover:text-[#F5B041] transition-colors">
                Student Portal
              </Link>
              <Link to="/admin" className="hover:text-[#F5B041] transition-colors">
                Admin Dashboard
              </Link>
              <Link to="/design-system" className="hover:text-[#F5B041] transition-colors">
                Design System
              </Link>
            </div>
          </div>
        </div>

        <div className="gold-rule my-8" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <p className="text-[#B8B8B8]">{CLUB_IDENTITY.copyright}</p>
          <p className="font-display font-semibold uppercase tracking-[0.18em] text-[#F5B041]">
            {CLUB_IDENTITY.brandStatement}
          </p>
        </div>
      </div>
    </footer>
  );
}
