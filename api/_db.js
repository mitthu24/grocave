import pg from 'pg';

const { Pool } = pg;

let pool = null;
let schemaReadyPromise = null;

export function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.DATABASE_PUBLIC_URL ||
    process.env.RAILWAY_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ''
  ).trim();
}

export function isDbConfigured() {
  return Boolean(getDatabaseUrl());
}

export function getPool() {
  if (!isDbConfigured()) return null;
  if (!pool) {
    const connectionString = getDatabaseUrl();
    const isLocal =
      connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 8000
    });
  }
  return pool;
}

export function sendCors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Grocave-Api-Key');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

const DEFAULT_GATEWAYS = {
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

const SEED_PRODUCTS = [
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
    webhookSecret: 'whsec_repsetu_gcv_9f8a7b6c5d4e3f2a1b0c'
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
    webhookSecret: 'whsec_repsetu_gcv_9f8a7b6c5d4e3f2a1b0c'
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
    webhookSecret: 'whsec_hrhisab_gcv_4a5b6c7d8e9f0a1b2c3d'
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
    webhookSecret: 'whsec_awaslok_gcv_8e7d6c5b4a3f2e1d0c9b'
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
    webhookSecret: 'whsec_coreflow_gcv_7a6b5c4d3e2f1a0b9c8d'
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
    webhookSecret: 'whsec_omnipulse_gcv_1c2d3e4f5a6b7c8d9e0f'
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
    webhookSecret: 'whsec_cloudshield_gcv_5e4f3a2b1c0d9e8f7a6b'
  }
];

export async function ensureSchema() {
  const db = getPool();
  if (!db) return false;

  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.query(`
        CREATE TABLE IF NOT EXISTS grocave_users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'custom',
          role_name TEXT DEFAULT 'Custom Role',
          title TEXT DEFAULT 'Website Manager',
          permissions JSONB DEFAULT '[]'::jsonb,
          avatar_bg TEXT DEFAULT 'bg-purple-600',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS grocave_products (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          tagline TEXT DEFAULT '',
          description TEXT DEFAULT '',
          metrics TEXT DEFAULT '',
          status TEXT DEFAULT 'Live & Deployed',
          category TEXT DEFAULT 'Subsidiary SaaS',
          payment_type TEXT DEFAULT 'product_purchase',
          allow_dynamic_amount BOOLEAN DEFAULT FALSE,
          tags JSONB DEFAULT '[]'::jsonb,
          price NUMERIC(12, 2) NOT NULL DEFAULT 0,
          original_price NUMERIC(12, 2) DEFAULT 0,
          billing_cycle TEXT DEFAULT 'One-Time',
          gst_rate NUMERIC(5, 2) DEFAULT 18,
          show_on_website BOOLEAN DEFAULT TRUE,
          accept_payments BOOLEAN DEFAULT TRUE,
          target_website_name TEXT DEFAULT 'Grocave Platform',
          target_website_url TEXT DEFAULT 'https://grocave.online',
          webhook_url TEXT DEFAULT '',
          return_url TEXT DEFAULT '',
          plan_code TEXT DEFAULT '',
          webhook_secret TEXT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS grocave_gateways (
          key TEXT PRIMARY KEY,
          config JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS grocave_orders (
          id TEXT PRIMARY KEY,
          invoice_no TEXT NOT NULL,
          product_id TEXT,
          product_slug TEXT DEFAULT '',
          product_name TEXT NOT NULL,
          plan_code TEXT DEFAULT '',
          payment_type TEXT DEFAULT 'product_purchase',
          target_website_name TEXT DEFAULT 'Grocave Platform',
          target_website_url TEXT DEFAULT '',
          webhook_url TEXT DEFAULT '',
          webhook_secret TEXT DEFAULT '',
          return_url TEXT DEFAULT '',
          gym_id TEXT DEFAULT '',
          gym_name TEXT DEFAULT '',
          gym_owner_email TEXT DEFAULT '',
          external_user_id TEXT DEFAULT '',
          external_reference_id TEXT DEFAULT '',
          settlement_status TEXT DEFAULT 'not_applicable',
          customer_name TEXT DEFAULT '',
          customer_email TEXT DEFAULT '',
          customer_phone TEXT DEFAULT '',
          customer_gstin TEXT DEFAULT '',
          base_amount NUMERIC(12, 2) DEFAULT 0,
          gst_amount NUMERIC(12, 2) DEFAULT 0,
          total_amount NUMERIC(12, 2) DEFAULT 0,
          currency TEXT DEFAULT 'INR',
          gateway TEXT DEFAULT 'razorpay',
          gateway_payment_id TEXT DEFAULT '',
          utr_number TEXT DEFAULT '',
          status TEXT DEFAULT 'paid',
          access_token TEXT NOT NULL,
          webhook_status TEXT DEFAULT 'queued',
          webhook_logs JSONB DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          paid_at TIMESTAMPTZ,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS grocave_leads (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT DEFAULT '',
          phone TEXT DEFAULT '',
          company TEXT DEFAULT '',
          service TEXT DEFAULT '',
          budget TEXT DEFAULT '',
          message TEXT DEFAULT '',
          status TEXT DEFAULT 'new',
          source TEXT DEFAULT 'Website Contact Form',
          notes JSONB DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS grocave_checkout_sessions (
          id TEXT PRIMARY KEY,
          product_slug TEXT NOT NULL,
          payment_type TEXT DEFAULT 'gym_subscription',
          amount NUMERIC(12, 2) NOT NULL,
          gst_rate NUMERIC(5, 2) DEFAULT 0,
          title TEXT DEFAULT '',
          description TEXT DEFAULT '',
          plan_code TEXT DEFAULT '',
          gym_id TEXT DEFAULT '',
          gym_name TEXT DEFAULT '',
          gym_owner_email TEXT DEFAULT '',
          external_user_id TEXT DEFAULT '',
          external_reference_id TEXT DEFAULT '',
          customer_name TEXT DEFAULT '',
          customer_email TEXT DEFAULT '',
          customer_phone TEXT DEFAULT '',
          webhook_url TEXT DEFAULT '',
          return_url TEXT DEFAULT '',
          metadata JSONB DEFAULT '{}'::jsonb,
          status TEXT DEFAULT 'open',
          order_id TEXT DEFAULT '',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
        );

        ALTER TABLE grocave_products ADD COLUMN IF NOT EXISTS upi_id TEXT DEFAULT '';
        ALTER TABLE grocave_products ADD COLUMN IF NOT EXISTS upi_merchant_name TEXT DEFAULT '';
        ALTER TABLE grocave_orders ADD COLUMN IF NOT EXISTS failure_reason TEXT DEFAULT '';
      `);

      // Seed initial Superadmin if empty
      const { rows: userCount } = await db.query('SELECT COUNT(*)::int AS cnt FROM grocave_users');
      if (userCount[0].cnt === 0) {
        await db.query(
          `INSERT INTO grocave_users (id, name, email, password, role, role_name, title, permissions, avatar_bg)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            'usr_superadmin_01',
            'Super Admin (Mitthu)',
            'mitthuraj293@gmail.com',
            'Super@123',
            'superadmin',
            'Super Admin',
            'Principal Director & Superadmin',
            JSON.stringify(['manage_leads', 'manage_team', 'manage_products', 'manage_payments', 'view_analytics', 'settings']),
            'bg-purple-600'
          ]
        );
      }

      // Seed initial Products if empty
      const { rows: prodCount } = await db.query('SELECT COUNT(*)::int AS cnt FROM grocave_products');
      if (prodCount[0].cnt === 0) {
        for (const p of SEED_PRODUCTS) {
          await db.query(
            `INSERT INTO grocave_products (
              id, slug, name, tagline, description, metrics, status, category,
              payment_type, allow_dynamic_amount, tags, price, original_price,
              billing_cycle, gst_rate, show_on_website, accept_payments,
              target_website_name, target_website_url, webhook_url, return_url,
              plan_code, webhook_secret
            ) VALUES (
              $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23
            ) ON CONFLICT (id) DO NOTHING`,
            [
              p.id,
              p.slug,
              p.name,
              p.tagline,
              p.description,
              p.metrics,
              p.status,
              p.category,
              p.paymentType,
              p.allowDynamicAmount,
              JSON.stringify(p.tags),
              p.price,
              p.originalPrice,
              p.billingCycle,
              p.gstRate,
              p.showOnWebsite,
              p.acceptPayments,
              p.targetWebsiteName,
              p.targetWebsiteUrl,
              p.webhookUrl,
              p.returnUrl,
              p.planCode,
              p.webhookSecret
            ]
          );
        }
      }

      // Seed initial Gateways if empty
      const { rows: gwRows } = await db.query(`SELECT key FROM grocave_gateways WHERE key = 'default'`);
      if (gwRows.length === 0) {
        await db.query(
          `INSERT INTO grocave_gateways (key, config) VALUES ('default', $1::jsonb) ON CONFLICT (key) DO NOTHING`,
          [JSON.stringify(DEFAULT_GATEWAYS)]
        );
      }

      return true;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }

  return schemaReadyPromise;
}

export function mapProductRow(r) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline || '',
    description: r.description || '',
    metrics: r.metrics || '',
    status: r.status || 'Live & Deployed',
    category: r.category || 'Subsidiary SaaS',
    paymentType: r.payment_type || 'product_purchase',
    allowDynamicAmount: Boolean(r.allow_dynamic_amount),
    tags: Array.isArray(r.tags) ? r.tags : [],
    price: Number(r.price) || 0,
    originalPrice: Number(r.original_price) || 0,
    billingCycle: r.billing_cycle || 'One-Time',
    gstRate: r.gst_rate !== null && r.gst_rate !== undefined ? Number(r.gst_rate) : 18,
    showOnWebsite: r.show_on_website !== false,
    acceptPayments: r.accept_payments !== false,
    targetWebsiteName: r.target_website_name || 'Grocave Platform',
    targetWebsiteUrl: r.target_website_url || 'https://grocave.online',
    webhookUrl: r.webhook_url || '',
    returnUrl: r.return_url || '',
    planCode: r.plan_code || '',
    webhookSecret: r.webhook_secret || '',
    upiId: r.upi_id || '',
    upiMerchantName: r.upi_merchant_name || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export function mapOrderRow(r) {
  return {
    id: r.id,
    invoiceNo: r.invoice_no,
    productId: r.product_id,
    productSlug: r.product_slug || '',
    productName: r.product_name,
    planCode: r.plan_code || '',
    paymentType: r.payment_type || 'product_purchase',
    targetWebsiteName: r.target_website_name || 'Grocave Platform',
    targetWebsiteUrl: r.target_website_url || '',
    webhookUrl: r.webhook_url || '',
    webhookSecret: r.webhook_secret || '',
    returnUrl: r.return_url || '',
    gymId: r.gym_id || '',
    gymName: r.gym_name || '',
    gymOwnerEmail: r.gym_owner_email || '',
    externalUserId: r.external_user_id || '',
    externalReferenceId: r.external_reference_id || '',
    settlementStatus: r.settlement_status || 'not_applicable',
    customerName: r.customer_name || '',
    customerEmail: r.customer_email || '',
    customerPhone: r.customer_phone || '',
    customerGstin: r.customer_gstin || '',
    baseAmount: Number(r.base_amount) || 0,
    gstAmount: Number(r.gst_amount) || 0,
    totalAmount: Number(r.total_amount) || 0,
    currency: r.currency || 'INR',
    gateway: r.gateway || 'razorpay',
    gatewayPaymentId: r.gateway_payment_id || '',
    utrNumber: r.utr_number || '',
    status: r.status || 'paid',
    failureReason: r.failure_reason || '',
    accessToken: r.access_token || '',
    webhookStatus: r.webhook_status || 'queued',
    webhookLogs: Array.isArray(r.webhook_logs) ? r.webhook_logs : [],
    createdAt: r.created_at,
    paidAt: r.paid_at,
    updatedAt: r.updated_at
  };
}
