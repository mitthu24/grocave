import React from 'react';
import { Link } from 'react-router-dom';
import GrocaveLogo from './GrocaveLogo';
import { COMPANY_INFO as company } from '../data/companyData';
import { triggerCookieSettingsModal } from '../utils/cookies';

const companyLinks = [
  ['/products', 'Portfolio'], ['/solutions', 'Capabilities'], ['/about', 'Company'],
  ['/problem-solving', 'Use cases'], ['/contact', 'Contact'],
];
const policyLinks = [
  ['/privacy', 'Privacy'], ['/cookies', 'Cookies'], ['/terms', 'Terms'],
  ['/refund', 'Refunds'], ['/delivery', 'Delivery'], ['/grievance', 'Grievances'],
  ['/data-deletion', 'Data deletion'], ['/disclaimer', 'Disclaimer'],
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="frame">
        <div className="footer-grid">
          <div>
            <Link to="/" aria-label="Grocave home"><GrocaveLogo size="md" showTagline={false} /></Link>
            <p>Parent company for Grocave’s software products and engineering services.</p>
          </div>
          <nav aria-label="Company links">
            <h2>Explore</h2>
            {companyLinks.map(([path, name]) => <Link key={path} to={path}>{name}</Link>)}
          </nav>
          <nav aria-label="Legal links">
            <h2><Link to="/legal">Legal &amp; policies</Link></h2>
            {policyLinks.map(([path, name]) => <Link key={path} to={path}>{name}</Link>)}
          </nav>
          <div className="footer-contact">
            <h2>Contact</h2>
            <a href={`mailto:${company.contact.email}`}>{company.contact.email}</a>
            <a href={`tel:+91${company.contact.phone}`}>{company.contact.phoneFormatted}</a>
            <address>{company.officeAddress.full}</address>
            <p>Registered office<br />{company.registeredAddress.full}</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Grocave · GSTIN {company.gstin}</span>
          <div>
            <button type="button" onClick={triggerCookieSettingsModal}>Cookie settings</button>
            <Link to="/login">Admin portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
