import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Activity,
  Box,
  Building2,
  CreditCard,
  Dumbbell,
  ExternalLink,
  Globe,
  Layers3,
  UsersRound,
  Workflow
} from 'lucide-react';
import { SUBSIDIARY_BRANDS, COMPANY_INFO } from '../data/companyData';
import { getPublicProducts, fetchProductsLive } from '../data/commerceStore';

const fallbackIcons = [Layers3, Workflow, Box];

function pickProductIcon(product, index) {
  const key = `${product.slug || ''} ${product.name || ''} ${product.targetWebsiteName || ''}`.toLowerCase();
  if (product.paymentType === 'member_fee') return CreditCard;
  if (key.includes('hrhisab') || key.includes('hrms') || key.includes('payroll')) return UsersRound;
  if (key.includes('awaslok') || key.includes('hostel') || key.includes('pg')) return Building2;
  if (key.includes('repsetu') || key.includes('gym')) return Dumbbell;
  return fallbackIcons[index % fallbackIcons.length];
}

function getBrandIcon(iconName) {
  if (iconName === 'UsersRound') return UsersRound;
  if (iconName === 'Dumbbell') return Dumbbell;
  if (iconName === 'Building2') return Building2;
  return Globe;
}

function cleanDomain(url) {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
  }
}

export default function ProductsShowcase() {
  const [products, setProducts] = useState(null);

  useEffect(() => {
    let active = true;
    fetchProductsLive({ publicOnly: true }).then(({ products: liveProducts }) => {
      if (active) setProducts(liveProducts);
    });
    const syncLocalProducts = () => setProducts(getPublicProducts());
    window.addEventListener('grocave_products_updated', syncLocalProducts);
    return () => {
      active = false;
      window.removeEventListener('grocave_products_updated', syncLocalProducts);
    };
  }, []);

  return (
    <section className="portfolio" aria-labelledby="portfolio-title">
      <div className="frame">
        <div className="section-lead">
          <div>
            <p className="eyebrow"><span /> Our portfolio</p>
            <h2 id="portfolio-title">Products by Grocave</h2>
          </div>
          <p>
            Software platforms built, owned, and centrally operated by {COMPANY_INFO.tradeName} — including HrHisab, RepSetu, and AwasLok.
          </p>
        </div>

        {/* Official Parent-Company Brand Ownership Directory (HrHisab, RepSetu, AwasLok) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {SUBSIDIARY_BRANDS.map((brand) => {
            const BrandIcon = getBrandIcon(brand.icon);
            return (
              <div
                key={brand.id}
                className="rounded-2xl bg-white border border-[#ded7ef] p-5 flex flex-col justify-between shadow-sm hover:shadow-md hover:border-[#5633c3]/40 transition-all min-w-0"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#5633c3]/10 text-[#5633c3] flex items-center justify-center flex-shrink-0">
                      <BrandIcon size={20} />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                      Operated by Grocave
                    </span>
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5633c3] mb-1">
                    {brand.category}
                  </div>
                  <h3 className="text-lg font-bold text-[#100b19]">{brand.name}</h3>
                  <p className="text-xs text-[#595266] mt-1.5 leading-relaxed">{brand.description}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {brand.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-[#f5f2fc] text-[#4321a4] text-[11px] font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[#ece7f6] flex items-center justify-between gap-2 text-xs">
                  <a
                    href={brand.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#5633c3] hover:underline truncate"
                  >
                    <Globe size={14} className="flex-shrink-0" />
                    <span className="truncate">{brand.domain}</span>
                    <ExternalLink size={12} className="flex-shrink-0" />
                  </a>
                  <Link
                    to={`/pay/${brand.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#100b19] hover:text-[#5633c3] flex-shrink-0"
                  >
                    <span>Checkout</span>
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {products === null && <p role="status">Loading portfolio…</p>}
        {products?.length === 0 && <p>There are no public products listed at the moment.</p>}
        <div className="product-grid">
          {products?.map((product, index) => {
            const Icon = pickProductIcon(product, index);
            const hasPrice = Number(product.price) > 0 && product.acceptPayments !== false;
            const price = Number(product.price).toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
              minimumFractionDigits: 0
            });
            const domain = cleanDomain(product.targetWebsiteUrl);

            return (
              <article className="product-card" key={product.id}>
                <div className="product-mark" aria-hidden="true">
                  <div className="product-rings" />
                  <div className="product-emblem"><Icon size={37} strokeWidth={1.45} /></div>
                  <span className="product-signal"><Activity size={19} /></span>
                </div>
                <div className="product-body">
                  <p className="product-category">{product.category || product.targetWebsiteName || 'Software'}</p>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-actions">
                    {hasPrice && (
                      <p className="product-price">
                        <strong>{price}</strong> <span>· {product.billingCycle}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link className="simple-link" to={hasPrice ? `/pay/${product.slug || product.id}` : '/contact'}>
                        {hasPrice ? 'View checkout' : 'Request information'} <ArrowUpRight size={16} />
                      </Link>
                      {product.targetWebsiteUrl && domain && domain !== 'grocave.online' && (
                        <a
                          href={product.targetWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#595266] hover:text-[#5633c3] transition-colors"
                        >
                          <span>{domain}</span>
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
