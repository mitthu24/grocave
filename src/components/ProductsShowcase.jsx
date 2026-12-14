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

function pickProductImage(product) {
  if (product.imageUrl) return product.imageUrl;
  const key = `${product.slug || ''} ${product.name || ''} ${product.targetWebsiteName || ''} ${product.targetWebsiteUrl || ''}`.toLowerCase();
  if (key.includes('hrhisab')) return '/products/hrhisab-preview.jpg';
  if (key.includes('awaslok')) return '/products/awaslok-preview.jpg';
  if (key.includes('repsetu')) return '/products/repsetu-preview.jpg';
  return '';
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

        {/* Official Parent-Company Flagship Platforms with Real Previews & Direct Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          {SUBSIDIARY_BRANDS.map((brand) => {
            const matchedProduct = products?.find((p) => {
              const hay = `${p.slug || ''} ${p.name || ''} ${p.targetWebsiteName || ''}`.toLowerCase();
              return hay.includes(brand.id);
            });
            const checkoutTarget = matchedProduct ? `/pay/${matchedProduct.slug || matchedProduct.id}` : `/pay/${brand.slug}`;
            return (
            <article
              key={brand.id}
              className="group rounded-2xl bg-white border border-[#ded7ef] overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-xl hover:border-[#5633c3]/40 transition-all duration-300 hover:-translate-y-1 min-w-0"
            >
              <div>
                {/* Clickable Real Website Preview Image */}
                <a
                  href={brand.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block relative aspect-[16/9] w-full overflow-hidden bg-[#100b19] border-b border-[#ece7f6]"
                  aria-label={`Visit ${brand.name} at ${brand.domain}`}
                >
                  <img
                    src={brand.image}
                    alt={`${brand.name} — ${brand.tagline}`}
                    loading="lazy"
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#100b19]/85 backdrop-blur-sm border border-white/15 text-white text-[10px] font-semibold">
                    Operated by Grocave
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#100b19] text-[11px] font-bold shadow-md">
                    <span>{brand.domain}</span>
                    <ExternalLink size={11} />
                  </span>
                </a>

                <div className="p-5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5633c3] mb-1">
                    {brand.category}
                  </div>
                  <h3 className="text-xl font-bold text-[#100b19]">{brand.name}</h3>
                  <p className="text-xs sm:text-sm text-[#595266] mt-1.5 leading-relaxed">
                    {brand.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3.5">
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
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#ece7f6] flex items-center justify-between gap-2 text-xs">
                <a
                  href={brand.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#5633c3] hover:bg-[#4321a4] text-white font-bold transition-colors"
                >
                  <Globe size={13} className="flex-shrink-0" />
                  <span>Visit {brand.name}</span>
                  <ExternalLink size={12} className="flex-shrink-0" />
                </a>
                <Link
                  to={checkoutTarget}
                  className="inline-flex items-center gap-1 font-bold text-[#5633c3] hover:underline flex-shrink-0"
                >
                  <span>Checkout</span>
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            </article>
            );
          })}
        </div>

        {/* Live Billing & Checkout Catalog (Synced from Railway PostgreSQL) */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-bold text-[#100b19]">
            Live Plans &amp; Centralized Checkout
          </h3>
          <span className="text-xs text-[#595266]">Billed under GROCAVE</span>
        </div>

        {products === null && <p role="status">Loading portfolio…</p>}
        {products?.length === 0 && <p>There are no public products listed at the moment.</p>}
        <div className="product-grid">
          {products?.map((product, index) => {
            const Icon = pickProductIcon(product, index);
            const previewImg = pickProductImage(product);
            const hasPrice = Number(product.price) > 0 && product.acceptPayments !== false;
            const price = Number(product.price).toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
              minimumFractionDigits: 0
            });
            const domain = cleanDomain(product.targetWebsiteUrl);
            const hasExternalSite = Boolean(product.targetWebsiteUrl && domain && domain !== 'grocave.online');

            return (
              <article className="product-card" key={product.id}>
                {previewImg ? (
                  hasExternalSite ? (
                    <a
                      href={product.targetWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative aspect-[16/9] w-full overflow-hidden bg-[#100b19] border-b border-[#ece7f6]"
                      aria-label={`Open ${product.targetWebsiteName || product.name}`}
                    >
                      <img
                        src={previewImg}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-[1.03]"
                      />
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#100b19] text-[11px] font-bold shadow">
                        <span>{domain}</span>
                        <ExternalLink size={11} />
                      </span>
                    </a>
                  ) : (
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#100b19] border-b border-[#ece7f6]">
                      <img
                        src={previewImg}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  )
                ) : (
                  <div className="product-mark" aria-hidden="true">
                    <div className="product-rings" />
                    <div className="product-emblem"><Icon size={37} strokeWidth={1.45} /></div>
                    <span className="product-signal"><Activity size={19} /></span>
                  </div>
                )}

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
                      {hasExternalSite && (
                        <a
                          href={product.targetWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#5633c3] hover:underline"
                        >
                          <span>Visit {domain}</span>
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
