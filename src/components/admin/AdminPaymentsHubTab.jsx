import React, { useState, useEffect } from 'react';
import {
  saveGatewaysLive,
  updateOrderLive,
  dispatchProvisioningWebhook
} from '../../data/commerceStore';
import {
  CreditCard,
  IndianRupee,
  CheckCircle2,
  Webhook,
  RefreshCw,
  Download,
  QrCode,
  ShieldCheck,
  Smartphone,
  Globe,
  Save,
  Copy,
  Check,
  Send,
  Dumbbell,
  Wallet
} from 'lucide-react';

export default function AdminPaymentsHubTab({ orders, gateways, onRefresh }) {
  const [subTab, setSubTab] = useState('orders'); // 'orders' | 'gateways' | 'integration'
  const [orderTypeFilter, setOrderTypeFilter] = useState('all'); // 'all' | 'gym_subscription' | 'member_fee'
  const [gwForm, setGwForm] = useState(gateways);
  const [gwSaving, setGwSaving] = useState(false);
  const [gwSaved, setGwSaved] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (gateways) setGwForm(gateways);
  }, [gateways]);

  const paidOrders = orders.filter((o) => o.status === 'paid');
  const pendingOrders = orders.filter((o) => o.status === 'pending_verification');
  const failedOrders = orders.filter((o) => o.status === 'failed');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const pendingGymPayouts = paidOrders
    .filter((o) => o.paymentType === 'member_fee' && o.settlementStatus !== 'settled')
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

  const filteredOrders = orders.filter((o) => {
    if (orderTypeFilter === 'all') return true;
    if (orderTypeFilter === 'failed') return o.status === 'failed';
    return o.paymentType === orderTypeFilter;
  });

  const handleSaveGateways = async (e) => {
    e.preventDefault();
    setGwSaving(true);
    await saveGatewaysLive(gwForm);
    setGwSaving(false);
    setGwSaved(true);
    await onRefresh();
    setTimeout(() => setGwSaved(false), 3000);
  };

  const handleApproveUpiAndDispatch = async (order) => {
    setBusyOrderId(order.id);
    const updated = await updateOrderLive(order.id, {
      status: 'paid',
      paidAt: new Date().toISOString()
    });
    if (updated) {
      await dispatchProvisioningWebhook(updated);
    }
    await onRefresh();
    setBusyOrderId('');
  };

  const handleMarkSettledToGymOwner = async (order) => {
    setBusyOrderId(order.id);
    await updateOrderLive(order.id, {
      settlementStatus: order.settlementStatus === 'settled' ? 'pending_payout' : 'settled'
    });
    await onRefresh();
    setBusyOrderId('');
  };

  const handleResendWebhook = async (order) => {
    setBusyOrderId(order.id);
    await dispatchProvisioningWebhook(order);
    await onRefresh();
    setBusyOrderId('');
  };

  const exportOrdersCSV = () => {
    const headers = [
      'Order ID',
      'Invoice No',
      'Date',
      'Type',
      'Gym Name',
      'Product',
      'Customer',
      'Email',
      'Phone',
      'Gateway',
      'Total INR',
      'Status',
      'Gym Settlement',
      'Webhook Status',
      'Access Token'
    ];
    const rows = orders.map((o) => [
      o.id,
      o.invoiceNo,
      new Date(o.createdAt).toLocaleDateString(),
      o.paymentType || 'product_purchase',
      `"${(o.gymName || '').replace(/"/g, '""')}"`,
      `"${(o.productName || '').replace(/"/g, '""')}"`,
      `"${o.customerName || ''}"`,
      `"${o.customerEmail || ''}"`,
      `"${o.customerPhone || ''}"`,
      o.gateway,
      o.totalAmount,
      o.status,
      o.settlementStatus || 'not_applicable',
      o.webhookStatus,
      o.accessToken
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `grocave_payments_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copySnippet = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Mother-Company Payment Hub</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
              Razorpay • PayU • UPI
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Collect Gym Subscriptions & Gym Member Online Fees centrally on GROCAVE and sync access automatically to RepSetu.
          </p>
        </div>

        <button
          type="button"
          onClick={exportOrdersCSV}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 w-fit"
        >
          <Download className="w-3.5 h-3.5 text-[#a855f7]" />
          <span>Export Ledger CSV</span>
        </button>
      </div>

      {/* Sub-navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
            subTab === 'orders'
              ? 'bg-[#6A00FF] text-white shadow-md shadow-[#6A00FF]/30'
              : 'bg-[#141420] text-gray-300 hover:text-white border border-white/10'
          }`}
        >
          <IndianRupee className="w-3.5 h-3.5" />
          <span>Orders & Gym Payouts ({orders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('gateways')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
            subTab === 'gateways'
              ? 'bg-[#6A00FF] text-white shadow-md shadow-[#6A00FF]/30'
              : 'bg-[#141420] text-gray-300 hover:text-white border border-white/10'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Payment Gateways</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('integration')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
            subTab === 'integration'
              ? 'bg-[#6A00FF] text-white shadow-md shadow-[#6A00FF]/30'
              : 'bg-[#141420] text-gray-300 hover:text-white border border-white/10'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>RepSetu Dual-Mode API Guide</span>
        </button>
      </div>

      {/* ================= SUB-TAB 1: ORDERS, WEBHOOKS & GYM PAYOUTS ================= */}
      {subTab === 'orders' && (
        <div className="space-y-5">
          {/* Revenue Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-[#141420] border border-white/10">
              <div className="text-[11px] uppercase font-bold text-gray-400">Collected Revenue</div>
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-display mt-1">
                ₹{totalRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">All online payments</div>
            </div>

            <div className="p-4 rounded-2xl bg-[#141420] border border-white/10">
              <div className="text-[11px] uppercase font-bold text-gray-400">Paid Orders</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white font-display mt-1">
                {paidOrders.length}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">Auto-activated access</div>
            </div>

            <div className="p-4 rounded-2xl bg-[#141420] border border-white/10">
              <div className="text-[11px] uppercase font-bold text-amber-300">Pending UPI UTR</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white font-display mt-1">
                {pendingOrders.length}
              </div>
              <div className="text-[10px] text-amber-400 mt-0.5">Manual UTR verification</div>
            </div>

            <div className="p-4 rounded-2xl bg-[#141420] border border-white/10">
              <div className="text-[11px] uppercase font-bold text-[#b992ff]">Gym Owner Payouts Due</div>
              <div className="text-xl sm:text-2xl font-extrabold text-white font-display mt-1">
                ₹{pendingGymPayouts.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] text-gray-400 mt-0.5">From member online fees</div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            {[
              { id: 'all', label: `All Orders (${orders.length})` },
              {
                id: 'gym_subscription',
                label: `Gym Admin Plans (${orders.filter((o) => o.paymentType === 'gym_subscription').length})`
              },
              {
                id: 'member_fee',
                label: `Gym Member Fees (${orders.filter((o) => o.paymentType === 'member_fee').length})`
              },
              {
                id: 'failed',
                label: `Failed Payments (${failedOrders.length})`
              }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderTypeFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                  orderTypeFilter === f.id
                    ? 'bg-white/15 border-[#6A00FF] text-white'
                    : 'bg-white/[0.03] border-white/10 text-gray-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Orders List */}
          <div className="space-y-3.5">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-12 rounded-2xl bg-[#141420] border border-white/10 text-xs text-gray-400">
                No online payment orders recorded for this filter yet.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isMemberFee = order.paymentType === 'member_fee';
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-[#141420] border border-white/10 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{order.productName}</span>
                          {isMemberFee ? (
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                              <Dumbbell className="w-3 h-3" />
                              Member Fee → {order.gymName || 'Gym Owner'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-[#6A00FF]/20 text-[#b992ff] text-[10px] font-mono font-bold">
                              → {order.targetWebsiteName}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              order.status === 'paid'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : order.status === 'failed'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {order.status === 'paid'
                              ? 'Paid'
                              : order.status === 'failed'
                              ? 'Payment Failed'
                              : 'Pending UPI Verification'}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                          {order.id} • {order.invoiceNo} • {new Date(order.createdAt).toLocaleString()}
                        </div>
                        {order.status === 'failed' && order.failureReason && (
                          <div className="text-[11px] text-rose-300 mt-1">
                            Failure Reason: <strong>{order.failureReason}</strong>
                          </div>
                        )}
                      </div>

                      <div className="text-left sm:text-right">
                        <div className="text-lg font-extrabold text-emerald-400 font-mono">
                          ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-gray-400 uppercase font-mono">
                          {order.gateway} {order.utrNumber ? `• UTR: ${order.utrNumber}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">
                          {isMemberFee ? 'Gym Member' : 'Customer / Gym Admin'}
                        </span>
                        <strong className="text-white">{order.customerName}</strong>
                        <div className="text-[11px] text-gray-400 truncate">{order.customerEmail}</div>
                        <div className="text-[11px] text-gray-400">{order.customerPhone}</div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Access Token & Context</span>
                        <div className="font-mono text-[#b992ff] text-[11px] font-bold truncate">
                          {order.accessToken}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          Plan: {order.planCode} {order.gymId ? `• Gym: ${order.gymId}` : ''}
                        </div>
                        {isMemberFee && (
                          <div className="mt-1">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                order.settlementStatus === 'settled'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {order.settlementStatus === 'settled'
                                ? '✓ Settled to Gym Owner'
                                : '⏳ Payout Pending to Gym Owner'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Subsidiary Webhook Sync</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Webhook className="w-3.5 h-3.5 text-[#a855f7]" />
                          <span className="font-bold uppercase text-[11px] text-white">{order.webhookStatus}</span>
                        </div>
                        {order.webhookLogs && order.webhookLogs[0] && (
                          <div className="text-[10px] text-gray-400 mt-1 line-clamp-2">
                            {order.webhookLogs[0].message}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                      {order.status === 'pending_verification' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleApproveUpiAndDispatch(order)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {busyOrderId === order.id
                              ? 'Verifying & Sending Webhook...'
                              : 'Approve UPI UTR & Grant Access'}
                          </span>
                        </button>
                      )}

                      {isMemberFee && order.status === 'paid' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleMarkSettledToGymOwner(order)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                            order.settlementStatus === 'settled'
                              ? 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                          }`}
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>
                            {order.settlementStatus === 'settled'
                              ? 'Mark Payout Pending'
                              : 'Mark Settled to Gym Owner'}
                          </span>
                        </button>
                      )}

                      {order.status === 'paid' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleResendWebhook(order)}
                          className="px-3 py-1.5 rounded-xl bg-[#6A00FF]/20 hover:bg-[#6A00FF] border border-[#6A00FF]/30 text-[#b992ff] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                        >
                          {busyOrderId === order.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Re-send Webhook to {order.targetWebsiteName}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 2: PAYMENT GATEWAYS CONFIGURATION ================= */}
      {subTab === 'gateways' && gwForm && (
        <form onSubmit={handleSaveGateways} className="space-y-5">
          {gwSaved && (
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Payment gateway settings saved and synced globally to Desktop & Phone!</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Razorpay */}
            <div className="p-5 rounded-2xl bg-[#141420] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Razorpay Gateway</h3>
                    <p className="text-[11px] text-gray-400">UPI, Cards, NetBanking, Wallets</p>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gwForm.razorpay.enabled}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, razorpay: { ...gwForm.razorpay, enabled: e.target.checked } })
                    }
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-gray-400 mb-1">Environment Mode</label>
                  <select
                    value={gwForm.razorpay.mode}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, razorpay: { ...gwForm.razorpay, mode: e.target.value } })
                    }
                    className="w-full px-3 py-2 bg-[#0e0e16] border border-white/10 rounded-xl text-white"
                  >
                    <option value="test">Test / Sandbox</option>
                    <option value="live">Live Production</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Razorpay Key ID</label>
                  <input
                    type="text"
                    value={gwForm.razorpay.keyId}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, razorpay: { ...gwForm.razorpay, keyId: e.target.value } })
                    }
                    placeholder="rzp_live_... or rzp_test_..."
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block text-gray-400 mb-1">Razorpay Key Secret (Server-side Order & Verification)</label>
                <input
                  type="password"
                  value={gwForm.razorpay.keySecret}
                  onChange={(e) =>
                    setGwForm({ ...gwForm, razorpay: { ...gwForm.razorpay, keySecret: e.target.value } })
                  }
                  placeholder="Stored securely in Railway PostgreSQL"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                />
              </div>
            </div>

            {/* PayU India */}
            <div className="p-5 rounded-2xl bg-[#141420] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">PayU India (PayUBiz)</h3>
                    <p className="text-[11px] text-gray-400">SHA-512 Signed Hosted Checkout</p>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gwForm.payu.enabled}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, payu: { ...gwForm.payu, enabled: e.target.checked } })
                    }
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-gray-400 mb-1">Environment Mode</label>
                  <select
                    value={gwForm.payu.mode}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, payu: { ...gwForm.payu, mode: e.target.value } })
                    }
                    className="w-full px-3 py-2 bg-[#0e0e16] border border-white/10 rounded-xl text-white"
                  >
                    <option value="test">Test (test.payu.in)</option>
                    <option value="live">Live (secure.payu.in)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">PayU Merchant Key</label>
                  <input
                    type="text"
                    value={gwForm.payu.merchantKey}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, payu: { ...gwForm.payu, merchantKey: e.target.value } })
                    }
                    placeholder="e.g. gtKFFx"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block text-gray-400 mb-1">PayU Merchant Salt (v1 / v2)</label>
                <input
                  type="password"
                  value={gwForm.payu.merchantSalt}
                  onChange={(e) =>
                    setGwForm({ ...gwForm, payu: { ...gwForm.payu, merchantSalt: e.target.value } })
                  }
                  placeholder="Stored securely in Railway PostgreSQL"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                />
              </div>
            </div>

            {/* Direct UPI & QR */}
            <div className="p-5 rounded-2xl bg-[#141420] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-[#b992ff] flex items-center justify-center">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Direct UPI & Dynamic QR</h3>
                    <p className="text-[11px] text-gray-400">GPay, PhonePe, Paytm, BHIM (0% MDR)</p>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gwForm.upi_direct.enabled}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, upi_direct: { ...gwForm.upi_direct, enabled: e.target.checked } })
                    }
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-gray-400 mb-1">GROCAVE Merchant UPI ID (VPA)</label>
                  <input
                    type="text"
                    value={gwForm.upi_direct.upiId}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, upi_direct: { ...gwForm.upi_direct, upiId: e.target.value } })
                    }
                    placeholder="e.g. grocave@icici or 7371005525@ybl"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Merchant Display Name</label>
                  <input
                    type="text"
                    value={gwForm.upi_direct.merchantName}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, upi_direct: { ...gwForm.upi_direct, merchantName: e.target.value } })
                    }
                    placeholder="GROCAVE"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white"
                  />
                </div>
              </div>
            </div>

            {/* Other UPI Gateways */}
            <div className="p-5 rounded-2xl bg-[#141420] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Other UPI Payment Gateway</h3>
                    <p className="text-[11px] text-gray-400">PhonePe PG, Cashfree, BharatPe, Instamojo</p>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gwForm.other_upi.enabled}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, other_upi: { ...gwForm.other_upi, enabled: e.target.checked } })
                    }
                    className="h-4 w-4 accent-[#6A00FF]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-gray-400 mb-1">Gateway Provider Name</label>
                  <input
                    type="text"
                    value={gwForm.other_upi.provider}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, other_upi: { ...gwForm.other_upi, provider: e.target.value } })
                    }
                    placeholder="PhonePe PG / Cashfree UPI"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Merchant / Client ID</label>
                  <input
                    type="text"
                    value={gwForm.other_upi.merchantId}
                    onChange={(e) =>
                      setGwForm({ ...gwForm, other_upi: { ...gwForm.other_upi, merchantId: e.target.value } })
                    }
                    placeholder="MERCHANT_ID"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={gwSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#6A00FF]/30 inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{gwSaving ? 'Saving to Railway DB...' : 'Save All Payment Gateway Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ================= SUB-TAB 3: REPSETU DUAL-MODE INTEGRATION GUIDE ================= */}
      {subTab === 'integration' && (
        <div className="rounded-2xl bg-[#141420] border border-white/10 p-5 sm:p-7 space-y-6 text-xs">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">
              RepSetu Dual Payment Architecture (Manual + Online via GROCAVE)
            </h2>
            <p className="text-gray-400 leading-relaxed">
              RepSetu keeps <strong className="text-white">Manual Payment</strong> (manual approval by admin/gym owner) alongside <strong className="text-emerald-400">Online Payment via GROCAVE</strong> (instant automatic access for both Gym Admin Subscriptions & Gym Member Fees).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#6A00FF]/10 border border-[#6A00FF]/30 space-y-2">
              <div className="font-bold text-white text-sm">Flow A: Gym Admin Pays Online (RepSetu SaaS Plan)</div>
              <p className="text-[11px] text-gray-300">
                Redirect Gym Admin to <code className="text-[#b992ff]">/pay/repsetu-pro</code> or create a locked session via <code className="text-emerald-300">POST /api/create-checkout-session</code> with <code className="text-white">paymentType: "gym_subscription"</code>.
              </p>
              <button
                type="button"
                onClick={() =>
                  copySnippet(
                    `https://grocave.online/pay/repsetu-pro?payment_type=gym_subscription&gym_id=GYM_ID&gym_name=IronPulse&plan=repsetu_pro_yearly&email=owner@gym.com&name=Owner&phone=9876543210&return_url=https://repsetu.online/payment-success`,
                    'flow_a'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] inline-flex items-center gap-1"
              >
                {copiedKey === 'flow_a' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'flow_a' ? 'Copied Flow A URL' : 'Copy Gym Subscription URL'}</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
              <div className="font-bold text-white text-sm">Flow B: Gym Member Pays Online to Gym Owner</div>
              <p className="text-[11px] text-gray-300">
                Redirect Gym Member to <code className="text-emerald-300">/pay/repsetu-member-fee</code> with dynamic <code className="text-white">amount</code>, <code className="text-white">gym_id</code>, <code className="text-white">gym_name</code>, <code className="text-white">member_id</code>, <code className="text-white">ref_id</code> & <code className="text-white">gst=0</code>.
              </p>
              <button
                type="button"
                onClick={() =>
                  copySnippet(
                    `https://grocave.online/pay/repsetu-member-fee?payment_type=member_fee&gym_id=GYM_ID&gym_name=IronPulse%20Fitness&member_id=MEM_42&ref_id=DUE_901&amount=1500&gst=0&email=member@gmail.com&name=Rohan&phone=9876543210&return_url=https://repsetu.online/payment-success`,
                    'flow_b'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] inline-flex items-center gap-1"
              >
                {copiedKey === 'flow_b' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'flow_b' ? 'Copied Flow B URL' : 'Copy Gym Member Fee URL'}</span>
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
            <div className="font-bold text-white">Order Verification Endpoint (For RepSetu Return Page):</div>
            <code className="block font-mono text-[11px] text-emerald-300 break-all">
              GET https://grocave.online/api/orders?orderId=ORD-GCV-XXXXXX
            </code>
            <p className="text-[11px] text-gray-400">
              Returns <code className="text-white">{`{ verified: true, order: { paymentType, gymId, externalUserId, externalReferenceId, planCode, totalAmount, status: "paid" } }`}</code> directly from Railway PostgreSQL so RepSetu can immediately unlock access even before/alongside the signed webhook!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
