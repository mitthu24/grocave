// Grocave Mother-Company Commerce, Multi-Website Products & Payment Hub Store
// Syncs live with Railway PostgreSQL via Vercel Serverless APIs (/api/*)
// with graceful fallback to localStorage only when DB is not yet configured.

const PRODUCTS_STORAGE_KEY = 'grocave_products_v2';
const GATEWAYS_STORAGE_KEY = 'grocave_payment_gateways_v2';
const ORDERS_STORAGE_KEY = 'grocave_orders_v2';

function generateSecret(prefix = 'whsec') {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < 28; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}_${out}`;
}

export function slugifyProduct(name) {
  return (
    (name || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'product'
  );
}

const INITIAL_PRODUCTS = [
  {
    id: 'prod_repsetu_pro',
    slug: 'repsetu-pro',
    name: 'RepSetu Gym OS — Pro',
    tagline: 'Complete Gym & Fitness Management Cloud Platform',
    description:
      'Operating system for modern gyms, fitness studios, and personal trainers. Includes member management, selfie attendance punch, automated WhatsApp dues alerts, and digital GST receipts.',
    metrics: '30-Day Trial • Instant Cloud Access',
    status: 'Live & Deployed',
    category: 'Subsidiary SaaS',
    paymentType: 'gym_subscription',
    allowDynamicAmount: true,
    tags: ['Gym Management', 'Selfie Attendance', 'WhatsApp Dues'],
    price: 2999,
    originalPrice: 4999,
    billingCycle: 'Yearly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'RepSetu',
    targetWebsiteUrl: 'https://repsetu.online',
    webhookUrl: 'https://repsetu.online/api/grocave-payment-webhook',
    returnUrl: 'https://repsetu.online/payment-success',
    planCode: 'repsetu_pro_yearly',
    webhookSecret: 'whsec_repsetu_gcv_9f8a7b6c5d4e3f2a1b0c',
    createdAt: '2026-06-29T10:00:00Z'
  },
  {
    id: 'prod_repsetu_member_fee',
    slug: 'repsetu-member-fee',
    name: 'RepSetu Gym Membership & Fee Payment',
    tagline: 'Online Gym Fee Collection for RepSetu Partner Gyms',
    description:
      'Pay your gym membership, renewal, personal training, or pending dues securely online via GROCAVE Mother-Company Payment Hub. Access activates immediately in your gym portal after payment.',
    metrics: 'Instant Member Activation • Digital Receipt',
    status: 'Live & Deployed',
    category: 'Gym Member Billing',
    paymentType: 'member_fee',
    allowDynamicAmount: true,
    tags: ['Gym Membership', 'Instant Activation', 'UPI & Cards'],
    price: 1500,
    originalPrice: 0,
    billingCycle: 'One-Time',
    gstRate: 0,
    showOnWebsite: false,
    acceptPayments: true,
    targetWebsiteName: 'RepSetu',
    targetWebsiteUrl: 'https://repsetu.online',
    webhookUrl: 'https://repsetu.online/api/grocave-payment-webhook',
    returnUrl: 'https://repsetu.online/payment-success',
    planCode: 'repsetu_member_fee',
    webhookSecret: 'whsec_repsetu_gcv_9f8a7b6c5d4e3f2a1b0c',
    createdAt: '2026-06-30T10:00:00Z'
  },
  {
    id: 'prod_hrhisab',
    slug: 'hrhisab',
    name: 'HrHisab — HRMS & Payroll Platform',
    tagline: 'The complete people platform for Indian companies',
    description:
      'HrHisab is the complete people platform built for Indian companies — hiring, attendance, shift tracking, automated payroll, PF, ESI compliance, and employee self-service app in one workspace.',
    metrics: 'hrhisab.online',
    status: 'Live & Deployed',
    category: 'HRMS & Payroll SaaS',
    paymentType: 'saas_subscription',
    allowDynamicAmount: true,
    tags: ['Payroll, PF & ESI', 'Attendance & Leave', 'Employee App'],
    price: 999,
    originalPrice: 1999,
    billingCycle: 'Monthly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'HrHisab',
    targetWebsiteUrl: 'https://www.hrhisab.online',
    webhookUrl: 'https://api.hrhisab.online/api/grocave-payment-webhook',
    returnUrl: 'https://www.hrhisab.online/payment-success',
    planCode: 'hrhisab_pro_monthly',
    webhookSecret: 'whsec_hrhisab_gcv_4a5b6c7d8e9f0a1b2c3d',
    createdAt: '2026-07-01T10:00:00Z'
  },
  {
    id: 'prod_awaslok',
    slug: 'awaslok',
    name: 'AwasLok — PG & Hostel Management',
    tagline: 'Property, PG & hostel management made simple',
    description:
      'Track vacant beds, onboard tenants, verify UPI rent payments, send automated rent reminders, and issue digital receipts with AwasLok PG and hostel management software for India.',
    metrics: 'awaslok.online',
    status: 'Live & Deployed',
    category: 'PG & Hostel Management SaaS',
    paymentType: 'saas_subscription',
    allowDynamicAmount: true,
    tags: ['Vacant Bed Tracking', 'UPI Rent Verification', 'Digital Receipts'],
    price: 999,
    originalPrice: 1999,
    billingCycle: 'Monthly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'AwasLok',
    targetWebsiteUrl: 'https://awaslok.online',
    webhookUrl: 'https://awaslok.online/api/grocave-payment-webhook',
    returnUrl: 'https://awaslok.online/payment-success',
    planCode: 'awaslok_pro_monthly',
    webhookSecret: 'whsec_awaslok_gcv_8e7d6c5b4a3f2e1d0c9b',
    createdAt: '2026-07-02T10:00:00Z'
  },
  {
    id: 'prod_coreflow',
    slug: 'grocave-coreflow',
    name: 'Grocave CoreFlow™',
    tagline: 'Enterprise Operations & Inventory Intelligence',
    description:
      'An all-in-one business management engine that eliminates inventory stockouts, synchronizes multi-warehouse logistics, and automates GST invoicing in real-time.',
    metrics: '42% Reduction in Operating Costs',
    status: 'Live & Deployed',
    category: 'Proprietary ERP',
    paymentType: 'product_purchase',
    allowDynamicAmount: false,
    tags: ['Inventory Intelligence', 'GST Automation', 'Multi-Store Sync'],
    price: 14999,
    originalPrice: 19999,
    billingCycle: 'Yearly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'CoreFlow Cloud',
    targetWebsiteUrl: 'https://coreflow.grocave.online',
    webhookUrl: 'https://coreflow.grocave.online/api/webhooks/grocave',
    returnUrl: 'https://coreflow.grocave.online/onboarding/activate',
    planCode: 'coreflow_business_annual',
    webhookSecret: 'whsec_coreflow_gcv_7a6b5c4d3e2f1a0b9c8d',
    createdAt: '2026-07-10T10:00:00Z'
  },
  {
    id: 'prod_omnipulse',
    slug: 'grocave-omnipulse',
    name: 'Grocave OmniPulse™',
    tagline: 'Customer Engagement & WhatsApp Automation Engine',
    description:
      'Unifies multi-channel customer communications, automated transactional updates via Meta WhatsApp Cloud API, and ticketing into one ultra-fast dashboard.',
    metrics: '3.8x Faster Support Resolution',
    status: 'Live & Deployed',
    category: 'Communication SaaS',
    paymentType: 'product_purchase',
    allowDynamicAmount: false,
    tags: ['WhatsApp API', 'CRM Telemetry', 'Automated Ticketing'],
    price: 4999,
    originalPrice: 6999,
    billingCycle: 'Monthly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'OmniPulse Portal',
    targetWebsiteUrl: 'https://omnipulse.grocave.online',
    webhookUrl: 'https://omnipulse.grocave.online/api/webhooks/grocave',
    returnUrl: 'https://omnipulse.grocave.online/workspace/activate',
    planCode: 'omnipulse_growth_monthly',
    webhookSecret: 'whsec_omnipulse_gcv_1c2d3e4f5a6b7c8d9e0f',
    createdAt: '2026-08-01T10:00:00Z'
  },
  {
    id: 'prod_cloudshield',
    slug: 'grocave-cloudshield',
    name: 'Grocave CloudShield™',
    tagline: 'Compliance, Audit & Security Telemetry',
    description:
      'Automated audit logs, Indian DPDP Act 2023 & GDPR compliance monitoring, and real-time vulnerability detection for modern software platforms.',
    metrics: '100% Audit Readiness',
    status: 'Enterprise Tier',
    category: 'Security & Compliance',
    paymentType: 'product_purchase',
    allowDynamicAmount: false,
    tags: ['DPDP 2023 Compliance', 'Role Security', 'Audit Telemetry'],
    price: 9999,
    originalPrice: 12999,
    billingCycle: 'Quarterly',
    gstRate: 18,
    showOnWebsite: true,
    acceptPayments: true,
    targetWebsiteName: 'CloudShield Suite',
    targetWebsiteUrl: 'https://cloudshield.grocave.online',
    webhookUrl: 'https://cloudshield.grocave.online/api/webhooks/grocave',
    returnUrl: 'https://cloudshield.grocave.online/activate',
    planCode: 'cloudshield_enterprise_qtr',
    webhookSecret: 'whsec_cloudshield_gcv_5e4f3a2b1c0d9e8f7a6b',
    createdAt: '2026-08-15T10:00:00Z'
  }
];

const INITIAL_GATEWAYS = {
  razorpay: {
    enabled: true,
    mode: 'test',
    keyId: '',
    keySecret: '',
    displayName: 'Razorpay',
    subtitle: 'UPI, Credit/Debit Cards, NetBanking & Wallets'
  },
  payu: {
    enabled: true,
    mode: 'test',
    merchantKey: '',
    merchantSalt: '',
    displayName: 'PayU India',
    subtitle: 'PayUBiz UPI, Cards, EMI & Instant Banking'
  },
  upi_direct: {
    enabled: true,
    upiId: '7371005525@ybl',
    merchantName: 'GROCAVE',
    displayName: 'Direct UPI & QR',
    subtitle: 'Zero-fee instant scan via GPay, PhonePe, Paytm & BHIM'
  },
  other_upi: {
    enabled: true,
    provider: 'PhonePe PG / Cashfree UPI',
    merchantId: '',
    clientId: '',
    clientSecret: '',
    mode: 'test',
    displayName: 'PhonePe PG / Cashfree',
    subtitle: 'High-success UPI Intent & Corporate Payment Gateway'
  }
};

export function initCommerceStore() {
  if (typeof window === 'undefined') return;
  if (!localStorage.getItem(PRODUCTS_STORAGE_KEY)) {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
  }
  if (!localStorage.getItem(GATEWAYS_STORAGE_KEY)) {
    localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(INITIAL_GATEWAYS));
  }
  if (!localStorage.getItem(ORDERS_STORAGE_KEY)) {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([]));
  }
}

// ----------------- LOCAL READ HELPERS (FAST FALLBACK) -----------------

export function getProducts() {
  initCommerceStore();
  if (typeof window === 'undefined') return INITIAL_PRODUCTS;
  try {
    return JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]');
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export function getPublicProducts() {
  return getProducts().filter((p) => p.showOnWebsite !== false);
}

export function getProductByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const target = decodeURIComponent(idOrSlug).toLowerCase();
  const products = getProducts();
  return (
    products.find(
      (p) => p.id.toLowerCase() === target || (p.slug && p.slug.toLowerCase() === target)
    ) || null
  );
}

export function getGatewayConfig() {
  initCommerceStore();
  if (typeof window === 'undefined') return INITIAL_GATEWAYS;
  try {
    const stored = JSON.parse(localStorage.getItem(GATEWAYS_STORAGE_KEY) || '{}');
    return {
      razorpay: { ...INITIAL_GATEWAYS.razorpay, ...(stored.razorpay || {}) },
      payu: { ...INITIAL_GATEWAYS.payu, ...(stored.payu || {}) },
      upi_direct: { ...INITIAL_GATEWAYS.upi_direct, ...(stored.upi_direct || {}) },
      other_upi: { ...INITIAL_GATEWAYS.other_upi, ...(stored.other_upi || {}) }
    };
  } catch {
    return INITIAL_GATEWAYS;
  }
}

export function getOrders() {
  initCommerceStore();
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

// ----------------- LIVE RAILWAY POSTGRESQL API SYNC -----------------

export async function fetchProductsLive({ publicOnly = false } = {}) {
  try {
    const res = await fetch(`/api/products${publicOnly ? '?publicOnly=true' : ''}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && Array.isArray(data.products)) {
        if (!publicOnly) {
          localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(data.products));
        }
        return { dbConnected: true, products: data.products };
      }
    }
  } catch {
    // Fallback to local
  }
  return {
    dbConnected: false,
    products: publicOnly ? getPublicProducts() : getProducts()
  };
}

export async function fetchProductLive(idOrSlug) {
  try {
    const res = await fetch(
      `/api/products?slug=${encodeURIComponent(idOrSlug)}&publicOnly=true`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected) {
        return { dbConnected: true, product: data.product || null };
      }
    }
  } catch {
    // Fallback to local
  }
  return { dbConnected: false, product: getProductByIdOrSlug(idOrSlug) };
}

export async function createProductLive(productInput) {
  try {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productInput)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && data.product) {
        const list = [data.product, ...getProducts().filter((p) => p.id !== data.product.id)];
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: list }));
        return { dbConnected: true, product: data.product };
      }
    }
  } catch {
    // Local fallback
  }

  // Local fallback
  initCommerceStore();
  const products = getProducts();
  const baseSlug = slugifyProduct(productInput.slug || productInput.name);
  const finalSlug = products.some((p) => p.slug === baseSlug)
    ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
    : baseSlug;

  const newProduct = {
    id: 'prod_' + Date.now().toString(36),
    slug: finalSlug,
    name: (productInput.name || 'Untitled Software Product').trim(),
    tagline: (productInput.tagline || 'Enterprise SaaS Solution').trim(),
    description: (productInput.description || '').trim(),
    metrics: (productInput.metrics || 'Instant Activation').trim(),
    status: productInput.status || 'Live & Deployed',
    category: (productInput.category || 'Subsidiary SaaS').trim(),
    paymentType: productInput.paymentType || 'product_purchase',
    allowDynamicAmount: Boolean(productInput.allowDynamicAmount),
    tags: Array.isArray(productInput.tags)
      ? productInput.tags
      : String(productInput.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    price: Number(productInput.price) || 0,
    originalPrice: Number(productInput.originalPrice) || 0,
    billingCycle: productInput.billingCycle || 'One-Time',
    gstRate: productInput.gstRate !== undefined ? Number(productInput.gstRate) : 18,
    showOnWebsite: productInput.showOnWebsite !== false,
    acceptPayments: productInput.acceptPayments !== false,
    targetWebsiteName: (productInput.targetWebsiteName || 'Grocave Platform').trim(),
    targetWebsiteUrl: (productInput.targetWebsiteUrl || 'https://grocave.online').trim(),
    webhookUrl: (productInput.webhookUrl || '').trim(),
    returnUrl: (productInput.returnUrl || '').trim(),
    planCode: (productInput.planCode || finalSlug.replace(/-/g, '_')).trim(),
    webhookSecret: productInput.webhookSecret || generateSecret('whsec'),
    upiId: (productInput.upiId || '').trim(),
    upiMerchantName: (productInput.upiMerchantName || '').trim(),
    createdAt: new Date().toISOString()
  };

  products.unshift(newProduct);
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: products }));
  return { dbConnected: false, product: newProduct };
}

export async function updateProductLive(productId, updates) {
  try {
    const res = await fetch('/api/products', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: productId, ...updates })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && data.product) {
        const list = getProducts().map((p) => (p.id === productId ? data.product : p));
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: list }));
        return { dbConnected: true, product: data.product };
      }
    }
  } catch {
    // Local fallback
  }

  initCommerceStore();
  const products = getProducts();
  const idx = products.findIndex((p) => p.id === productId);
  if (idx === -1) return { dbConnected: false, product: null };

  const normalizedTags =
    updates.tags !== undefined
      ? Array.isArray(updates.tags)
        ? updates.tags
        : String(updates.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
      : products[idx].tags;

  products[idx] = {
    ...products[idx],
    ...updates,
    tags: normalizedTags,
    price: updates.price !== undefined ? Number(updates.price) : products[idx].price,
    originalPrice:
      updates.originalPrice !== undefined
        ? Number(updates.originalPrice)
        : products[idx].originalPrice,
    gstRate: updates.gstRate !== undefined ? Number(updates.gstRate) : products[idx].gstRate,
    updatedAt: new Date().toISOString()
  };

  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: products }));
  return { dbConnected: false, product: products[idx] };
}

export async function toggleProductVisibilityLive(product) {
  return updateProductLive(product.id, { showOnWebsite: product.showOnWebsite === false });
}

export async function deleteProductLive(productId) {
  try {
    await fetch(`/api/products?id=${encodeURIComponent(productId)}`, { method: 'DELETE' });
  } catch {
    // Ignore
  }
  const products = getProducts().filter((p) => p.id !== productId);
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: products }));
  return true;
}

// ----------------- PAYMENT GATEWAYS LIVE SYNC -----------------

export async function fetchGatewaysLive({ publicOnly = false } = {}) {
  try {
    const res = await fetch(`/api/gateways${publicOnly ? '?publicOnly=true' : ''}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && data.gateways) {
        if (!publicOnly) {
          localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(data.gateways));
        }
        return { dbConnected: true, gateways: data.gateways };
      }
    }
  } catch {
    // Fallback
  }
  return { dbConnected: false, gateways: getGatewayConfig() };
}

export async function saveGatewaysLive(config) {
  localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(config));
  try {
    const res = await fetch('/api/gateways', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gateways: config })
    });
    if (res.ok) {
      const data = await res.json();
      window.dispatchEvent(new CustomEvent('grocave_gateways_updated', { detail: config }));
      return { dbConnected: Boolean(data.dbConnected), gateways: data.gateways || config };
    }
  } catch {
    // Fallback
  }
  window.dispatchEvent(new CustomEvent('grocave_gateways_updated', { detail: config }));
  return { dbConnected: false, gateways: config };
}

// ----------------- CHECKOUT SESSIONS LIVE SYNC -----------------

export async function fetchCheckoutSessionLive(sessionId) {
  if (!sessionId) return null;
  try {
    const res = await fetch(`/api/create-checkout-session?session=${encodeURIComponent(sessionId)}`, {
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      return data.session || null;
    }
  } catch {
    // Ignore
  }
  return null;
}

// ----------------- ORDERS & WEBHOOK LEDGER LIVE SYNC -----------------

export async function fetchOrdersLive() {
  try {
    const res = await fetch('/api/orders', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && Array.isArray(data.orders)) {
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(data.orders));
        return { dbConnected: true, orders: data.orders };
      }
    }
  } catch {
    // Fallback
  }
  return { dbConnected: false, orders: getOrders() };
}

export async function createOrderLive(orderInput) {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderInput)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && data.order) {
        const list = [data.order, ...getOrders().filter((o) => o.id !== data.order.id)];
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('grocave_orders_updated', { detail: list }));
        return data.order;
      }
    }
  } catch {
    // Fallback to local
  }

  initCommerceStore();
  const orders = getOrders();
  const rand = Math.floor(100000 + Math.random() * 900000);
  const year = new Date().getFullYear();
  const tokenSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
  const planPrefix = (orderInput.planCode || 'PRO').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const paymentType = orderInput.paymentType || 'product_purchase';

  const newOrder = {
    id: `ORD-GCV-${rand}`,
    invoiceNo: `INV-GCV-${year}-${String(orders.length + 101).padStart(4, '0')}`,
    productId: orderInput.productId,
    productSlug: orderInput.productSlug || '',
    productName: orderInput.productName,
    planCode: orderInput.planCode || 'standard',
    paymentType,
    targetWebsiteName: orderInput.targetWebsiteName || 'Grocave Platform',
    targetWebsiteUrl: orderInput.targetWebsiteUrl || 'https://grocave.online',
    webhookUrl: orderInput.webhookUrl || '',
    webhookSecret: orderInput.webhookSecret || '',
    returnUrl: orderInput.returnUrl || '',
    gymId: orderInput.gymId || '',
    gymName: orderInput.gymName || '',
    gymOwnerEmail: orderInput.gymOwnerEmail || '',
    externalUserId: orderInput.externalUserId || '',
    externalReferenceId: orderInput.externalReferenceId || '',
    settlementStatus: paymentType === 'member_fee' ? 'pending_payout' : 'not_applicable',
    customerName: orderInput.customerName || 'Customer',
    customerEmail: orderInput.customerEmail || '',
    customerPhone: orderInput.customerPhone || '',
    customerGstin: orderInput.customerGstin || '',
    baseAmount: Number(orderInput.baseAmount) || 0,
    gstAmount: Number(orderInput.gstAmount) || 0,
    totalAmount: Number(orderInput.totalAmount) || 0,
    currency: 'INR',
    gateway: orderInput.gateway || 'razorpay',
    gatewayPaymentId: orderInput.gatewayPaymentId || '',
    utrNumber: orderInput.utrNumber || '',
    status: orderInput.status || 'paid',
    failureReason: orderInput.failureReason || '',
    accessToken: `GCV-ACC-${planPrefix}-${tokenSuffix}`,
    webhookStatus: orderInput.webhookUrl ? 'queued' : 'not_configured',
    webhookLogs: [],
    createdAt: new Date().toISOString(),
    paidAt: orderInput.status === 'paid' ? new Date().toISOString() : null
  };

  orders.unshift(newOrder);
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  window.dispatchEvent(new CustomEvent('grocave_orders_updated', { detail: orders }));
  return newOrder;
}

export async function updateOrderLive(orderId, updates) {
  try {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, ...updates })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.dbConnected && data.order) {
        const list = getOrders().map((o) => (o.id === orderId ? data.order : o));
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('grocave_orders_updated', { detail: list }));
        return data.order;
      }
    }
  } catch {
    // Fallback
  }

  const orders = getOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;
  orders[idx] = { ...orders[idx], ...updates, updatedAt: new Date().toISOString() };
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  window.dispatchEvent(new CustomEvent('grocave_orders_updated', { detail: orders }));
  return orders[idx];
}

export async function dispatchProvisioningWebhook(order, productOverride = null) {
  const webhookUrl = order.webhookUrl || productOverride?.webhookUrl || '';
  const webhookSecret = order.webhookSecret || productOverride?.webhookSecret || '';

  const isFailed = order.status === 'failed';
  const payload = {
    event: isFailed ? 'payment.failed' : 'payment.succeeded',
    motherCompany: 'GROCAVE',
    motherCompanyGstin: '10BHSPM4951N1ZU',
    orderId: order.id,
    invoiceNo: order.invoiceNo,
    paymentMode: 'online',
    paymentType: order.paymentType || 'product_purchase',
    gateway: order.gateway,
    gatewayPaymentId: order.gatewayPaymentId || order.utrNumber || order.id,
    status: order.status || 'paid',
    failureReason: isFailed ? order.failureReason || 'Payment failed or declined' : null,
    amountPaidInr: isFailed ? 0 : order.totalAmount,
    attemptedAmountInr: order.totalAmount,
    baseAmountInr: order.baseAmount,
    gstAmountInr: order.gstAmount,
    currency: 'INR',
    product: {
      id: order.productId,
      slug: order.productSlug,
      name: order.productName,
      planCode: order.planCode
    },
    gymContext: order.gymId || order.gymName
      ? {
          gymId: order.gymId || null,
          gymName: order.gymName || null,
          gymOwnerEmail: order.gymOwnerEmail || null,
          externalReferenceId: order.externalReferenceId || null,
          settlementStatus: isFailed ? 'not_applicable' : order.settlementStatus || 'pending_payout'
        }
      : null,
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      gstin: order.customerGstin || null,
      externalUserId: order.externalUserId || null
    },
    accessGrant: {
      granted: !isFailed,
      autoActivate: !isFailed,
      accessToken: isFailed ? null : order.accessToken,
      targetWebsite: order.targetWebsiteUrl,
      issuedAt: new Date().toISOString()
    }
  };

  if (!webhookUrl) {
    const log = {
      timestamp: new Date().toISOString(),
      statusCode: 0,
      message: 'No webhook URL configured. Access token issued for redirect handoff.',
      mode: 'redirect_only'
    };
    const updated = await updateOrderLive(order.id, {
      webhookStatus: 'not_configured',
      webhookLogs: [log, ...(order.webhookLogs || [])]
    });
    return { ok: true, status: 'not_configured', payload, order: updated || order, log };
  }

  try {
    const response = await fetch('/api/dispatch-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        webhookUrl,
        webhookSecret,
        payload
      })
    });

    if (response.ok) {
      const data = await response.json();
      const delivered = Boolean(data.delivered);
      const log = {
        timestamp: new Date().toISOString(),
        statusCode: data.statusCode || (delivered ? 200 : 502),
        message: delivered
          ? `Signed webhook delivered to ${webhookUrl} (Sig: ${String(data.signature || '').slice(0, 14)}...)`
          : `Target endpoint responded with HTTP ${data.statusCode || 'ERR'}: ${data.error || 'Verify endpoint is live'}`,
        mode: 'server_webhook',
        signature: data.signature || ''
      };
      const updated = await updateOrderLive(order.id, {
        webhookStatus: delivered ? 'delivered' : 'failed',
        webhookLogs: [log, ...(order.webhookLogs || [])]
      });
      return { ok: delivered, status: delivered ? 'delivered' : 'failed', payload, order: updated || order, log };
    }
  } catch {
    // Local Vite dev fallback
  }

  const simulatedLog = {
    timestamp: new Date().toISOString(),
    statusCode: 202,
    message: `Signed provisioning payload queued for ${webhookUrl} (instant redirect token active).`,
    mode: 'queued_local'
  };
  const updated = await updateOrderLive(order.id, {
    webhookStatus: 'simulated',
    webhookLogs: [simulatedLog, ...(order.webhookLogs || [])]
  });
  return { ok: true, status: 'simulated', payload, order: updated || order, log: simulatedLog };
}

export function buildSubsidiaryReturnUrl(order) {
  const base = (order.returnUrl || order.targetWebsiteUrl || '').trim();
  if (!base) return '';
  try {
    const url = new URL(base);
    url.searchParams.set('grocave_order', order.id);
    url.searchParams.set('invoice', order.invoiceNo);
    url.searchParams.set('status', order.status);
    url.searchParams.set('payment_mode', 'online');
    url.searchParams.set('payment_type', order.paymentType || 'product_purchase');
    url.searchParams.set('plan', order.planCode || '');
    if (order.status === 'failed') {
      url.searchParams.set('reason', order.failureReason || 'Payment failed');
    } else {
      url.searchParams.set('access_token', order.accessToken);
    }
    url.searchParams.set('amount', String(order.totalAmount || 0));
    if (order.customerEmail) url.searchParams.set('email', order.customerEmail);
    if (order.externalUserId) url.searchParams.set('user_id', order.externalUserId);
    if (order.gymId) url.searchParams.set('gym_id', order.gymId);
    if (order.externalReferenceId) url.searchParams.set('ref_id', order.externalReferenceId);
    return url.toString();
  } catch {
    return base;
  }
}
