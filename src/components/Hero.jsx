import React from 'react';
import { ArrowDown, ArrowUpRight, Boxes, Code2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Hero() {
  return (
    <section className="intro" aria-labelledby="home-title">
      <div className="frame hero-layout">
        <div className="hero-copy">
          <p className="hero-label"><Sparkles size={15} aria-hidden="true" /> The Grocave ecosystem</p>
          <h1 id="home-title">One company.<br /><em>Many possibilities.</em></h1>
          <p className="hero-summary">Grocave builds and operates software products and helps businesses automate workflows, customer support, and reporting.</p>
          <div className="intro-actions">
            <Link className="primary-link" to="/products">Explore our portfolio <ArrowUpRight size={19} /></Link>
            <Link className="hero-secondary" to="/solutions">Our capabilities <ArrowUpRight size={17} /></Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-image" />
          <div className="hero-orbit" />
          <span className="orbit-icon orbit-products"><Boxes size={23} /></span>
          <span className="orbit-icon orbit-code"><Code2 size={23} /></span>
        </div>
        <a className="intro-index" href="#portfolio"><ArrowDown size={15} /> Explore Grocave</a>
      </div>
    </section>
  );
}
