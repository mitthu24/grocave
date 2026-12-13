import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import GrocaveLogo from './GrocaveLogo';

const links = [
  ['/products', 'Portfolio'],
  ['/solutions', 'Capabilities'],
  ['/about', 'Company'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        document.getElementById('navigation-toggle')?.focus();
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <header className="site-header">
      <div className="frame header-row">
        <Link to="/" aria-label="Grocave home" onClick={() => setOpen(false)}>
          <GrocaveLogo size="sm" showTagline={false} />
        </Link>
        <button type="button" id="navigation-toggle" className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav id="primary-navigation" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Main navigation">
          {links.map(([path, label]) => <NavLink key={path} to={path} onClick={() => setOpen(false)}>{label}</NavLink>)}
          <NavLink to="/contact" className="header-contact" onClick={() => setOpen(false)}>Get in touch <ArrowUpRight size={17} /></NavLink>
        </nav>
      </div>
    </header>
  );
}
