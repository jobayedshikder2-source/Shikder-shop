import React, {useMemo, useState} from 'react';
import {Heart, Mail, Minus, Plus, ShieldCheck, ShoppingBag, Trash2} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {BD_DIVISIONS, formatBDT, isValidBDPhone} from '../data/bangladesh';
import {ProductVisual} from '../components/ProductVisual';
import {AnimatedButton, AnimatedCard, ErrorAnimation, SuccessAnimation} from '../components/motion';
import {getCurrentIdToken} from '../lib/firebase';
import type {EmailLogEntry, Order, PaymentMethod} from '../types/shop';

export const CartPage: React.FC = () => {
  const {getCartPricing, updateCartQty, removeFromCart, store, collectedVouchers, navigate, language, t, toast} = useShop();
  const {items, subtotal} = getCartPricing();
  const [couponCode, setCouponCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const delivery = subtotal >= store.shipping.freeDeliveryThreshold || subtotal === 0 ? 0 : store.shipping.insideDhaka;
  const total = Math.max(0, subtotal - appliedDiscount + delivery);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponCode.trim().toUpperCase();
    setCheckingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({code, subtotal}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Coupon invalid.');
      setAppliedDiscount(json.discount);
      setAppliedCode(json.code);
      toast('success', `Coupon ${json.code} applied`, `Saved ${formatBDT(json.discount)}`);
    } catch (err) {
      setAppliedDiscount(0);
      setAppliedCode(null);
      setCouponError(err instanceof Error ? err.message : 'Unable to apply coupon.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">{t('cartTitle')}</h1>

      {items.length === 0 ? (
        <div className="glass-panel p-14 text-center">
          <ShoppingBag className="h-11 w-11 mx-auto text-slate-400 mb-3" />
          <p className="text-base font-medium">{t('emptyCart')}</p>
          <AnimatedButton variant="primary" size="md" className="mt-5" onClick={() => navigate('products')}>
            {t('shopAll')}
          </AnimatedButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 glass-panel p-4 sm:p-6 divide-y divide-slate-900/8 dark:divide-white/8">
            {items.map(({item, product, unitPrice, lineTotal}) => (
              <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex gap-3 sm:gap-4">
                <ProductVisual product={product} className="h-20 w-20 sm:h-24 sm:w-28 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('product', product.slug)}
                    className="text-sm sm:text-base font-semibold hover:underline text-left line-clamp-2 sm:truncate block w-full cursor-pointer"
                  >
                    {language === 'bn' ? product.nameBn : product.name}
                  </button>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {[item.color, item.size, product.sku].filter(Boolean).join(' · ')}
                  </p>
                  <div className="mt-2.5 sm:mt-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div className="inline-flex items-center glass-panel-subtle p-1">
                      <button type="button" onClick={() => updateCartQty(item.key, item.quantity - 1)} aria-label="Decrease quantity" className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer">
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono-tabular text-sm">{item.quantity}</span>
                      <button type="button" onClick={() => updateCartQty(item.key, item.quantity + 1)} aria-label="Increase quantity" className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="hidden sm:inline text-xs text-slate-500 font-mono-tabular">{formatBDT(unitPrice)} × {item.quantity}</span>
                      <span className="font-mono-tabular font-semibold text-sm sm:text-base">{formatBDT(lineTotal)}</span>
                      <button type="button" onClick={() => removeFromCart(item.key)} className="text-slate-400 hover:text-rose-500 h-9 w-9 inline-flex items-center justify-center rounded-lg cursor-pointer" aria-label="Remove item">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 glass-panel p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold">Order Summary</h2>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder={t('couponPlaceholder')}
                className="glass-input flex-1 h-10 px-3 rounded-xl text-sm uppercase"
              />
              <AnimatedButton type="submit" variant="glass" size="sm" loading={checkingCoupon}>
                {t('applyCoupon')}
              </AnimatedButton>
            </form>
            {collectedVouchers.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500">Collected Vouchers</p>
                <div className="flex flex-wrap gap-1.5">
                  {collectedVouchers.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setCouponCode(code)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold border cursor-pointer transition-colors ${
                        couponCode.toUpperCase() === code
                          ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                          : 'border-slate-900/12 dark:border-white/15 hover:border-[var(--brand-accent)]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {couponError && <ErrorAnimation message={couponError} />}
            <dl className="space-y-2.5 text-sm border-t border-slate-900/8 dark:border-white/8 pt-4">
              <div className="flex justify-between">
                <dt className="text-slate-600 dark:text-slate-300">{t('subtotal')}</dt>
                <dd className="font-mono-tabular">{formatBDT(subtotal)}</dd>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>{t('discount')} ({appliedCode})</dt>
                  <dd className="font-mono-tabular">−{formatBDT(appliedDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-slate-600 dark:text-slate-300">{t('delivery')} (Dhaka est.)</dt>
                <dd className="font-mono-tabular">{delivery === 0 ? t('free') : formatBDT(delivery)}</dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-900/10 dark:border-white/10 text-base font-bold">
                <dt>{t('total')}</dt>
                <dd className="font-mono-tabular">{formatBDT(total)}</dd>
              </div>
            </dl>
            <AnimatedButton variant="primary" size="lg" fullWidth onClick={() => navigate('checkout', appliedCode || undefined)}>
              {t('checkout')}
            </AnimatedButton>
          </aside>
        </div>
      )}
    </div>
  );
};

export const WishlistPage: React.FC = () => {
  const {store, wishlist, toggleWishlist, addToCart, navigate, language, t} = useShop();
  const saved = store.products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">{t('wishlistTitle')}</h1>
      {saved.length === 0 ? (
        <div className="glass-panel p-14 text-center">
          <Heart className="h-11 w-11 mx-auto text-slate-400 mb-3" />
          <p className="text-base font-medium">{t('emptyWishlist')}</p>
          <AnimatedButton variant="primary" size="md" className="mt-5" onClick={() => navigate('products')}>
            {t('shopAll')}
          </AnimatedButton>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {saved.map((p, idx) => (
            <AnimatedCard key={p.id} index={idx} className="overflow-hidden flex flex-col">
              <div className="aspect-[4/3] cursor-pointer" onClick={() => navigate('product', p.slug)}>
                <ProductVisual product={p} className="w-full h-full" />
              </div>
              <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3 flex-1 flex flex-col">
                <p className="text-xs sm:text-sm font-semibold line-clamp-2 sm:line-clamp-1">{language === 'bn' ? p.nameBn : p.name}</p>
                <p className="font-mono-tabular text-sm font-semibold">{formatBDT(p.discountedPrice ?? p.regularPrice)}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 mt-auto pt-1.5 sm:pt-2">
                  <AnimatedButton variant="primary" size="sm" onClick={() => addToCart(p.id, {openDrawer: true})}>
                    {t('moveToCart')}
                  </AnimatedButton>
                  <AnimatedButton variant="outline" size="sm" onClick={() => toggleWishlist(p.id)}>
                    {t('remove')}
                  </AnimatedButton>
                </div>
              </div>
            </AnimatedCard>
          ))}
        </div>
      )}
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const {getCartPricing, store, user, routeParam, collectedVouchers, placeOrderComplete, navigate, t} = useShop();
  const {items, subtotal} = getCartPricing();

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [division, setDivision] = useState(user?.division || 'Dhaka');
  const [district, setDistrict] = useState(user?.district || 'Dhaka');
  const [upazila, setUpazila] = useState(user?.upazila || 'Dhanmondi');
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState(user?.address || '');
  const [instructions, setInstructions] = useState('');
  const [deliverySpeed, setDeliverySpeed] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponCode, setCouponCode] = useState(routeParam || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [emailDispatch, setEmailDispatch] = useState<EmailLogEntry | null>(null);
  const [idempotencyKey] = useState(() => `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const divisionObj = BD_DIVISIONS.find((d) => d.name === division) || BD_DIVISIONS[0];
  const districtObj = divisionObj.districts.find((d) => d.name === district) || divisionObj.districts[0];

  const activeCoupon = useMemo(() => {
    const code = couponCode.trim().toUpperCase();
    return store.coupons.find((c) => c.code.toUpperCase() === code && c.active) || null;
  }, [couponCode, store.coupons]);

  const estDiscount = useMemo(() => {
    if (!activeCoupon || subtotal < activeCoupon.minPurchase) return 0;
    const raw = activeCoupon.type === 'percentage' ? (subtotal * activeCoupon.value) / 100 : activeCoupon.value;
    return Math.round(activeCoupon.maxDiscount ? Math.min(raw, activeCoupon.maxDiscount) : raw);
  }, [activeCoupon, subtotal]);

  const isDhaka = district.toLowerCase() === 'dhaka';
  const deliveryCharge =
    deliverySpeed === 'express' && isDhaka
      ? store.shipping.expressDhaka
      : subtotal - estDiscount >= store.shipping.freeDeliveryThreshold
        ? 0
        : isDhaka
          ? store.shipping.insideDhaka
          : store.shipping.outsideDhaka;
  const estTotal = Math.max(0, subtotal - estDiscount + deliveryCharge);

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="glass-panel p-8 text-center">
          <SuccessAnimation
            title={`Order ${confirmedOrder.id} Confirmed`}
            subtitle={`Thank you, ${confirmedOrder.customerName}. Your Cash on Delivery parcel will be dispatched from Dhaka shortly.`}
          />
          <div className="mt-6 glass-panel-subtle p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Order ID</span>
              <span className="font-mono-tabular font-semibold">{confirmedOrder.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Recipient</span>
              <span>{confirmedOrder.customerName} ({confirmedOrder.phone})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Payable (COD)</span>
              <span className="font-mono-tabular font-bold">{formatBDT(confirmedOrder.total)}</span>
            </div>
          </div>

          {emailDispatch && (
            <div className="mt-4 glass-panel-subtle p-4 text-left text-xs space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                <Mail className="h-3.5 w-3.5 text-[var(--brand-accent)]" />
                <span>
                  {emailDispatch.status === 'sent'
                    ? 'Confirmation emails sent to you & Admin'
                    : emailDispatch.status === 'queued_needs_config'
                      ? 'Email notification queued (mail secrets not configured yet)'
                      : 'Email notification could not be delivered'}
                </span>
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Customer: {emailDispatch.customerEmail} · Admin: {emailDispatch.adminEmail}
              </p>
              <p className="text-[11px] text-slate-500">{emailDispatch.detail}</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <AnimatedButton variant="primary" size="md" onClick={() => navigate('tracking', confirmedOrder.id)}>
              Track Order
            </AnimatedButton>
            <AnimatedButton variant="glass" size="md" onClick={() => navigate('home')}>
              {t('continueShopping')}
            </AnimatedButton>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="glass-panel p-10">
          <p className="text-base font-medium">{t('emptyCart')}</p>
          <AnimatedButton variant="primary" size="md" className="mt-4" onClick={() => navigate('products')}>
            {t('shopAll')}
          </AnimatedButton>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).');
      return;
    }
    setSubmitting(true);
    try {
      const idToken = await getCurrentIdToken();
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          idempotencyKey,
          customerName: fullName,
          phone,
          email,
          division,
          district,
          upazila,
          area,
          fullAddress,
          instructions,
          paymentMethod,
          deliverySpeed,
          couponCode: activeCoupon?.code,
          items: items.map(({item}) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not verify order.');

      const order = json.order as Order;
      placeOrderComplete(order, json.emailDispatch || undefined);
      setEmailDispatch(json.emailDispatch || null);
      setConfirmedOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Checkout</h1>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="lg:col-span-7 glass-panel p-4 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold">Delivery Information (Bangladesh)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Full Name</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" placeholder="e.g. Tanvir Ahmed" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Mobile Number (BD)</label>
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono-tabular" placeholder="017XXXXXXXX" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Email Address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" placeholder="you@example.com" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Division</label>
              <select
                value={division}
                onChange={(e) => {
                  const next = BD_DIVISIONS.find((d) => d.name === e.target.value) || BD_DIVISIONS[0];
                  setDivision(next.name);
                  setDistrict(next.districts[0].name);
                  setUpazila(next.districts[0].upazilas[0]);
                }}
                className="glass-input w-full h-11 px-3 rounded-xl text-sm"
              >
                {BD_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">District</label>
              <select
                value={district}
                onChange={(e) => {
                  const next = divisionObj.districts.find((d) => d.name === e.target.value) || divisionObj.districts[0];
                  setDistrict(next.name);
                  setUpazila(next.upazilas[0]);
                }}
                className="glass-input w-full h-11 px-3 rounded-xl text-sm"
              >
                {divisionObj.districts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Upazila / Thana</label>
              <select value={upazila} onChange={(e) => setUpazila(e.target.value)} className="glass-input w-full h-11 px-3 rounded-xl text-sm">
                {districtObj.upazilas.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Area / Road</label>
              <input required value={area} onChange={(e) => setArea(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" placeholder="Road 11, Block D" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Delivery Speed</label>
              <select value={deliverySpeed} onChange={(e) => setDeliverySpeed(e.target.value as 'standard' | 'express')} className="glass-input w-full h-11 px-3 rounded-xl text-sm">
                <option value="standard">Standard ({isDhaka ? store.shipping.estimatedDaysDhaka : store.shipping.estimatedDaysOutside})</option>
                {isDhaka && <option value="express">Same-Day Dhaka Express ({formatBDT(store.shipping.expressDhaka)})</option>}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Full Address</label>
            <textarea required rows={2} value={fullAddress} onChange={(e) => setFullAddress(e.target.value)} className="glass-input w-full p-3.5 rounded-xl text-sm resize-none" placeholder="House, floor, apartment, landmark" />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">Delivery Instructions (optional)</label>
            <input value={instructions} onChange={(e) => setInstructions(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" placeholder="Call 15 minutes before arrival" />
          </div>

          <div className="pt-3 border-t border-slate-900/8 dark:border-white/8 space-y-3">
            <h2 className="text-base font-semibold">Payment Method</h2>
            {(Object.entries(store.payments) as [PaymentMethod, typeof store.payments.cod][]).map(([key, cfg]) => {
              const disabled = !cfg.enabled || !cfg.configured;
              return (
                <label
                  key={key}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                    paymentMethod === key
                      ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]'
                      : 'border-slate-900/10 dark:border-white/10'
                  } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    disabled={disabled}
                    checked={paymentMethod === key}
                    onChange={() => setPaymentMethod(key)}
                    className="mt-1 accent-[var(--brand-accent)]"
                  />
                  <div>
                    <p className="text-sm font-semibold">{cfg.label}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{cfg.note}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {error && <ErrorAnimation message={error} />}
        </div>

        <aside className="lg:col-span-5 glass-panel p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold">Order Summary</h2>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map(({item, product, lineTotal}) => (
              <div key={item.key} className="flex items-center gap-3 text-sm">
                <ProductVisual product={product} className="h-12 w-14 rounded-lg shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{product.name}</p>
                  <p className="text-xs text-slate-500">Qty {item.quantity} · {item.color || 'Standard'}</p>
                </div>
                <span className="font-mono-tabular font-medium">{formatBDT(lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (optional)"
              className="glass-input w-full h-10 px-3.5 rounded-xl text-sm uppercase"
            />
            {collectedVouchers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {collectedVouchers.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCouponCode(code)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono-tabular font-semibold border cursor-pointer ${
                      couponCode.toUpperCase() === code
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                        : 'border-slate-900/12 dark:border-white/15 hover:border-[var(--brand-accent)]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            )}
          </div>

          <dl className="space-y-2.5 text-sm border-t border-slate-900/8 dark:border-white/8 pt-4">
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-300">{t('subtotal')}</dt>
              <dd className="font-mono-tabular">{formatBDT(subtotal)}</dd>
            </div>
            {estDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <dt>{t('discount')} ({activeCoupon?.code})</dt>
                <dd className="font-mono-tabular">−{formatBDT(estDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-300">{t('delivery')}</dt>
              <dd className="font-mono-tabular">{deliveryCharge === 0 ? t('free') : formatBDT(deliveryCharge)}</dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-900/10 dark:border-white/10 text-base font-bold">
              <dt>{t('total')}</dt>
              <dd className="font-mono-tabular">{formatBDT(estTotal)}</dd>
            </div>
          </dl>

          <AnimatedButton type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
            {t('placeOrder')}
          </AnimatedButton>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]" />
            <span>Prices, stock, and totals are recalculated on the server before confirmation.</span>
          </p>
        </aside>
      </form>
    </div>
  );
};
