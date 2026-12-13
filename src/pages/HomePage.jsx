import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Hero from '../components/Hero';
import ProductsShowcase from '../components/ProductsShowcase';
import SolutionsSection from '../components/SolutionsSection';

export default function HomePage() {
  return (
    <>
      <Hero />
      <div id="portfolio">
        <ProductsShowcase />
      </div>
      <SolutionsSection />
      <section className="frame home-company" aria-labelledby="home-company-title">
        <div>
          <p className="eyebrow"><span /> The company</p>
          <h2 id="home-company-title">Built for the long term.</h2>
          <p>Grocave brings product development, engineering, and billing together under one company. Each product serves a different need, with Grocave behind it.</p>
          <Link className="simple-link" to="/about">About Grocave <ArrowUpRight size={17} /></Link>
        </div>
        <div className="home-contact">
          <span className="contact-emoji" aria-hidden="true">??</span>
          <h3>Have a project in mind?</h3>
          <p>Tell us what you’re building or what you need to solve.</p>
          <Link className="primary-link" to="/contact">Talk to us <ArrowUpRight size={17} /></Link>
        </div>
      </section>
    </>
  );
}
