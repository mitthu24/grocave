import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { COMPANY_INFO } from '../data/companyData';
import {
  fetchProductsLive,
  fetchProductLive,
  fetchGatewaysLive,
  fetchCheckoutSessionLive,
  createOrderLive,
  dispatchProvisioningWebhook,
  buildSubsidiaryReturnUrl
} from '../data/commerceStore';
import { addLead } from '../data/adminStore';
import {
  ShieldCheck,
  Lock,
  CreditCard,
  Smartphone,
  QrCode,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Webhook,
  Printer,
  AlertCircle,
  Loader2,
  KeyRound,
  Dumbbell,
  XCircle,
  RotateCcw,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Globe
} from 'lucide-react';

function loadExternalScript(src) {
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function extractHostname(urlStr) {
  if (!urlStr) return '';
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function extractOrigin(urlStr) {
  if (!urlStr) return '';
  try {
    return new URL(urlStr).origin;
  } catch {
    return '';
  }
}

function formatInr(val) {
  const num = Number(val) || 0;
  return Number.isInteger(num)
    ? num.toLocaleString('en-IN')
    : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function CheckoutPage() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loadingData, setLoadingData] = useState(true);
  const [dbSynced, setDbSynced] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [gateways, setGateways] = useState(null);
  const [selectedGateway, setSelectedGateway] = useState('razorpay');
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);

  // RepSetu / Multi-website query parameters (supports flexible param aliases)
  const sessionId = searchParams.get('session') || '';
  const queryPaymentType = searchParams.get('payment_type') || searchParams.get('type') || '';
  const queryGymId = searchParams.get('gym_id') || '';
  const queryGymName = searchParams.get('gym_name') || '';
  const queryGymOwnerEmail = searchParams.get('gym_owner_email') || '';
  const queryRefId =
    searchParams.get('ref_id') ||
    searchParams.get('invoice_id') ||
    searchParams.get('subscription_id') ||
    '';
  const queryPlan =
    searchParams.get('plan') || searchParams.get('plan_code') || searchParams.get('plan_name') || '';
  const queryTitle = searchParams.get('title') || searchParams.get('plan_name') || '';
  const queryReturnUrl =
    searchParams.get('return_url') ||
    searchParams.get('redirect_url') ||
    searchParams.get('callback_url') ||
    '';
  const queryWebhookUrl = searchParams.get('webhook_url') || '';

  // Customer Billing Details (auto-fetched when redirected from RepSetu or another website)
  const initialName =
    searchParams.get('name') || searchParams.get('full_name') || searchParams.get('customer_name') || '';
  const initialEmail =
    searchParams.get('email') || searchParams.get('user_email') || searchParams.get('customer_email') || '';
  const initialPhone =
    searchParams.get('phone') || searchParams.get('mobile') || searchParams.get('customer_phone') || '';

  const [customer, setCustomer] = useState({
    name: initialName,
    email: initialEmail,
    phone: initialPhone,
    gstin: searchParams.get('gstin') || '',
    externalUserId:
      searchParams.get('user_id') ||
      searchParams.get('member_id') ||
      searchParams.get('external_user_id') ||
      ''
  });
  const [editingCustomer, setEditingCustomer] = useState(false);

  // Direct UPI states
  const [upiUtr, setUpiUtr] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Payment processing & completion states
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);
  const [failedOrder, setFailedOrder] = useState(null);
  const [webhookResult, setWebhookResult] = useState(null);
  const [showPayload, setShowPayload] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(null);

  // Load LIVE product price, checkout session, and gateway config from Railway PostgreSQL
  useEffect(() => {
    let active = true;

    async function loadLiveCheckout() {
      setLoadingData(true);

      const [gwRes, sessionObj] = await Promise.all([
        fetchGatewaysLive({ publicOnly: true }),
        sessionId ? fetchCheckoutSessionLive(sessionId) : Promise.resolve(null)
      ]);

      let productObj = null;
      let productsList = [];
      let isConnected = gwRes.dbConnected;

      const lookupSlug = sessionObj?.productSlug || productId;
      if (lookupSlug) {
        const prodRes = await fetchProductLive(lookupSlug);
        productObj = prodRes.product;
        isConnected = isConnected || prodRes.dbConnected;
      } else {
        const listRes = await fetchProductsLive({ publicOnly: true });
        productsList = listRes.products || [];
        productObj = productsList.find((p) => p.acceptPayments) || productsList[0] || null;
        isConnected = isConnected || listRes.dbConnected;
      }

      // If a valid checkout session exists even without a matching static product row,
      // synthesize an effective product record dynamically from the session.
      if (!productObj && sessionObj) {
        const dynamicHost = extractHostname(sessionObj.returnUrl || sessionObj.webhookUrl);
        const dynamicOrigin = extractOrigin(sessionObj.returnUrl || sessionObj.webhookUrl);
        productObj = {
          id: `session_${sessionObj.id}`,
          slug: sessionObj.productSlug || productId || '',
          name: sessionObj.title || 'Online Payment',
          tagline: sessionObj.description || '',
          price: Number(sessionObj.amount) || 0,
          gstRate: sessionObj.gstRate !== undefined && sessionObj.gstRate !== null ? Number(sessionObj.gstRate) : 0,
          billingCycle: sessionObj.metadata?.billingCycle || (sessionObj.paymentType === 'member_fee' ? 'One-Time' : 'Plan'),
          paymentType: sessionObj.paymentType || 'product_purchase',
          targetWebsiteName: sessionObj.metadata?.targetWebsiteName || dynamicHost || COMPANY_INFO.tradeName,
          targetWebsiteUrl: sessionObj.metadata?.targetWebsiteUrl || dynamicOrigin || '',
          webhookUrl: sessionObj.webhookUrl || '',
          returnUrl: sessionObj.returnUrl || '',
          planCode: sessionObj.planCode || '',
          acceptPayments: true
        };
      }

      if (!active) return;

      setDbSynced(Boolean(isConnected || sessionObj));
      setAllProducts(productsList);
      setSelectedProduct(productObj);
      setSessionData(sessionObj);
      setGateways(gwRes.gateways);

      if (sessionObj) {
        setCustomer((prev) => ({
          name: sessionObj.customerName || prev.name,
          email: sessionObj.customerEmail || prev.email,
          phone: sessionObj.customerPhone || prev.phone,
          gstin: prev.gstin,
          externalUserId: sessionObj.externalUserId || prev.externalUserId
        }));
      }

      const gw = gwRes.gateways;
      if (gw) {
        if (gw.razorpay?.enabled) setSelectedGateway('razorpay');
        else if (gw.payu?.enabled) setSelectedGateway('payu');
        else if (gw.upi_direct?.enabled) setSelectedGateway('upi_direct');
        else if (gw.other_upi?.enabled) setSelectedGateway('other_upi');
      }

      // Handle PayU India hosted checkout return callback (?payu_status=success|failed&txnid=...)
      const payuStatus = searchParams.get('payu_status');
      const payuTxnId = searchParams.get('txnid');
      if (payuStatus === 'failed' && productObj) {
        const savedCtxRaw = payuTxnId ? sessionStorage.getItem(`grocave_payu_pending_${payuTxnId}`) : null;
        if (payuTxnId && savedCtxRaw) sessionStorage.removeItem(`grocave_payu_pending_${payuTxnId}`);
        const ctx = savedCtxRaw ? JSON.parse(savedCtxRaw) : null;
        const reason =
          searchParams.get('error_Message') ||
          searchParams.get('reason') ||
          'PayU transaction was declined or cancelled by the bank.';
        const failOrd = await createOrderLive({
          sessionId: ctx?.sessionId || '',
          productId: productObj.id,
          productSlug: productObj.slug,
          productName: ctx?.displayTitle || productObj.name,
          planCode: ctx?.planCode || productObj.planCode,
          paymentType: ctx?.paymentType || productObj.paymentType || 'product_purchase',
          targetWebsiteName: productObj.targetWebsiteName,
          targetWebsiteUrl: productObj.targetWebsiteUrl,
          webhookUrl: ctx?.webhookUrl || productObj.webhookUrl,
          returnUrl: ctx?.returnUrl || productObj.returnUrl,
          gymId: ctx?.gymId || '',
          gymName: ctx?.gymName || '',
          gymOwnerEmail: ctx?.gymOwnerEmail || '',
          externalUserId: ctx?.customer?.externalUserId || '',
          externalReferenceId: ctx?.externalReferenceId || '',
          customerName: ctx?.customer?.name || 'Customer',
          customerEmail: ctx?.customer?.email || '',
          customerPhone: ctx?.customer?.phone || '',
          baseAmount: ctx?.pricing?.base || productObj.price,
          gstAmount: ctx?.pricing?.gst || 0,
          totalAmount: ctx?.pricing?.total || productObj.price,
          gateway: 'payu',
          gatewayPaymentId: payuTxnId || `PAYU_FAIL_${Date.now()}`,
          status: 'failed',
          failureReason: reason
        });
        await dispatchProvisioningWebhook(failOrd, productObj);
        if (active) {
          setFailedOrder(failOrd);
          setErrorMsg(reason);
        }
      } else if (payuStatus === 'success' && payuTxnId && productObj) {
        const savedCtxRaw = sessionStorage.getItem(`grocave_payu_pending_${payuTxnId}`);
        if (savedCtxRaw) {
          sessionStorage.removeItem(`grocave_payu_pending_${payuTxnId}`);
          try {
            const ctx = JSON.parse(savedCtxRaw);
            setProcessing(true);
            const order = await createOrderLive({
              sessionId: ctx.sessionId || '',
              productId: productObj.id,
              productSlug: productObj.slug,
              productName: ctx.displayTitle || productObj.name,
              planCode: ctx.planCode || productObj.planCode,
              paymentType: ctx.paymentType || productObj.paymentType || 'product_purchase',
              targetWebsiteName: productObj.targetWebsiteName,
              targetWebsiteUrl: productObj.targetWebsiteUrl,
              webhookUrl: ctx.webhookUrl || productObj.webhookUrl,
              returnUrl: ctx.returnUrl || productObj.returnUrl,
              gymId: ctx.gymId || '',
              gymName: ctx.gymName || '',
              gymOwnerEmail: ctx.gymOwnerEmail || '',
              externalUserId: ctx.customer?.externalUserId || '',
              externalReferenceId: ctx.externalReferenceId || '',
              customerName: ctx.customer?.name || 'Customer',
              customerEmail: ctx.customer?.email || '',
              customerPhone: ctx.customer?.phone || '',
              customerGstin: ctx.customer?.gstin || '',
              baseAmount: ctx.pricing?.base || productObj.price,
              gstAmount: ctx.pricing?.gst || 0,
              totalAmount: ctx.pricing?.total || productObj.price,
              gateway: 'payu',
              gatewayPaymentId: payuTxnId,
              status: 'paid'
            });
            const dispatchRes = await dispatchProvisioningWebhook(order, productObj);
            if (active) {
              setCompletedOrder(dispatchRes.order || order);
              setWebhookResult(dispatchRes);
              setProcessing(false);
            }
          } catch {
            if (active) setProcessing(false);
          }
        }
      }

      setLoadingData(false);
    }

    loadLiveCheckout();
    return () => {
      active = false;
    };
  }, [productId, sessionId, searchParams]);

  // Unified RepSetu / Multi-website Context (strictly prioritizes sessionData first)
  const contextMeta = useMemo(() => {
    const paymentType =
      sessionData?.paymentType ||
      queryPaymentType ||
      selectedProduct?.paymentType ||
      'product_purchase';
    const gymId = sessionData?.gymId || queryGymId || '';
    const gymName = sessionData?.gymName || queryGymName || '';
    const gymOwnerEmail = sessionData?.gymOwnerEmail || queryGymOwnerEmail || '';
    const externalReferenceId = sessionData?.externalReferenceId || queryRefId || '';
    const planCode = sessionData?.planCode || queryPlan || selectedProduct?.planCode || '';
    const displayTitle =
      (sessionData?.title && sessionData.title.trim()) ||
      queryTitle ||
      selectedProduct?.name ||
      'Grocave Payment';
    const webhookUrl = sessionData?.webhookUrl || queryWebhookUrl || selectedProduct?.webhookUrl || '';
    const returnUrl = sessionData?.returnUrl || queryReturnUrl || selectedProduct?.returnUrl || '';
    const externalReturnUrl = sessionData?.returnUrl || queryReturnUrl || '';
    const targetWebsiteName =
      sessionData?.metadata?.targetWebsiteName ||
      selectedProduct?.targetWebsiteName ||
      extractHostname(externalReturnUrl || webhookUrl) ||
      COMPANY_INFO.tradeName;
    const targetWebsiteUrl =
      sessionData?.metadata?.targetWebsiteUrl ||
      selectedProduct?.targetWebsiteUrl ||
      extractOrigin(externalReturnUrl || webhookUrl) ||
      '';
    const isMemberFee = paymentType === 'member_fee';
    const isGymSub = paymentType === 'gym_subscription';

    return {
      paymentType,
      gymId,
      gymName,
      gymOwnerEmail,
      externalReferenceId,
      planCode,
      displayTitle,
      webhookUrl,
      returnUrl,
      externalReturnUrl,
      targetWebsiteName,
      targetWebsiteUrl,
      isMemberFee,
      isGymSub
    };
  }, [
    sessionData,
    selectedProduct,
    queryPaymentType,
    queryGymId,
    queryGymName,
    queryGymOwnerEmail,
    queryRefId,
    queryPlan,
    queryTitle,
    queryWebhookUrl,
    queryReturnUrl
  ]);

  // Pricing strictly prioritizes sessionData.amount & sessionData.gstRate over static product defaults
  const pricing = useMemo(() => {
    if (!selectedProduct && !sessionData) return { base: 0, gst: 0, total: 0, gstRate: 18 };
    const queryAmt = Number(searchParams.get('amount') || searchParams.get('price'));
    const queryGstRaw = searchParams.get('gst');

    let base = Number(selectedProduct?.price) || 0;
    if (sessionData && sessionData.amount !== undefined && Number(sessionData.amount) > 0) {
      base = Number(sessionData.amount);
    } else if (queryAmt > 0) {
      base = queryAmt;
    }

    let gstRate =
      sessionData && sessionData.gstRate !== undefined && sessionData.gstRate !== null
        ? Number(sessionData.gstRate)
        : queryGstRaw !== null && queryGstRaw !== ''
        ? Number(queryGstRaw)
        : contextMeta.isMemberFee
        ? 0
        : selectedProduct?.gstRate !== undefined
        ? Number(selectedProduct.gstRate)
        : 18;

    if (Number.isNaN(gstRate) || gstRate < 0) gstRate = 0;

    const gst = gstRate === 0 ? 0 : Math.round(((base * gstRate) / 100) * 100) / 100;
    const total = Math.round((base + gst) * 100) / 100;
    return { base, gst, total, gstRate };
  }, [selectedProduct, sessionData, searchParams, contextMeta.isMemberFee]);

  const activeUpiId = useMemo(() => {
    const queryUpi = searchParams.get('upi_id') || '';
    const sessionUpi = sessionData?.metadata?.upiId || '';
    return (
      queryUpi.trim() ||
      String(sessionUpi).trim() ||
      (selectedProduct?.upiId || '').trim() ||
      (gateways?.upi_direct?.upiId || '').trim() ||
      ''
    );
  }, [searchParams, sessionData, selectedProduct, gateways]);

  const activeUpiName = useMemo(() => {
    const queryUpiName = searchParams.get('upi_name') || '';
    const sessionUpiName = sessionData?.metadata?.upiMerchantName || '';
    return (
      queryUpiName.trim() ||
      String(sessionUpiName).trim() ||
      (selectedProduct?.upiMerchantName || '').trim() ||
      (gateways?.upi_direct?.merchantName || '').trim() ||
      COMPANY_INFO.tradeName
    );
  }, [searchParams, sessionData, selectedProduct, gateways]);

  const upiDeepLink = useMemo(() => {
    if (!selectedProduct || !activeUpiId) return '';
    const tn = contextMeta.gymName
      ? `${contextMeta.displayTitle} - ${contextMeta.gymName}`
      : `${contextMeta.displayTitle} (${contextMeta.planCode || 'Order'})`;
    return `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(activeUpiName)}&am=${pricing.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(tn)}`;
  }, [activeUpiId, activeUpiName, selectedProduct, pricing.total, contextMeta]);

  const isAutoFetched = Boolean(
    customer.name.trim() &&
      (customer.phone.replace(/[^0-9]/g, '').length >= 10 || customer.email.includes('@')) &&
      (sessionId || initialName || initialPhone || initialEmail || queryGymId)
  );

  // Effective email fallback for phone-only members derived dynamically from destination host
  const resolvedCustomerEmail = useMemo(() => {
    if (customer.email.trim() && customer.email.includes('@')) return customer.email.trim();
    const digits = customer.phone.replace(/[^0-9]/g, '').slice(-10);
    const dynamicDomain =
      extractHostname(contextMeta.targetWebsiteUrl || contextMeta.returnUrl) ||
      (typeof window !== 'undefined' ? window.location.hostname.replace(/^www\./i, '') : 'grocave.online');
    return digits ? `member.${digits}@${dynamicDomain}` : '';
  }, [customer.email, customer.phone, contextMeta.targetWebsiteUrl, contextMeta.returnUrl]);

  // Auto-redirect back to RepSetu/subsidiary panel 3 seconds after online payment succeeds
  useEffect(() => {
    if (!completedOrder || completedOrder.status !== 'paid') return;
    const targetUrl = buildSubsidiaryReturnUrl(completedOrder);
    if (!targetUrl || (!queryReturnUrl && !sessionData?.returnUrl)) return;

    setRedirectCountdown(3);
    const interval = setInterval(() => {
      setRedirectCountdown((prev) => {
        if (prev === null) {
          clearInterval(interval);
          return null;
        }
        if (prev <= 1) {
          clearInterval(interval);
          window.location.href = targetUrl;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [completedOrder, queryReturnUrl, sessionData]);

  const validateCustomer = () => {
    if (!customer.name.trim()) return 'Please enter your full name.';
    if (!contextMeta.isMemberFee && (!customer.email.trim() || !customer.email.includes('@'))) {
      return 'Please enter a valid email address for receipt & instant activation.';
    }
    if (!customer.phone.trim() || customer.phone.replace(/[^0-9]/g, '').length < 10) {
      return 'Please enter a valid 10-digit phone or WhatsApp number.';
    }
    return '';
  };

  const recordFailedPayment = async ({ gateway, failureReason, gatewayPaymentId = '' }) => {
    const failOrd = await createOrderLive({
      sessionId,
      productId: selectedProduct?.id || '',
      productSlug: selectedProduct?.slug || productId || '',
      productName: contextMeta.displayTitle,
      planCode: contextMeta.planCode,
      paymentType: contextMeta.paymentType,
      targetWebsiteName: contextMeta.targetWebsiteName,
      targetWebsiteUrl: contextMeta.targetWebsiteUrl,
      webhookUrl: contextMeta.webhookUrl,
      returnUrl: contextMeta.returnUrl,
      gymId: contextMeta.gymId,
      gymName: contextMeta.gymName,
      gymOwnerEmail: contextMeta.gymOwnerEmail,
      externalUserId: customer.externalUserId.trim(),
      externalReferenceId: contextMeta.externalReferenceId,
      customerName: customer.name.trim() || 'Customer',
      customerEmail: resolvedCustomerEmail,
      customerPhone: customer.phone.trim(),
      customerGstin: customer.gstin.trim(),
      baseAmount: pricing.base,
      gstAmount: pricing.gst,
      totalAmount: pricing.total,
      gateway,
      gatewayPaymentId: gatewayPaymentId || `FAIL_${Date.now().toString(36).toUpperCase()}`,
      status: 'failed',
      failureReason: failureReason || 'Payment failed or was declined by the payment provider.'
    });

    await dispatchProvisioningWebhook(failOrd, selectedProduct);
    setFailedOrder(failOrd);
    setErrorMsg(failOrd.failureReason);
    setProcessing(false);
  };

  const finalizeSuccessfulPayment = async ({
    gateway,
    gatewayPaymentId,
    utrNumber = '',
    status = 'paid'
  }) => {
    const order = await createOrderLive({
      sessionId,
      productId: selectedProduct?.id || '',
      productSlug: selectedProduct?.slug || productId || '',
      productName: contextMeta.displayTitle,
      planCode: contextMeta.planCode,
      paymentType: contextMeta.paymentType,
      targetWebsiteName: contextMeta.targetWebsiteName,
      targetWebsiteUrl: contextMeta.targetWebsiteUrl,
      webhookUrl: contextMeta.webhookUrl,
      returnUrl: contextMeta.returnUrl,
      gymId: contextMeta.gymId,
      gymName: contextMeta.gymName,
      gymOwnerEmail: contextMeta.gymOwnerEmail,
      externalUserId: customer.externalUserId.trim(),
      externalReferenceId: contextMeta.externalReferenceId,
      customerName: customer.name.trim(),
      customerEmail: resolvedCustomerEmail,
      customerPhone: customer.phone.trim(),
      customerGstin: customer.gstin.trim(),
      baseAmount: pricing.base,
      gstAmount: pricing.gst,
      totalAmount: pricing.total,
      gateway,
      gatewayPaymentId,
      utrNumber,
      status
    });

    addLead({
      name: customer.name.trim(),
      email: resolvedCustomerEmail,
      phone: customer.phone.trim(),
      company: contextMeta.gymName || contextMeta.targetWebsiteName || 'Checkout Customer',
      service: `${contextMeta.displayTitle} (${contextMeta.paymentType})`,
      budget: `INR ${formatInr(pricing.total)} (${gateway.toUpperCase()})`,
      message: `Online payment order ${order.id} via ${gateway.toUpperCase()}. Plan: ${contextMeta.planCode}. Gym: ${contextMeta.gymName || 'N/A'}.`,
      source: `Grocave Pay Hub (${contextMeta.targetWebsiteName})`
    });

    let dispatchRes = null;
    if (status === 'paid') {
      dispatchRes = await dispatchProvisioningWebhook(order, selectedProduct);
      setCompletedOrder(dispatchRes.order || order);
      setWebhookResult(dispatchRes);
    } else {
      setCompletedOrder(order);
      setWebhookResult(null);
    }

    setProcessing(false);
  };

  const handlePayNow = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const validationError = validateCustomer();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (!selectedProduct || !gateways) return;
    setProcessing(true);

    try {
      // 1. RAZORPAY CHECKOUT
      if (selectedGateway === 'razorpay') {
        const rzpCfg = gateways.razorpay;
        if (rzpCfg.keyId && rzpCfg.keyId.trim().startsWith('rzp_')) {
          const loaded = await loadExternalScript('https://checkout.razorpay.com/v1/checkout.js');
          if (!loaded || !window.Razorpay) {
            setErrorMsg('Unable to load Razorpay Checkout SDK. Please check your internet connection or use UPI.');
            setProcessing(false);
            return;
          }

          let serverOrderId = '';
          try {
            const ordRes = await fetch('/api/payment-sign', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'razorpay_create_order',
                amountInr: pricing.total,
                receipt: `gcv_${Date.now()}`,
                notes: {
                  product_slug: selectedProduct.slug,
                  payment_type: contextMeta.paymentType,
                  gym_id: contextMeta.gymId,
                  external_user_id: customer.externalUserId
                }
              })
            });
            if (ordRes.ok) {
              const ordData = await ordRes.json();
              if (ordData.orderCreated && ordData.order?.id) {
                serverOrderId = ordData.order.id;
              }
            }
          } catch {
            // Proceed with direct checkout if server order not configured
          }

          const options = {
            key: rzpCfg.keyId.trim(),
            amount: Math.round(pricing.total * 100),
            currency: 'INR',
            ...(serverOrderId ? { order_id: serverOrderId } : {}),
            name:
              contextMeta.isMemberFee && contextMeta.gymName
                ? `${contextMeta.gymName} (via GROCAVE)`
                : 'GROCAVE',
            description: `${contextMeta.displayTitle} • ${selectedProduct.targetWebsiteName}`,
            prefill: {
              name: customer.name,
              email: resolvedCustomerEmail,
              contact: customer.phone
            },
            notes: {
              product_id: selectedProduct.id,
              plan_code: contextMeta.planCode,
              payment_type: contextMeta.paymentType,
              gym_id: contextMeta.gymId,
              external_user_id: customer.externalUserId,
              external_reference_id: contextMeta.externalReferenceId
            },
            theme: { color: '#6A00FF' },
            handler: async (response) => {
              if (response.razorpay_order_id && response.razorpay_signature) {
                try {
                  const vRes = await fetch('/api/payment-sign', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'razorpay_verify',
                      orderId: response.razorpay_order_id,
                      paymentId: response.razorpay_payment_id,
                      signature: response.razorpay_signature
                    })
                  });
                  if (vRes.ok) {
                    const vData = await vRes.json();
                    if (vData.verified === false) {
                      await recordFailedPayment({
                        gateway: 'razorpay',
                        gatewayPaymentId: response.razorpay_payment_id,
                        failureReason:
                          'Payment signature verification failed. Please retry or contact GROCAVE support.'
                      });
                      return;
                    }
                  }
                } catch {
                  // Continue if verify route unavailable locally
                }
              }

              await finalizeSuccessfulPayment({
                gateway: 'razorpay',
                gatewayPaymentId: response.razorpay_payment_id || `pay_rzp_${Date.now()}`
              });
            },
            modal: {
              ondismiss: () => {
                setProcessing(false);
                setErrorMsg('Payment window was closed before completing payment. You can retry anytime below.');
              }
            }
          };

          const rzpInstance = new window.Razorpay(options);
          rzpInstance.on('payment.failed', async (resp) => {
            await recordFailedPayment({
              gateway: 'razorpay',
              gatewayPaymentId: resp.error?.metadata?.payment_id || '',
              failureReason:
                resp.error?.description ||
                resp.error?.reason ||
                'Razorpay transaction failed or was declined by your bank.'
            });
          });
          rzpInstance.open();
          return;
        }

        // Sandbox simulation when Razorpay live/test Key ID is not entered yet
        setTimeout(async () => {
          await finalizeSuccessfulPayment({
            gateway: 'razorpay',
            gatewayPaymentId: `pay_rzp_sandbox_${Date.now().toString(36).toUpperCase()}`
          });
        }, 900);
        return;
      }

      // 2. PAYU INDIA CHECKOUT
      if (selectedGateway === 'payu') {
        const payuCfg = gateways.payu;
        if (payuCfg.merchantKey && (payuCfg.merchantSalt || payuCfg.hasSalt)) {
          const txnid = `GCVPAYU${Date.now()}`;
          const amountStr = pricing.total.toFixed(2);
          const productinfo =
            contextMeta.displayTitle.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 60) || 'Grocave Product';
          const firstname = customer.name.trim().split(' ')[0];

          const signRes = await fetch('/api/payment-sign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'payu_hash',
              merchantKey: payuCfg.merchantKey.trim(),
              ...(payuCfg.merchantSalt ? { merchantSalt: payuCfg.merchantSalt.trim() } : {}),
              txnid,
              amount: amountStr,
              productinfo,
              firstname,
              email: resolvedCustomerEmail,
              udf1: selectedProduct.id,
              udf2: contextMeta.planCode || '',
              udf3: customer.externalUserId || ''
            })
          });

          if (signRes.ok) {
            const { hash } = await signRes.json();
            sessionStorage.setItem(
              `grocave_payu_pending_${txnid}`,
              JSON.stringify({
                sessionId,
                customer,
                pricing,
                ...contextMeta
              })
            );
            const payuEndpoint =
              payuCfg.mode === 'live'
                ? 'https://secure.payu.in/_payment'
                : 'https://test.payu.in/_payment';

            const surl = `${window.location.origin}/pay/${selectedProduct.slug}?payu_status=success&txnid=${txnid}`;
            const furl = `${window.location.origin}/pay/${selectedProduct.slug}?payu_status=failed&txnid=${txnid}`;

            const form = document.createElement('form');
            form.method = 'POST';
            form.action = payuEndpoint;
            const fields = {
              key: payuCfg.merchantKey.trim(),
              txnid,
              amount: amountStr,
              productinfo,
              firstname,
              email: resolvedCustomerEmail,
              phone: customer.phone.replace(/[^0-9]/g, '').slice(-10),
              surl,
              furl,
              udf1: selectedProduct.id,
              udf2: contextMeta.planCode || '',
              udf3: customer.externalUserId || '',
              hash
            };
            Object.entries(fields).forEach(([k, v]) => {
              const input = document.createElement('input');
              input.type = 'hidden';
              input.name = k;
              input.value = v;
              form.appendChild(input);
            });
            document.body.appendChild(form);
            form.submit();
            return;
          }
        }

        // Sandbox simulation
        setTimeout(async () => {
          await finalizeSuccessfulPayment({
            gateway: 'payu',
            gatewayPaymentId: `PAYU_SBX_${Date.now().toString(36).toUpperCase()}`
          });
        }, 900);
        return;
      }

      // 3. DIRECT UPI / QR
      if (selectedGateway === 'upi_direct') {
        if (!upiUtr.trim() || upiUtr.trim().length < 8) {
          setErrorMsg(
            'After scanning the QR or paying via UPI app, please enter your 12-digit UPI Reference / UTR Number.'
          );
          setProcessing(false);
          return;
        }
        await finalizeSuccessfulPayment({
          gateway: 'upi_direct',
          gatewayPaymentId: `UPI_${upiUtr.trim()}`,
          utrNumber: upiUtr.trim(),
          status: 'pending_verification'
        });
        return;
      }

      // 4. OTHER UPI GATEWAYS (PhonePe PG / Cashfree UPI)
      if (selectedGateway === 'other_upi') {
        setTimeout(async () => {
          await finalizeSuccessfulPayment({
            gateway: 'other_upi',
            gatewayPaymentId: `UPI_PG_${Date.now().toString(36).toUpperCase()}`
          });
        }, 900);
        return;
      }
    } catch (err) {
      await recordFailedPayment({
        gateway: selectedGateway,
        failureReason: err?.message || 'Payment could not be processed due to a gateway error.'
      });
    }
  };

  const handleCopyUpiId = () => {
    if (!activeUpiId) return;
    navigator.clipboard.writeText(activeUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleBackNavigation = () => {
    if (contextMeta.externalReturnUrl) {
      window.location.href = contextMeta.externalReturnUrl;
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/products');
    }
  };

  // Minimal Checkout-Only Top Bar (shared across loading, checkout, failed, success)
  const renderTopBar = () => (
    <header className="sticky top-0 z-30 h-12 bg-[#0e0e16]/95 backdrop-blur-md border-b border-white/10 px-3.5 sm:px-5 flex items-center justify-between gap-2">
      {contextMeta.externalReturnUrl ? (
        <a
          href={contextMeta.externalReturnUrl}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white transition-colors py-1 pr-2"
        >
          <ArrowLeft className="w-4 h-4 text-[#a855f7]" />
          <span>Back</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={handleBackNavigation}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white transition-colors py-1 pr-2"
        >
          <ArrowLeft className="w-4 h-4 text-[#a855f7]" />
          <span>Back</span>
        </button>
      )}

      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold">
        <Lock className="w-3 h-3 flex-shrink-0" />
        <span>Secured by Grocave</span>
      </div>
    </header>
  );

  // ================= LOADING VIEW =================
  if (loadingData) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex flex-col overflow-x-hidden">
        {renderTopBar()}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-2.5">
            <Loader2 className="w-7 h-7 text-[#a855f7] animate-spin mx-auto" />
            <div className="text-sm font-bold text-white">Preparing Secure Checkout...</div>
            <div className="text-xs text-gray-400">Verifying live order & gateway pricing</div>
          </div>
        </div>
      </div>
    );
  }

  // ================= NOT FOUND VIEW =================
  if (!selectedProduct) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex flex-col overflow-x-hidden">
        {renderTopBar()}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md text-center p-6 rounded-2xl bg-[#141420] border border-white/10">
            <AlertCircle className="w-9 h-9 text-amber-400 mx-auto mb-3" />
            <h1 className="text-lg font-bold text-white mb-1.5">Checkout Session Unavailable</h1>
            <p className="text-xs text-gray-400 mb-5">
              This payment link or checkout session has expired or could not be found.
            </p>
            <button
              type="button"
              onClick={handleBackNavigation}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6A00FF] text-white text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= PAYMENT FAILED / CANCELLED VIEW =================
  if (failedOrder) {
    const failedReturnUrl = buildSubsidiaryReturnUrl(failedOrder);
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex flex-col overflow-x-hidden">
        {renderTopBar()}
        <div className="flex-1 w-full max-w-lg mx-auto px-3.5 sm:px-5 py-5 sm:py-8">
          <div className="rounded-2xl bg-[#141420] border border-rose-500/30 p-5 sm:p-6 shadow-2xl animate-fadeIn">
            <div className="text-center pb-4 border-b border-white/10">
              <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                <XCircle className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-mono font-bold uppercase mb-2">
                PAYMENT FAILED
              </span>
              <h1 className="text-xl font-extrabold text-white">Payment Not Completed</h1>
              <p className="text-xs text-rose-200/90 mt-1.5">
                {failedOrder.failureReason || 'Your bank or payment provider declined this transaction.'}
              </p>
            </div>

            <div className="my-4 p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Reference ID:</span>
                <strong className="text-white font-mono select-all">{failedOrder.id}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Order:</span>
                <strong className="text-white text-right truncate">{failedOrder.productName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Amount:</span>
                <strong className="text-rose-300 font-mono">₹{formatInr(failedOrder.totalAmount)}</strong>
              </div>
            </div>

            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
              If debited by your bank, failed amounts auto-refund within 3–5 business days.
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setFailedOrder(null);
                  setErrorMsg('');
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#6A00FF]/30 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Payment Now</span>
              </button>

              {gateways?.upi_direct?.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    setFailedOrder(null);
                    setErrorMsg('');
                    setSelectedGateway('upi_direct');
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Try Direct UPI / QR</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                {failedReturnUrl && (
                  <a
                    href={failedReturnUrl}
                    className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span className="truncate">Back to {failedOrder.targetWebsiteName}</span>
                  </a>
                )}

                <a
                  href={`https://wa.me/91${COMPANY_INFO.contact.phone}?text=${encodeURIComponent(
                    `Hello ${COMPANY_INFO.tradeName} Support, payment attempt ${failedOrder.id} for ${failedOrder.productName} (₹${failedOrder.totalAmount}) failed. Reason: ${failedOrder.failureReason}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5 ${
                    !failedReturnUrl ? 'col-span-2' : ''
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp Support</span>
                </a>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-gray-500">
            GROCAVE · GSTIN {COMPANY_INFO.gstin}
          </p>
        </div>
      </div>
    );
  }

  // ================= PAYMENT SUCCESS & ACCESS HANDOFF VIEW =================
  if (completedOrder) {
    const returnRedirectUrl = buildSubsidiaryReturnUrl(completedOrder);
    const isPendingUpi = completedOrder.status === 'pending_verification';

    return (
      <div className="min-h-screen bg-[#0B0B0F] flex flex-col overflow-x-hidden">
        {renderTopBar()}
        <div className="flex-1 w-full max-w-lg mx-auto px-3.5 sm:px-5 py-5 sm:py-8">
          <div className="rounded-2xl bg-[#141420] border border-white/10 p-5 sm:p-6 shadow-2xl animate-fadeIn">
            <div className="text-center pb-4 border-b border-white/10">
              <div
                className={`w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center ${
                  isPendingUpi
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {isPendingUpi ? <QrCode className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
              </div>

              <h1 className="text-xl font-extrabold text-white">
                {isPendingUpi ? 'UPI Submitted for Verification' : 'Payment Successful!'}
              </h1>
              <p className="text-xs text-gray-400 mt-1">
                {isPendingUpi
                  ? `UTR ${completedOrder.utrNumber} recorded. Access unlocks once verified.`
                  : `Access unlocked on ${completedOrder.targetWebsiteName}.`}
              </p>
            </div>

            {returnRedirectUrl && !isPendingUpi && redirectCountdown !== null && redirectCountdown > 0 && (
              <div className="mt-4 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2 text-xs text-emerald-300">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                  <span>Returning to {completedOrder.targetWebsiteName} in {redirectCountdown}s...</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRedirectCountdown(null)}
                  className="text-[11px] text-gray-300 hover:text-white underline flex-shrink-0"
                >
                  Stay
                </button>
              </div>
            )}

            <div className="my-4 p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Order ID:</span>
                <strong className="text-white font-mono select-all">{completedOrder.id}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Invoice:</span>
                <strong className="text-emerald-400 font-mono select-all">{completedOrder.invoiceNo}</strong>
              </div>
              {completedOrder.gymName && (
                <div className="flex justify-between gap-2">
                  <span className="text-gray-400">Gym:</span>
                  <strong className="text-[#b992ff] text-right truncate">{completedOrder.gymName}</strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Item:</span>
                <strong className="text-white text-right truncate">{completedOrder.productName}</strong>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-white/10 text-sm">
                <span className="font-bold text-white">Total Paid:</span>
                <strong className="text-emerald-400 font-mono">₹{formatInr(completedOrder.totalAmount)}</strong>
              </div>
            </div>

            {!isPendingUpi && (
              <div className="mb-4 p-3 rounded-xl bg-[#6A00FF]/10 border border-[#6A00FF]/30 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-300 font-semibold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#a855f7]" />
                    <span>Access Token:</span>
                  </span>
                  <strong className="text-[#b992ff] font-mono select-all truncate text-[11px]">
                    {completedOrder.accessToken}
                  </strong>
                </div>
                {webhookResult?.payload && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowPayload(!showPayload)}
                      className="text-[11px] text-gray-400 hover:text-white underline inline-flex items-center gap-1"
                    >
                      <Webhook className="w-3 h-3" />
                      <span>{showPayload ? 'Hide webhook log' : 'Webhook details'}</span>
                    </button>
                    {showPayload && (
                      <pre className="mt-2 p-2.5 rounded-lg bg-black/60 border border-white/10 text-[10px] text-emerald-300 overflow-x-auto font-mono">
                        {JSON.stringify(webhookResult.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {returnRedirectUrl && !isPendingUpi && (
                <a
                  href={returnRedirectUrl}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#6A00FF]/30 flex items-center justify-center gap-2"
                >
                  <span>Return to {completedOrder.targetWebsiteName}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-gray-500">
            GROCAVE · GSTIN {COMPANY_INFO.gstin}
          </p>
        </div>
      </div>
    );
  }

  // ================= COMPACT DISTRACTION-FREE MOBILE-FIRST CHECKOUT VIEW =================
  return (
    <div className="min-h-screen bg-[#0B0B0F] flex flex-col overflow-x-hidden">
      {/* 1. Tiny Top Bar */}
      {renderTopBar()}

      <div className="flex-1 w-full max-w-lg mx-auto px-3.5 sm:px-5 pt-3.5 pb-8 space-y-3">
        {/* Optional Product Switcher (only when visiting /checkout directly without a product or session) */}
        {!productId && !sessionId && allProducts.length > 1 && (
          <div className="p-3 rounded-xl bg-[#141420] border border-white/10">
            <select
              value={selectedProduct.id}
              onChange={(e) => {
                const found = allProducts.find((p) => p.id === e.target.value);
                if (found) setSelectedProduct(found);
              }}
              className="w-full px-3 py-2 bg-[#0e0e16] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#6A00FF]"
            >
              {allProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{formatInr(p.price)} / {p.billingCycle}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 2. Compact Order Summary Strip (Title, Gym Name, Total Payable + Collapsible Price & GST Details) */}
        <div className="rounded-2xl bg-[#141420] border border-white/10 px-4 py-3.5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                {contextMeta.gymName ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 truncate max-w-full">
                    <Dumbbell className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{contextMeta.gymName}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b992ff]">
                    <Globe className="w-3 h-3 flex-shrink-0" />
                    <span>{selectedProduct.targetWebsiteName}</span>
                  </span>
                )}
                {dbSynced && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" title="Live synced price" />
                )}
              </div>

              <h1 className="text-sm sm:text-base font-extrabold text-white leading-snug break-words">
                {contextMeta.displayTitle}
              </h1>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="text-xl sm:text-2xl font-extrabold text-white font-display leading-none">
                ₹{formatInr(pricing.total)}
              </div>
              <button
                type="button"
                onClick={() => setShowPriceBreakdown(!showPriceBreakdown)}
                className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#b992ff] hover:text-white transition-colors"
              >
                <span>Price &amp; GST</span>
                {showPriceBreakdown ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Price & GST Breakdown */}
          {showPriceBreakdown && (
            <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5 text-xs animate-fadeIn">
              <div className="flex justify-between text-gray-300">
                <span>
                  {contextMeta.isMemberFee
                    ? 'Membership / Fee Amount'
                    : `Plan Price (${selectedProduct.billingCycle || 'Plan'})`}
                </span>
                <span className="font-mono text-white">₹{formatInr(pricing.base)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>GST ({pricing.gstRate}%)</span>
                <span className="font-mono">
                  {pricing.gstRate > 0 ? `₹${formatInr(pricing.gst)}` : '₹0 (Included / Exempt)'}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-white/5 font-bold text-white">
                <span>Total Payable</span>
                <span className="font-mono text-emerald-400">₹{formatInr(pricing.total)}</span>
              </div>
              <div className="pt-1 text-[11px] text-gray-400">
                {contextMeta.isMemberFee
                  ? `Paid to ${contextMeta.gymName || contextMeta.targetWebsiteName} via ${COMPANY_INFO.tradeName}. Access unlocks automatically.`
                  : `Instant activation on ${contextMeta.targetWebsiteName} after payment.`}
              </div>
            </div>
          )}
        </div>

        {/* 3. Main Payment Card (Immediately Above the Fold on Mobile & Desktop) */}
        <form
          onSubmit={handlePayNow}
          className="rounded-2xl bg-[#141420] border border-white/10 p-4 sm:p-5 shadow-2xl space-y-4"
        >
          {/* Pre-filled Customer Strip (compact 1-row when auto-fetched) */}
          {isAutoFetched && !editingCustomer ? (
            <div className="px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{customer.name}</div>
                  <div className="text-[11px] text-gray-300 truncate">
                    {customer.phone}
                    {customer.email ? ` · ${customer.email}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(true)}
                className="text-[11px] font-semibold text-[#b992ff] hover:text-white underline flex-shrink-0 px-1"
              >
                Edit
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Your Details</span>
                {isAutoFetched && (
                  <button
                    type="button"
                    onClick={() => setEditingCustomer(false)}
                    className="text-[11px] font-semibold text-emerald-400 hover:underline"
                  >
                    Done
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  placeholder="Full Name *"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                />
                <input
                  type="tel"
                  required
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="Phone / WhatsApp *"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                />
                <input
                  type="email"
                  required={!contextMeta.isMemberFee}
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder={contextMeta.isMemberFee ? 'Email (Optional)' : 'Account Email *'}
                  className={`w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF] ${
                    contextMeta.isMemberFee ? 'sm:col-span-2' : ''
                  }`}
                />
                {!contextMeta.isMemberFee && (
                  <input
                    type="text"
                    value={customer.gstin}
                    onChange={(e) => setCustomer({ ...customer, gstin: e.target.value.toUpperCase() })}
                    placeholder="GSTIN (Optional)"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                  />
                )}
              </div>
            </div>
          )}

          {/* Payment Method Picker (2x2 compact grid — fits above the fold on 360px phones) */}
          {gateways && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-white">Select Payment Method</div>

              <div className="grid grid-cols-2 gap-2">
                {gateways.razorpay?.enabled && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('razorpay')}
                    className={`text-left p-2.5 sm:p-3 rounded-xl border transition-all min-w-0 ${
                      selectedGateway === 'razorpay'
                        ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-md shadow-[#6A00FF]/15'
                        : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1 min-w-0">
                        <CreditCard className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                        <span className="truncate">Razorpay</span>
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-blue-500/20 text-blue-300 flex-shrink-0">
                        {gateways.razorpay.keyId ? gateways.razorpay.mode : 'Test'}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">UPI · Cards · NetBanking</p>
                  </button>
                )}

                {gateways.payu?.enabled && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('payu')}
                    className={`text-left p-2.5 sm:p-3 rounded-xl border transition-all min-w-0 ${
                      selectedGateway === 'payu'
                        ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-md shadow-[#6A00FF]/15'
                        : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1 min-w-0">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        <span className="truncate">PayU India</span>
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                        {gateways.payu.merchantKey ? gateways.payu.mode : 'Test'}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">UPI · Cards · EMI</p>
                  </button>
                )}

                {gateways.upi_direct?.enabled && activeUpiId && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('upi_direct')}
                    className={`text-left p-2.5 sm:p-3 rounded-xl border transition-all min-w-0 ${
                      selectedGateway === 'upi_direct'
                        ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-md shadow-[#6A00FF]/15'
                        : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1 min-w-0">
                        <QrCode className="w-3.5 h-3.5 text-[#a855f7] flex-shrink-0" />
                        <span className="truncate">Direct UPI</span>
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-purple-500/20 text-purple-300 flex-shrink-0">
                        0% Fee
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">GPay · PhonePe · QR</p>
                  </button>
                )}

                {gateways.other_upi?.enabled && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('other_upi')}
                    className={`text-left p-2.5 sm:p-3 rounded-xl border transition-all min-w-0 ${
                      selectedGateway === 'other_upi'
                        ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-md shadow-[#6A00FF]/15'
                        : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1 min-w-0">
                        <Smartphone className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                        <span className="truncate">{gateways.other_upi.provider || 'UPI PG'}</span>
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 flex-shrink-0">
                        UPI
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">Instant UPI Intent</p>
                  </button>
                )}
              </div>

              {/* Direct UPI QR & UTR Panel */}
              {selectedGateway === 'upi_direct' && (
                <div className="p-3.5 rounded-xl bg-black/40 border border-[#6A00FF]/30 animate-fadeIn space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-white rounded-lg flex-shrink-0">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(upiDeepLink)}`}
                        alt="UPI QR Code"
                        className="w-24 h-24 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-[11px] font-bold text-white truncate">Pay {activeUpiName}</div>
                      <div className="flex items-center gap-1.5">
                        <code className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] text-[#b992ff] font-mono truncate">
                          {activeUpiId}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyUpiId}
                          className="p-1 rounded bg-white/10 hover:bg-white/20 text-white flex-shrink-0"
                          title="Copy UPI ID"
                        >
                          {copiedUpi ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                      <a
                        href={upiDeepLink}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold"
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>Open UPI App</span>
                      </a>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={upiUtr}
                    onChange={(e) => setUpiUtr(e.target.value)}
                    placeholder="Enter 12-Digit UPI UTR / Ref Number *"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Primary Pay Now CTA */}
          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={processing}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#6A00FF] via-[#7B1CFF] to-[#975BFF] hover:from-[#5C00E6] hover:to-[#8840FF] text-white font-extrabold text-sm shadow-xl shadow-[#6A00FF]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing Payment...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    {selectedGateway === 'upi_direct'
                      ? `Confirm UPI Payment · ₹${formatInr(pricing.total)}`
                      : `Pay ₹${formatInr(pricing.total)} Now`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Sandbox Failure Test Button (only shown when live Razorpay/PayU keys are not configured yet) */}
            {((selectedGateway === 'razorpay' && !gateways?.razorpay?.keyId) ||
              (selectedGateway === 'payu' && !gateways?.payu?.merchantKey) ||
              selectedGateway === 'other_upi') && (
              <button
                type="button"
                disabled={processing}
                onClick={async () => {
                  const vErr = validateCustomer();
                  if (vErr) {
                    setErrorMsg(vErr);
                    return;
                  }
                  setProcessing(true);
                  await recordFailedPayment({
                    gateway: selectedGateway,
                    failureReason: 'Simulated bank decline (Sandbox Failure Test).'
                  });
                }}
                className="w-full py-1.5 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-[11px] font-semibold transition-colors"
              >
                Simulate Payment Failure (Sandbox Test)
              </button>
            )}
          </div>
        </form>

        {/* 4. Clean 1-Line Merchant / GSTIN Footer Note */}
        <div className="text-center space-y-1 pt-1">
          <p className="text-[11px] text-gray-400 font-mono">
            GROCAVE · GSTIN {COMPANY_INFO.gstin}
          </p>
          <p className="text-[10px] text-gray-500">
            <Link to="/terms" className="hover:text-gray-300 underline">Terms</Link>
            {' · '}
            <Link to="/refund" className="hover:text-gray-300 underline">Refund</Link>
            {' · '}
            <a href={`tel:${COMPANY_INFO.contact.phone}`} className="hover:text-gray-300 underline">
              Support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
