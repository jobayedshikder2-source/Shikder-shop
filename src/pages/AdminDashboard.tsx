import React, {useEffect, useMemo, useState} from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Flame,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Tags,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {formatBDT} from '../data/bangladesh';
import {AnimatedButton, AnimatedCard, AnimatedCounter, AnimatedModal} from '../components/motion';
import {InvoiceModal} from '../components/InvoiceModal';
import {BrandLogo} from '../components/BrandLogo';
import type {Banner, Coupon, EmailLogEntry, Order, OrderStatus, Product} from '../types/shop';

type AdminModule =
  | 'overview'
  | 'products'
  | 'categories'
  | 'brands'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'coupons'
  | 'banners'
  | 'flash-sales'
  | 'reviews'
  | 'qa'
  | 'returns'
  | 'notifications'
  | 'email-logs'
  | 'shipping'
  | 'payments'
  | 'about-contact'
  | 'settings'
  | 'logs';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refunded',
];

export const AdminDashboard: React.FC = () => {
  const {
    store,
    user,
    emailMeta,
    refreshAdminState,
    loginWithGoogle,
    authLoading,
    navigate,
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
    sendOrderConfirmEmail,
    adminHandleReturn,
    pushNotification,
    adminUpdateShipping,
    adminUpdatePayments,
    adminUpdateSettings,
    toast,
  } = useShop();

  const [active, setActive] = useState<AdminModule>('overview');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [productModal, setProductModal] = useState<Partial<Product> | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [bannerModal, setBannerModal] = useState<Partial<Banner> | null>(null);
  const [qaDrafts, setQaDrafts] = useState<Record<string, string>>({});
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [adminReady, setAdminReady] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState(store.settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(store.settings);
  }, [store.settings]);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      setAdminReady(false);
      return;
    }
    void refreshAdminState().then((ok) => setAdminReady(ok));
  }, [refreshAdminState, user]);

  useEffect(() => {
    if (active === 'email-logs' && user?.role === 'admin') {
      void refreshAdminState();
    }
  }, [active, refreshAdminState, user?.role]);

  // Real 7-day revenue chart computed strictly from actual orders (zero mock numbers)
  const revenueData = useMemo(() => {
    const days: {key: string; day: string; revenue: number}[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = i === 0 ? 'Today' : d.toLocaleDateString('en-US', {weekday: 'short'});
      days.push({key, day: label, revenue: 0});
    }
    const dayMap = new Map(days.map((item) => [item.key, item]));
    for (const o of store.orders) {
      if (o.status === 'Cancelled' || o.status === 'Refunded') continue;
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.revenue += o.total;
    }
    return days.map(({day, revenue}) => ({day, revenue}));
  }, [store.orders]);

  // Require real verified Firebase Owner account (no demo bypass)
  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="glass-panel p-8 text-center space-y-4">
          <div className="flex justify-center">
            <BrandLogo sizeClass="h-16 w-16" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center justify-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--brand-accent)]" />
            <span>Protected Owner Console</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Access is restricted to the verified SHIKDER SHOP owner account via Firebase Authentication. All admin endpoints validate your signed identity token on the server.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <AnimatedButton variant="primary" size="md" loading={authLoading} onClick={() => void loginWithGoogle()}>
              Sign In as Owner (Google)
            </AnimatedButton>
            <AnimatedButton variant="glass" size="md" onClick={() => navigate('login')}>
              Email Sign In
            </AnimatedButton>
          </div>
          {user && user.role !== 'admin' && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              Currently signed in as {user.email}. Owner permissions are required.
            </p>
          )}
        </div>
      </div>
    );
  }

  const serverEmailMeta = emailMeta;
  void adminReady;

  const totalSales = store.orders.reduce((s, o) => s + (o.status !== 'Cancelled' && o.status !== 'Refunded' ? o.total : 0), 0);
  const pendingOrders = store.orders.filter((o) => o.status === 'Pending').length;
  const deliveredOrders = store.orders.filter((o) => o.status === 'Delivered').length;
  const cancelledOrders = store.orders.filter((o) => o.status === 'Cancelled').length;
  const lowStockProducts = store.products.filter((p) => p.stock <= 5);

  const navItems: {id: AdminModule; label: string; icon: React.ReactNode}[] = [
    {id: 'overview', label: 'Analytics', icon: <LayoutDashboard className="h-4 w-4" />},
    {id: 'products', label: 'Products', icon: <Package className="h-4 w-4" />},
    {id: 'categories', label: 'Categories', icon: <Tags className="h-4 w-4" />},
    {id: 'brands', label: 'Brands', icon: <Building2 className="h-4 w-4" />},
    {id: 'orders', label: 'Orders', icon: <ShoppingCart className="h-4 w-4" />},
    {id: 'customers', label: 'Customers', icon: <Users className="h-4 w-4" />},
    {id: 'inventory', label: 'Inventory', icon: <Boxes className="h-4 w-4" />},
    {id: 'coupons', label: 'Coupons', icon: <Tag className="h-4 w-4" />},
    {id: 'banners', label: 'Banners', icon: <ImageIcon className="h-4 w-4" />},
    {id: 'flash-sales', label: 'Flash Sales', icon: <Flame className="h-4 w-4" />},
    {id: 'reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" />},
    {id: 'qa', label: 'Product Q&A', icon: <MessageCircle className="h-4 w-4" />},
    {id: 'returns', label: 'Returns', icon: <RotateCcw className="h-4 w-4" />},
    {id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" />},
    {id: 'email-logs', label: 'Email Logs', icon: <Mail className="h-4 w-4" />},
    {id: 'shipping', label: 'Shipping', icon: <Truck className="h-4 w-4" />},
    {id: 'payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" />},
    {id: 'about-contact', label: 'About & Contact', icon: <MessageCircle className="h-4 w-4" />},
    {id: 'settings', label: 'Website Settings', icon: <Settings className="h-4 w-4" />},
    {id: 'logs', label: 'Reports & Logs', icon: <Activity className="h-4 w-4" />},
  ];

  const exportOrdersCsv = () => {
    const header = ['Order ID', 'Customer', 'Phone', 'District', 'Total BDT', 'Status', 'Payment Status', 'Date'];
    const rows = store.orders.map((o) => [o.id, o.customerName, o.phone, o.district, o.total, o.status, o.paymentStatus, o.createdAt]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type: 'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shikder-shop-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('success', 'CSV report downloaded');
  };

  const filteredOrders = store.orders.filter((o) => {
    const matchesStatus = orderFilter === 'all' || o.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQ = !q || o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.phone.includes(q);
    return matchesStatus && matchesQ;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <BrandLogo sizeClass="h-11 w-11" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Admin Console</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Signed in as {user.name} · Single-vendor management for SHIKDER SHOP
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <AnimatedButton variant="glass" size="sm" onClick={exportOrdersCsv}>
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </AnimatedButton>
          <AnimatedButton variant="outline" size="sm" onClick={() => navigate('home')}>
            View Storefront
          </AnimatedButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="lg:col-span-3 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto glass-panel p-2 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isAct = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(item.id)}
                className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isAct
                    ? 'bg-[var(--brand-accent)] text-white dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/6 dark:hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6 min-w-0">
          {/* 1. ANALYTICS OVERVIEW */}
          {active === 'overview' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <AnimatedCard index={0} className="p-4">
                  <p className="text-xs text-slate-500">Total Sales</p>
                  <p className="text-xl font-bold font-mono-tabular mt-1">
                    <AnimatedCounter value={totalSales} prefix="৳" />
                  </p>
                </AnimatedCard>
                <AnimatedCard index={1} className="p-4">
                  <p className="text-xs text-slate-500">Total Orders</p>
                  <p className="text-xl font-bold font-mono-tabular mt-1">
                    <AnimatedCounter value={store.orders.length} />
                  </p>
                </AnimatedCard>
                <AnimatedCard index={2} className="p-4">
                  <p className="text-xs text-slate-500">Customers</p>
                  <p className="text-xl font-bold font-mono-tabular mt-1">
                    <AnimatedCounter value={store.customers.length} />
                  </p>
                </AnimatedCard>
                <AnimatedCard index={3} className="p-4">
                  <p className="text-xs text-slate-500">Products</p>
                  <p className="text-xl font-bold font-mono-tabular mt-1">
                    <AnimatedCounter value={store.products.length} />
                  </p>
                </AnimatedCard>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-panel-subtle p-3.5 text-xs flex justify-between">
                  <span className="text-slate-500">Pending</span>
                  <span className="font-mono-tabular font-semibold">{pendingOrders}</span>
                </div>
                <div className="glass-panel-subtle p-3.5 text-xs flex justify-between">
                  <span className="text-slate-500">Delivered</span>
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">{deliveredOrders}</span>
                </div>
                <div className="glass-panel-subtle p-3.5 text-xs flex justify-between">
                  <span className="text-slate-500">Cancelled</span>
                  <span className="font-mono-tabular font-semibold text-rose-600 dark:text-rose-400">{cancelledOrders}</span>
                </div>
                <div className="glass-panel-subtle p-3.5 text-xs flex justify-between">
                  <span className="text-slate-500">Low Stock</span>
                  <span className="font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">{lowStockProducts.length}</span>
                </div>
              </div>

              <div className="glass-panel p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[var(--brand-accent)]" />
                    <span>Revenue Overview (BDT)</span>
                  </h2>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData}>
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284C7" stopOpacity={0.42} />
                          <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.18)" />
                      <XAxis dataKey="day" tick={{fontSize: 12}} stroke="#64748b" />
                      <YAxis tick={{fontSize: 12}} stroke="#64748b" />
                      <Tooltip formatter={(val) => formatBDT(Number(val))} />
                      <Area type="monotone" dataKey="revenue" stroke="#0284C7" strokeWidth={2.5} fillOpacity={1} fill="url(#revGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-panel p-5">
                  <h3 className="text-sm font-semibold mb-3">Recent Orders</h3>
                  <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-xs">
                    {store.orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono-tabular font-semibold">{o.id}</p>
                          <p className="text-slate-500 truncate">{o.customerName} · {o.status}</p>
                        </div>
                        <span className="font-mono-tabular font-semibold">{formatBDT(o.total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="glass-panel p-5">
                  <h3 className="text-sm font-semibold mb-3">Low Stock Alerts</h3>
                  {lowStockProducts.length === 0 ? (
                    <p className="text-xs text-slate-500">All products have healthy inventory.</p>
                  ) : (
                    <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-xs">
                      {lowStockProducts.map((p) => (
                        <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="font-mono-tabular text-amber-600 dark:text-amber-400 font-semibold">
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* 2. PRODUCTS */}
          {active === 'products' && (
            <div className="glass-panel p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Product Management</h2>
                <AnimatedButton
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setProductModal({
                      id: `prod-${Date.now()}`,
                      name: '',
                      nameBn: '',
                      sku: `SHK-${Math.floor(100 + Math.random() * 899)}`,
                      slug: '',
                      shortDescription: '',
                      description: '',
                      categoryId: store.categories[0]?.id || 'cat-audio',
                      brandId: store.brands[0]?.id || 'br-shikder',
                      regularPrice: 1500,
                      discountedPrice: null,
                      stock: 10,
                      images: [],
                      svgArt: 'fragrance',
                      variants: [],
                      specifications: [],
                      shippingInfo: 'Dispatched from Dhaka within 24 hours.',
                      featured: false,
                      trending: false,
                      bestSeller: false,
                      newArrival: true,
                      flashSale: false,
                      active: true,
                      seoTitle: '',
                      seoDescription: '',
                      rating: 5,
                      reviewCount: 0,
                      createdAt: new Date().toISOString(),
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Product</span>
                </AnimatedButton>
              </div>
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[600px] text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-slate-900/10 dark:border-white/10">
                    <tr>
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">SKU</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Stock</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                    {store.products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-900/3 dark:hover:bg-white/4 transition-colors">
                        <td className="py-3 pr-4 font-medium">{p.name}</td>
                        <td className="py-3 pr-4 font-mono-tabular text-xs">{p.sku}</td>
                        <td className="py-3 pr-4 font-mono-tabular">{formatBDT(p.discountedPrice ?? p.regularPrice)}</td>
                        <td className="py-3 pr-4 font-mono-tabular">{p.stock}</td>
                        <td className="py-3 pr-4 text-xs">{p.active ? 'Published' : 'Draft'}</td>
                        <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                          <AnimatedButton variant="glass" size="sm" onClick={() => setProductModal(p)}>
                            Edit
                          </AnimatedButton>
                          <AnimatedButton variant="danger" size="sm" onClick={() => adminDeleteProduct(p.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </AnimatedButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. CATEGORIES */}
          {active === 'categories' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Category Management</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCatName.trim()) return;
                  adminSaveCategory({
                    id: `cat-${Date.now()}`,
                    name: newCatName.trim(),
                    nameBn: newCatName.trim(),
                    slug: newCatName.trim().toLowerCase().replace(/\s+/g, '-'),
                    description: 'Curated department at SHIKDER SHOP.',
                    featured: false,
                    iconName: 'Package',
                  });
                  setNewCatName('');
                }}
                className="flex gap-2"
              >
                <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="glass-input flex-1 h-10 px-3.5 rounded-xl text-sm" />
                <AnimatedButton type="submit" variant="primary" size="sm">Add Category</AnimatedButton>
              </form>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.categories.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.slug}</p>
                    </div>
                    <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteCategory(c.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </AnimatedButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. BRANDS */}
          {active === 'brands' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Brand Management</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBrandName.trim()) return;
                  adminSaveBrand({
                    id: `br-${Date.now()}`,
                    name: newBrandName.trim(),
                    slug: newBrandName.trim().toLowerCase().replace(/\s+/g, '-'),
                    origin: 'Bangladesh',
                    featured: true,
                  });
                  setNewBrandName('');
                }}
                className="flex gap-2"
              >
                <input value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} placeholder="New brand name" className="glass-input flex-1 h-10 px-3.5 rounded-xl text-sm" />
                <AnimatedButton type="submit" variant="primary" size="sm">Add Brand</AnimatedButton>
              </form>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.brands.map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between">
                    <span>{b.name} · <span className="text-xs text-slate-500">{b.origin}</span></span>
                    <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteBrand(b.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </AnimatedButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. ORDERS */}
          {active === 'orders' && (
            <div className="glass-panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Order Management</h2>
                <div className="flex flex-wrap gap-2">
                  <input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search ID or phone" className="glass-input h-9 px-3 rounded-xl text-xs" />
                  <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)} className="glass-input h-9 px-3 rounded-xl text-xs">
                    <option value="all">All Statuses</option>
                    {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-3">
                {filteredOrders.map((o) => (
                  <div key={o.id} className="glass-panel-subtle p-4 space-y-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono-tabular font-semibold">{o.id}</p>
                        <p className="text-xs text-slate-500">
                          {o.customerName} · {o.phone} · {o.district}
                        </p>
                      </div>
                      <p className="font-mono-tabular font-bold">{formatBDT(o.total)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.status === 'Pending' && (
                        <AnimatedButton
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            adminUpdateOrderStatus(
                              o.id,
                              'Confirmed',
                              'Order confirmed & notification emails triggered.',
                            )
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>কনফার্ম অর্ডার</span>
                        </AnimatedButton>
                      )}
                      <select
                        value={o.status}
                        onChange={(e) => adminUpdateOrderStatus(o.id, e.target.value as OrderStatus, `Updated by owner to ${e.target.value}`)}
                        className="glass-input h-9 px-3 rounded-xl text-xs"
                      >
                        {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      {o.paymentStatus !== 'Paid' && (
                        <AnimatedButton variant="glass" size="sm" onClick={() => adminConfirmOrderPayment(o.id)}>
                          Confirm Payment
                        </AnimatedButton>
                      )}
                      <AnimatedButton
                        variant="glass"
                        size="sm"
                        loading={sendingEmailId === o.id}
                        onClick={async () => {
                          setSendingEmailId(o.id);
                          try {
                            await sendOrderConfirmEmail(o.id, 'order_confirmed');
                          } finally {
                            setSendingEmailId(null);
                          }
                        }}
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Email</span>
                      </AnimatedButton>
                      <AnimatedButton variant="outline" size="sm" onClick={() => setInvoiceOrder(o)}>
                        <Printer className="h-3.5 w-3.5" />
                        <span>Invoice</span>
                      </AnimatedButton>
                      <span className="text-xs text-slate-500 ml-auto">{o.paymentStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. CUSTOMERS */}
          {active === 'customers' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Customers</h2>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.customers.map((c) => (
                  <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email} · {c.phone}</p>
                    </div>
                    <span className="text-xs capitalize text-slate-500">{c.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. INVENTORY */}
          {active === 'inventory' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Inventory Management</h2>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.products.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.name}</p>
                      <p className="text-xs font-mono-tabular text-slate-500">{p.sku}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        value={p.stock}
                        onChange={(e) => adminAdjustStock(p.id, Number(e.target.value))}
                        className="glass-input w-20 h-9 px-2.5 rounded-xl text-xs font-mono-tabular text-center"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. COUPONS */}
          {active === 'coupons' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Coupon Management</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCouponCode.trim()) return;
                  const coupon: Coupon = {
                    id: `cpn-${Date.now()}`,
                    code: newCouponCode.trim().toUpperCase(),
                    type: 'percentage',
                    value: newCouponValue,
                    minPurchase: 1500,
                    maxDiscount: 1000,
                    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
                    usageLimit: 200,
                    usedCount: 0,
                    perCustomerLimit: 2,
                    active: true,
                  };
                  adminSaveCoupon(coupon);
                  setNewCouponCode('');
                }}
                className="flex flex-wrap gap-2"
              >
                <input value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} placeholder="Code (e.g. EID15)" className="glass-input flex-1 h-10 px-3 rounded-xl text-sm uppercase" />
                <input type="number" min={1} max={90} value={newCouponValue} onChange={(e) => setNewCouponValue(Number(e.target.value))} className="glass-input w-24 h-10 px-3 rounded-xl text-sm font-mono-tabular" />
                <AnimatedButton type="submit" variant="primary" size="sm">Create % Coupon</AnimatedButton>
              </form>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.coupons.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-tabular font-semibold">{c.code}</p>
                      <p className="text-xs text-slate-500">
                        {c.type === 'percentage' ? `${c.value}% off` : formatBDT(c.value)} · Min {formatBDT(c.minPurchase)} · Used {c.usedCount}/{c.usageLimit}
                      </p>
                    </div>
                    <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteCoupon(c.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </AnimatedButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. BANNERS */}
          {active === 'banners' && (
            <div className="glass-panel p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Banner Management</h2>
                <AnimatedButton
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setBannerModal({
                      id: `ban-${Date.now()}`,
                      title: 'Seasonal curated release.',
                      titleBn: 'নতুন মৌসুমী সংগ্রহ।',
                      subtitle: 'Explore handcrafted essentials shipped from Dhaka.',
                      subtitleBn: 'ঢাকা থেকে সরাসরি সারাদেশে ডেলিভারি।',
                      ctaLabel: 'Shop Now',
                      ctaLabelBn: 'কিনুন',
                      targetRoute: 'products',
                      image: store.banners[0]?.image || '',
                      placement: 'hero',
                      active: true,
                    })
                  }
                >
                  Add Banner
                </AnimatedButton>
              </div>
              <div className="space-y-3">
                {store.banners.map((b) => (
                  <div key={b.id} className="glass-panel-subtle p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{b.title}</p>
                      <p className="text-xs text-slate-500">{b.placement} · {b.active ? 'Active' : 'Hidden'}</p>
                    </div>
                    <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteBanner(b.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </AnimatedButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. FLASH SALES */}
          {active === 'flash-sales' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Flash Sale Selection</h2>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-sm">
                {store.products.map((p) => (
                  <label key={p.id} className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                    <span>{p.name}</span>
                    <input
                      type="checkbox"
                      checked={p.flashSale}
                      onChange={(e) => adminSaveProduct({...p, flashSale: e.target.checked})}
                      className="h-4 w-4 accent-[var(--brand-accent)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 11. REVIEWS */}
          {active === 'reviews' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Reviews Management</h2>
              <div className="space-y-3">
                {store.reviews.map((r) => (
                  <div key={r.id} className="glass-panel-subtle p-4 flex flex-wrap items-start justify-between gap-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{r.title} ({r.rating}★)</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{r.comment}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{r.userName} · {r.status}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <AnimatedButton variant="glass" size="sm" onClick={() => adminUpdateReviewStatus(r.id, r.status === 'approved' ? 'hidden' : 'approved')}>
                        {r.status === 'approved' ? 'Hide' : 'Approve'}
                      </AnimatedButton>
                      <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteReview(r.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </AnimatedButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11b. PRODUCT Q&A */}
          {active === 'qa' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Product Questions &amp; Answers</h2>
              {(store.questions || []).length === 0 ? (
                <p className="text-sm text-slate-500">No customer questions yet.</p>
              ) : (
                <div className="space-y-3">
                  {(store.questions || []).map((q) => {
                    const product = store.products.find((p) => p.id === q.productId);
                    return (
                      <div key={q.id} className="glass-panel-subtle p-4 space-y-2.5 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--brand-accent)]">
                              {product?.name || q.productId}
                            </p>
                            <p className="font-semibold mt-0.5">Q: {q.question}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {q.userName} · {new Date(q.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <AnimatedButton variant="ghost" size="sm" onClick={() => adminDeleteQuestion(q.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                          </AnimatedButton>
                        </div>
                        {q.answer ? (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400">
                            Answered: {q.answer}
                          </p>
                        ) : null}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const text = (qaDrafts[q.id] ?? q.answer ?? '').trim();
                            if (!text) return;
                            adminAnswerQuestion(q.id, text);
                            setQaDrafts((prev) => ({...prev, [q.id]: ''}));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            value={qaDrafts[q.id] ?? ''}
                            onChange={(e) => setQaDrafts((prev) => ({...prev, [q.id]: e.target.value}))}
                            placeholder={q.answer ? 'Update seller answer...' : 'Write seller answer...'}
                            className="glass-input flex-1 h-9 px-3 rounded-xl text-xs"
                          />
                          <AnimatedButton type="submit" variant="primary" size="sm">
                            {q.answer ? 'Update' : 'Reply'}
                          </AnimatedButton>
                        </form>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 12. RETURNS */}
          {active === 'returns' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Returns & Refunds</h2>
              {store.returns.length === 0 ? (
                <p className="text-sm text-slate-500">No pending return or refund requests.</p>
              ) : (
                store.returns.map((r) => (
                  <div key={r.id} className="glass-panel-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold">{r.orderId} · {r.type.toUpperCase()}</p>
                      <p className="text-xs text-slate-500">{r.customerName} — {r.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      <AnimatedButton variant="primary" size="sm" onClick={() => adminHandleReturn(r.id, 'Approved')}>Approve</AnimatedButton>
                      <AnimatedButton variant="outline" size="sm" onClick={() => adminHandleReturn(r.id, 'Refunded')}>Refund</AnimatedButton>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 13. NOTIFICATIONS */}
          {active === 'notifications' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Broadcast Notification</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!notifTitle.trim() || !notifMessage.trim()) return;
                  pushNotification({
                    audience: 'all',
                    title: notifTitle.trim(),
                    message: notifMessage.trim(),
                    category: 'promo',
                  });
                  setNotifTitle('');
                  setNotifMessage('');
                  toast('success', 'Notification sent to customers');
                }}
                className="space-y-3"
              >
                <input value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder="Notification headline" className="glass-input w-full h-10 px-3.5 rounded-xl text-sm" />
                <textarea rows={3} value={notifMessage} onChange={(e) => setNotifMessage(e.target.value)} placeholder="Announcement message..." className="glass-input w-full p-3.5 rounded-xl text-sm resize-none" />
                <AnimatedButton type="submit" variant="primary" size="sm">Send Notification</AnimatedButton>
              </form>
            </div>
          )}

          {/* 13b. ORDER EMAIL LOGS */}
          {active === 'email-logs' && (() => {
            const logs = [...(store.emailLogs || [])].sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            );
            return (
              <div className="glass-panel p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--brand-accent)]" />
                    <span>Auto Order Email Logs</span>
                  </h2>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Admin: {serverEmailMeta?.adminEmail || 'jobayedshikder2@gmail.com'}
                  </span>
                </div>

                <div className="glass-panel-subtle p-4 text-xs space-y-1">
                  <p className="font-semibold">
                    {serverEmailMeta?.configured
                      ? `Live delivery active via ${serverEmailMeta.provider.toUpperCase()}`
                      : 'Email provider not configured yet (set RESEND_API_KEY or SMTP secrets)'}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    When an order is placed or confirmed via “কনফার্ম অর্ডার”, the server prepares and dispatches bilingual EN/বাংলা confirmation emails to both the customer and admin.
                  </p>
                </div>

                {logs.length === 0 ? (
                  <p className="text-sm text-slate-500">No email notifications recorded yet.</p>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {logs.map((log) => (
                      <div key={log.id} className="glass-panel-subtle p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5 flex-1">
                          <p className="font-mono-tabular font-semibold">
                            {log.orderId} · {log.trigger === 'order_confirmed' ? 'Confirmed' : 'Placed'} · {log.status}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 truncate">
                            To: {log.customerEmail} &amp; {log.adminEmail}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {log.detail} · {new Date(log.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <AnimatedButton
                          variant="glass"
                          size="sm"
                          loading={sendingEmailId === log.orderId}
                          onClick={async () => {
                            setSendingEmailId(log.orderId);
                            try {
                              await sendOrderConfirmEmail(log.orderId, log.trigger);
                            } finally {
                              setSendingEmailId(null);
                            }
                          }}
                        >
                          Retry
                        </AnimatedButton>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 14. SHIPPING */}
          {active === 'shipping' && (
            <div className="glass-panel p-5 space-y-4">
              <h2 className="text-lg font-semibold">Bangladesh Shipping Settings (BDT)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Inside Dhaka (৳)</span>
                  <input type="number" value={store.shipping.insideDhaka} onChange={(e) => adminUpdateShipping({...store.shipping, insideDhaka: Number(e.target.value)})} className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Outside Dhaka (৳)</span>
                  <input type="number" value={store.shipping.outsideDhaka} onChange={(e) => adminUpdateShipping({...store.shipping, outsideDhaka: Number(e.target.value)})} className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Express Dhaka (৳)</span>
                  <input type="number" value={store.shipping.expressDhaka} onChange={(e) => adminUpdateShipping({...store.shipping, expressDhaka: Number(e.target.value)})} className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Free Delivery Threshold (৳)</span>
                  <input type="number" value={store.shipping.freeDeliveryThreshold} onChange={(e) => adminUpdateShipping({...store.shipping, freeDeliveryThreshold: Number(e.target.value)})} className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular" />
                </label>
              </div>
            </div>
          )}

          {/* 15. PAYMENTS */}
          {active === 'payments' && (
            <div className="glass-panel p-5 space-y-3">
              <h2 className="text-lg font-semibold">Payment Gateways</h2>
              {(Object.entries(store.payments) as [keyof typeof store.payments, typeof store.payments.cod][]).map(([key, cfg]) => (
                <div key={key} className="glass-panel-subtle p-4 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold">{cfg.label}</p>
                    <p className="text-xs text-slate-500">{cfg.note}</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs shrink-0">
                    <input
                      type="checkbox"
                      disabled={key !== 'cod' && !cfg.configured}
                      checked={cfg.enabled}
                      onChange={(e) => adminUpdatePayments({...store.payments, [key]: {...cfg, enabled: e.target.checked}})}
                      className="h-4 w-4 accent-[var(--brand-accent)]"
                    />
                    <span>{cfg.configured ? 'Enabled' : 'Needs API Keys'}</span>
                  </label>
                </div>
              ))}
            </div>
          )}

          {/* 16A. ABOUT, CONTACT & WHATSAPP SUPPORT */}
          {active === 'about-contact' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                await adminUpdateSettings(settingsDraft);
                setSavingSettings(false);
              }}
              className="glass-panel p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">About, Contact &amp; WhatsApp Support</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Changes update the About page, Contact page, footer, and floating WhatsApp support button immediately.
                  </p>
                </div>
                <AnimatedButton type="submit" variant="primary" size="sm" loading={savingSettings}>
                  Save Changes
                </AnimatedButton>
              </div>

              <div className="space-y-4 text-sm pt-2 border-t border-slate-900/8 dark:border-white/8">
                <h3 className="text-sm font-semibold">About Page Content</h3>
                <label className="space-y-1 block">
                  <span className="text-xs text-slate-500">About Title</span>
                  <input
                    value={settingsDraft.aboutTitle || ''}
                    onChange={(e) => setSettingsDraft((d) => ({...d, aboutTitle: e.target.value}))}
                    placeholder="About SHIKDER SHOP"
                    className="glass-input w-full h-10 px-3 rounded-xl"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs text-slate-500">About Description (leave a blank line between paragraphs)</span>
                  <textarea
                    rows={5}
                    value={settingsDraft.aboutBody || ''}
                    onChange={(e) => setSettingsDraft((d) => ({...d, aboutBody: e.target.value}))}
                    placeholder="Tell customers about your store..."
                    className="glass-input w-full p-3 rounded-xl resize-y"
                  />
                </label>
              </div>

              <div className="space-y-4 text-sm pt-4 border-t border-slate-900/8 dark:border-white/8">
                <h3 className="text-sm font-semibold">Contact &amp; Support Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1 block">
                    <span className="text-xs text-slate-500">WhatsApp Support Number</span>
                    <input
                      value={settingsDraft.whatsappNumber || ''}
                      onChange={(e) => setSettingsDraft((d) => ({...d, whatsappNumber: e.target.value}))}
                      placeholder="01931806697"
                      className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs text-slate-500">Support Phone Number</span>
                    <input
                      value={settingsDraft.contactPhone}
                      onChange={(e) => setSettingsDraft((d) => ({...d, contactPhone: e.target.value}))}
                      placeholder="01931806697"
                      className="glass-input w-full h-10 px-3 rounded-xl font-mono-tabular"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs text-slate-500">Support Email</span>
                    <input
                      type="email"
                      required
                      value={settingsDraft.contactEmail}
                      onChange={(e) => setSettingsDraft((d) => ({...d, contactEmail: e.target.value}))}
                      className="glass-input w-full h-10 px-3 rounded-xl"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs text-slate-500">Support Hours</span>
                    <input
                      value={settingsDraft.supportHours || ''}
                      onChange={(e) => setSettingsDraft((d) => ({...d, supportHours: e.target.value}))}
                      placeholder="Sat–Thu · 9:00 AM – 9:00 PM (BST)"
                      className="glass-input w-full h-10 px-3 rounded-xl"
                    />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="text-xs text-slate-500">Business Address</span>
                  <input
                    value={settingsDraft.address}
                    onChange={(e) => setSettingsDraft((d) => ({...d, address: e.target.value}))}
                    className="glass-input w-full h-10 px-3 rounded-xl"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs text-slate-500">Contact Page Intro Message</span>
                  <textarea
                    rows={3}
                    value={settingsDraft.contactIntro || ''}
                    onChange={(e) => setSettingsDraft((d) => ({...d, contactIntro: e.target.value}))}
                    className="glass-input w-full p-3 rounded-xl resize-y"
                  />
                </label>
              </div>
            </form>
          )}

          {/* 16B. WEBSITE SETTINGS (Centralized Design System) */}
          {active === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                await adminUpdateSettings(settingsDraft);
                setSavingSettings(false);
              }}
              className="glass-panel p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Website Branding &amp; Glass Design Tokens</h2>
                <AnimatedButton type="submit" variant="primary" size="sm" loading={savingSettings}>
                  Save Settings
                </AnimatedButton>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Brand Name</span>
                  <input value={settingsDraft.brandName} onChange={(e) => setSettingsDraft((d) => ({...d, brandName: e.target.value}))} className="glass-input w-full h-10 px-3 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Primary Accent Color</span>
                  <input type="color" value={settingsDraft.accentColor} onChange={(e) => setSettingsDraft((d) => ({...d, accentColor: e.target.value}))} className="glass-input w-full h-10 p-1 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Glass Corner Radius ({settingsDraft.borderRadius}px)</span>
                  <input type="range" min={8} max={28} value={settingsDraft.borderRadius} onChange={(e) => setSettingsDraft((d) => ({...d, borderRadius: Number(e.target.value)}))} className="w-full accent-[var(--brand-accent)]" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-500">Frosted Glass Blur ({settingsDraft.glassBlur}px)</span>
                  <input type="range" min={8} max={32} value={settingsDraft.glassBlur} onChange={(e) => setSettingsDraft((d) => ({...d, glassBlur: Number(e.target.value)}))} className="w-full accent-[var(--brand-accent)]" />
                </label>
              </div>
              <label className="space-y-1 block text-sm">
                <span className="text-xs text-slate-500">Announcement Bar (EN)</span>
                <input value={settingsDraft.announcement} onChange={(e) => setSettingsDraft((d) => ({...d, announcement: e.target.value}))} className="glass-input w-full h-10 px-3 rounded-xl" />
              </label>
              <label className="space-y-1 block text-sm">
                <span className="text-xs text-slate-500">Announcement Bar (বাংলা)</span>
                <input value={settingsDraft.announcementBn} onChange={(e) => setSettingsDraft((d) => ({...d, announcementBn: e.target.value}))} className="glass-input w-full h-10 px-3 rounded-xl" />
              </label>
            </form>
          )}

          {/* 17. LOGS & REPORTS */}
          {active === 'logs' && (
            <div className="glass-panel p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--brand-accent)]" />
                  <span>Admin Activity Logs</span>
                </h2>
                <AnimatedButton variant="glass" size="sm" onClick={exportOrdersCsv}>
                  Export Orders CSV
                </AnimatedButton>
              </div>
              <div className="divide-y divide-slate-900/8 dark:divide-white/8 text-xs">
                {store.adminLogs.map((l) => (
                  <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{l.action} · {l.entity}</p>
                      <p className="text-slate-500">{l.detail} — by {l.actor}</p>
                    </div>
                    <span className="font-mono-tabular text-slate-500">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Edit Modal */}
      <AnimatedModal open={Boolean(productModal)} onClose={() => setProductModal(null)} title="Save Product">
        {productModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cleanName = (productModal.name || '').trim();
              if (!cleanName) return;
              adminSaveProduct({
                ...(productModal as Product),
                name: cleanName,
                nameBn: productModal.nameBn || cleanName,
                slug: productModal.slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              });
              setProductModal(null);
            }}
            className="space-y-3 text-sm"
          >
            <input required value={productModal.name || ''} onChange={(e) => setProductModal({...productModal, name: e.target.value})} placeholder="Product Name" className="glass-input w-full h-10 px-3 rounded-xl" />
            <input value={productModal.nameBn || ''} onChange={(e) => setProductModal({...productModal, nameBn: e.target.value})} placeholder="Bengali Name (optional)" className="glass-input w-full h-10 px-3 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <input required type="number" min={0} value={productModal.regularPrice ?? 0} onChange={(e) => setProductModal({...productModal, regularPrice: Number(e.target.value)})} placeholder="Regular Price" className="glass-input h-10 px-3 rounded-xl font-mono-tabular" />
              <input type="number" min={0} value={productModal.discountedPrice ?? ''} onChange={(e) => setProductModal({...productModal, discountedPrice: e.target.value ? Number(e.target.value) : null})} placeholder="Sale Price (optional)" className="glass-input h-10 px-3 rounded-xl font-mono-tabular" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required value={productModal.sku || ''} onChange={(e) => setProductModal({...productModal, sku: e.target.value})} placeholder="SKU" className="glass-input h-10 px-3 rounded-xl font-mono-tabular" />
              <input required type="number" min={0} value={productModal.stock ?? 0} onChange={(e) => setProductModal({...productModal, stock: Number(e.target.value)})} placeholder="Stock" className="glass-input h-10 px-3 rounded-xl font-mono-tabular" />
            </div>
            <textarea rows={3} value={productModal.description || ''} onChange={(e) => setProductModal({...productModal, description: e.target.value, shortDescription: e.target.value.slice(0, 80)})} placeholder="Product description..." className="glass-input w-full p-3 rounded-xl resize-none" />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={productModal.active ?? true} onChange={(e) => setProductModal({...productModal, active: e.target.checked})} className="accent-[var(--brand-accent)]" />
              <span>Published on storefront</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <AnimatedButton variant="glass" size="sm" onClick={() => setProductModal(null)}>Cancel</AnimatedButton>
              <AnimatedButton type="submit" variant="primary" size="sm">Save Product</AnimatedButton>
            </div>
          </form>
        )}
      </AnimatedModal>

      {/* Banner Modal */}
      <AnimatedModal open={Boolean(bannerModal)} onClose={() => setBannerModal(null)} title="Add Hero Banner">
        {bannerModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              adminSaveBanner(bannerModal as Banner);
              setBannerModal(null);
            }}
            className="space-y-3 text-sm"
          >
            <input required value={bannerModal.title || ''} onChange={(e) => setBannerModal({...bannerModal, title: e.target.value})} placeholder="Headline (EN)" className="glass-input w-full h-10 px-3 rounded-xl" />
            <input value={bannerModal.subtitle || ''} onChange={(e) => setBannerModal({...bannerModal, subtitle: e.target.value})} placeholder="Subtitle (EN)" className="glass-input w-full h-10 px-3 rounded-xl" />
            <div className="flex justify-end gap-2 pt-2">
              <AnimatedButton variant="glass" size="sm" onClick={() => setBannerModal(null)}>Cancel</AnimatedButton>
              <AnimatedButton type="submit" variant="primary" size="sm">Save Banner</AnimatedButton>
            </div>
          </form>
        )}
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
