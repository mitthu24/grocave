import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, ShieldCheck, Sliders, X, Check } from 'lucide-react';
import {
  getCookieConsent,
  saveCookieConsent,
  ensureEssentialSessionCookie,
  DEFAULT_CONSENT
} from '../utils/cookies';

export default function CookieBanner() {
  const [bannerVisible, setBannerVisible] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_CONSENT);

  useEffect(() => {
    ensureEssentialSessionCookie();
    const existing = getCookieConsent();
    if (existing) {
      setPrefs(existing);
    } else {
      const timer = setTimeout(() => setBannerVisible(true), 900);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      const existing = getCookieConsent();
      if (existing) setPrefs(existing);
      setModalOpen(true);
      setBannerVisible(false);
    };

    const handleConsentUpdated = (e) => {
      if (e.detail) setPrefs(e.detail);
    };

    window.addEventListener('grocave_open_cookie_settings', handleOpenSettings);
    window.addEventListener('grocave_cookie_consent_updated', handleConsentUpdated);
    return () => {
      window.removeEventListener('grocave_open_cookie_settings', handleOpenSettings);
      window.removeEventListener('grocave_cookie_consent_updated', handleConsentUpdated);
    };
  }, []);

  const handleAcceptAll = () => {
    const saved = saveCookieConsent({ functional: true, analytics: true });
    setPrefs(saved);
    setBannerVisible(false);
    setModalOpen(false);
  };

  const handleEssentialOnly = () => {
    const saved = saveCookieConsent({ functional: false, analytics: false });
    setPrefs(saved);
    setBannerVisible(false);
    setModalOpen(false);
  };

  const handleSaveCustom = () => {
    const saved = saveCookieConsent(prefs);
    setPrefs(saved);
    setBannerVisible(false);
    setModalOpen(false);
  };

  return (
    <>
      {/* Compact First-Visit Cookie Consent Banner */}
      {bannerVisible && !modalOpen && (
        <div className="fixed bottom-16 sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-40 animate-fadeIn">
          <div className="bg-surface/95 backdrop-blur-xl border border-ink/10 rounded-2xl p-4 sm:p-5  shadow-black/80">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent/20 text-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <Cookie className="w-4 h-4" />
              </div>
              <div className="text-xs text-copy flex-1 min-w-0">
                <div className="font-bold text-ink mb-1 flex items-center justify-between gap-2">
                  <span>Cookies & Privacy Controls</span>
                  <span className="text-[10px] font-mono text-success bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                    DPDP 2023
                  </span>
                </div>
                <p className="leading-relaxed mb-3 text-[11px] sm:text-xs text-copy">
                  GROCAVE uses essential & payment-security cookies to protect sessions and unified checkouts (Razorpay, PayU & UPI). Choose your preferences below.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleAcceptAll}
                    className="px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-[11px] font-bold transition-all shadow-md"
                  >
                    Accept All
                  </button>
                  <button
                    onClick={handleEssentialOnly}
                    className="px-3 py-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 text-copy text-[11px] font-semibold transition-all border border-ink/10"
                  >
                    Essential Only
                  </button>
                  <button
                    onClick={() => {
                      setBannerVisible(false);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 text-accent text-[11px] font-semibold transition-all"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>Customize</span>
                  </button>
                  <Link
                    to="/cookies"
                    onClick={() => setBannerVisible(false)}
                    className="text-[11px] text-copy hover:text-ink underline ml-auto"
                  >
                    Cookie Policy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Granular Cookie Preferences Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-surface border border-ink/10 rounded-2xl p-5 sm:p-6  max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-ink/10 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-accent/20 text-accent flex items-center justify-center">
                  <Cookie className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-ink">Cookie Preferences Center</h3>
                  <p className="text-[11px] text-copy">Manage how GROCAVE stores browser cookies</p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 text-copy hover:text-ink"
                aria-label="Close cookie preferences"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Strictly Necessary */}
              <div className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10 flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-ink flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-success" />
                    <span>Strictly Necessary & Security</span>
                  </div>
                  <p className="text-[11px] text-copy mt-1 leading-relaxed">
                    Essential session IDs (`grocave_sid`), consent proof, and login security. Always active.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-success border border-emerald-500/30 text-[10px] font-bold flex-shrink-0">
                  Always On
                </span>
              </div>

              {/* Payment Gateway Security */}
              <div className="p-3.5 rounded-xl bg-ink/[0.03] border border-ink/10 flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-ink">Payment Gateway & 3DS Fraud Protection</div>
                  <p className="text-[11px] text-copy mt-1 leading-relaxed">
                    Required during checkout for Razorpay, PayU India, and UPI transaction verification and subsidiary website handoff.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-success border border-emerald-500/30 text-[10px] font-bold flex-shrink-0">
                  Always On
                </span>
              </div>

              {/* Functional */}
              <label className="p-3.5 rounded-xl bg-ink/[0.02] border border-ink/10 hover:border-accent/40 flex items-start justify-between gap-3 cursor-pointer transition-colors">
                <div>
                  <div className="font-bold text-ink">Functional & Preference Cookies</div>
                  <p className="text-[11px] text-copy mt-1 leading-relaxed">
                    Stores preferred currency (`INR`), locale (`en-IN`), and UI preferences (`grocave_ui_prefs`).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.functional}
                  onChange={(e) => setPrefs({ ...prefs, functional: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-ink/20 accent-[#6A00FF] cursor-pointer flex-shrink-0"
                />
              </label>

              {/* Performance & Analytics */}
              <label className="p-3.5 rounded-xl bg-ink/[0.02] border border-ink/10 hover:border-accent/40 flex items-start justify-between gap-3 cursor-pointer transition-colors">
                <div>
                  <div className="font-bold text-ink">Performance & Diagnostics Telemetry</div>
                  <p className="text-[11px] text-copy mt-1 leading-relaxed">
                    Anonymous performance diagnostics (`grocave_analytics_optin`) to keep mobile experiences fast. Zero ad-tracking.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.analytics}
                  onChange={(e) => setPrefs({ ...prefs, analytics: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-ink/20 accent-[#6A00FF] cursor-pointer flex-shrink-0"
                />
              </label>
            </div>

            <div className="mt-5 pt-4 border-t border-ink/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <Link
                to="/cookies"
                onClick={() => setModalOpen(false)}
                className="text-xs text-accent hover:underline text-center sm:text-left"
              >
                Read Full Cookie Policy →
              </Link>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={handleEssentialOnly}
                  className="px-3.5 py-2 rounded-xl bg-ink/5 hover:bg-ink/10 text-copy text-xs font-semibold border border-ink/10"
                >
                  Essential Only
                </button>
                <button
                  onClick={handleSaveCustom}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-md"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Preferences</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
