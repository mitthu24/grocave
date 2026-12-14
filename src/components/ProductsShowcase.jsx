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

function findMatchingBrand(product) {
  const hay = `${product.slug || ''} ${product.name || ''} ${product.targetWebsiteName || ''} ${product.targetWebsiteUrl || ''}`.toLowerCase();
  return SUBSIDIARY_BRANDS.find((b) => hay.includes(b.id)) || null;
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

  // Single unified catalog: live Railway DB products + any official brand not already listed
  const catalogItems = React.useMemo(() => {
    const live = Array.isArray(products) ? products : [];
    const presentBrands = new Set(
      live.map((p) => findMatchingBrand(p)?.id).filter(Boolean)
    );
    const missingBrands = SUBSIDIARY_BRANDS.filter((b) => !presentBrands.has(b.id)).map((brand) => ({
      id: `brand_${brand.id}`,
      slug: brand.slug,
      name: `${brand.name} — ${brand.tagline}`,
      category: brand.category,
      description: brand.description,
      imageUrl: brand.image,
      targetWebsiteName: brand.name,
      targetWebsiteUrl: brand.url,
      price: 0,
      acceptPayments: false,
      isBrandFallback: true
    }));
    return products === null ? [] : [...live, ...missingBrands];
  }, [products]);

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

        {products === null && <p role="status">Loading portfolio…</p>}
        {products !== null && catalogItems.length === 0 && (
          <p>There are no public products listed at the moment.</p>
        )}

        <div className="product-grid">
          {catalogItems.map((product, index) => {
            const matchedBrand = findMatchingBrand(product);
            const Icon = pickProductIcon(product, index);
            const previewImg = pickProductImage(product) || matchedBrand?.image || '';
            const externalUrl = product.targetWebsiteUrl || matchedBrand?.url || '';
            const domain = cleanDomain(externalUrl);
            const hasExternalSite = Boolean(externalUrl && domain && domain !== 'grocave.online');
            const hasPrice = Number(product.price) > 0 && product.acceptPayments !== false;
            const price = Number(product.price).toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
              minimumFractionDigits: 0
            });

            return (
              <article className="product-card" key={product.id}>
                {previewImg ? (
                  hasExternalSite ? (
                    <a
                      href={externalUrl}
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
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#100b19]/85 backdrop-blur-sm border border-white/15 text-white text-[10px] font-semibold">
                        Operated by Grocave
                      </span>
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
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                      {hasExternalSite && (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#5633c3] hover:bg-[#4321a4] text-white text-xs font-bold transition-colors"
                        >
                          <Globe size={13} className="flex-shrink-0" />
                          <span>Visit {matchedBrand?.name || domain}</span>
                          <ExternalLink size={12} className="flex-shrink-0" />
                        </a>
                      )}
                      <Link className="simple-link" to={hasPrice ? `/pay/${product.slug || product.id}` : '/contact'}>
                        {hasPrice ? 'View checkout' : 'Request information'} <ArrowUpRight size={16} />
                      </Link>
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
