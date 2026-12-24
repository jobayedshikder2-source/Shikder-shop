import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import type {
  Banner,
  Brand,
  CartItem,
  Category,
  Coupon,
  EmailLogEntry,
  Language,
  Order,
  OrderStatus,
  PaymentSettings,
  Product,
  ReturnRequest,
  Review,
  RouteId,
  ShippingSettings,
  ShopNotification,
  StoreState,
  ThemeMode,
  UserProfile,
  WebsiteSettings,
} from '../types/shop';
import {INITIAL_STORE_STATE} from '../data/seed';
import {TRANSLATIONS} from '../data/translations';
import {AnimatedToast, type ToastMessage} from '../components/motion';
import {
  deleteCurrentFirebaseUser,
  firebaseAuth,
  formatFirebaseAuthError,
  getCurrentIdToken,
  onAuthStateChanged,
  registerWithEmail,
  sendPasswordReset,
  sendVerificationEmailCurrent,
  signInWithEmail,
  signInWithGooglePopup,
  signOutFirebase,
  type FirebaseUser,
} from '../lib/firebase';

const OWNER_EMAIL = 'jobayedshikder2@gmail.com';

// Only non-sensitive storefront preferences persist locally — never auth sessions or store ledger.
const STORAGE_CART_KEY = 'shikder_shop_cart_v2';
const STORAGE_WISHLIST_KEY = 'shikder_shop_wishlist_v2';
const STORAGE_THEME_KEY = 'shikder_shop_theme_v2';
const STORAGE_LANG_KEY = 'shikder_shop_lang_v2';
const STORAGE_VOUCHERS_KEY = 'shikder_shop_vouchers_v2';
const STORAGE_RECENT_KEY = 'shikder_shop_recent_v2';

export interface EmailMeta {
  configured: boolean;
  provider: string;
  adminEmail: string;
}

interface ShopContextValue {
  store: StoreState;
  storeLoading: boolean;
  refreshPublicStore: () => Promise<void>;
  refreshMyOrders: () => Promise<Order[]>;
  refreshAdminState: () => Promise<boolean>;
  emailMeta: EmailMeta | null;

  language: Language;
  theme: ThemeMode;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  t: (key: string) => string;

  route: RouteId;
  routeParam: string | null;
  navigate: (route: RouteId, param?: string | null) => void;

  user: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  loginWithGoogle: () => Promise<{ok: boolean; error?: string}>;
  loginWithEmail: (email: string, password: string) => Promise<{ok: boolean; error?: string}>;
  registerAccount: (data: {name: string; email: string; phone: string; password: string}) => Promise<{ok: boolean; error?: string}>;
  requestPasswordReset: (email: string) => Promise<{ok: boolean; error?: string}>;
  resendVerificationEmail: () => Promise<{ok: boolean; error?: string}>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ok: boolean; error?: string}>;
  deleteAccount: () => Promise<{ok: boolean; error?: string}>;

  cart: CartItem[];
  cartCount: number;
  cartBump: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, opts?: {variantId?: string; size?: string; color?: string; quantity?: number; openDrawer?: boolean}) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  getCartPricing: () => {
    items: {item: CartItem; product: Product; unitPrice: number; lineTotal: number}[];
    subtotal: number;
  };

  wishlist: string[];
  wishlistBump: number;
  toggleWishlist: (productId: string) => void;

  notificationBump: number;
  unreadNotifications: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (n: Omit<ShopNotification, 'id' | 'read' | 'createdAt'>) => Promise<void>;

  searchQuery: string;
  setSearchQuery: (q: string) => void;

  placeOrderComplete: (order: Order, emailLog?: EmailLogEntry) => void;
  addReview: (payload: {productId: string; rating: number; title: string; comment: string}) => Promise<{ok: boolean; error?: string}>;
  requestOrderAction: (orderId: string, type: 'cancel' | 'return' | 'refund', reason: string) => Promise<{ok: boolean; error?: string}>;
  subscribeNewsletter: (email: string) => void;
  myOrders: Order[];

  // Shopping helpers
  collectedVouchers: string[];
  collectVoucher: (code: string) => void;
  recentlyViewed: string[];
  markProductViewed: (productId: string) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  quickViewProductId: string | null;
  setQuickViewProductId: (id: string | null) => void;
  askProductQuestion: (productId: string, question: string) => Promise<{ok: boolean; error?: string}>;
  sendOrderConfirmEmail: (orderId: string, trigger?: 'order_placed' | 'order_confirmed') => Promise<EmailLogEntry | null>;

  // Protected Admin mutations (server-verified with Firebase ID token)
  adminSaveProduct: (product: Product) => Promise<void>;
  adminDeleteProduct: (id: string) => Promise<void>;
  adminSaveCategory: (cat: Category) => Promise<void>;
  adminDeleteCategory: (id: string) => Promise<void>;
  adminSaveBrand: (brand: Brand) => Promise<void>;
  adminDeleteBrand: (id: string) => Promise<void>;
  adminUpdateOrderStatus: (orderId: string, status: OrderStatus, note: string, trackingNumber?: string, courier?: string) => Promise<void>;
  adminConfirmOrderPayment: (orderId: string) => Promise<void>;
  adminAdjustStock: (productId: string, newStock: number) => Promise<void>;
  adminSaveCoupon: (coupon: Coupon) => Promise<void>;
  adminDeleteCoupon: (id: string) => Promise<void>;
  adminSaveBanner: (banner: Banner) => Promise<void>;
  adminDeleteBanner: (id: string) => Promise<void>;
  adminUpdateReviewStatus: (reviewId: string, status: Review['status']) => Promise<void>;
  adminDeleteReview: (reviewId: string) => Promise<void>;
  adminAnswerQuestion: (questionId: string, answer: string) => Promise<void>;
  adminDeleteQuestion: (questionId: string) => Promise<void>;
  adminHandleReturn: (returnId: string, status: ReturnRequest['status']) => Promise<void>;
  adminUpdateShipping: (shipping: ShippingSettings) => Promise<void>;
  adminUpdatePayments: (payments: PaymentSettings) => Promise<void>;
  adminUpdateSettings: (settings: WebsiteSettings) => Promise<void>;

  toast: (type: ToastMessage['type'], title: string, description?: string) => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function apiFetch(url: string, options: RequestInit = {}, requireToken = false) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = await getCurrentIdToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireToken) {
    throw new Error('Please sign in to continue.');
  }
  const res = await fetch(url, {...options, headers});
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}

export const ShopProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [store, setStore] = useState<StoreState>(INITIAL_STORE_STATE);
  const [storeLoading, setStoreLoading] = useState(true);
  const [emailMeta, setEmailMeta] = useState<EmailMeta | null>(null);
  const [myOrders, setMyOrders] = useState<Order[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(STORAGE_CART_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => loadJson<string[]>(STORAGE_WISHLIST_KEY, []));
  const [theme, setTheme] = useState<ThemeMode>(() => loadJson<ThemeMode>(STORAGE_THEME_KEY, 'light'));
  const [language, setLanguage] = useState<Language>(() => loadJson<Language>(STORAGE_LANG_KEY, 'en'));
  const [collectedVouchers, setCollectedVouchers] = useState<string[]>(() => loadJson<string[]>(STORAGE_VOUCHERS_KEY, []));
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => loadJson<string[]>(STORAGE_RECENT_KEY, []));

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [route, setRoute] = useState<RouteId>('home');
  const [routeParam, setRouteParam] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);

  const [cartBump, setCartBump] = useState(0);
  const [wishlistBump, setWishlistBump] = useState(0);
  const [notificationBump, setNotificationBump] = useState(0);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Remove any legacy insecure user/store localStorage keys from older builds
  useEffect(() => {
    try {
      localStorage.removeItem('shikder_shop_user_v1');
      localStorage.removeItem('shikder_shop_store_v1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_VOUCHERS_KEY, JSON.stringify(collectedVouchers));
  }, [collectedVouchers]);
  useEffect(() => {
    localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);
  useEffect(() => {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    localStorage.setItem(STORAGE_THEME_KEY, JSON.stringify(theme));
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  useEffect(() => {
    localStorage.setItem(STORAGE_LANG_KEY, JSON.stringify(language));
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-radius', `${store.settings.borderRadius}px`);
    root.style.setProperty('--glass-blur', `${store.settings.glassBlur}px`);
    if (theme === 'light') {
      root.style.setProperty('--brand-accent', store.settings.accentColor || '#0284C7');
    }
  }, [store.settings.accentColor, store.settings.borderRadius, store.settings.glassBlur, theme]);

  const toast = useCallback((type: ToastMessage['type'], title: string, description?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), {id, type, title, description}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const refreshPublicStore = useCallback(async () => {
    setStoreLoading(true);
    try {
      const data = await apiFetch('/api/store/public');
      setStore(data as StoreState);
    } catch {
      // Keep current rendered catalog if temporarily offline
    } finally {
      setStoreLoading(false);
    }
  }, []);

  const refreshMyOrders = useCallback(async (): Promise<Order[]> => {
    try {
      const data = await apiFetch('/api/orders/mine', {}, true);
      const list = Array.isArray(data.orders) ? (data.orders as Order[]) : [];
      setMyOrders(list);
      return list;
    } catch {
      setMyOrders([]);
      return [];
    }
  }, []);

  const refreshAdminState = useCallback(async (): Promise<boolean> => {
    try {
      const data = await apiFetch('/api/admin/state', {}, true);
      if (data.store) setStore(data.store as StoreState);
      if (data.emailMeta) setEmailMeta(data.emailMeta as EmailMeta);
      return true;
    } catch (err) {
      toast('error', 'Admin access denied', err instanceof Error ? err.message : 'Unable to load admin console.');
      return false;
    }
  }, [toast]);

  // Initial load from authoritative server
  useEffect(() => {
    void refreshPublicStore();
  }, [refreshPublicStore]);

  const mapFirebaseUser = useCallback((fbUser: FirebaseUser): UserProfile => {
    const email = (fbUser.email || '').toLowerCase();
    const isOwner = Boolean(fbUser.emailVerified && email === OWNER_EMAIL);
    return {
      id: fbUser.uid,
      name: fbUser.displayName || email.split('@')[0] || 'Shikder Shopper',
      email: fbUser.email || '',
      phone: fbUser.phoneNumber || '',
      photoUrl: fbUser.photoURL || undefined,
      role: isOwner ? 'admin' : 'customer',
      emailVerified: fbUser.emailVerified,
      createdAt: new Date().toISOString(),
    };
  }, []);

  // Derive authenticated session strictly from Firebase Auth (zero localStorage tampering)
  useEffect(() => {
    const unsub = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setMyOrders([]);
        setEmailMeta(null);
        setAuthReady(true);
        return;
      }
      const fallbackProfile = mapFirebaseUser(fbUser);
      setUser(fallbackProfile);
      setAuthReady(true);
      try {
        const synced = await apiFetch('/api/auth/sync', {method: 'POST', body: JSON.stringify({})}, true);
        if (synced.profile) setUser(synced.profile as UserProfile);
      } catch {
        // Keep Firebase-verified client profile
      }
      void refreshMyOrders();
    });
    return () => unsub();
  }, [mapFirebaseUser, refreshMyOrders]);

  // Sync URL hash for back/forward navigation
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (!hash) {
        setRoute('home');
        setRouteParam(null);
        return;
      }
      const [r, p] = hash.split('/');
      setRoute((r as RouteId) || 'home');
      setRouteParam(p ? decodeURIComponent(p) : null);
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const navigate = useCallback((nextRoute: RouteId, param?: string | null) => {
    setRoute(nextRoute);
    setRouteParam(param ?? null);
    const hash = nextRoute === 'home' ? '#/' : `#/${nextRoute}${param ? `/${encodeURIComponent(param)}` : ''}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const t = useCallback(
    (key: string) => TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key,
    [language],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Auth actions — 100% real Firebase Auth
  const loginWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      const profile = mapFirebaseUser(fbUser);
      setUser(profile);
      try {
        const synced = await apiFetch('/api/auth/sync', {method: 'POST', body: JSON.stringify({})}, true);
        if (synced.profile) setUser(synced.profile as UserProfile);
      } catch {
        // Ignore transient sync error
      }
      void refreshMyOrders();
      toast('success', `Signed in as ${profile.name}`, 'Google account verified');
      return {ok: true};
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      toast('error', 'Google Sign-In failed', message);
      return {ok: false, error: message};
    } finally {
      setAuthLoading(false);
    }
  }, [mapFirebaseUser, refreshMyOrders, toast]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      setAuthLoading(true);
      try {
        const fbUser = await signInWithEmail(email, password);
        const profile = mapFirebaseUser(fbUser);
        setUser(profile);
        try {
          const synced = await apiFetch('/api/auth/sync', {method: 'POST', body: JSON.stringify({})}, true);
          if (synced.profile) setUser(synced.profile as UserProfile);
        } catch {
          // Ignore transient sync error
        }
        void refreshMyOrders();
        toast('success', `Welcome back, ${profile.name}`);
        return {ok: true};
      } catch (err) {
        const message = formatFirebaseAuthError(err);
        return {ok: false, error: message};
      } finally {
        setAuthLoading(false);
      }
    },
    [mapFirebaseUser, refreshMyOrders, toast],
  );

  const registerAccount = useCallback(
    async (data: {name: string; email: string; phone: string; password: string}) => {
      setAuthLoading(true);
      try {
        const fbUser = await registerWithEmail(data.name, data.email, data.password);
        const profile = mapFirebaseUser(fbUser);
        setUser({...profile, phone: data.phone});
        try {
          const synced = await apiFetch(
            '/api/auth/sync',
            {method: 'POST', body: JSON.stringify({name: data.name, phone: data.phone})},
            true,
          );
          if (synced.profile) setUser(synced.profile as UserProfile);
        } catch {
          // Ignore transient sync error
        }
        toast('success', 'Account created', 'Verification link sent to your email address.');
        return {ok: true};
      } catch (err) {
        return {ok: false, error: formatFirebaseAuthError(err)};
      } finally {
        setAuthLoading(false);
      }
    },
    [mapFirebaseUser, toast],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    setAuthLoading(true);
    try {
      await sendPasswordReset(email);
      toast('success', 'Reset email sent', 'Check your inbox for the Firebase password reset link.');
      return {ok: true};
    } catch (err) {
      return {ok: false, error: formatFirebaseAuthError(err)};
    } finally {
      setAuthLoading(false);
    }
  }, [toast]);

  const resendVerificationEmail = useCallback(async () => {
    try {
      await sendVerificationEmailCurrent();
      toast('success', 'Verification email sent', 'Please check your inbox and spam folder.');
      return {ok: true};
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      toast('error', 'Could not send email', msg);
      return {ok: false, error: msg};
    }
  }, [toast]);

  const logout = useCallback(async () => {
    await signOutFirebase().catch(() => {});
    setUser(null);
    setMyOrders([]);
    setEmailMeta(null);
    toast('info', 'Signed out');
    if (route === 'admin') navigate('home');
    void refreshPublicStore();
  }, [navigate, refreshPublicStore, route, toast]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return {ok: false, error: 'Please sign in first.'};
      try {
        const res = await apiFetch(
          '/api/auth/sync',
          {
            method: 'POST',
            body: JSON.stringify({
              name: patch.name,
              phone: patch.phone,
              division: patch.division,
              district: patch.district,
              upazila: patch.upazila,
              address: patch.address,
            }),
          },
          true,
        );
        if (res.profile) setUser(res.profile as UserProfile);
        toast('success', 'Profile saved');
        return {ok: true};
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save profile.';
        toast('error', 'Update failed', msg);
        return {ok: false, error: msg};
      }
    },
    [toast, user],
  );

  const deleteAccount = useCallback(async () => {
    if (!user) return {ok: false, error: 'Please sign in first.'};
    try {
      await apiFetch('/api/auth/account', {method: 'DELETE'}, true);
      await deleteCurrentFirebaseUser();
      setUser(null);
      setMyOrders([]);
      toast('info', 'Account deleted');
      navigate('home');
      return {ok: true};
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      toast('error', 'Deletion failed', msg);
      return {ok: false, error: msg};
    }
  }, [navigate, toast, user]);

  // Notifications
  const markNotificationRead = useCallback((id: string) => {
    setReadNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setReadNotifIds(store.notifications.map((n) => n.id));
  }, [store.notifications]);

  const unreadNotifications = useMemo(
    () =>
      store.notifications.filter((n) => {
        if (n.read || readNotifIds.includes(n.id)) return false;
        if (user?.role === 'admin') return n.audience === 'admin' || n.audience === 'all';
        return n.audience === 'customer' || n.audience === 'all';
      }).length,
    [readNotifIds, store.notifications, user?.role],
  );

  const pushNotification = useCallback(
    async (n: Omit<ShopNotification, 'id' | 'read' | 'createdAt'>) => {
      try {
        await apiFetch(
          '/api/admin/notifications',
          {method: 'POST', body: JSON.stringify({audience: n.audience, title: n.title, message: n.message, category: n.category})},
          true,
        );
        setNotificationBump((b) => b + 1);
        await refreshAdminState();
        toast('success', 'Notification broadcast');
      } catch (err) {
        toast('error', 'Broadcast failed', err instanceof Error ? err.message : 'Admin sign-in required.');
      }
    },
    [refreshAdminState, toast],
  );

  // Cart & wishlist
  const addToCart = useCallback(
    (
      productId: string,
      opts?: {variantId?: string; size?: string; color?: string; quantity?: number; openDrawer?: boolean},
    ) => {
      const product = store.products.find((p) => p.id === productId);
      if (!product || !product.active) return;
      const variant = opts?.variantId
        ? product.variants.find((v) => v.id === opts.variantId)
        : product.variants[0];
      const available = variant ? variant.stock : product.stock;
      if (available <= 0) {
        toast('error', 'Out of stock', `${product.name} is currently unavailable.`);
        return;
      }
      const key = `${productId}__${variant?.id || 'default'}`;
      const qtyToAdd = opts?.quantity ?? 1;
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {...next[idx], quantity: Math.min(available, next[idx].quantity + qtyToAdd)};
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId,
            variantId: variant?.id,
            size: opts?.size ?? variant?.size,
            color: opts?.color ?? variant?.color,
            quantity: Math.min(available, qtyToAdd),
          },
        ];
      });
      setCartBump((b) => b + 1);
      toast('success', t('added'), product.name);
      if (opts?.openDrawer) setCartDrawerOpen(true);
    },
    [store.products, t, toast],
  );

  const updateCartQty = useCallback(
    (key: string, quantity: number) => {
      setCart((prev) => {
        if (quantity <= 0) return prev.filter((item) => item.key !== key);
        return prev.map((item) => {
          if (item.key !== key) return item;
          const product = store.products.find((p) => p.id === item.productId);
          const variant = product?.variants.find((v) => v.id === item.variantId);
          const maxStock = variant ? variant.stock : product?.stock ?? 99;
          return {...item, quantity: Math.min(maxStock, Math.max(1, quantity))};
        });
      });
    },
    [store.products],
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const getCartPricing = useCallback(() => {
    const items = cart
      .map((item) => {
        const product = store.products.find((p) => p.id === item.productId);
        if (!product) return null;
        const variant = product.variants.find((v) => v.id === item.variantId);
        const basePrice = product.discountedPrice ?? product.regularPrice;
        const unitPrice = Math.max(0, basePrice + (variant?.priceDelta ?? 0));
        return {item, product, unitPrice, lineTotal: unitPrice * item.quantity};
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const subtotal = items.reduce((sum, entry) => sum + entry.lineTotal, 0);
    return {items, subtotal};
  }, [cart, store.products]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = store.products.find((p) => p.id === productId);
      setWishlist((prev) => {
        const has = prev.includes(productId);
        if (has) {
          toast('info', 'Removed from wishlist', product?.name);
          return prev.filter((id) => id !== productId);
        }
        toast('success', 'Saved to wishlist', product?.name);
        return [...prev, productId];
      });
      setWishlistBump((b) => b + 1);
    },
    [store.products, toast],
  );

  const placeOrderComplete = useCallback(
    (order: Order, emailLog?: EmailLogEntry) => {
      clearCart();
      setMyOrders((prev) => [order, ...prev]);
      if (emailLog) {
        setStore((prev) => ({...prev, emailLogs: [emailLog, ...(prev.emailLogs || [])].slice(0, 100)}));
      }
      setNotificationBump((b) => b + 1);
      toast('success', `Order ${order.id} placed`, `Total ৳${order.total.toLocaleString('en-US')}`);
      void refreshPublicStore();
    },
    [clearCart, refreshPublicStore, toast],
  );

  const addReview = useCallback(
    async (payload: {productId: string; rating: number; title: string; comment: string}) => {
      try {
        await apiFetch(
          `/api/products/${encodeURIComponent(payload.productId)}/reviews`,
          {method: 'POST', body: JSON.stringify({rating: payload.rating, title: payload.title, comment: payload.comment})},
          true,
        );
        await refreshPublicStore();
        toast('success', 'Review published');
        return {ok: true};
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Please sign in to submit a review.';
        toast('error', 'Review failed', msg);
        return {ok: false, error: msg};
      }
    },
    [refreshPublicStore, toast],
  );

  const requestOrderAction = useCallback(
    async (orderId: string, type: 'cancel' | 'return' | 'refund', reason: string) => {
      try {
        await apiFetch(
          `/api/orders/${encodeURIComponent(orderId)}/return-request`,
          {method: 'POST', body: JSON.stringify({type, reason})},
          true,
        );
        await refreshMyOrders();
        toast('success', `${type.toUpperCase()} request submitted`, orderId);
        return {ok: true};
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to submit request.';
        toast('error', 'Request failed', msg);
        return {ok: false, error: msg};
      }
    },
    [refreshMyOrders, toast],
  );

  const subscribeNewsletter = useCallback(
    (email: string) => {
      toast('success', 'Subscribed', `Updates will go to ${email}`);
    },
    [toast],
  );

  // Shopping helpers
  const collectVoucher = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      setCollectedVouchers((prev) => {
        if (prev.includes(normalized)) {
          toast('info', 'Voucher already collected', normalized);
          return prev;
        }
        toast('success', 'Voucher collected', `Apply ${normalized} at checkout`);
        return [normalized, ...prev];
      });
    },
    [toast],
  );

  const markProductViewed = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) return prev.filter((id) => id !== productId);
        if (prev.length >= 3) {
          toast('info', 'Compare limit reached', 'You can compare up to 3 products at a time.');
          return prev;
        }
        toast('success', 'Added to compare');
        return [...prev, productId];
      });
    },
    [toast],
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const askProductQuestion = useCallback(
    async (productId: string, question: string) => {
      try {
        await apiFetch(
          `/api/products/${encodeURIComponent(productId)}/questions`,
          {method: 'POST', body: JSON.stringify({question})},
          true,
        );
        await refreshPublicStore();
        toast('success', 'Question submitted', 'The seller will reply shortly.');
        return {ok: true};
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Please sign in to ask a question.';
        toast('error', 'Question failed', msg);
        return {ok: false, error: msg};
      }
    },
    [refreshPublicStore, toast],
  );

  const sendOrderConfirmEmail = useCallback(
    async (orderId: string, trigger: 'order_placed' | 'order_confirmed' = 'order_confirmed'): Promise<EmailLogEntry | null> => {
      try {
        const data = await apiFetch(
          '/api/orders/confirm-email',
          {method: 'POST', body: JSON.stringify({orderId, trigger})},
          true,
        );
        const entry = data.emailDispatch as EmailLogEntry;
        if (entry) {
          setStore((prev) => ({...prev, emailLogs: [entry, ...(prev.emailLogs || []).filter((e) => e.id !== entry.id)].slice(0, 100)}));
          if (entry.status === 'sent') {
            toast('success', 'Confirmation emails sent', `Customer & ${entry.adminEmail}`);
          } else if (entry.status === 'queued_needs_config') {
            toast('info', 'Email queued (needs setup)', entry.detail);
          } else {
            toast('error', 'Email failed', entry.detail);
          }
          return entry;
        }
        return null;
      } catch (err) {
        toast('error', 'Email dispatch failed', err instanceof Error ? err.message : 'Admin sign-in required.');
        return null;
      }
    },
    [toast],
  );

  // Protected Admin Mutations — all verified server-side via Firebase ID token
  const runAdminMutation = useCallback(
    async (fn: () => Promise<void>, successTitle: string) => {
      try {
        await fn();
        await refreshAdminState();
        toast('success', successTitle);
      } catch (err) {
        toast('error', 'Action blocked', err instanceof Error ? err.message : 'Admin authorization failed.');
      }
    },
    [refreshAdminState, toast],
  );

  const adminSaveProduct = useCallback(
    (product: Product) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/products', {method: 'POST', body: JSON.stringify(product)}, true);
      }, `Saved ${product.name}`),
    [runAdminMutation],
  );

  const adminDeleteProduct = useCallback(
    (id: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/products/${encodeURIComponent(id)}`, {method: 'DELETE'}, true);
      }, 'Product deleted'),
    [runAdminMutation],
  );

  const adminSaveCategory = useCallback(
    (cat: Category) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/categories', {method: 'POST', body: JSON.stringify(cat)}, true);
      }, 'Category saved'),
    [runAdminMutation],
  );

  const adminDeleteCategory = useCallback(
    (id: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {method: 'DELETE'}, true);
      }, 'Category removed'),
    [runAdminMutation],
  );

  const adminSaveBrand = useCallback(
    (brand: Brand) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/brands', {method: 'POST', body: JSON.stringify(brand)}, true);
      }, 'Brand saved'),
    [runAdminMutation],
  );

  const adminDeleteBrand = useCallback(
    (id: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/brands/${encodeURIComponent(id)}`, {method: 'DELETE'}, true);
      }, 'Brand removed'),
    [runAdminMutation],
  );

  const adminUpdateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus, note: string, trackingNumber?: string, courier?: string) => {
      try {
        const res = await apiFetch(
          `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
          {method: 'PATCH', body: JSON.stringify({status, note, trackingNumber, courier})},
          true,
        );
        await refreshAdminState();
        if (res.emailDispatch?.status === 'sent') {
          toast('success', `Order ${orderId} confirmed`, 'Emails delivered to customer & admin.');
        } else if (res.emailDispatch?.status === 'queued_needs_config') {
          toast('info', `Order ${orderId} → ${status}`, 'Email queued (set RESEND_API_KEY or SMTP secrets).');
        } else {
          toast('success', `Order ${orderId} → ${status}`);
        }
      } catch (err) {
        toast('error', 'Order update failed', err instanceof Error ? err.message : 'Admin authorization failed.');
      }
    },
    [refreshAdminState, toast],
  );

  const adminConfirmOrderPayment = useCallback(
    (orderId: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/payment`, {method: 'PATCH'}, true);
      }, 'Payment marked Paid'),
    [runAdminMutation],
  );

  const adminAdjustStock = useCallback(
    (productId: string, newStock: number) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/inventory/${encodeURIComponent(productId)}`, {method: 'PATCH', body: JSON.stringify({stock: Math.max(0, newStock)})}, true);
      }, 'Stock updated'),
    [runAdminMutation],
  );

  const adminSaveCoupon = useCallback(
    (coupon: Coupon) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/coupons', {method: 'POST', body: JSON.stringify(coupon)}, true);
      }, `Coupon ${coupon.code} saved`),
    [runAdminMutation],
  );

  const adminDeleteCoupon = useCallback(
    (id: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {method: 'DELETE'}, true);
      }, 'Coupon removed'),
    [runAdminMutation],
  );

  const adminSaveBanner = useCallback(
    (banner: Banner) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/banners', {method: 'POST', body: JSON.stringify(banner)}, true);
      }, 'Banner saved'),
    [runAdminMutation],
  );

  const adminDeleteBanner = useCallback(
    (id: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/banners/${encodeURIComponent(id)}`, {method: 'DELETE'}, true);
      }, 'Banner removed'),
    [runAdminMutation],
  );

  const adminUpdateReviewStatus = useCallback(
    (reviewId: string, status: Review['status']) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {method: 'PATCH', body: JSON.stringify({status})}, true);
      }, 'Review updated'),
    [runAdminMutation],
  );

  const adminDeleteReview = useCallback(
    (reviewId: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {method: 'DELETE'}, true);
      }, 'Review deleted'),
    [runAdminMutation],
  );

  const adminAnswerQuestion = useCallback(
    (questionId: string, answer: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/questions/${encodeURIComponent(questionId)}/answer`, {method: 'POST', body: JSON.stringify({answer})}, true);
      }, 'Answer published'),
    [runAdminMutation],
  );

  const adminDeleteQuestion = useCallback(
    (questionId: string) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/questions/${encodeURIComponent(questionId)}`, {method: 'DELETE'}, true);
      }, 'Question removed'),
    [runAdminMutation],
  );

  const adminHandleReturn = useCallback(
    (returnId: string, status: ReturnRequest['status']) =>
      runAdminMutation(async () => {
        await apiFetch(`/api/admin/returns/${encodeURIComponent(returnId)}`, {method: 'PATCH', body: JSON.stringify({status})}, true);
      }, `Return marked ${status}`),
    [runAdminMutation],
  );

  const adminUpdateShipping = useCallback(
    (shipping: ShippingSettings) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/shipping', {method: 'PUT', body: JSON.stringify(shipping)}, true);
      }, 'Shipping settings saved'),
    [runAdminMutation],
  );

  const adminUpdatePayments = useCallback(
    (payments: PaymentSettings) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/payments', {method: 'PUT', body: JSON.stringify({cod: {enabled: payments.cod.enabled}})}, true);
      }, 'Payment settings saved'),
    [runAdminMutation],
  );

  const adminUpdateSettings = useCallback(
    (settings: WebsiteSettings) =>
      runAdminMutation(async () => {
        await apiFetch('/api/admin/settings', {method: 'PUT', body: JSON.stringify(settings)}, true);
      }, 'Website settings saved'),
    [runAdminMutation],
  );

  const value: ShopContextValue = {
    store,
    storeLoading,
    refreshPublicStore,
    refreshMyOrders,
    refreshAdminState,
    emailMeta,
    language,
    theme,
    setLanguage,
    toggleTheme,
    t,
    route,
    routeParam,
    navigate,
    user,
    authReady,
    authLoading,
    loginWithGoogle,
    loginWithEmail,
    registerAccount,
    requestPasswordReset,
    resendVerificationEmail,
    logout,
    updateProfile,
    deleteAccount,
    cart,
    cartCount,
    cartBump,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getCartPricing,
    wishlist,
    wishlistBump,
    toggleWishlist,
    notificationBump,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    pushNotification,
    searchQuery,
    setSearchQuery,
    placeOrderComplete,
    addReview,
    requestOrderAction,
    subscribeNewsletter,
    myOrders,
    collectedVouchers,
    collectVoucher,
    recentlyViewed,
    markProductViewed,
    compareIds,
    toggleCompare,
    clearCompare,
    quickViewProductId,
    setQuickViewProductId,
    askProductQuestion,
    sendOrderConfirmEmail,
    adminSaveProduct,
    adminDeleteProduct,
    adminSaveCategory,
    adminDeleteCategory,
    adminSaveBrand,
    adminDeleteBrand,
    adminUpdateOrderStatus,
    adminConfirmOrderPayment,
    adminAdjustStock,
    adminSaveCoupon,
    adminDeleteCoupon,
    adminSaveBanner,
    adminDeleteBanner,
    adminUpdateReviewStatus,
    adminDeleteReview,
    adminAnswerQuestion,
    adminDeleteQuestion,
    adminHandleReturn,
    adminUpdateShipping,
    adminUpdatePayments,
    adminUpdateSettings,
    toast,
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
      <AnimatedToast
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </ShopContext.Provider>
  );
};

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
