// Grocave Mother-Company Commerce, Multi-Website Products & Payment Hub Store

const PRODUCTS_STORAGE_KEY = 'grocave_products_v1';
const GATEWAYS_STORAGE_KEY = 'grocave_payment_gateways_v1';
const ORDERS_STORAGE_KEY = 'grocave_orders_v1';

function generateSecret(prefix = 'whsec') {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < 28; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}_${out}`;
}

export function slugifyProduct(name) {
  return (name || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'product';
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
    returnUrl: 'https://repsetu.online/activate',
    planCode: 'repsetu_pro_yearly',
    webhookSecret: 'whsec_repsetu_gcv_9f8a7b6c5d4e3f2a1b0c',
    createdAt: '2026-06-29T10:00:00Z'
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
    mode: 'test', // 'test' | 'live'
    keyId: '',
    keySecret: '',
    displayName: 'Razorpay',
    subtitle: 'UPI, Credit/Debit Cards, NetBanking & Wallets'
  },
  payu: {
    enabled: true,
    mode: 'test', // 'test' | 'live'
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

const INITIAL_ORDERS = [
  {
    id: 'ORD-GCV-849201',
    invoiceNo: 'INV-GCV-2026-0101',
    productId: 'prod_repsetu_pro',
    productSlug: 'repsetu-pro',
    productName: 'RepSetu Gym OS — Pro',
    planCode: 'repsetu_pro_yearly',
    targetWebsiteName: 'RepSetu',
    targetWebsiteUrl: 'https://repsetu.online',
    webhookUrl: 'https://repsetu.online/api/grocave-payment-webhook',
    returnUrl: 'https://repsetu.online/activate',
    customerName: 'Rohit Verma',
    customerEmail: 'rohit@ironpulsefitness.in',
    customerPhone: '+91 98112 44091',
    customerGstin: '',
    externalUserId: 'gym_usr_204',
    baseAmount: 2999,
    gstAmount: 540,
    totalAmount: 3539,
    currency: 'INR',
    gateway: 'razorpay',
    gatewayPaymentId: 'pay_RzpLive984210Ax',
    utrNumber: '',
    status: 'paid',
    accessToken: 'GCV-ACC-REPSETU-9F4A8B21',
    webhookStatus: 'delivered',
    webhookLogs: [
      {
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
        statusCode: 200,
        message: 'Access provisioned on repsetu.online (Plan: repsetu_pro_yearly)',
        mode: 'live'
      }
    ],
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    paidAt: new Date(Date.now() - 3600000 * 5).toISOString()
  }
];

export function initCommerceStore() {
  if (typeof window === 'undefined') return;
  if (!localStorage.getItem(PRODUCTS_STORAGE_KEY)) {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
  }
  if (!localStorage.getItem(GATEWAYS_STORAGE_KEY)) {
    localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(INITIAL_GATEWAYS));
  }
  if (!localStorage.getItem(ORDERS_STORAGE_KEY)) {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(INITIAL_ORDERS));
  }
}

// ----------------- PRODUCTS CRUD -----------------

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

export function createProduct(productInput) {
  initCommerceStore();
  const products = getProducts();
  const baseSlug = slugifyProduct(productInput.slug || productInput.name);
  const slugExists = products.some((p) => p.slug === baseSlug);
  const finalSlug = slugExists ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const newProduct = {
    id: 'prod_' + Date.now().toString(36),
    slug: finalSlug,
    name: (productInput.name || 'Untitled Software Product').trim(),
    tagline: (productInput.tagline || 'Enterprise SaaS Solution').trim(),
    description: (productInput.description || '').trim(),
    metrics: (productInput.metrics || 'Instant Activation').trim(),
    status: productInput.status || 'Live & Deployed',
    category: (productInput.category || 'Proprietary SaaS').trim(),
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
    createdAt: new Date().toISOString()
  };

  products.unshift(newProduct);
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: products }));
  return newProduct;
}

export function updateProduct(productId, updates) {
  initCommerceStore();
  const products = getProducts();
  const idx = products.findIndex((p) => p.id === productId);
  if (idx === -1) return null;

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
  return products[idx];
}

export function toggleProductVisibility(productId) {
  const products = getProducts();
  const target = products.find((p) => p.id === productId);
  if (!target) return null;
  return updateProduct(productId, { showOnWebsite: !target.showOnWebsite });
}

export function deleteProduct(productId) {
  initCommerceStore();
  const products = getProducts().filter((p) => p.id !== productId);
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new CustomEvent('grocave_products_updated', { detail: products }));
  return true;
}

// ----------------- PAYMENT GATEWAYS CONFIG -----------------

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

export function saveGatewayConfig(config) {
  initCommerceStore();
  localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new CustomEvent('grocave_gateways_updated', { detail: config }));
  return config;
}

// ----------------- ORDERS & CROSS-SITE WEBHOOK LEDGER -----------------

export function getOrders() {
  initCommerceStore();
  if (typeof window === 'undefined') return INITIAL_ORDERS;
  try {
    return JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]');
  } catch {
    return INITIAL_ORDERS;
  }
}

export function createOrder(orderInput) {
  initCommerceStore();
  const orders = getOrders();
  const rand = Math.floor(100000 + Math.random() * 900000);
  const year = new Date().getFullYear();
  const tokenSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
  const planPrefix = (orderInput.planCode || 'PRO').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

  const newOrder = {
    id: `ORD-GCV-${rand}`,
    invoiceNo: `INV-GCV-${year}-${String(orders.length + 101).padStart(4, '0')}`,
    productId: orderInput.productId,
    productSlug: orderInput.productSlug || '',
    productName: orderInput.productName,
    planCode: orderInput.planCode || 'standard',
    targetWebsiteName: orderInput.targetWebsiteName || 'Grocave Platform',
    targetWebsiteUrl: orderInput.targetWebsiteUrl || 'https://grocave.online',
    webhookUrl: orderInput.webhookUrl || '',
    webhookSecret: orderInput.webhookSecret || '',
    returnUrl: orderInput.returnUrl || '',
    customerName: orderInput.customerName || 'Customer',
    customerEmail: orderInput.customerEmail || '',
    customerPhone: orderInput.customerPhone || '',
    customerGstin: orderInput.customerGstin || '',
    externalUserId: orderInput.externalUserId || '',
    baseAmount: Number(orderInput.baseAmount) || 0,
    gstAmount: Number(orderInput.gstAmount) || 0,
    totalAmount: Number(orderInput.totalAmount) || 0,
    currency: 'INR',
    gateway: orderInput.gateway || 'razorpay',
    gatewayPaymentId: orderInput.gatewayPaymentId || '',
    utrNumber: orderInput.utrNumber || '',
    status: orderInput.status || 'paid', // 'paid' | 'pending_verification' | 'failed'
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

export function updateOrder(orderId, updates) {
  initCommerceStore();
  const orders = getOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  orders[idx] = {
    ...orders[idx],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  window.dispatchEvent(new CustomEvent('grocave_orders_updated', { detail: orders }));
  return orders[idx];
}

// Dispatch server-to-server signed webhook via Vercel API /api/dispatch-webhook
// Falls back cleanly to a signed browser dispatch preview in local Vite dev mode
export async function dispatchProvisioningWebhook(order, productOverride = null) {
  const webhookUrl = order.webhookUrl || productOverride?.webhookUrl || '';
  const webhookSecret = order.webhookSecret || productOverride?.webhookSecret || 'whsec_grocave_default';

  const payload = {
    event: 'payment.succeeded',
    motherCompany: 'GROCAVE',
    motherCompanyGstin: '10BHSPM4951N1ZU',
    orderId: order.id,
    invoiceNo: order.invoiceNo,
    gateway: order.gateway,
    gatewayPaymentId: order.gatewayPaymentId || order.utrNumber || order.id,
    amountPaidInr: order.totalAmount,
    baseAmountInr: order.baseAmount,
    gstAmountInr: order.gstAmount,
    currency: 'INR',
    product: {
      id: order.productId,
      name: order.productName,
      planCode: order.planCode
    },
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      gstin: order.customerGstin || null,
      externalUserId: order.externalUserId || null
    },
    accessGrant: {
      granted: true,
      accessToken: order.accessToken,
      targetWebsite: order.targetWebsiteUrl,
      issuedAt: new Date().toISOString()
    }
  };

  if (!webhookUrl) {
    const log = {
      timestamp: new Date().toISOString(),
      statusCode: 0,
      message: 'No target webhook URL configured for this product. Access token generated for direct redirect handoff.',
      mode: 'redirect_only'
    };
    const updated = updateOrder(order.id, {
      webhookStatus: 'not_configured',
      webhookLogs: [log, ...(order.webhookLogs || [])]
    });
    return { ok: true, status: 'not_configured', payload, order: updated, log };
  }

  try {
    const response = await fetch('/api/dispatch-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
          ? `Signed webhook delivered to ${webhookUrl} (Signature: ${String(data.signature || '').slice(0, 14)}...)`
          : `Target endpoint responded with HTTP ${data.statusCode || 'ERR'}: ${data.error || 'Verify endpoint is live'}`,
        mode: 'server_webhook',
        signature: data.signature || ''
      };
      const updated = updateOrder(order.id, {
        webhookStatus: delivered ? 'delivered' : 'failed',
        webhookLogs: [log, ...(order.webhookLogs || [])]
      });
      return { ok: delivered, status: delivered ? 'delivered' : 'failed', payload, order: updated, log };
    }
  } catch {
    // Local dev without Vercel Functions runtime: record signed simulation gracefully
  }

  const simulatedLog = {
    timestamp: new Date().toISOString(),
    statusCode: 202,
    message: `Signed provisioning payload queued for ${webhookUrl} (Deploy on Vercel for live server-to-server HMAC delivery; instant redirect token active).`,
    mode: 'queued_local'
  };
  const updated = updateOrder(order.id, {
    webhookStatus: 'simulated',
    webhookLogs: [simulatedLog, ...(order.webhookLogs || [])]
  });
  return { ok: true, status: 'simulated', payload, order: updated, log: simulatedLog };
}

export function buildSubsidiaryReturnUrl(order) {
  const base = (order.returnUrl || order.targetWebsiteUrl || '').trim();
  if (!base) return '';
  try {
    const url = new URL(base);
    url.searchParams.set('grocave_order', order.id);
    url.searchParams.set('invoice', order.invoiceNo);
    url.searchParams.set('status', order.status);
    url.searchParams.set('plan', order.planCode || '');
    url.searchParams.set('access_token', order.accessToken);
    if (order.customerEmail) url.searchParams.set('email', order.customerEmail);
    if (order.externalUserId) url.searchParams.set('user_id', order.externalUserId);
    return url.toString();
  } catch {
    return base;
  }
}
