import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PhoneQuickBar from './components/PhoneQuickBar';
import CookieBanner from './components/CookieBanner';
import ScrollToTop from './components/ScrollToTop';

import HomePage from './pages/HomePage';
import LegalDirectoryPage from './pages/LegalDirectoryPage';
import LoginPage from './pages/LoginPage';

import SolutionsSection from './components/SolutionsSection';
import ProblemSolvingMatrix from './components/ProblemSolvingMatrix';
import ProductsShowcase from './components/ProductsShowcase';
import CostEstimator from './components/CostEstimator';
import AboutSection from './components/AboutSection';
import ContactSection from './components/ContactSection';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const LegalPolicyPage = lazy(() => import('./components/LegalPolicyPage'));

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith('/admin') || location.pathname === '/login';
  const isCheckoutRoute =
    location.pathname.startsWith('/pay/') ||
    location.pathname === '/pay' ||
    location.pathname === '/checkout';
  const hideMarketingChrome = isAdminRoute || isCheckoutRoute;

  // Auto-redirect legacy #hash to real /path URLs
  React.useEffect(() => {
    if (window.location.hash) {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      const validRoutes = [
        'privacy', 'cookies', 'cookie-policy', 'terms', 'refund', 'delivery', 'grievance', 'disclaimer',
        'data-deletion', 'user-data-deletion',
        'legal', 'solutions', 'problem-solving', 'products', 'about', 'contact',
        'checkout', 'login', 'admin'
      ];
      if (validRoutes.includes(hash)) {
        if (hash === 'user-data-deletion') {
          navigate('/data-deletion', { replace: true });
        } else if (hash === 'cookie-policy') {
          navigate('/cookies', { replace: true });
        } else {
          navigate('/' + hash, { replace: true });
        }
      }
    }
  }, [navigate]);

  const handleEstimateTransfer = (estimate) => {
    navigate('/contact', { state: { estimate } });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans selection:bg-accent selection:text-white">
      {/* Scroll to top on every route change */}
      <ScrollToTop />

      {/* Top Navbar (Public marketing website only) */}
      {!hideMarketingChrome && <Navbar />}

      {/* Main Routed Page Content */}
      <a className="skip-link" href="#main-content">Skip to content</a>
      <main id="main-content" className="flex-grow">
        <Suspense fallback={<p className="frame py-16" role="status">Loading?</p>}>
        <Routes>
          {/* Main Website Pages */}
          <Route path="/" element={<HomePage />} />
          
          <Route 
            path="/solutions" 
            element={
              <div className="route-content">
                <SolutionsSection />
                <ProblemSolvingMatrix onOpenContact={() => navigate('/contact')} />
                <CostEstimator onSelectEstimate={handleEstimateTransfer} />
              </div>
            } 
          />
          
          <Route 
            path="/problem-solving" 
            element={
              <div className="route-content">
                <ProblemSolvingMatrix onOpenContact={() => navigate('/contact')} />
                <SolutionsSection />
                <ContactSection />
              </div>
            } 
          />
          
          <Route 
            path="/products" 
            element={
              <div className="route-content">
                <ProductsShowcase />
                <CostEstimator onSelectEstimate={handleEstimateTransfer} />
              </div>
            } 
          />
          
          <Route 
            path="/about" 
            element={
              <div className="route-content">
                <AboutSection onOpenContact={() => navigate('/contact')} />
                <ContactSection />
              </div>
            } 
          />
          
          <Route 
            path="/contact" 
            element={
              <div className="route-content">
                <ContactSection
                  prefillData={location.state?.estimate}
                  serviceId={new URLSearchParams(location.search).get('service')}
                />
              </div>
            } 
          />

          {/* Legal Directory Page: /legal */}
          <Route path="/legal" element={<div className="route-content"><LegalDirectoryPage /></div>} />

          {/* SEPARATE DEDICATED LEGAL & POLICY PAGES (REAL CLEAN URLS, NO HASH, NO TABS) */}
          <Route path="/privacy" element={<div className="route-content"><LegalPolicyPage policyId="privacy" /></div>} />
          <Route path="/cookies" element={<div className="route-content"><LegalPolicyPage policyId="cookies" /></div>} />
          <Route path="/cookie-policy" element={<Navigate to="/cookies" replace />} />
          <Route path="/data-deletion" element={<div className="route-content"><LegalPolicyPage policyId="data-deletion" /></div>} />
          <Route path="/user-data-deletion" element={<Navigate to="/data-deletion" replace />} />
          <Route path="/terms" element={<div className="route-content"><LegalPolicyPage policyId="terms" /></div>} />
          <Route path="/refund" element={<div className="route-content"><LegalPolicyPage policyId="refund" /></div>} />
          <Route path="/delivery" element={<div className="route-content"><LegalPolicyPage policyId="delivery" /></div>} />
          <Route path="/grievance" element={<div className="route-content"><LegalPolicyPage policyId="grievance" /></div>} />
          <Route path="/disclaimer" element={<div className="route-content"><LegalPolicyPage policyId="disclaimer" /></div>} />

          {/* Mother-Company Centralized Payment Checkout */}
          <Route path="/pay/:productId" element={<CheckoutPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />

          {/* Admin & Lead Management Portal */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/*" element={<AdminDashboard />} />

          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </main>

      {/* Footer with direct links to all legal pages (Public marketing website only) */}
      {!hideMarketingChrome && <Footer />}

      {/* Floating Action Bar for Mobile Phones (Public marketing website only) */}
      {!hideMarketingChrome && <PhoneQuickBar />}

      {/* Statutory Cookie Consent Banner (Public marketing website only) */}
      {!hideMarketingChrome && <CookieBanner />}
    </div>
  );
}
