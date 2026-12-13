import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createProductLive,
  updateProductLive,
  toggleProductVisibilityLive,
  deleteProductLive
} from '../../data/commerceStore';
import {
  Package,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Webhook,
  Code2,
  X,
  IndianRupee,
  ShieldCheck,
  QrCode
} from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  slug: '',
  tagline: '',
  description: '',
  metrics: 'Instant Cloud Activation',
  status: 'Live & Deployed',
  category: 'Subsidiary SaaS',
  tags: 'Cloud SaaS, Instant Access, GST Invoice',
  price: 2999,
  originalPrice: 4999,
  billingCycle: 'Yearly',
  gstRate: 18,
  showOnWebsite: true,
  acceptPayments: true,
  targetWebsiteName: '',
  targetWebsiteUrl: 'https://',
  webhookUrl: 'https://',
  returnUrl: 'https://',
  planCode: '',
  upiId: '',
  upiMerchantName: ''
};

export default function AdminProductsTab({ products, onRefresh }) {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [copiedId, setCopiedId] = useState('');
  const [integrationProduct, setIntegrationProduct] = useState(null);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      slug: product.slug || '',
      tagline: product.tagline || '',
      description: product.description || '',
      metrics: product.metrics || '',
      status: product.status || 'Live & Deployed',
      category: product.category || 'Subsidiary SaaS',
      tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
      price: product.price || 0,
      originalPrice: product.originalPrice || 0,
      billingCycle: product.billingCycle || 'Yearly',
      gstRate: product.gstRate !== undefined ? product.gstRate : 18,
      showOnWebsite: product.showOnWebsite !== false,
      acceptPayments: product.acceptPayments !== false,
      targetWebsiteName: product.targetWebsiteName || '',
      targetWebsiteUrl: product.targetWebsiteUrl || '',
      webhookUrl: product.webhookUrl || '',
      returnUrl: product.returnUrl || '',
      planCode: product.planCode || '',
      upiId: product.upiId || '',
      upiMerchantName: product.upiMerchantName || ''
    });
    setShowModal(true);
  };

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    if (editingId) {
      await updateProductLive(editingId, form);
    } else {
      await createProductLive(form);
    }
    setSaving(false);
    setShowModal(false);
    setEditingId(null);
    await onRefresh();
  };

  const handleToggleVisible = async (product) => {
    await toggleProductVisibilityLive(product);
    await onRefresh();
  };

  const handleDelete = async (product) => {
    if (window.confirm(`Delete product "${product.name}"? Existing order records will remain in Payments Hub.`)) {
      await deleteProductLive(product.id);
      await onRefresh();
    }
  };

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const getCheckoutUrl = (product) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://grocave.online';
    return `${origin}/pay/${product.slug || product.id}`;
  };

  const liveCount = products.filter((p) => p.showOnWebsite !== false).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ink/10">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Products & Multi-Site Catalog</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-accent/20 border border-accent/40 text-accent">
              {liveCount} Live on Website
            </span>
          </div>
          <p className="text-xs sm:text-sm text-copy mt-1">
            Create products to showcase on grocave.online and accept centralized payments for all your subsidiary websites.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-2  transition-all w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Create Product</span>
        </button>
      </div>

      {/* Product Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {products.map((product) => {
          const checkoutUrl = getCheckoutUrl(product);
          const isVisible = product.showOnWebsite !== false;

          return (
            <div
              key={product.id}
              className={`rounded-2xl bg-surface border p-5 flex flex-col justify-between transition-all ${
                isVisible ? 'border-ink/10 hover:border-accent/40' : 'border-ink/5 opacity-75'
              }`}
            >
              <div>
                {/* Top Row */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-ink/10 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-ink truncate">{product.name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isVisible
                            ? 'bg-emerald-500/15 text-success border border-emerald-500/30'
                            : 'bg-gray-500/20 text-copy border border-gray-500/30'
                        }`}
                      >
                        {isVisible ? 'Shown on Site' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-xs text-accent mt-0.5 truncate">{product.tagline}</p>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className="text-lg font-extrabold text-ink font-display flex items-center justify-end">
                      <IndianRupee className="w-4 h-4 text-accent" />
                      {Number(product.price).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] text-copy">
                      {product.billingCycle} • +{product.gstRate ?? 18}% GST
                    </div>
                  </div>
                </div>

                {/* Connected Subsidiary Website Info */}
                <div className="p-3 rounded-xl bg-ink/[0.02] border border-ink/5 space-y-1.5 text-xs mb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-copy flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-accent" />
                      <span>Target Website:</span>
                    </span>
                    <strong className="text-ink truncate">{product.targetWebsiteName || 'Grocave'}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-copy flex items-center gap-1.5">
                      <Webhook className="w-3.5 h-3.5 text-success" />
                      <span>Webhook URL:</span>
                    </span>
                    <span className="text-[11px] font-mono text-copy truncate max-w-[210px]">
                      {product.webhookUrl || 'Redirect Token Only'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-copy">Plan / Access Code:</span>
                    <code className="px-1.5 py-0.5 rounded bg-accent/15 text-accent text-[10px] font-mono">
                      {product.planCode || product.slug}
                    </code>
                  </div>
                  {product.upiId && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-copy flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 text-success" />
                        <span>Product UPI ID:</span>
                      </span>
                      <code className="text-[11px] font-mono text-success truncate max-w-[200px]">
                        {product.upiId}
                      </code>
                    </div>
                  )}
                </div>

                {/* Direct Payment Link Copy Box */}
                <div className="p-2.5 rounded-xl bg-black/30 border border-ink/10 flex items-center justify-between gap-2 mb-4">
                  <span className="text-[11px] font-mono text-copy truncate">{checkoutUrl}</span>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(checkoutUrl, `url_${product.id}`)}
                      className="px-2 py-1 rounded-lg bg-ink/10 hover:bg-ink/20 text-ink text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      {copiedId === `url_${product.id}` ? (
                        <Check className="w-3 h-3 text-success" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === `url_${product.id}` ? 'Copied' : 'Copy Link'}</span>
                    </button>
                    <Link
                      to={`/pay/${product.slug || product.id}`}
                      target="_blank"
                      className="p-1.5 rounded-lg bg-accent/20 hover:bg-accent text-accent hover:text-white transition-colors"
                      title="Open Live Checkout Page"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Bottom Controls */}
              <div className="pt-3 border-t border-ink/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(product)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                      isVisible
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-success hover:bg-emerald-500/20'
                        : 'bg-ink/5 border-ink/10 text-copy hover:text-ink'
                    }`}
                  >
                    {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{isVisible ? 'Visible on Site' : 'Show on Site'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIntegrationProduct(product)}
                    className="px-2.5 py-1.5 rounded-lg bg-accent/15 hover:bg-accent/30 border border-accent/30 text-accent text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Connect Website</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="p-2 rounded-lg bg-ink/5 hover:bg-ink/10 text-copy hover:text-ink border border-ink/10"
                    title="Edit Product"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product)}
                    className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 border border-rose-500/20"
                    title="Delete Product"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= MODAL: CREATE / EDIT PRODUCT ================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="w-full max-w-2xl bg-surface border border-ink/10 rounded-2xl p-5 sm:p-6  max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-ink/10 mb-4">
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <Package className="w-4 h-4 text-accent" />
                <span>{editingId ? 'Edit Product & Subsidiary Webhook' : 'Create Product for Marketing & Payments'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 text-copy hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-copy mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. RepSetu Gym OS — Pro"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">Checkout URL Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated e.g. repsetu-pro"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-copy mb-1">Tagline *</label>
                  <input
                    type="text"
                    required
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    placeholder="Short value proposition"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Subsidiary SaaS / Enterprise ERP"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-copy mb-1">Marketing Description *</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe what customers get when they purchase this product..."
                  className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                />
              </div>

              {/* Pricing Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-copy mb-1">Price (INR ₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">MRP / Original</label>
                  <input
                    type="number"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">Billing Cycle</label>
                  <select
                    value={form.billingCycle}
                    onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                    className="w-full px-3 py-2 bg-surface border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="One-Time">One-Time</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Lifetime">Lifetime</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    value={form.gstRate}
                    onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-copy mb-1">Feature Tags (comma separated)</label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="Cloud SaaS, WhatsApp API, Analytics"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-copy mb-1">Highlight Metric</label>
                  <input
                    type="text"
                    value={form.metrics}
                    onChange={(e) => setForm({ ...form, metrics: e.target.value })}
                    placeholder="Instant Cloud Access"
                    className="w-full px-3 py-2 bg-ink/5 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Subsidiary Website & Access Provisioning Config */}
              <div className="p-4 rounded-xl bg-accent/10 border border-accent/30 space-y-3">
                <div className="font-bold text-ink flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent" />
                  <span>Connected Subsidiary Website & Access Grant Config</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-copy mb-1">Target Website Name *</label>
                    <input
                      type="text"
                      required
                      value={form.targetWebsiteName}
                      onChange={(e) => setForm({ ...form, targetWebsiteName: e.target.value })}
                      placeholder="e.g. RepSetu"
                      className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-copy mb-1">Plan / Access Code *</label>
                    <input
                      type="text"
                      required
                      value={form.planCode}
                      onChange={(e) => setForm({ ...form, planCode: e.target.value })}
                      placeholder="e.g. repsetu_pro_yearly"
                      className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-copy mb-1">Target Website URL</label>
                  <input
                    type="url"
                    value={form.targetWebsiteUrl}
                    onChange={(e) => setForm({ ...form, targetWebsiteUrl: e.target.value })}
                    placeholder="https://repsetu.online"
                    className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-copy mb-1">
                    Webhook URL (Receives Signed Payment Info to Unlock Access)
                  </label>
                  <input
                    type="url"
                    value={form.webhookUrl}
                    onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })}
                    placeholder="https://repsetu.online/api/grocave-payment-webhook"
                    className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-copy mb-1">
                    Success Redirect / Activation URL (Where Customer Lands After Payment)
                  </label>
                  <input
                    type="url"
                    value={form.returnUrl}
                    onChange={(e) => setForm({ ...form, returnUrl: e.target.value })}
                    placeholder="https://repsetu.online/activate"
                    className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Direct UPI Receiving Account (Per-Product Override) */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
                <div className="font-bold text-ink flex items-center justify-between gap-2 flex-wrap">
                  <span className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-success" />
                    <span>Direct UPI Receiving Account (QR & UPI Apps)</span>
                  </span>
                  <span className="text-[10px] text-success font-normal">
                    Leave blank to use Global Grocave UPI ID
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-copy mb-1">
                      Receive Payment UPI ID (VPA)
                    </label>
                    <input
                      type="text"
                      value={form.upiId}
                      onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                      placeholder="e.g. 7371005525@ybl or grocave@icici"
                      className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink font-mono focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-copy mb-1">
                      UPI Receiver / Merchant Name
                    </label>
                    <input
                      type="text"
                      value={form.upiMerchantName}
                      onChange={(e) => setForm({ ...form, upiMerchantName: e.target.value })}
                      placeholder="e.g. GROCAVE or RepSetu"
                      className="w-full px-3 py-2 bg-black/30 border border-ink/10 rounded-xl text-ink focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-copy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showOnWebsite}
                    onChange={(e) => setForm({ ...form, showOnWebsite: e.target.checked })}
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span className="font-semibold">Show on Grocave Marketing Website</span>
                </label>

                <label className="flex items-center gap-2 text-copy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.acceptPayments}
                    onChange={(e) => setForm({ ...form, acceptPayments: e.target.checked })}
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span className="font-semibold">Accept Online Payments on Grocave</span>
                </label>
              </div>

              <div className="pt-3 border-t border-ink/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-ink/5 text-copy font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold shadow-md disabled:opacity-60"
                >
                  {saving ? 'Syncing to Cloud DB...' : editingId ? 'Save Product Changes' : 'Publish Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: SUBSIDIARY WEBSITE CONNECTION SNIPPET ================= */}
      {integrationProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="w-full max-w-2xl bg-surface border border-ink/10 rounded-2xl p-5 sm:p-6  max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-ink/10">
              <div>
                <h3 className="text-base font-bold text-ink flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-accent" />
                  <span>Connect "{integrationProduct.targetWebsiteName}" to Grocave Pay Hub</span>
                </h3>
                <p className="text-[11px] text-copy">
                  Accept payment on grocave.online and auto-grant access on {integrationProduct.targetWebsiteUrl}
                </p>
              </div>
              <button
                onClick={() => setIntegrationProduct(null)}
                className="p-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 text-copy hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Checkout Link */}
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-ink">1. Link your subsidiary website's "Buy / Upgrade" button to:</div>
              <div className="p-3 rounded-xl bg-black/50 border border-ink/10 font-mono text-[11px] text-success break-all">
                {`${getCheckoutUrl(integrationProduct)}?email={{USER_EMAIL}}&name={{USER_NAME}}&phone={{USER_PHONE}}&user_id={{USER_ID}}`}
              </div>
            </div>

            {/* Step 2: Signing Secret */}
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-ink flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-success" />
                <span>2. Webhook HMAC-SHA256 Signing Secret:</span>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-ink/10 flex items-center justify-between gap-2">
                <code className="font-mono text-[11px] text-accent break-all">
                  {integrationProduct.webhookSecret}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(integrationProduct.webhookSecret, 'secret_copy')}
                  className="px-2.5 py-1 rounded-lg bg-ink/10 hover:bg-ink/20 text-ink text-[11px] font-semibold flex-shrink-0"
                >
                  {copiedId === 'secret_copy' ? 'Copied!' : 'Copy Secret'}
                </button>
              </div>
            </div>

            {/* Step 3: Webhook Receiver Verification Snippet */}
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-ink">3. Verify Webhook on {integrationProduct.targetWebsiteName} Backend & Unlock Access:</div>
              <pre className="p-3.5 rounded-xl bg-black/60 border border-ink/10 font-mono text-[10px] sm:text-[11px] text-copy overflow-x-auto leading-relaxed">
{`// POST ${integrationProduct.webhookUrl || '/api/grocave-payment-webhook'}
import crypto from 'crypto';

export async function handleGrocaveWebhook(req, res) {
  const sig = req.headers['x-grocave-signature']; // "sha256=..."
  const ts  = req.headers['x-grocave-timestamp'];
  const raw = JSON.stringify(req.body);
  const expected = 'sha256=' + crypto
    .createHmac('sha256', '${integrationProduct.webhookSecret}')
    .update(\`\${ts}.\${raw}\`).digest('hex');

  if (sig !== expected) return res.status(401).json({ error: 'Invalid signature' });

  const { customer, product, accessGrant } = req.body;
  // Grant user access on ${integrationProduct.targetWebsiteName}
  await grantUserSubscription({
    email: customer.email,
    externalUserId: customer.externalUserId,
    planCode: product.planCode, // "${integrationProduct.planCode}"
    accessToken: accessGrant.accessToken
  });
  res.status(200).json({ ok: true });
}`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
