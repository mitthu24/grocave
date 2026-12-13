import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Activity, Box, CreditCard, Layers3, Workflow } from 'lucide-react';
import { getPublicProducts, fetchProductsLive } from '../data/commerceStore';

const icons = [Layers3, Workflow, Box];

export default function ProductsShowcase() {
  const [products, setProducts] = useState(null);

  useEffect(() => {
    let active = true;
    fetchProductsLive({ publicOnly: true }).then(({ products }) => {
      if (active) setProducts(products);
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
          <p>Find the software and services available across the Grocave portfolio.</p>
        </div>
        {products === null && <p role="status">Loading portfolio…</p>}
        {products?.length === 0 && <p>There are no public products listed at the moment.</p>}
        <div className="product-grid">
          {products?.map((product, index) => {
            const Icon = product.paymentType === 'member_fee' ? CreditCard : icons[index % icons.length];
            const hasPrice = Number(product.price) > 0 && product.acceptPayments !== false;
            const price = Number(product.price).toLocaleString('en-IN', {
              style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0,
            });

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
                    {hasPrice && <p className="product-price"><strong>{price}</strong> <span>· {product.billingCycle}</span></p>}
                    <Link className="simple-link" to={hasPrice ? `/pay/${product.slug || product.id}` : '/contact'}>
                      {hasPrice ? 'View checkout' : 'Request information'} <ArrowUpRight size={16} />
                    </Link>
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
