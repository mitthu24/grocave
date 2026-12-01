// Real Browser Cookie & Consent Management Utility (DPDP Act 2023 & GDPR Aligned)

export const COOKIE_CONSENT_KEY = 'grocave_cookie_consent_v2';
export const COOKIE_SESSION_KEY = 'grocave_sid';
export const COOKIE_PREFS_KEY = 'grocave_ui_prefs';
export const COOKIE_ANALYTICS_KEY = 'grocave_analytics_optin';

export const DEFAULT_CONSENT = {
  essential: true,        // Always enabled (session security, CSRF, routing)
  paymentSecurity: true,  // Always enabled during checkout (Razorpay/PayU/UPI fraud & 3DS)
  functional: false,      // Remembers UI preferences, form autofill, checkout currency
  analytics: false,       // Anonymous performance telemetry & page diagnostics
  updatedAt: null
};

export function setCookie(name, value, days = 180) {
  if (typeof document === 'undefined') return;
  const maxAge = days * 24 * 60 * 60;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

export function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const c = parts[i].trim();
    if (c.startsWith(prefix)) {
      return decodeURIComponent(c.substring(prefix.length));
    }
  }
  return null;
}

export function deleteCookie(name) {
  if (typeof document === 'undefined') return;
  document.cookie = `${encodeURIComponent(name)}=; path=/; max-age=0; SameSite=Lax`;
}

export function ensureEssentialSessionCookie() {
  if (typeof document === 'undefined') return null;
  let sid = getCookie(COOKIE_SESSION_KEY);
  if (!sid) {
    sid = 'gcv_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
    setCookie(COOKIE_SESSION_KEY, sid, 30);
  }
  return sid;
}

export function getCookieConsent() {
  if (typeof document === 'undefined') return null;
  const raw = getCookie(COOKIE_CONSENT_KEY) || (typeof localStorage !== 'undefined' ? localStorage.getItem(COOKIE_CONSENT_KEY) : null);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_CONSENT,
      ...parsed,
      essential: true,
      paymentSecurity: true
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent(preferences) {
  const normalized = {
    essential: true,
    paymentSecurity: true,
    functional: Boolean(preferences.functional),
    analytics: Boolean(preferences.analytics),
    updatedAt: new Date().toISOString()
  };

  const serialized = JSON.stringify(normalized);
  setCookie(COOKIE_CONSENT_KEY, serialized, 180);
  ensureEssentialSessionCookie();

  if (normalized.functional) {
    setCookie(COOKIE_PREFS_KEY, JSON.stringify({ theme: 'dark', locale: 'en-IN', currency: 'INR' }), 180);
  } else {
    deleteCookie(COOKIE_PREFS_KEY);
  }

  if (normalized.analytics) {
    setCookie(COOKIE_ANALYTICS_KEY, '1', 180);
  } else {
    deleteCookie(COOKIE_ANALYTICS_KEY);
  }

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(COOKIE_CONSENT_KEY, serialized);
    localStorage.setItem('grocave_cookie_consent', normalized.analytics || normalized.functional ? 'accepted' : 'essential_only');
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('grocave_cookie_consent_updated', { detail: normalized }));
  }

  return normalized;
}

export function triggerCookieSettingsModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('grocave_open_cookie_settings'));
  }
}

export function listActiveGrocaveCookies() {
  if (typeof document === 'undefined' || !document.cookie) return [];
  return document.cookie
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => {
      const idx = part.indexOf('=');
      const name = idx > -1 ? decodeURIComponent(part.slice(0, idx)) : part;
      const value = idx > -1 ? decodeURIComponent(part.slice(idx + 1)) : '';
      return { name, value };
    });
}
