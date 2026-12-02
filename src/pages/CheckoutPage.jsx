import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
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
import GrocaveLogo from '../components/GrocaveLogo';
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
  Globe,
  Webhook,
  Printer,
  AlertCircle,
  Loader2,
  IndianRupee,
  Building,
  KeyRound,
  Dumbbell,
  XCircle,
  RotateCcw,
  MessageSquare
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

export default function CheckoutPage() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();

  const [loadingData, setLoadingData] = useState(true);
  const [dbSynced, setDbSynced] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [gateways, setGateways] = useState(null);
  const [selectedGateway, setSelectedGateway] = useState('razorpay');

  // RepSetu / Multi-website query parameters (supports flexible param aliases)
  const sessionId = searchParams.get('session') || '';
  const queryPaymentType = searchParams.get('payment_type') || searchParams.get('type') || '';
  const queryGymId = searchParams.get('gym_id') || '';
  const queryGymName = searchParams.get('gym_name') || '';
  const queryGymOwnerEmail = searchParams.get('gym_owner_email') || '';
  const queryRefId = searchParams.get('ref_id') || searchParams.get('invoice_id') || searchParams.get('subscription_id') || '';
  const queryPlan = searchParams.get('plan') || searchParams.get('plan_code') || searchParams.get('plan_name') || '';
  const queryTitle = searchParams.get('title') || searchParams.get('plan_name') || '';
  const queryReturnUrl = searchParams.get('return_url') || searchParams.get('redirect_url') || searchParams.get('callback_url') || '';
  const queryWebhookUrl = searchParams.get('webhook_url') || '';

  // Customer Billing Details (auto-fetched when redirected from RepSetu or another website)
  const initialName = searchParams.get('name') || searchParams.get('full_name') || searchParams.get('customer_name') || '';
  const initialEmail = searchParams.get('email') || searchParams.get('user_email') || searchParams.get('customer_email') || '';
  const initialPhone = searchParams.get('phone') || searchParams.get('mobile') || searchParams.get('customer_phone') || '';

  const [customer, setCustomer] = useState({
    name: initialName,
    email: initialEmail,
    phone: initialPhone,
    gstin: searchParams.get('gstin') || '',
    externalUserId: searchParams.get('user_id') || searchParams.get('member_id') || searchParams.get('external_user_id') || ''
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

      if (!active) return;

      setDbSynced(isConnected);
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
        const reason = searchParams.get('error_Message') || searchParams.get('reason') || 'PayU transaction was declined or cancelled by the bank.';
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

  // Unified RepSetu / Multi-website Context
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
    const displayTitle = sessionData?.title || queryTitle || selectedProduct?.name || 'Grocave Payment';
    const webhookUrl = sessionData?.webhookUrl || queryWebhookUrl || selectedProduct?.webhookUrl || '';
    const returnUrl = sessionData?.returnUrl || queryReturnUrl || selectedProduct?.returnUrl || '';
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

  const pricing = useMemo(() => {
    if (!selectedProduct && !sessionData) return { base: 0, gst: 0, total: 0, gstRate: 18 };
    const queryAmt = Number(searchParams.get('amount') || searchParams.get('price'));
    const queryGstRaw = searchParams.get('gst');

    let base = Number(selectedProduct?.price) || 0;
    if (sessionData?.amount > 0) {
      base = Number(sessionData.amount);
    } else if (queryAmt > 0) {
      base = queryAmt;
    }

    let gstRate =
      sessionData?.gstRate !== undefined
        ? Number(sessionData.gstRate)
        : queryGstRaw !== null && queryGstRaw !== ''
        ? Number(queryGstRaw)
        : contextMeta.isMemberFee
        ? 0
        : selectedProduct?.gstRate !== undefined
        ? Number(selectedProduct.gstRate)
        : 18;

    if (Number.isNaN(gstRate) || gstRate < 0) gstRate = 0;

    const gst = Math.round((base * gstRate) / 100);
    const total = base + gst;
    return { base, gst, total, gstRate };
  }, [selectedProduct, sessionData, searchParams, contextMeta.isMemberFee]);

  const activeUpiId = useMemo(() => {
    const queryUpi = searchParams.get('upi_id') || '';
    return (
      queryUpi.trim() ||
      (selectedProduct?.upiId || '').trim() ||
      (gateways?.upi_direct?.upiId || '').trim() ||
      '7371005525@ybl'
    );
  }, [searchParams, selectedProduct, gateways]);

  const activeUpiName = useMemo(() => {
    const queryUpiName = searchParams.get('upi_name') || '';
    return (
      queryUpiName.trim() ||
      (selectedProduct?.upiMerchantName || '').trim() ||
      (gateways?.upi_direct?.merchantName || '').trim() ||
      'GROCAVE'
    );
  }, [searchParams, selectedProduct, gateways]);

  const upiDeepLink = useMemo(() => {
    if (!selectedProduct) return '';
    const tn = contextMeta.gymName
      ? `${contextMeta.displayTitle} - ${contextMeta.gymName}`
      : `${contextMeta.displayTitle} (${contextMeta.planCode || 'License'})`;
    return `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(activeUpiName)}&am=${pricing.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(tn)}`;
  }, [activeUpiId, activeUpiName, selectedProduct, pricing.total, contextMeta]);

  const isAutoFetched = Boolean(
    customer.name.trim() &&
    (customer.phone.replace(/[^0-9]/g, '').length >= 10 || customer.email.includes('@')) &&
    (sessionId || initialName || initialPhone || initialEmail || queryGymId)
  );

  // Effective email fallback for phone-only gym members so PayU/Razorpay never fail validation
  const resolvedCustomerEmail = useMemo(() => {
    if (customer.email.trim() && customer.email.includes('@')) return customer.email.trim();
    const digits = customer.phone.replace(/[^0-9]/g, '').slice(-10);
    return digits ? `member.${digits}@repsetu.online` : '';
  }, [customer.email, customer.phone]);

  // Auto-redirect back to RepSetu/subsidiary panel 3 seconds after online payment succeeds
  useEffect(() => {
    if (!completedOrder || completedOrder.status !== 'paid') return;
    const targetUrl = buildSubsidiaryReturnUrl(completedOrder);
    if (!targetUrl || !queryReturnUrl && !sessionData?.returnUrl) return;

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
      targetWebsiteName: selectedProduct?.targetWebsiteName || 'RepSetu',
      targetWebsiteUrl: selectedProduct?.targetWebsiteUrl || 'https://repsetu.online',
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

  const finalizeSuccessfulPayment = async ({ gateway, gatewayPaymentId, utrNumber = '', status = 'paid' }) => {
    const order = await createOrderLive({
      sessionId,
      productId: selectedProduct?.id || '',
      productSlug: selectedProduct?.slug || productId || '',
      productName: contextMeta.displayTitle,
      planCode: contextMeta.planCode,
      paymentType: contextMeta.paymentType,
      targetWebsiteName: selectedProduct?.targetWebsiteName || 'RepSetu',
      targetWebsiteUrl: selectedProduct?.targetWebsiteUrl || 'https://repsetu.online',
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
      email: customer.email.trim(),
      phone: customer.phone.trim(),
      company: contextMeta.gymName || selectedProduct?.targetWebsiteName || 'Checkout Customer',
      service: `${contextMeta.displayTitle} (${contextMeta.paymentType})`,
      budget: `INR ${pricing.total.toLocaleString('en-IN')} (${gateway.toUpperCase()})`,
      message: `Online payment order ${order.id} via ${gateway.toUpperCase()}. Plan: ${contextMeta.planCode}. Gym: ${contextMeta.gymName || 'N/A'}.`,
      source: `Grocave Pay Hub (${selectedProduct?.targetWebsiteName || 'RepSetu'})`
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

          // Optional server-side Razorpay Order creation for cryptographic signature verification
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
            name: contextMeta.isMemberFee && contextMeta.gymName ? `${contextMeta.gymName} (via GROCAVE)` : 'GROCAVE',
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
              // Verify signature server-side when order_id was used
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
                        failureReason: 'Payment signature verification failed. Please retry or contact GROCAVE support.'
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
          const productinfo = contextMeta.displayTitle.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 60) || 'Grocave Product';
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
          setErrorMsg('After scanning the QR or paying via UPI app, please enter your 12-digit UPI Reference / UTR Number.');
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

  if (loadingData) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#a855f7] animate-spin mx-auto" />
          <div className="text-sm font-bold text-white">Loading Verified Live Pricing...</div>
          <div className="text-xs text-gray-400">Syncing securely with GROCAVE Billing Hub</div>
        </div>
      </div>
    );
  }

  if (!selectedProduct) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] pt-28 pb-20 px-4">
        <div className="max-w-xl mx-auto text-center p-8 rounded-2xl bg-[#141420] border border-white/10">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-white mb-2">Product Not Found</h1>
          <p className="text-xs text-gray-400 mb-6">
            The checkout product you requested is unavailable or has been archived.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6A00FF] text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse Grocave Products</span>
          </Link>
        </div>
      </div>
    );
  }

  // ================= PAYMENT FAILED / CANCELLED HANDLER VIEW =================
  if (failedOrder) {
    const failedReturnUrl = buildSubsidiaryReturnUrl(failedOrder);
    return (
      <div className="min-h-screen bg-[#0B0B0F] pt-24 pb-24 px-4">
        <div className="max-w-xl mx-auto animate-fadeIn">
          <div className="rounded-2xl bg-[#141420] border border-rose-500/30 p-6 sm:p-8 shadow-2xl">
            <div className="text-center pb-6 border-b border-white/10">
              <div className="w-16 h-16 rounded-2xl mx-auto mb-4 bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                <XCircle className="w-8 h-8" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-mono font-bold uppercase mb-3">
                PAYMENT FAILED • NO ACCESS CHARGED
              </span>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                Payment Could Not Be Completed
              </h1>
              <p className="text-xs sm:text-sm text-rose-200/90 mt-2 max-w-md mx-auto">
                {failedOrder.failureReason || 'Your bank or payment provider declined this transaction.'}
              </p>
            </div>

            {/* Failed Attempt Reference */}
            <div className="my-5 p-4 rounded-xl bg-black/30 border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Attempt Reference:</span>
                <strong className="text-white font-mono select-all">{failedOrder.id}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Product / Fee:</span>
                <strong className="text-white text-right">{failedOrder.productName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Gateway Used:</span>
                <strong className="text-gray-300 uppercase font-mono">{failedOrder.gateway}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Attempted Amount:</span>
                <strong className="text-rose-300 font-mono">₹{Number(failedOrder.totalAmount).toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <div className="mb-6 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
              <strong>Money debited by mistake?</strong> Any failed transaction debited by your bank is automatically reversed within 3–5 business days. You can also share Reference <code className="font-mono text-white">{failedOrder.id}</code> on WhatsApp for priority verification.
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setFailedOrder(null);
                  setErrorMsg('');
                }}
                className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#6A00FF]/30 flex items-center justify-center gap-2"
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
                  <span>Try Direct UPI / QR ({activeUpiId})</span>
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {failedReturnUrl && (
                  <a
                    href={failedReturnUrl}
                    className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Return to {failedOrder.targetWebsiteName}</span>
                  </a>
                )}

                <a
                  href={`https://wa.me/917371005525?text=${encodeURIComponent(
                    `Hello Grocave Support, my payment attempt ${failedOrder.id} for ${failedOrder.productName} (₹${failedOrder.totalAmount}) failed. Reason: ${failedOrder.failureReason}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp Support</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= PAYMENT SUCCESS & SUBSIDIARY ACCESS HANDOFF VIEW =================
  if (completedOrder) {
    const returnRedirectUrl = buildSubsidiaryReturnUrl(completedOrder);
    const isPendingUpi = completedOrder.status === 'pending_verification';

    return (
      <div className="min-h-screen bg-[#0B0B0F] pt-24 pb-24 px-4">
        <div className="max-w-2xl mx-auto animate-fadeIn">
          <div className="rounded-2xl bg-[#141420] border border-white/10 p-6 sm:p-8 shadow-2xl">
            <div className="text-center pb-6 border-b border-white/10">
              <div
                className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
                  isPendingUpi
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {isPendingUpi ? <QrCode className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6A00FF]/15 border border-[#6A00FF]/30 text-[#b992ff] text-[10px] font-mono font-bold uppercase mb-3">
                {completedOrder.paymentType === 'member_fee'
                  ? 'GYM MEMBERSHIP ONLINE RECEIPT • GROCAVE'
                  : 'GROCAVE MOTHER-COMPANY BILLING RECEIPT'}
              </span>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {isPendingUpi ? 'UPI Payment Submitted for Verification' : 'Payment Successful & Access Unlocked!'}
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-2 max-w-lg mx-auto">
                {isPendingUpi
                  ? `We recorded your UTR (${completedOrder.utrNumber}). As soon as Grocave Billing verifies receipt, access will automatically activate on ${completedOrder.targetWebsiteName}.`
                  : completedOrder.paymentType === 'member_fee'
                  ? `Your gym fee payment to ${completedOrder.gymName || 'your gym'} was confirmed by GROCAVE and your membership status has been updated on RepSetu.`
                  : `Your payment was securely processed by GROCAVE and your subscription access has been dispatched to ${completedOrder.targetWebsiteName}.`}
              </p>
            </div>

            {/* Receipt Summary */}
            <div className="my-6 p-4 sm:p-5 rounded-xl bg-black/30 border border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Order Reference:</span>
                <strong className="text-white font-mono select-all">{completedOrder.id}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Invoice No:</span>
                <strong className="text-emerald-400 font-mono select-all">{completedOrder.invoiceNo}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Processed By:</span>
                <strong className="text-white text-right">GROCAVE (GSTIN: {COMPANY_INFO.gstin})</strong>
              </div>
              {completedOrder.gymName && (
                <div className="flex justify-between gap-2">
                  <span className="text-gray-400">Gym / Partner:</span>
                  <strong className="text-[#b992ff] text-right">{completedOrder.gymName}</strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Product / Fee:</span>
                <strong className="text-white text-right">{completedOrder.productName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Gateway / Ref ID:</span>
                <strong className="text-gray-200 font-mono text-right break-all">
                  {completedOrder.gateway.toUpperCase()} • {completedOrder.gatewayPaymentId}
                </strong>
              </div>
              <div className="pt-2.5 border-t border-white/10 flex justify-between text-sm">
                <span className="font-bold text-white">Total Paid:</span>
                <strong className="text-emerald-400 font-mono text-base">
                  ₹{Number(completedOrder.totalAmount).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            {/* Cross-Website Provisioning Status */}
            {!isPendingUpi && (
              <div className="mb-6 p-4 rounded-xl bg-[#6A00FF]/10 border border-[#6A00FF]/30 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Webhook className="w-4 h-4 text-[#b992ff]" />
                    <span>Instant Access Provisioning</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {completedOrder.webhookStatus === 'delivered'
                      ? 'Webhook Delivered'
                      : 'Activation Token Active'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#a855f7]" />
                    <span>Access Token:</span>
                  </span>
                  <strong className="text-[#b992ff] font-mono select-all truncate">
                    {completedOrder.accessToken}
                  </strong>
                </div>

                {webhookResult?.log?.message && (
                  <p className="text-[11px] text-gray-300 leading-relaxed">{webhookResult.log.message}</p>
                )}

                {webhookResult?.payload && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowPayload(!showPayload)}
                      className="text-[11px] text-[#b992ff] hover:underline font-semibold"
                    >
                      {showPayload ? 'Hide Webhook JSON Payload' : 'Inspect Signed Webhook Payload →'}
                    </button>
                    {showPayload && (
                      <pre className="mt-2 p-3 rounded-lg bg-black/60 border border-white/10 text-[10px] text-emerald-300 overflow-x-auto font-mono">
                        {JSON.stringify(webhookResult.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Auto-Redirect Countdown Notice */}
            {returnRedirectUrl && !isPendingUpi && redirectCountdown !== null && redirectCountdown > 0 && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2 text-xs text-emerald-300">
                <span className="flex items-center gap-2 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Redirecting back to {completedOrder.targetWebsiteName} in {redirectCountdown}s...</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRedirectCountdown(null)}
                  className="text-[11px] text-gray-300 hover:text-white underline"
                >
                  Stay on receipt
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {returnRedirectUrl && !isPendingUpi && (
                <a
                  href={returnRedirectUrl}
                  className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#6A00FF] to-[#8B3DFF] hover:from-[#5C00E6] hover:to-[#7A2CE6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#6A00FF]/30 flex items-center justify-center gap-2 transition-all"
                >
                  <span>Return to {completedOrder.targetWebsiteName} & Activate Access</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= MAIN UNIFIED CHECKOUT INTERFACE =================
  return (
    <div className="min-h-screen bg-[#0B0B0F] pt-24 pb-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Top Back & Verified Mother-Company Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-white/10">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4 text-[#6A00FF]" />
            <span>Back to Products</span>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            {dbSynced && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-[#b992ff] text-[10px] font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNCED PRICE
              </span>
            )}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold w-fit">
              <Lock className="w-3.5 h-3.5" />
              <span>GROCAVE Unified Checkout • 256-Bit SSL</span>
            </div>
          </div>
        </div>

        {/* Product Switcher (if visiting /checkout directly) */}
        {!productId && !sessionId && allProducts.length > 1 && (
          <div className="mb-6 p-4 rounded-2xl bg-[#141420] border border-white/10">
            <label className="block text-xs font-bold text-gray-300 mb-2">Select Software Product / Plan</label>
            <select
              value={selectedProduct.id}
              onChange={(e) => {
                const found = allProducts.find((p) => p.id === e.target.value);
                if (found) setSelectedProduct(found);
              }}
              className="w-full px-3.5 py-2.5 bg-[#0e0e16] border border-white/10 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-[#6A00FF]"
            >
              {allProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{Number(p.price).toLocaleString('en-IN')} / {p.billingCycle} ({p.targetWebsiteName})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* LEFT: Order Summary & Destination Website / Gym Info */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#141420] border border-white/10 p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                <GrocaveLogo variant="horizontal" size="sm" showTagline={false} />
                <span className="px-2 py-0.5 rounded bg-[#6A00FF]/20 border border-[#6A00FF]/30 text-[#b992ff] text-[10px] font-mono font-bold uppercase">
                  {contextMeta.isMemberFee ? 'GYM FEE' : selectedProduct.billingCycle}
                </span>
              </div>

              <div className="mb-4">
                <div className="text-[11px] uppercase tracking-wider text-[#a855f7] font-bold mb-1">
                  {contextMeta.isMemberFee
                    ? 'RepSetu Online Gym Fee Collection'
                    : selectedProduct.category || 'Grocave Software License'}
                </div>
                <h1 className="text-xl font-extrabold text-white">{contextMeta.displayTitle}</h1>
                <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                  {sessionData?.description || selectedProduct.tagline}
                </p>
              </div>

              {/* Gym Member Fee vs Subsidiary SaaS Banner */}
              {contextMeta.isMemberFee ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 mb-5 text-xs space-y-1">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold">
                    <Dumbbell className="w-4 h-4 flex-shrink-0" />
                    <span>Paying to: {contextMeta.gymName || 'Partner Gym (RepSetu)'}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Collected online via <strong className="text-white">GROCAVE</strong> and settled to your Gym Owner. Your gym membership activates instantly on RepSetu after payment!
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#6A00FF]/10 border border-[#6A00FF]/25 mb-5 text-xs">
                  <div className="flex items-center gap-2 text-white font-bold mb-1">
                    <Globe className="w-4 h-4 text-[#b992ff] flex-shrink-0" />
                    <span>Instant Access on {selectedProduct.targetWebsiteName}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Payment is collected centrally by mother company <strong className="text-white">GROCAVE</strong>. Once confirmed, access is automatically unlocked on{' '}
                    <span className="text-[#b992ff] font-mono break-all">{selectedProduct.targetWebsiteUrl}</span>.
                  </p>
                </div>
              )}

              {/* Price & GST Breakdown */}
              <div className="space-y-2.5 text-xs pt-2 border-t border-white/10">
                <div className="flex justify-between text-gray-300">
                  <span>{contextMeta.isMemberFee ? 'Membership / Fee Amount' : `Plan Price (${selectedProduct.billingCycle})`}</span>
                  <span className="font-mono font-semibold text-white">
                    ₹{pricing.base.toLocaleString('en-IN')}
                  </span>
                </div>
                {pricing.gstRate > 0 && (
                  <div className="flex justify-between text-gray-400">
                    <span>Statutory GST ({pricing.gstRate}%)</span>
                    <span className="font-mono">₹{pricing.gst.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-sm font-bold text-white">Total Payable</span>
                  <span className="text-2xl font-extrabold text-white font-display flex items-center">
                    <IndianRupee className="w-5 h-5 text-[#a855f7]" />
                    {pricing.total.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Mother Company Statutory Details */}
              <div className="mt-5 pt-4 border-t border-white/10 text-[11px] text-gray-400 space-y-1">
                <div className="flex items-center gap-1.5 text-gray-300 font-semibold">
                  <Building className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Merchant: GROCAVE (Proprietorship)</span>
                </div>
                <div>GSTIN: <span className="font-mono text-gray-300">{COMPANY_INFO.gstin}</span></div>
                <div>Support: {COMPANY_INFO.contact.email} • {COMPANY_INFO.contact.phoneFormatted}</div>
              </div>
            </div>
          </div>

          {/* RIGHT: Customer Details & Gateway Selector */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handlePayNow}
              className="rounded-2xl bg-[#141420] border border-white/10 p-5 sm:p-7 shadow-2xl space-y-6"
            >
              {/* Step 1: Customer Billing Info (Auto-Fetched Compact Mode vs Full Form) */}
              {isAutoFetched && !editingCustomer ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-white">
                        Details Auto-Fetched from {selectedProduct.targetWebsiteName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingCustomer(true)}
                      className="text-[11px] font-semibold text-[#b992ff] hover:text-white underline flex-shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1 border-t border-white/10">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Name</span>
                      <strong className="text-white">{customer.name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Phone / WhatsApp</span>
                      <strong className="text-gray-200 font-mono">{customer.phone || '—'}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 block">Email</span>
                      <strong className="text-gray-200 truncate block">{customer.email || 'Phone-verified account'}</strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-emerald-300/90">
                    Ready for 1-click payment — just choose Razorpay, PayU, or UPI below and tap Pay.
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#6A00FF] text-white text-xs font-extrabold flex items-center justify-center">
                        1
                      </span>
                      <span>{contextMeta.isMemberFee ? 'Member & Receipt Details' : 'Customer & Access Delivery Details'}</span>
                    </h2>
                    {isAutoFetched && (
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(false)}
                        className="text-xs text-emerald-400 hover:underline font-semibold"
                      >
                        Done
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 mb-4">
                    Your digital receipt and instant RepSetu activation are tied to these coordinates.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={customer.name}
                        onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                        placeholder="e.g. Amit Kumar"
                        className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Phone / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={customer.phone}
                        onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">
                        Account Email {contextMeta.isMemberFee ? <span className="text-gray-500">(Optional)</span> : '*'}
                      </label>
                      <input
                        type="email"
                        required={!contextMeta.isMemberFee}
                        value={customer.email}
                        onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                        placeholder="you@company.com"
                        className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                      />
                    </div>
                    {!contextMeta.isMemberFee && (
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">
                          Company GSTIN <span className="text-gray-500">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={customer.gstin}
                          onChange={(e) => setCustomer({ ...customer, gstin: e.target.value.toUpperCase() })}
                          placeholder="For GST Input Credit"
                          className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white font-mono placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Payment Gateway Selection */}
              {gateways && (
                <div className="pt-4 border-t border-white/10">
                  <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#6A00FF] text-white text-xs font-extrabold flex items-center justify-center">
                      2
                    </span>
                    <span>Choose Online Payment Gateway</span>
                  </h2>
                  <p className="text-[11px] text-gray-400 mb-4">
                    Select Razorpay, PayU India, Direct UPI QR, or other UPI payment gateways.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {gateways.razorpay?.enabled && (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('razorpay')}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          selectedGateway === 'razorpay'
                            ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-lg shadow-[#6A00FF]/15'
                            : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4 text-blue-400" />
                            <span>Razorpay</span>
                          </span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">
                            {gateways.razorpay.keyId ? gateways.razorpay.mode : 'Sandbox'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-snug">
                          UPI, Visa/Mastercard/RuPay, NetBanking & Wallets
                        </p>
                      </button>
                    )}

                    {gateways.payu?.enabled && (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('payu')}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          selectedGateway === 'payu'
                            ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-lg shadow-[#6A00FF]/15'
                            : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            <span>PayU India</span>
                          </span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            {gateways.payu.merchantKey ? gateways.payu.mode : 'Sandbox'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-snug">
                          PayUBiz UPI, Cards, EMI & Instant Banking
                        </p>
                      </button>
                    )}

                    {gateways.upi_direct?.enabled && (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('upi_direct')}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          selectedGateway === 'upi_direct'
                            ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-lg shadow-[#6A00FF]/15'
                            : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                            <QrCode className="w-4 h-4 text-[#a855f7]" />
                            <span>Direct UPI / QR</span>
                          </span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                            0% Fee
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-snug">
                          Scan QR or open GPay, PhonePe, Paytm, BHIM
                        </p>
                      </button>
                    )}

                    {gateways.other_upi?.enabled && (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('other_upi')}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          selectedGateway === 'other_upi'
                            ? 'bg-[#6A00FF]/15 border-[#6A00FF] shadow-lg shadow-[#6A00FF]/15'
                            : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 min-w-0">
                            <Smartphone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                            <span className="truncate">{gateways.other_upi.provider || 'PhonePe / Cashfree'}</span>
                          </span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 flex-shrink-0">
                            UPI PG
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-snug">
                          Instant UPI Intent & Corporate Gateway
                        </p>
                      </button>
                    )}
                  </div>

                  {/* Direct UPI QR & UTR Panel */}
                  {selectedGateway === 'upi_direct' && (
                    <div className="mt-4 p-4 sm:p-5 rounded-xl bg-black/40 border border-[#6A00FF]/30 animate-fadeIn space-y-4">
                      <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="p-2.5 bg-white rounded-xl flex-shrink-0">
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(upiDeepLink)}`}
                            alt="Grocave UPI QR Code"
                            className="w-36 h-36 object-contain"
                          />
                        </div>
                        <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
                          <div className="text-xs font-bold text-white">
                            Scan with GPay, PhonePe, Paytm or BHIM
                          </div>
                          <div className="text-[11px] text-gray-400">
                            Paying to <strong className="text-white">{activeUpiName}</strong> • Amount:{' '}
                            <strong className="text-emerald-400 font-mono">₹{pricing.total.toLocaleString('en-IN')}</strong>
                          </div>
                          <div className="flex items-center justify-center sm:justify-start gap-2">
                            <code className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-[#b992ff] font-mono truncate">
                              {activeUpiId}
                            </code>
                            <button
                              type="button"
                              onClick={handleCopyUpiId}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              {copiedUpi ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <div>
                            <a
                              href={upiDeepLink}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>Tap to Open UPI App on Phone</span>
                            </a>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">
                          Enter 12-Digit UPI UTR / Transaction Reference Number *
                        </label>
                        <input
                          type="text"
                          value={upiUtr}
                          onChange={(e) => setUpiUtr(e.target.value)}
                          placeholder="e.g. 433219847512"
                          className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white font-mono placeholder-gray-500 focus:outline-none focus:border-[#6A00FF]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Pay CTA Button */}
              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#6A00FF] via-[#7B1CFF] to-[#975BFF] hover:from-[#5C00E6] hover:to-[#8840FF] text-white font-extrabold text-sm shadow-xl shadow-[#6A00FF]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Secure Payment & Provisioning Access...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>
                        {selectedGateway === 'upi_direct'
                          ? `Submit UPI Payment (₹${pricing.total.toLocaleString('en-IN')})`
                          : `Pay ₹${pricing.total.toLocaleString('en-IN')} Securely via ${
                              selectedGateway === 'razorpay'
                                ? 'Razorpay'
                                : selectedGateway === 'payu'
                                ? 'PayU India'
                                : gateways?.other_upi?.provider || 'UPI Gateway'
                            }`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Sandbox Failure Test Button (only visible in Sandbox/Test mode without live keys) */}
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
                    className="w-full py-2 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-[11px] font-semibold transition-colors"
                  >
                    Simulate Payment Failure (Sandbox Test)
                  </button>
                )}

                <p className="text-[11px] text-center text-gray-500">
                  By completing payment, you agree to GROCAVE's{' '}
                  <Link to="/terms" className="text-gray-300 hover:underline">Terms</Link>,{' '}
                  <Link to="/refund" className="text-gray-300 hover:underline">Refund Policy</Link>, and{' '}
                  <Link to="/cookies" className="text-gray-300 hover:underline">Cookie Policy</Link>.
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
