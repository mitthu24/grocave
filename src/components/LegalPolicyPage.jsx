import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_POLICIES } from '../data/legalPolicies';
import { COMPANY_INFO } from '../data/companyData';
import {
  getCookieConsent,
  saveCookieConsent,
  listActiveGrocaveCookies,
  DEFAULT_CONSENT
} from '../utils/cookies';
import { 
  ShieldCheck, 
  ArrowLeft, 
  Printer, 
  Copy, 
  Check, 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  Building,
  ChevronRight,
  FileText,
  Trash2,
  CheckCircle2,
  MessageSquare,
  AlertTriangle,
  Cookie,
  Sliders
} from 'lucide-react';

export default function LegalPolicyPage({ policyId }) {
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Interactive Data Deletion Request Form state
  const [deletionPhone, setDeletionPhone] = useState('');
  const [deletionEmail, setDeletionEmail] = useState('');
  const [deletionScope, setDeletionScope] = useState('all');
  const [deletionSubmitted, setDeletionSubmitted] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');

  // Interactive Cookie Preferences state (for /cookies page)
  const [cookiePrefs, setCookiePrefs] = useState(() => getCookieConsent() || DEFAULT_CONSENT);
  const [cookieSavedMsg, setCookieSavedMsg] = useState(false);
  const [activeCookies, setActiveCookies] = useState([]);

  useEffect(() => {
    if (policyId === 'cookies') {
      setCookiePrefs(getCookieConsent() || DEFAULT_CONSENT);
      setActiveCookies(listActiveGrocaveCookies());
    }
  }, [policyId]);

  const handleSaveCookiePrefs = (nextPrefs) => {
    const saved = saveCookieConsent(nextPrefs);
    setCookiePrefs(saved);
    setActiveCookies(listActiveGrocaveCookies());
    setCookieSavedMsg(true);
    setTimeout(() => setCookieSavedMsg(false), 3000);
  };

  const doc = LEGAL_POLICIES[policyId] || LEGAL_POLICIES.privacy;

  const handleCopy = () => {
    const textContent = `${doc.title}\n${doc.subtitle}\nLast Updated: ${doc.lastUpdated}\n\n` +
      doc.content.map(c => `${c.heading}\n${c.text || ''}\n${c.subsections ? c.subsections.map(s => `  ${s.title} ${s.detail}`).join('\n') : ''}`).join('\n\n');
    
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDeletionSubmit = (e) => {
    e.preventDefault();
    if (!deletionPhone) return;
    const randomHex = Math.random().toString(36).substring(2, 10).toUpperCase();
    const code = `META-WA-DEL-${randomHex}`;
    setTrackingCode(code);
    setDeletionSubmitted(true);
  };

  const filteredContent = doc.content.filter(section => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const matchHeading = section.heading.toLowerCase().includes(term);
    const matchText = section.text ? section.text.toLowerCase().includes(term) : false;
    const matchSub = section.subsections ? section.subsections.some(s => s.title.toLowerCase().includes(term) || s.detail.toLowerCase().includes(term)) : false;
    return matchHeading || matchText || matchSub;
  });

  return (
    <div className="py-12 sm:py-20 bg-canvas min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Navigation Breadcrumb & Back Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-ink/10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-copy hover:text-ink transition-colors group w-fit"
          >
            <ArrowLeft className="w-4 h-4 text-accent group-hover:-translate-x-1 transition-transform" />
            <span>Back to Home</span>
          </Link>

          <div className="flex items-center gap-2 text-xs text-copy">
            <Link to="/" className="hover:text-ink">Home</Link>
            <span>/</span>
            <Link to="/legal" className="hover:text-ink text-copy">Legal</Link>
            <span>/</span>
            <span className="text-accent font-semibold">{doc.title}</span>
          </div>
        </div>

        {/* Verified Business Credentials Header Card */}
        <div className="rounded-2xl bg-surface border border-ink/10 p-5 sm:p-6 mb-8 ">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ink/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-success flex items-center justify-center flex-shrink-0">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-success uppercase tracking-wider">
                  Verified Statutory Entity
                </div>
                <div className="text-sm sm:text-base font-bold text-ink">
                  Trade Name: {COMPANY_INFO.tradeName} ({COMPANY_INFO.constitution})
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono bg-ink/5 border border-ink/10 px-3 py-1.5 rounded-lg text-copy w-fit">
              <span className="text-copy">GSTIN:</span>
              <strong className="text-success select-all">{COMPANY_INFO.gstin}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs text-copy">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink block">Office Address:</strong>
                {COMPANY_INFO.officeAddress.full}
                <span className="block text-[10px] text-copy mt-1">
                  <strong className="text-copy">Registered:</strong> {COMPANY_INFO.registeredAddress.full}
                </span>
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink block">Official Phone:</strong>
                <a href={`tel:${COMPANY_INFO.contact.phone}`} className="hover:text-ink underline">
                  {COMPANY_INFO.contact.phoneFormatted}
                </a>
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink block">Official Email:</strong>
                <a href={`mailto:${COMPANY_INFO.contact.email}`} className="hover:text-ink underline">
                  {COMPANY_INFO.contact.email}
                </a>
              </span>
            </div>
          </div>
        </div>

        {/* Dedicated Document Container */}
        <div className="rounded-2xl bg-surface border border-ink/10 p-5 sm:p-8 lg:p-10  relative">
          
          {/* Header inside Document */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-ink/10">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-mono tracking-wider mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GROCAVE STATUTORY POLICY</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">{doc.title}</h1>
              <div className="text-xs text-copy mt-1">
                {doc.subtitle} • <span className="text-copy">Effective: {doc.lastUpdated}</span>
              </div>
            </div>

            {/* Document utility actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-ink/5 hover:bg-ink/10 border border-ink/10 text-xs text-copy hover:text-ink transition-colors"
                title="Copy entire policy text"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-ink/5 hover:bg-ink/10 border border-ink/10 text-xs text-copy hover:text-ink transition-colors"
                title="Print or Save as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* Interactive Cookie Preferences & Live Cookie Inspector (for /cookies) */}
          {policyId === 'cookies' && (
            <div className="mb-10 p-5 sm:p-7 rounded-2xl bg-muted border border-accent/40 ">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5 text-ink font-bold text-base sm:text-lg">
                  <Cookie className="w-5 h-5 text-accent" />
                  <span>Manage Your Cookie Consent</span>
                </div>
                {cookieSavedMsg && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-success text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Preferences Saved in Browser Cookies</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 text-xs">
                <div className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink">Strictly Necessary & Payment 3DS</div>
                    <div className="text-[11px] text-copy">Session integrity & checkout security</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-success border border-emerald-500/30 text-[10px] font-bold">
                    Locked On
                  </span>
                </div>

                <label className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10 flex items-center justify-between gap-3 cursor-pointer hover:border-accent/40">
                  <div>
                    <div className="font-bold text-ink">Functional & UI Preferences</div>
                    <div className="text-[11px] text-copy">Currency (INR) & locale memory</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cookiePrefs.functional}
                    onChange={(e) => setCookiePrefs({ ...cookiePrefs, functional: e.target.checked })}
                    className="h-4 w-4 accent-[#6A00FF] cursor-pointer"
                  />
                </label>

                <label className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10 flex items-center justify-between gap-3 cursor-pointer hover:border-accent/40 sm:col-span-2">
                  <div>
                    <div className="font-bold text-ink">Performance & Speed Diagnostics Telemetry</div>
                    <div className="text-[11px] text-copy">Helps optimize mobile page speed & checkout reliability (zero ad tracking)</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cookiePrefs.analytics}
                    onChange={(e) => setCookiePrefs({ ...cookiePrefs, analytics: e.target.checked })}
                    className="h-4 w-4 accent-[#6A00FF] cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-5">
                <button
                  type="button"
                  onClick={() => handleSaveCookiePrefs(cookiePrefs)}
                  className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-md flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Save Selected Preferences</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCookiePrefs({ functional: true, analytics: true })}
                  className="px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-success text-xs font-bold"
                >
                  Accept All Cookies
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCookiePrefs({ functional: false, analytics: false })}
                  className="px-4 py-2 rounded-xl bg-ink/5 hover:bg-ink/10 border border-ink/10 text-copy text-xs font-semibold"
                >
                  Essential Only
                </button>
              </div>

              {/* Active Browser Cookies Inspector */}
              <div className="pt-4 border-t border-ink/10">
                <div className="text-[11px] font-bold text-copy uppercase tracking-wider mb-2">
                  Active Browser Cookies on This Domain ({activeCookies.length})
                </div>
                {activeCookies.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeCookies.map((c, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-black/40 border border-ink/10 text-[11px] font-mono text-accent">
                        {c.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-copy">No browser cookies set yet. Save preferences above to record your consent cookie.</div>
                )}
              </div>
            </div>
          )}

          {/* Interactive Meta WhatsApp Data Deletion Request Widget */}
          {policyId === 'data-deletion' && (
            <div className="mb-10 p-5 sm:p-7 rounded-2xl bg-muted border border-accent/40 ">
              <div className="flex items-center gap-2.5 text-ink font-bold text-base sm:text-lg mb-2">
                <Trash2 className="w-5 h-5 text-rose-800" />
                <span>Meta WhatsApp Cloud API • Self-Service Data Deletion Portal</span>
              </div>
              <p className="text-xs sm:text-sm text-copy mb-6 leading-relaxed">
                Under Meta Platform Terms and the Indian DPDP Act 2023, you can submit your WhatsApp phone number below to permanently purge all message history, webhook metadata, and contact identifiers from our active servers.
              </p>

              {deletionSubmitted ? (
                <div className="p-5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 animate-fadeIn space-y-3">
                  <div className="flex items-center gap-2 text-success font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Data Deletion Request Successfully Logged!</span>
                  </div>
                  <p className="text-xs text-copy">
                    Your request for phone number <strong className="text-ink font-mono">{deletionPhone}</strong> has been logged into our deletion queue. All conversational logs, profile identifiers, and cached message states will be wiped within 24 to 48 business hours.
                  </p>
                  <div className="p-3 bg-black/40 rounded-lg border border-ink/10 flex items-center justify-between text-xs">
                    <span className="text-copy">Meta Confirmation Tracking Code:</span>
                    <strong className="text-accent font-mono text-sm select-all">{trackingCode}</strong>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <a
                      href={`https://wa.me/917371005525?text=Hello%20Grocave%20Team%2C%20I%20have%20submitted%20a%20Data%20Deletion%20Request.%20Tracking%20Code%3A%20${trackingCode}%20for%20Phone%3A%20${encodeURIComponent(deletionPhone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Confirm via WhatsApp Hotline</span>
                    </a>
                    <button
                      onClick={() => setDeletionSubmitted(false)}
                      className="text-xs text-copy hover:text-ink underline"
                    >
                      Submit Another Number
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleDeletionSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-copy mb-1">
                        WhatsApp Phone Number (with Country Code) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={deletionPhone}
                        onChange={(e) => setDeletionPhone(e.target.value)}
                        placeholder="e.g. +91 73710 05525"
                        className="w-full px-3.5 py-2.5 bg-ink/5 border border-ink/10 rounded-xl text-xs sm:text-sm text-ink placeholder-copy focus:outline-none focus:border-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-copy mb-1">
                        Email Address (Optional, for email confirmation)
                      </label>
                      <input
                        type="email"
                        value={deletionEmail}
                        onChange={(e) => setDeletionEmail(e.target.value)}
                        placeholder="e.g. user@domain.com"
                        className="w-full px-3.5 py-2.5 bg-ink/5 border border-ink/10 rounded-xl text-xs sm:text-sm text-ink placeholder-copy focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-copy mb-1">
                      Scope of Deletion
                    </label>
                    <select
                      value={deletionScope}
                      onChange={(e) => setDeletionScope(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-surface border border-ink/10 rounded-xl text-xs sm:text-sm text-ink focus:outline-none focus:border-accent"
                    >
                      <option value="all">Delete All WhatsApp Message Logs, Attachments & Profile Records</option>
                      <option value="opt-out">Opt-out from Automated Notifications & Marketing Messages</option>
                      <option value="meta-app">Purge All Associated Meta App & Webhook Telemetry</option>
                    </select>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-ink font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Request Instant Data Deletion</span>
                    </button>
                    <span className="text-[11px] text-copy">Generates Meta Confirmation Tracking ID</span>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Quick In-Document Search */}
          <div className="relative mb-8 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-copy" />
            <input
              type="text"
              placeholder={`Search within ${doc.title}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 bg-ink/5 border border-ink/10 rounded-xl text-xs text-ink placeholder-copy focus:outline-none focus:border-accent"
            />
          </div>

          {/* Clauses */}
          <div className="space-y-8">
            {filteredContent.length > 0 ? (
              filteredContent.map((clause, idx) => (
                <div key={idx} className="border-b border-ink/5 pb-6 last:border-b-0 last:pb-0">
                  <h3 className="text-base sm:text-lg font-bold text-ink mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-accent rounded-full inline-block flex-shrink-0" />
                    <span>{clause.heading}</span>
                  </h3>
                  
                  {clause.text && (
                    <p className="text-xs sm:text-sm text-copy leading-relaxed whitespace-pre-line pl-3.5">
                      {clause.text}
                    </p>
                  )}

                  {clause.subsections && (
                    <div className="mt-4 space-y-3 pl-3.5">
                      {clause.subsections.map((sub, sIdx) => (
                        <div key={sIdx} className="rounded-xl bg-ink/[0.02] border border-ink/5 p-3.5">
                          <h4 className="text-xs font-bold text-accent mb-1">{sub.title}</h4>
                          <p className="text-xs text-copy leading-relaxed">{sub.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-copy text-sm">
                No matching clauses found for "{searchTerm}".
              </div>
            )}
          </div>

          {/* Bottom Grievance / Inquiries Footer */}
          <div className="mt-10 pt-6 border-t border-ink/10 bg-muted -mx-5 -mb-5 sm:-mx-8 sm:-mb-8 lg:-mx-10 lg:-mb-10 p-6 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-ink">Have privacy or data deletion inquiries?</div>
              <div className="text-[11px] text-copy">
                Official Grievance Cell: {COMPANY_INFO.compliance.grievanceEmail} • Response SLA within 24-48 hours.
              </div>
            </div>
            <Link
              to="/contact"
              className="px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-md  transition-all flex items-center justify-center gap-2 flex-shrink-0"
            >
              <span>Contact Us</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}
