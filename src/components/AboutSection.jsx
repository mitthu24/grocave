import React from 'react';
import { COMPANY_INFO, SUBSIDIARY_BRANDS } from '../data/companyData';
import GrocaveLogo from './GrocaveLogo';
import { 
  ShieldCheck, 
  Award, 
  Users, 
  Code2, 
  Target, 
  Compass, 
  Building2, 
  Calendar,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Globe
} from 'lucide-react';

export default function AboutSection({ onOpenContact }) {
  const values = [
    {
      title: "Problem-First Engineering",
      desc: "We never write code for the sake of complexity. We dissect the economic and operational problem first, then engineer the leanest, most reliable software architecture.",
      icon: Target
    },
    {
      title: "100% Transparent IP Ownership",
      desc: "Our clients own 100% of their bespoke codebases, repositories, and schemas without restrictive lock-ins or hidden royalties.",
      icon: Code2
    },
    {
      title: "Sub-Second Phone-First UX",
      desc: "Over 80% of business decisions and customer interactions happen on smartphones. We engineer apps that never lag, never overflow, and operate smoothly everywhere.",
      icon: Cpu
    },
    {
      title: "Statutory & Data Rigor",
      desc: "Full adherence to Indian DPDP Act 2023, GST tax compliances, encrypted cloud storage, and certified business legitimacy.",
      icon: ShieldCheck
    }
  ];

  return (
    <section className="py-16 sm:py-24 bg-muted relative border-t border-ink/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold uppercase tracking-wider mb-4">
            <Award className="w-3.5 h-3.5" />
            <span>About Grocave</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-ink tracking-tight mb-4">
            The company behind our products.
          </h2>
          <p className="text-sm sm:text-base text-copy leading-relaxed">
            Grocave builds and operates software products and provides custom engineering for businesses.
          </p>
        </div>

        {/* Brand Core Presentation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-16">
          
          <div className="lg:col-span-6 space-y-5 text-copy text-sm sm:text-base leading-relaxed">
            <h3 className="text-xl sm:text-2xl font-bold text-ink">
              How Grocave works
            </h3>
            <p>
              Founded with a mission to empower modern business, <strong className="text-ink">GROCAVE</strong> was formed with a singular conviction: businesses lose millions every year to fragmented spreadsheets, sluggish legacy applications, and disconnected manual labor.
            </p>
            <p>
              We bring enterprise-grade cloud architecture, modern microservices, and automated intelligence to companies that demand reliable software that just works — whether accessed on a high-speed fiber desktop or a mobile smartphone in remote locations.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10">
                <div className="text-xs text-copy">Our Guiding Mantra</div>
                <div className="text-sm font-bold text-accent tracking-wider uppercase">BUILD • GROW • THRIVE</div>
              </div>
              <div className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10">
                <div className="text-xs text-copy">Office &amp; Registered Base</div>
                <div className="text-sm font-bold text-ink">Noida, UP &amp; Darbhanga, Bihar</div>
              </div>
            </div>
          </div>

          {/* Certificate & Registration Highlight Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-surface border border-ink/10 p-6 sm:p-8  relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between pb-4 mb-6 border-b border-ink/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-success flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <div>
                    <div className="text-xs font-bold text-ink">Statutory Registration</div>
                    <div className="text-[11px] text-copy">Government of India GST Certified</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-success text-xs font-mono font-bold">
                  REGULAR STATUS
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-ink/5">
                  <span className="text-copy">Trade Name:</span>
                  <strong className="text-ink font-mono">{COMPANY_INFO.tradeName}</strong>
                </div>
                <div className="flex justify-between py-1.5 border-b border-ink/5">
                  <span className="text-copy">Constitution:</span>
                  <strong className="text-ink">{COMPANY_INFO.constitution}</strong>
                </div>
                <div className="flex justify-between py-1.5 border-b border-ink/5">
                  <span className="text-copy">GSTIN:</span>
                  <strong className="text-success font-mono font-bold">{COMPANY_INFO.gstin}</strong>
                </div>
                <div className="flex justify-between py-1.5 border-b border-ink/5">
                  <span className="text-copy">Date of Registration:</span>
                  <strong className="text-ink font-mono">{COMPANY_INFO.registrationDate}</strong>
                </div>
                <div className="pt-2">
                  <span className="text-copy block mb-1 font-semibold text-ink">Office Address:</span>
                  <p className="text-copy leading-snug">{COMPANY_INFO.officeAddress.full}</p>
                </div>
                <div className="pt-2">
                  <span className="text-copy block mb-1 text-[11px]">Registered Address:</span>
                  <p className="text-copy leading-snug text-[11px]">{COMPANY_INFO.registeredAddress.full}</p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-ink/10 flex items-center justify-between text-xs">
                <span className="text-copy">Direct Contact:</span>
                <a href={`tel:${COMPANY_INFO.contact.phone}`} className="text-accent hover:text-ink font-bold">
                  {COMPANY_INFO.contact.phoneFormatted}
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Official Platforms Owned & Operated by GROCAVE */}
        <div className="mb-16 rounded-2xl bg-surface border border-ink/10 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-ink/10">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-accent mb-1">
                Parent Company Ownership Disclosure
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-ink">
                Official Platforms Operated by GROCAVE
              </h3>
            </div>
            <span className="text-xs font-mono text-copy">
              GSTIN: <strong className="text-ink">{COMPANY_INFO.gstin}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SUBSIDIARY_BRANDS.map((brand) => (
              <div
                key={brand.id}
                className="rounded-xl bg-ink/[0.02] border border-ink/10 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {brand.image && (
                    <a
                      href={brand.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-[16/9] w-full overflow-hidden bg-[#100b19] border-b border-ink/10"
                    >
                      <img
                        src={brand.image}
                        alt={`${brand.name} platform preview`}
                        loading="lazy"
                        className="w-full h-full object-cover object-top hover:scale-[1.03] transition-transform duration-300"
                      />
                    </a>
                  )}
                  <div className="p-5 pb-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-accent mb-1">
                      {brand.category}
                    </div>
                    <h4 className="text-lg font-bold text-ink">{brand.name}</h4>
                    <p className="text-xs text-copy leading-relaxed mt-1.5">{brand.description}</p>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-3 border-t border-ink/10 flex items-center justify-between gap-2 text-xs">
                  <a
                    href={brand.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-accent hover:underline truncate"
                  >
                    <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{brand.domain}</span>
                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                  <span className="text-[11px] text-success font-semibold flex-shrink-0">Verified</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Core Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, i) => {
            const Icon = v.icon;
            return (
              <div 
                key={i}
                className="p-6 rounded-2xl bg-ink/[0.02] border border-ink/5 hover:border-accent/40 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h4 className="text-base font-bold text-ink mb-2">{v.title}</h4>
                <p className="text-xs text-copy leading-relaxed">{v.desc}</p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
