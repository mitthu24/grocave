import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { COMPANY_INFO } from '../data/companyData';
import { getPublicProducts, fetchProductsLive } from '../data/commerceStore';
import {
  Sparkles,
  ArrowRight,
  Layers,
  MessageSquare,
  ShieldCheck,
  Globe,
  ShoppingBag,
  CreditCard,
  IndianRupee
} from 'lucide-react';

export default function ProductsShowcase({ onOpenContact }) {
  const [products, setProducts] = useState([]);
  const productIcons = [Globe, Layers, MessageSquare, ShieldCheck];

  useEffect(() => {
    let active = true;
    const syncProducts = async () => {
      const { products: liveProducts } = await fetchProductsLive({ publicOnly: true });
      if (active) setProducts(liveProducts);
    };
    syncProducts();
    const handleLocalUpdate = () => setProducts(getPublicProducts());
    window.addEventListener('grocave_products_updated', handleLocalUpdate);
    return () => {
      active = false;
      window.removeEventListener('grocave_products_updated', handleLocalUpdate);
    };
  }, []);

  return (
    <section className="py-16 sm:py-24 bg-[#0d0d14] relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 sm:mb-16 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6A00FF]/15 border border-[#6A00FF]/30 text-[#b992ff] text-xs font-bold uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Grocave Proprietary Ecosystem</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Turnkey Software Platforms <br />
              <span className="text-gradient-purple">Ready For Instant Activation.</span>
            </h2>
          </div>
          <div className="max-w-md space-y-2">
            <p className="text-sm text-gray-400">
              Subscribe directly through GROCAVE's mother-company unified billing hub via Razorpay, PayU India, or UPI — and receive instant automated access across our software platforms.
            </p>
            <div className="inline-flex items-center gap-2 text-[11px] text-emerald-400 font-semibold">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Razorpay • PayU India • Direct UPI & QR • GST Invoices</span>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {products.map((product, idx) => {
            const Icon = productIcons[idx % productIcons.length] || Layers;
            const hasPrice = Number(product.price) > 0 && product.acceptPayments !== false;

            return (
              <div 
                key={product.id || idx}
                className="rounded-2xl bg-gradient-to-b from-[#181826] to-[#10101a] border border-white/10 p-6 sm:p-7 flex flex-col justify-between hover:border-[#6A00FF]/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#6A00FF]/20"
              >
                <div>
                  {/* Status & Destination Platform Header */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#6A00FF]/20 flex items-center justify-center text-[#b992ff] flex-shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col items-end gap-1 min-w-0">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {product.status}
                      </span>
                      {product.targetWebsiteName && (
                        <span className="text-[10px] text-gray-400 truncate max-w-[160px]">
                          Platform: <strong className="text-gray-200">{product.targetWebsiteName}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Name and Tagline */}
                  <h3 className="text-xl font-bold text-white mb-1">{product.name}</h3>
                  <div className="text-xs text-[#a855f7] font-medium mb-3">{product.tagline}</div>

                  {/* Pricing Display */}
                  {hasPrice && (
                    <div className="mb-4 p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-white font-display flex items-center">
                          <IndianRupee className="w-4 h-4 text-[#a855f7]" />
                          {Number(product.price).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] text-gray-400">/ {product.billingCycle}</span>
                      </div>
                      {Number(product.originalPrice) > Number(product.price) && (
                        <span className="text-xs text-gray-500 line-through font-mono">
                          ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  )}
                  
                  {/* Description */}
                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-5">
                    {product.description}
                  </p>

                  {/* Tags */}
                  {product.tags && product.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {product.tags.map((tag, tIdx) => (
                        <span 
                          key={tIdx}
                          className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[11px] text-gray-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Metric & Payment CTA */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] text-gray-400 uppercase font-semibold">Key Highlight</div>
                      <div className="text-xs font-bold text-emerald-400 font-mono truncate">{product.metrics}</div>
                    </div>
                    <button
                      onClick={onOpenContact}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-[11px] font-semibold transition-colors flex-shrink-0"
                    >
                      Book Demo
                    </button>
                  </div>

                  {hasPrice ? (
                    <Link
                      to={`/pay/${product.slug || product.id}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white font-bold text-xs shadow-md shadow-[#6A00FF]/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Pay Now & Unlock Access</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <button
                      onClick={onOpenContact}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#6A00FF]/20 hover:bg-[#6A00FF] text-[#b992ff] hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <span>Request Enterprise Quote</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>

        {/* Banner with Grocave Motto */}
        <div className="mt-12 rounded-2xl bg-gradient-to-r from-[#6A00FF]/15 via-[#8B3DFF]/15 to-transparent border border-[#6A00FF]/30 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-mono font-bold text-[#b992ff] uppercase tracking-wider mb-1">
              {COMPANY_INFO.subTagline}
            </div>
            <h4 className="text-lg sm:text-xl font-bold text-white">
              Need a bespoke system engineered for your specific workflows?
            </h4>
          </div>
          <button
            onClick={onOpenContact}
            className="flex-shrink-0 px-6 py-3 rounded-xl bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-gray-100 transition-colors shadow-lg active:scale-95"
          >
            Discuss Custom Deployment
          </button>
        </div>

      </div>
    </section>
  );
}
