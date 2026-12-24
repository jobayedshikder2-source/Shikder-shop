import React, {useMemo, useState} from 'react';
import {
  Bell,
  Grid2x2,
  Heart,
  Home,
  Menu,
  MessageCircle,
  Moon,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {buildWhatsAppUrl, formatBDT} from '../data/bangladesh';
import {
  AnimatedButton,
  AnimatedDropdown,
  AnimatedIcon,
  AnimatedSidebar,
} from './motion';
import {ProductVisual} from './ProductVisual';
import {PWAInstallButton} from './PWAControls';
import {GoogleLogo} from './GoogleLogo';
import {BrandLogo} from './BrandLogo';
import type {RouteId} from '../types/shop';

export const ShopHeader: React.FC = () => {
  const {
    store,
    language,
    setLanguage,
    theme,
    toggleTheme,
    route,
    navigate,
    cartCount,
    cartBump,
    setCartDrawerOpen,
    wishlist,
    wishlistBump,
    unreadNotifications,
    notificationBump,
    user,
    authLoading,
    loginWithGoogle,
    logout,
    searchQuery,
    setSearchQuery,
    t,
  } = useShop();

  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return store.products
      .filter(
        (p) =>
          p.active &&
          (p.name.toLowerCase().includes(q) ||
            p.nameBn.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q)),
      )
      .slice(0, 5);
  }, [searchQuery, store.products]);

  const navLinks: {id: RouteId; label: string}[] = [
    {id: 'home', label: t('navHome')},
    {id: 'products', label: t('navShop')},
    {id: 'categories', label: t('navCategories')},
    {id: 'tracking', label: t('navTrack')},
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate('search', searchQuery.trim());
  };

  return (
    <>
      {store.settings.showAnnouncement && !announcementHidden && (
        <div className="bg-[var(--brand-accent)] text-white dark:text-slate-950 text-xs font-medium h-9 px-4 flex items-center justify-center relative">
          <p className="truncate pr-7">
            {language === 'bn' ? store.settings.announcementBn : store.settings.announcement}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementHidden(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Strict 3-zone single-line sticky glass header */}
      <header className="sticky top-0 z-40 glass-nav print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
          {/* Zone 1: Brand wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-xl hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 sm:gap-2.5 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandLogo sizeClass="h-8 w-8 sm:h-9 sm:w-9" alt={`${store.settings.brandName} logo`} />
              <span className="truncate">{store.settings.brandName}</span>
            </button>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navLinks.map((link) => {
              const active = route === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[var(--brand-accent)] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Concise interactive actions + primary Bag trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setAccountOpen(false);
              }}
              aria-label="Search products"
              className="h-10 w-10 md:h-9 md:w-9 rounded-xl inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <AnimatedIcon type="glide">
                <Search className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" />
              </AnimatedIcon>
            </button>

            <button
              type="button"
              onClick={() => navigate('wishlist')}
              aria-label="Wishlist"
              className="hidden sm:inline-flex relative h-9 w-9 rounded-xl items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <AnimatedIcon triggerKey={wishlistBump} type="pulse">
                <Heart className="h-[18px] w-[18px]" />
              </AnimatedIcon>
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[10px] font-mono-tabular font-semibold leading-none text-[var(--brand-accent)]">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-label="Account menu"
              className="hidden sm:inline-flex relative h-9 w-9 rounded-xl items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <AnimatedIcon triggerKey={notificationBump} type={unreadNotifications > 0 ? 'shake' : 'none'}>
                {user?.photoUrl ? (
                  <img
                    src={user.photoUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-white/80"
                  />
                ) : (
                  <User className="h-[18px] w-[18px]" />
                )}
              </AnimatedIcon>
            </button>

            <AnimatedButton
              variant="primary"
              size="sm"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="ml-1"
            >
              <AnimatedIcon triggerKey={cartBump} type="bounce">
                <ShoppingBag className="h-4 w-4" />
              </AnimatedIcon>
              <span className="tabular-nums">{cartCount}</span>
            </AnimatedButton>

            {/* Search Dropdown */}
            <AnimatedDropdown
              open={searchOpen}
              className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-12 sm:w-96 p-3.5"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="glass-input flex-1 h-10 px-3.5 rounded-xl text-sm"
                />
                <AnimatedButton type="submit" variant="primary" size="sm">
                  Go
                </AnimatedButton>
              </form>
              {suggestions.length > 0 && (
                <div className="mt-3 divide-y divide-slate-900/8 dark:divide-white/8">
                  {suggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('product', p.slug);
                      }}
                      className="w-full py-2 flex items-center gap-3 text-left hover:bg-slate-900/5 dark:hover:bg-white/5 rounded-lg px-2 transition-colors cursor-pointer"
                    >
                      <ProductVisual product={p} className="h-10 w-10 rounded-lg shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {language === 'bn' ? p.nameBn : p.name}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {formatBDT(p.discountedPrice ?? p.regularPrice)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </AnimatedDropdown>

            {/* Account & Preferences Dropdown */}
            <AnimatedDropdown
              open={accountOpen}
              className="absolute right-0 top-12 w-64 p-2.5 text-sm"
            >
              <div className="px-2.5 py-2 border-b border-slate-900/8 dark:border-white/8 mb-1.5">
                {user ? (
                  <>
                    <p className="font-semibold truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">SHIKDER SHOP Account</p>
                )}
              </div>

              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('profile');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-900/6 dark:hover:bg-white/8 cursor-pointer"
                  >
                    {t('profile')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('orders');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-900/6 dark:hover:bg-white/8 cursor-pointer"
                  >
                    {t('myOrders')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('notifications');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-900/6 dark:hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span>{t('notifications')}</span>
                    {unreadNotifications > 0 && (
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--brand-accent)]">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                </>
              ) : (
                <div className="space-y-1.5 px-1 pb-2">
                  <AnimatedButton
                    variant="glass"
                    size="sm"
                    fullWidth
                    loading={authLoading}
                    onClick={async () => {
                      const res = await loginWithGoogle();
                      if (res.ok) setAccountOpen(false);
                    }}
                  >
                    <GoogleLogo className="h-3.5 w-3.5" />
                    <span>Continue with Google</span>
                  </AnimatedButton>
                  <div className="grid grid-cols-2 gap-1.5">
                    <AnimatedButton
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('login');
                      }}
                    >
                      {t('login')}
                    </AnimatedButton>
                    <AnimatedButton
                      variant="glass"
                      size="sm"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('register');
                      }}
                    >
                      {t('register')}
                    </AnimatedButton>
                  </div>
                </div>
              )}

              <div className="my-1.5 border-t border-slate-900/8 dark:border-white/8 pt-1.5 flex items-center justify-between gap-2 px-2">
                <button
                  type="button"
                  onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                >
                  {language === 'en' ? 'বাংলা' : 'English'}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg glass-panel-subtle inline-flex items-center gap-1.5 hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                >
                  {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                  <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  navigate('admin');
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-900/6 dark:hover:bg-white/8 flex items-center gap-2 text-xs font-medium text-[var(--brand-accent)] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{t('navAdmin')} Dashboard</span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-medium mt-1 cursor-pointer"
                >
                  {t('logout')}
                </button>
              )}
            </AnimatedDropdown>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatedSidebar open={menuOpen} onClose={() => setMenuOpen(false)} side="left" title={store.settings.brandName} widthClass="w-72">
        <div className="p-4 flex flex-col gap-1.5">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate(link.id);
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                route === link.id
                  ? 'bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                  : 'hover:bg-slate-900/6 dark:hover:bg-white/8'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              navigate('wishlist');
            }}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-900/6 dark:hover:bg-white/8 flex items-center justify-between cursor-pointer"
          >
            <span>{t('wishlistTitle')}</span>
            <span className="font-mono-tabular text-xs">{wishlist.length}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              navigate('notifications');
            }}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-900/6 dark:hover:bg-white/8 flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Bell className="h-4 w-4" />
              {t('notifications')}
            </span>
            {unreadNotifications > 0 && (
              <span className="font-mono-tabular text-xs text-[var(--brand-accent)]">{unreadNotifications}</span>
            )}
          </button>
          <div className="my-2 border-t border-slate-900/8 dark:border-white/8 pt-3 flex items-center gap-2">
            <AnimatedButton
              variant="glass"
              size="sm"
              fullWidth
              onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            >
              {language === 'en' ? 'বাংলা' : 'English'}
            </AnimatedButton>
            <AnimatedButton variant="glass" size="sm" fullWidth onClick={toggleTheme}>
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </AnimatedButton>
          </div>
          <AnimatedButton
            variant="outline"
            size="sm"
            fullWidth
            onClick={() => {
              setMenuOpen(false);
              navigate(user ? 'profile' : 'login');
            }}
          >
            <User className="h-3.5 w-3.5" />
            <span>{user ? t('profile') : t('login')}</span>
          </AnimatedButton>
          <AnimatedButton
            variant="ghost"
            size="sm"
            fullWidth
            onClick={() => {
              setMenuOpen(false);
              navigate('admin');
            }}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t('navAdmin')} Dashboard</span>
          </AnimatedButton>
          <div className="pt-2 flex justify-center">
            <PWAInstallButton label={t('installApp')} />
          </div>
        </div>
      </AnimatedSidebar>
    </>
  );
};

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    getCartPricing,
    updateCartQty,
    removeFromCart,
    navigate,
    language,
    t,
  } = useShop();

  const {items, subtotal} = getCartPricing();

  return (
    <AnimatedSidebar
      open={cartDrawerOpen}
      onClose={() => setCartDrawerOpen(false)}
      side="right"
      title={t('cartTitle')}
    >
      <div className="flex flex-col h-full">
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <ShoppingBag className="h-10 w-10 text-slate-400 mb-3" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{t('emptyCart')}</p>
            <AnimatedButton
              variant="primary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('products');
              }}
            >
              {t('shopAll')}
            </AnimatedButton>
          </div>
        ) : (
          <>
            <div className="flex-1 p-5 space-y-4 overflow-y-auto">
              {items.map(({item, product, unitPrice, lineTotal}) => (
                <div
                  key={item.key}
                  className="flex gap-3.5 pb-4 border-b border-slate-900/8 dark:border-white/8"
                >
                  <ProductVisual product={product} className="h-20 w-20 rounded-xl shrink-0" />
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate('product', product.slug);
                      }}
                      className="text-sm font-semibold text-left truncate block w-full hover:underline cursor-pointer"
                    >
                      {language === 'bn' ? product.nameBn : product.name}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {[item.color, item.size].filter(Boolean).join(' · ')}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 glass-panel-subtle p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="h-7 w-7 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono-tabular font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="h-7 w-7 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono-tabular font-semibold">
                          {formatBDT(lineTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label="Remove item"
                          className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono-tabular mt-1">
                      {formatBDT(unitPrice)} each
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 sm:p-5 pb-safe border-t border-slate-900/10 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">{t('subtotal')}</span>
                <span className="font-mono-tabular font-semibold text-base">{formatBDT(subtotal)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <AnimatedButton
                  variant="glass"
                  size="md"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('cart');
                  }}
                >
                  View Bag
                </AnimatedButton>
                <AnimatedButton
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('checkout');
                  }}
                >
                  {t('checkout')}
                </AnimatedButton>
              </div>
            </div>
          </>
        )}
      </div>
    </AnimatedSidebar>
  );
};

export const ShopFooter: React.FC = () => {
  const {store, language, navigate, t} = useShop();

  return (
    <footer className="mt-20 border-t border-slate-900/8 dark:border-white/8 glass-panel-subtle rounded-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo sizeClass="h-12 w-12" alt={`${store.settings.brandName} logo`} />
            <p className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {store.settings.brandName}
            </p>
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs">
            {language === 'bn' ? store.settings.taglineBn : store.settings.tagline}
          </p>
          <div className="mt-4">
            <PWAInstallButton label={t('installApp')} />
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Shop</p>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li><button type="button" onClick={() => navigate('products')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('allProducts')}</button></li>
            <li><button type="button" onClick={() => navigate('categories')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('navCategories')}</button></li>
            <li><button type="button" onClick={() => navigate('tracking')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('navTrack')}</button></li>
            <li><button type="button" onClick={() => navigate('wishlist')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('wishlistTitle')}</button></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Support & Policies</p>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li><button type="button" onClick={() => navigate('about')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerAbout')}</button></li>
            <li><button type="button" onClick={() => navigate('contact')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerContact')}</button></li>
            <li><button type="button" onClick={() => navigate('faq')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerFaq')}</button></li>
            <li><button type="button" onClick={() => navigate('returns')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerReturns')}</button></li>
            <li><button type="button" onClick={() => navigate('privacy')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerPrivacy')}</button></li>
            <li><button type="button" onClick={() => navigate('terms')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">{t('footerTerms')}</button></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Contact</p>
          <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <p>{store.settings.address}</p>
            <p className="font-mono-tabular">{store.settings.contactPhone}</p>
            <p>{store.settings.contactEmail}</p>
            {store.settings.supportHours && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{store.settings.supportHours}</p>
            )}
            {(store.settings.whatsappNumber || '01931806697') && (
              <a
                href={buildWhatsAppUrl(
                  store.settings.whatsappNumber || '01931806697',
                  `Hello ${store.settings.brandName}, I need support.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium hover:underline pt-1"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>WhatsApp: {store.settings.whatsappNumber || '01931806697'}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-900/8 dark:border-white/8 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} {store.settings.brandName}. Bangladesh · BDT (৳) · Asia/Dhaka
      </div>
    </footer>
  );
};

export const MobileBottomNav: React.FC = () => {
  const {route, navigate, user, language, t} = useShop();

  // Hide global tab bar on product detail pages where the sticky mobile Buy Bar takes the bottom edge
  if (route === 'product') return null;

  const items: {id: RouteId; label: string; icon: React.ReactNode; match: RouteId[]}[] = [
    {
      id: 'home',
      label: t('navHome'),
      icon: <Home className="h-[19px] w-[19px]" />,
      match: ['home'],
    },
    {
      id: 'products',
      label: t('navShop'),
      icon: <Store className="h-[19px] w-[19px]" />,
      match: ['products', 'search'],
    },
    {
      id: 'categories',
      label: language === 'bn' ? 'ক্যাটাগরি' : 'Browse',
      icon: <Grid2x2 className="h-[19px] w-[19px]" />,
      match: ['categories'],
    },
    {
      id: 'orders',
      label: language === 'bn' ? 'অর্ডার' : 'Orders',
      icon: <PackageCheck className="h-[19px] w-[19px]" />,
      match: ['orders', 'tracking'],
    },
    {
      id: user ? 'profile' : 'login',
      label: user ? (language === 'bn' ? 'প্রোফাইল' : 'Account') : t('login'),
      icon: <User className="h-[19px] w-[19px]" />,
      match: ['profile', 'login', 'register', 'forgot-password', 'wishlist', 'notifications', 'admin'],
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-nav border-t border-white/75 dark:border-sky-200/20 border-b-0 pb-safe print:hidden"
    >
      <div className="grid grid-cols-5 h-[56px] max-w-lg mx-auto">
        {items.map((item) => {
          const active = item.match.includes(route);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--brand-accent)] font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.icon}
              <span className="text-[10px] leading-none truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export const WhatsAppSupportButton: React.FC = () => {
  const {store, route, compareIds} = useShop();
  const num = store.settings.whatsappNumber || '01931806697';
  const href = buildWhatsAppUrl(num, `Hello ${store.settings.brandName}, I need help.`);
  if (!href || route === 'admin' || compareIds.length > 0) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp support ${num}`}
      title={`WhatsApp Support · ${num}`}
      className={`${
        route === 'product' ? 'hidden md:inline-flex' : 'inline-flex'
      } fixed bottom-[72px] md:bottom-5 right-3 sm:right-5 z-30 h-11 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg items-center gap-2 text-xs font-semibold transition-transform hover:scale-105 active:scale-95 print:hidden`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span className="hidden sm:inline font-mono-tabular">{num}</span>
      <span className="sm:hidden">WhatsApp</span>
    </a>
  );
};
