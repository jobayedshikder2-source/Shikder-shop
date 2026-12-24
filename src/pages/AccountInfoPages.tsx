import React, {useEffect, useState} from 'react';
import {Bell, Check, ChevronDown, Mail, MessageCircle, PackageCheck, Printer, Search, Trash2} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {BD_DIVISIONS, buildWhatsAppUrl, formatBDT, isValidBDPhone} from '../data/bangladesh';
import {AnimatedButton, AnimatedCard, AnimatedModal, ErrorAnimation, SuccessAnimation} from '../components/motion';
import {GoogleLogo} from '../components/GoogleLogo';
import {BrandLogo} from '../components/BrandLogo';
import {InvoiceModal} from '../components/InvoiceModal';
import {getCurrentIdToken} from '../lib/firebase';
import type {Order, OrderStatus} from '../types/shop';

const ORDER_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

export const AuthPage: React.FC<{mode: 'login' | 'register' | 'forgot-password'}> = ({mode}) => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerAccount,
    requestPasswordReset,
    authLoading,
    navigate,
    t,
  } = useShop();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'forgot-password') {
      const res = await requestPasswordReset(email);
      if (!res.ok) setError(res.error || 'Could not send reset email.');
      else setResetSent(true);
      return;
    }
    if (mode === 'login') {
      const res = await loginWithEmail(email, password);
      if (!res.ok) setError(res.error || 'Sign in failed.');
      else navigate('home');
    } else {
      if (!isValidBDPhone(phone)) {
        setError('Enter a valid Bangladeshi phone number (01XXXXXXXXX).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      const res = await registerAccount({name, email, phone, password});
      if (!res.ok) setError(res.error || 'Registration failed.');
      else navigate('home');
    }
  };

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-8 sm:py-12">
      <div className="glass-panel p-5 sm:p-8 space-y-5">
        <div className="flex flex-col items-center text-center">
          <BrandLogo sizeClass="h-16 w-16 mb-3" />
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === 'login' ? t('login') : mode === 'register' ? t('register') : 'Reset Password'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Protected by Firebase Authentication. Sign in with Google or your verified email account.
          </p>
        </div>

        {mode !== 'forgot-password' && !resetSent && (
          <div className="space-y-4">
            <AnimatedButton
              variant="glass"
              size="lg"
              fullWidth
              loading={authLoading}
              onClick={async () => {
                setError('');
                const res = await loginWithGoogle();
                if (!res.ok) setError(res.error || 'Google sign-in failed.');
                else navigate('home');
              }}
            >
              <GoogleLogo className="h-4 w-4" />
              <span>Continue with Google</span>
            </AnimatedButton>
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-900/10 dark:border-white/15" />
              <span className="px-3 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                or use email
              </span>
              <div className="w-full border-t border-slate-900/10 dark:border-white/15" />
            </div>
          </div>
        )}

        {resetSent ? (
          <SuccessAnimation
            title="Password reset email sent"
            subtitle="Check your inbox (and spam folder) for the secure link to choose a new password."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (017XXXXXXXX)" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono-tabular" />
              </>
            )}
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
            {mode !== 'forgot-password' && (
              <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
            )}
            {error && <ErrorAnimation message={error} />}
            <AnimatedButton type="submit" variant="primary" size="lg" fullWidth loading={authLoading}>
              {mode === 'login' ? t('login') : mode === 'register' ? t('register') : 'Send Reset Link'}
            </AnimatedButton>
          </form>
        )}

        <div className="pt-3 border-t border-slate-900/8 dark:border-white/8 space-y-2 text-xs text-center">
          {mode === 'login' && (
            <>
              <button type="button" onClick={() => navigate('forgot-password')} className="text-[var(--brand-accent)] hover:underline block mx-auto cursor-pointer">
                Forgot password?
              </button>
              <p className="text-slate-600 dark:text-slate-300">
                New here?{' '}
                <button type="button" onClick={() => navigate('register')} className="font-semibold text-slate-900 dark:text-white hover:underline cursor-pointer">
                  Create an account
                </button>
              </p>
            </>
          )}
          {mode !== 'login' && (
            <button type="button" onClick={() => navigate('login')} className="text-[var(--brand-accent)] hover:underline cursor-pointer">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const {user, updateProfile, deleteAccount, resendVerificationEmail, navigate} = useShop();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [division, setDivision] = useState(user?.division || 'Dhaka');
  const [address, setAddress] = useState(user?.address || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setDivision(user.division || 'Dhaka');
      setAddress(user.address || '');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center">
        <div className="glass-panel p-8 space-y-4">
          <h1 className="text-xl font-bold">Sign in to manage your profile</h1>
          <AnimatedButton variant="primary" size="md" onClick={() => navigate('login')}>
            Sign In
          </AnimatedButton>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
      {!user.emailVerified && (
        <div className="glass-panel-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
            <Mail className="h-4 w-4 shrink-0" />
            <span>Your email is not verified yet. Please verify to unlock full account security.</span>
          </div>
          <AnimatedButton variant="glass" size="sm" onClick={() => void resendVerificationEmail()}>
            Resend Verification
          </AnimatedButton>
        </div>
      )}
      <div className="glass-panel p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono-tabular" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Email (managed by Firebase Auth)</label>
            <input value={user.email} disabled className="glass-input w-full h-11 px-3.5 rounded-xl text-sm opacity-75 cursor-not-allowed" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Division</label>
            <select value={division} onChange={(e) => setDivision(e.target.value)} className="glass-input w-full h-11 px-3 rounded-xl text-sm">
              {BD_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 block mb-1">Saved Address</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <AnimatedButton variant="primary" size="md" onClick={() => void updateProfile({name, phone, division, address})}>
            Save Changes
          </AnimatedButton>
          <AnimatedButton variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Account</span>
          </AnimatedButton>
        </div>
      </div>

      <AnimatedModal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete Account?">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This permanently deletes your Firebase login and customer profile. Order records stay in the store ledger for accounting.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <AnimatedButton variant="glass" size="sm" onClick={() => setConfirmDelete(false)}>Cancel</AnimatedButton>
          <AnimatedButton variant="danger" size="sm" onClick={() => void deleteAccount()}>Confirm Delete</AnimatedButton>
        </div>
      </AnimatedModal>
    </div>
  );
};

export const OrdersPage: React.FC = () => {
  const {store, user, myOrders, refreshMyOrders, requestOrderAction, navigate} = useShop();
  const [reasonModal, setReasonModal] = useState<{orderId: string; type: 'cancel' | 'return' | 'refund'} | null>(null);
  const [reason, setReason] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      void refreshMyOrders();
    }
  }, [refreshMyOrders, user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center">
        <div className="glass-panel p-8 space-y-4">
          <PackageCheck className="h-10 w-10 mx-auto text-slate-400" />
          <h1 className="text-xl font-bold">Sign in to view your orders</h1>
          <p className="text-xs text-slate-500">
            For customer privacy, order history is protected and available only to the signed-in account owner.
          </p>
          <div className="flex justify-center gap-3">
            <AnimatedButton variant="primary" size="md" onClick={() => navigate('login')}>Sign In</AnimatedButton>
            <AnimatedButton variant="glass" size="md" onClick={() => navigate('tracking')}>Track Order ID</AnimatedButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">My Orders</h1>
        <AnimatedButton variant="glass" size="sm" onClick={() => navigate('tracking')}>
          Track by Order ID
        </AnimatedButton>
      </div>

      {myOrders.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <PackageCheck className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <p className="text-sm text-slate-600 dark:text-slate-300">You have not placed any orders yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => (
            <AnimatedCard key={order.id} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-900/8 dark:border-white/8">
                <div>
                  <p className="font-mono-tabular text-sm font-semibold">{order.id}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(order.createdAt).toLocaleDateString()} · {order.status} · {order.paymentStatus}
                  </p>
                </div>
                <p className="font-mono-tabular text-base font-bold">{formatBDT(order.total)}</p>
              </div>
              <div className="space-y-2 text-sm">
                {order.items.map((item) => (
                  <div key={`${order.id}-${item.sku}`} className="flex justify-between gap-4">
                    <span className="truncate">{item.name} × {item.quantity}</span>
                    <span className="font-mono-tabular shrink-0">{formatBDT(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <AnimatedButton variant="glass" size="sm" onClick={() => navigate('tracking', order.id)}>
                  View Timeline
                </AnimatedButton>
                <AnimatedButton variant="glass" size="sm" onClick={() => setInvoiceOrder(order)}>
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Invoice</span>
                </AnimatedButton>
                {order.status === 'Pending' && (
                  <AnimatedButton variant="outline" size="sm" onClick={() => setReasonModal({orderId: order.id, type: 'cancel'})}>
                    Request Cancellation
                  </AnimatedButton>
                )}
                {order.status === 'Delivered' && (
                  <AnimatedButton variant="outline" size="sm" onClick={() => setReasonModal({orderId: order.id, type: 'return'})}>
                    Request Return / Refund
                  </AnimatedButton>
                )}
              </div>
            </AnimatedCard>
          ))}
        </div>
      )}

      <AnimatedModal
        open={Boolean(reasonModal)}
        onClose={() => setReasonModal(null)}
        title={`Submit ${reasonModal?.type} request`}
      >
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Please describe the reason..."
          className="glass-input w-full p-3.5 rounded-xl text-sm resize-none"
        />
        <div className="mt-4 flex justify-end gap-2">
          <AnimatedButton variant="glass" size="sm" onClick={() => setReasonModal(null)}>Cancel</AnimatedButton>
          <AnimatedButton
            variant="primary"
            size="sm"
            onClick={() => {
              if (!reasonModal || !reason.trim()) return;
              requestOrderAction(reasonModal.orderId, reasonModal.type, reason.trim());
              setReason('');
              setReasonModal(null);
            }}
          >
            Submit
          </AnimatedButton>
        </div>
      </AnimatedModal>

      <InvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        brandName={store.settings.brandName}
        contactPhone={store.settings.contactPhone}
        contactEmail={store.settings.contactEmail}
      />
    </div>
  );
};

export const TrackingPage: React.FC = () => {
  const {routeParam} = useShop();
  const [queryId, setQueryId] = useState(routeParam || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [found, setFound] = useState<Partial<Order> | null>(null);

  const lookupOrder = async (orderIdToCheck: string, phoneToCheck: string) => {
    const cleanId = orderIdToCheck.trim();
    if (!cleanId) return;
    setLoading(true);
    setError('');
    try {
      const token = await getCurrentIdToken();
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers,
        body: JSON.stringify({orderId: cleanId, phone: phoneToCheck.trim() || undefined}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Order not found.');
      setFound(json.order);
      setVerified(Boolean(json.verified));
    } catch (err) {
      setFound(null);
      setVerified(false);
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeParam) {
      setQueryId(routeParam);
      void lookupOrder(routeParam, '');
    }
  }, [routeParam]);

  const stepIndex = found?.status ? Math.max(0, ORDER_STEPS.indexOf(found.status)) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Order Tracking</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupOrder(queryId, phone);
        }}
        className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
      >
        <input
          required
          value={queryId}
          onChange={(e) => setQueryId(e.target.value)}
          placeholder="Order ID (e.g. SHK-2026-4812)"
          className="glass-input sm:col-span-5 h-11 px-4 rounded-xl text-sm font-mono-tabular"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone (optional, shows full address)"
          className="glass-input sm:col-span-5 h-11 px-4 rounded-xl text-sm font-mono-tabular"
        />
        <AnimatedButton type="submit" variant="primary" size="md" className="h-11 sm:col-span-2 w-full" loading={loading}>
          <Search className="h-4 w-4" />
          <span>Track</span>
        </AnimatedButton>
      </form>

      {error && <ErrorAnimation message={error} />}

      {!found ? (
        <div className="glass-panel p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          Enter your Order ID above to view live fulfillment status from the server.
        </div>
      ) : (
        <div className="glass-panel p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono-tabular text-lg font-bold">{found.id}</p>
              <p className="text-xs text-slate-500">
                {verified && found.customerName ? `${found.customerName} · ` : ''}
                {found.district}, {found.division}
                {found.trackingNumber ? ` · Tracking ${found.trackingNumber}` : ''}
              </p>
              {!verified && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Enter the mobile number used at checkout (or sign in) to view full recipient details.
                </p>
              )}
            </div>
            <p className="text-sm font-semibold text-[var(--brand-accent)]">{found.status}</p>
          </div>

          <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-7 gap-2 overflow-x-auto no-scrollbar pb-1">
            {ORDER_STEPS.map((step, i) => {
              const reached = stepIndex >= i && found.status !== 'Cancelled';
              return (
                <div
                  key={step}
                  className={`min-w-[92px] sm:min-w-0 shrink-0 p-2.5 rounded-xl text-center text-[11px] font-medium border ${
                    reached
                      ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)]/40 text-[var(--brand-accent)]'
                      : 'border-slate-900/8 dark:border-white/8 text-slate-500'
                  }`}
                >
                  <div className="mx-auto h-5 w-5 rounded-full flex items-center justify-center mb-1 border border-current">
                    {reached ? <Check className="h-3 w-3" /> : <span className="text-[10px]">{i + 1}</span>}
                  </div>
                  {step}
                </div>
              );
            })}
          </div>

          {Array.isArray(found.timeline) && (
            <div className="space-y-3 pt-3 border-t border-slate-900/8 dark:border-white/8">
              <h2 className="text-sm font-semibold">Activity Timeline</h2>
              {found.timeline.map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-4 text-sm">
                  <div>
                    <p className="font-medium">{entry.status} — {entry.note}</p>
                    <p className="text-xs text-slate-500">By {entry.actor}</p>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                    {new Date(entry.at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const {store, user, markNotificationRead, markAllNotificationsRead, toast} = useShop();
  const visible = store.notifications.filter((n) =>
    user?.role === 'admin' ? n.audience === 'admin' || n.audience === 'all' : n.audience === 'customer' || n.audience === 'all',
  );

  const requestPushPermission = async () => {
    if (!('Notification' in window)) {
      toast('info', 'Browser notifications not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    toast(perm === 'granted' ? 'success' : 'info', `Notification permission: ${perm}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
        <div className="flex gap-2">
          <AnimatedButton variant="glass" size="sm" onClick={requestPushPermission}>
            <Bell className="h-3.5 w-3.5" />
            <span>Enable Push Alerts</span>
          </AnimatedButton>
          <AnimatedButton variant="outline" size="sm" onClick={markAllNotificationsRead}>
            Mark all read
          </AnimatedButton>
        </div>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="glass-panel p-10 text-center text-sm text-slate-500">No notifications yet.</div>
        ) : (
          visible.map((n) => (
            <AnimatedCard
              key={n.id}
              interactive
              onClick={() => markNotificationRead(n.id)}
              className={`p-4 flex items-start justify-between gap-4 ${n.read ? 'opacity-70' : ''}`}
            >
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-500 shrink-0">
                {n.read ? 'Read' : 'New'}
              </span>
            </AnimatedCard>
          ))
        )}
      </div>
    </div>
  );
};

export const InfoPage: React.FC<{kind: 'contact' | 'about' | 'faq' | 'privacy' | 'terms' | 'returns'}> = ({kind}) => {
  const {store, toast} = useShop();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sentTicket, setSentTicket] = useState('');
  const [openFaq, setOpenFaq] = useState<number>(0);

  if (kind === 'contact') {
    const handleContact = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({name, email, subject, message}),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setSentTicket(json.ticketId);
        toast('success', 'Inquiry submitted', `Ticket ${json.ticketId}`);
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Unable to send message.');
      }
    };

    const whatsappNumber = store.settings.whatsappNumber || '01931806697';
    const whatsappHref = buildWhatsAppUrl(
      whatsappNumber,
      `Hello ${store.settings.brandName}, I need support.`,
    );

    return (
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6">
        <div className="md:col-span-5 glass-panel p-5 sm:p-6 space-y-4">
          <h1 className="text-2xl font-bold">Contact Us</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {store.settings.contactIntro ||
              'Reach our Dhaka support studio for order assistance, sizing help, or warranty service.'}
          </p>
          <div className="text-sm space-y-2 pt-2">
            <p className="font-medium">{store.settings.address}</p>
            <p className="font-mono-tabular">{store.settings.contactPhone}</p>
            <p>{store.settings.contactEmail}</p>
            {store.settings.supportHours && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{store.settings.supportHours}</p>
            )}
          </div>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center justify-center gap-2 w-full h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp · {whatsappNumber}</span>
            </a>
          )}
        </div>
        <div className="md:col-span-7 glass-panel p-5 sm:p-6">
          {sentTicket ? (
            <SuccessAnimation title="Message received" subtitle={`Reference ID: ${sentTicket}. Our team will reply soon.`} />
          ) : (
            <form onSubmit={handleContact} className="space-y-3.5">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="glass-input w-full h-11 px-3.5 rounded-xl text-sm" />
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="glass-input w-full p-3.5 rounded-xl text-sm resize-none" />
              <AnimatedButton type="submit" variant="primary" size="md" fullWidth>Send Message</AnimatedButton>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (kind === 'faq') {
    const faqs = [
      {q: 'Do you support Cash on Delivery across Bangladesh?', a: 'Yes. Cash on Delivery is available across all 64 districts with parcel inspection before payment.'},
      {q: 'How much is the delivery charge?', a: `Inside Dhaka: ${formatBDT(store.shipping.insideDhaka)} · Outside Dhaka: ${formatBDT(store.shipping.outsideDhaka)}. Orders over ${formatBDT(store.shipping.freeDeliveryThreshold)} qualify for free standard delivery.`},
      {q: 'Are bKash, Nagad, and SSLCommerz available?', a: 'The gateway architecture is built in, and online methods stay safely disabled until official merchant credentials and server-side verification are enabled.'},
      {q: 'Can other sellers register on SHIKDER SHOP?', a: 'No. SHIKDER SHOP is strictly a single-vendor store owned and fulfilled directly by Shikder Shop.'},
    ];
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight mb-4">Frequently Asked Questions</h1>
        {faqs.map((item, idx) => (
          <div key={item.q} className="glass-panel overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
              className="w-full p-5 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
            </button>
            {openFaq === idx && (
              <div className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</div>
            )}
          </div>
        ))}
      </div>
    );
  }

  const aboutParagraphs = (store.settings.aboutBody || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const contentMap = {
    about: {
      title: store.settings.aboutTitle || `About ${store.settings.brandName}`,
      body:
        aboutParagraphs.length > 0
          ? aboutParagraphs
          : [
              'SHIKDER SHOP is a single-vendor digital storefront created for Bangladesh. Every product listed in our catalog is sourced, inspected, and shipped directly by our Dhaka team — ensuring consistent quality, honest BDT pricing, and attentive post-purchase care.',
            ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'Customer details such as name, phone number, email, and Bangladesh delivery address are collected strictly to fulfill and track your orders.',
        'We do not sell personal customer information. Protected customer and admin routes verify Firebase authentication tokens server-side.',
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      body: [
        'All prices are displayed in Bangladeshi Taka (BDT ৳) and verified server-side at checkout prior to order confirmation.',
        'Orders placed via Cash on Delivery may be confirmed by phone prior to courier dispatch. Coupons are subject to minimum order value, expiry date, and usage caps.',
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      body: [
        'Unused items in original packaging with tags intact may be returned or exchanged within 7 days of delivery across Bangladesh.',
        'Defective or incorrect items are replaced free of charge. Approved refunds are processed back to the customer within 5–7 business days after inspection.',
      ],
    },
  };

  const doc = contentMap[kind];
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-8 sm:py-10">
      <div className="glass-panel p-6 sm:p-8 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{doc.title}</h1>
        {doc.body.map((p, idx) => (
          <p key={`${idx}-${p.slice(0, 16)}`} className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
};
