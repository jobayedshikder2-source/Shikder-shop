import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ArrowRight, Check, ChevronLeft, ChevronRight, Flame, Star, Tag} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {ProductCard} from '../components/ProductCard';
import {ProductVisual} from '../components/ProductVisual';
import {AnimatedButton, AnimatedCard, ErrorAnimation, SuccessAnimation} from '../components/motion';
import {formatBDT} from '../data/bangladesh';

type CollectionTab = 'featured' | 'trending' | 'bestSeller' | 'newArrival' | 'flashSale';

function formatCountdown(endsAtIso: string, nowMs: number) {
  const diff = Math.max(0, new Date(endsAtIso).getTime() - nowMs);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return {
    ended: diff <= 0,
    hh: String(hours).padStart(2, '0'),
    mm: String(minutes).padStart(2, '0'),
    ss: String(seconds).padStart(2, '0'),
  };
}

export const HomePage: React.FC = () => {
  const {
    store,
    language,
    navigate,
    addToCart,
    collectedVouchers,
    collectVoucher,
    recentlyViewed,
    subscribeNewsletter,
    t,
  } = useShop();
  const heroBanners = useMemo(
    () => store.banners.filter((b) => b.placement === 'hero' && b.active),
    [store.banners],
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<CollectionTab>('featured');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [email, setEmail] = useState('');
  const [subState, setSubState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [subError, setSubError] = useState('');

  useEffect(() => {
    if (!store.settings.showFlashSale) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [store.settings.showFlashSale]);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroBanners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroBanners.length]);

  const currentBanner = heroBanners[slideIndex % Math.max(1, heroBanners.length)];

  const filteredProducts = useMemo(() => {
    const active = store.products.filter((p) => p.active);
    if (activeTab === 'featured') return active.filter((p) => p.featured).slice(0, 8);
    if (activeTab === 'trending') return active.filter((p) => p.trending).slice(0, 8);
    if (activeTab === 'bestSeller') return active.filter((p) => p.bestSeller).slice(0, 8);
    if (activeTab === 'newArrival') return active.filter((p) => p.newArrival).slice(0, 8);
    return active.filter((p) => p.flashSale).slice(0, 8);
  }, [activeTab, store.products]);

  const approvedReviews = useMemo(
    () => store.reviews.filter((r) => r.status === 'approved').slice(0, 3),
    [store.reviews],
  );

  const flashSaleProducts = useMemo(
    () => store.products.filter((p) => p.active && p.flashSale).slice(0, 4),
    [store.products],
  );

  const activeCoupons = useMemo(
    () => store.coupons.filter((c) => c.active && new Date(c.expiresAt).getTime() > nowMs).slice(0, 4),
    [nowMs, store.coupons],
  );

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => store.products.find((p) => p.id === id && p.active))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4),
    [recentlyViewed, store.products],
  );

  const countdown = formatCountdown(store.flashSaleEndsAt, nowMs);

  const tabs: {id: CollectionTab; label: string}[] = [
    {id: 'featured', label: t('featuredCollection')},
    {id: 'trending', label: t('trending')},
    {id: 'bestSeller', label: t('bestSellers')},
    {id: 'newArrival', label: t('newArrivals')},
    ...(store.settings.showFlashSale ? [{id: 'flashSale' as const, label: t('flashSaleTitle')}] : []),
  ];

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError('');
    if (!email.includes('@')) {
      setSubError('Please enter a valid email address.');
      setSubState('error');
      return;
    }
    setSubState('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Subscription failed.');
      subscribeNewsletter(email);
      setSubState('success');
      setEmail('');
    } catch (err) {
      setSubError(err instanceof Error ? err.message : 'Unable to subscribe.');
      setSubState('error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-10 sm:space-y-16">
      {/* 1. Hero Showcase Slider */}
      {currentBanner && (
        <section className="relative overflow-hidden rounded-[calc(var(--brand-radius)+4px)] sm:rounded-[calc(var(--brand-radius)+8px)] glass-panel">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[360px] lg:min-h-[500px]">
            <div className="order-2 lg:order-1 lg:col-span-5 p-5 sm:p-10 lg:p-12 flex flex-col justify-center relative z-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentBanner.id}
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -10}}
                  transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 sm:mb-3">
                    {language === 'bn'
                      ? 'শিকদার শপ · বাংলাদেশ'
                      : 'Curated Single-Vendor Retail · Bangladesh'}
                  </p>
                  <h1
                    className="text-2xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.15] text-slate-900 dark:text-white"
                    style={{textWrap: 'balance'}}
                  >
                    {language === 'bn' ? currentBanner.titleBn : currentBanner.title}
                  </h1>
                  <p className="mt-3 sm:mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
                    {language === 'bn' ? currentBanner.subtitleBn : currentBanner.subtitle}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <AnimatedButton
                      variant="primary"
                      size="lg"
                      onClick={() => navigate(currentBanner.targetRoute, currentBanner.targetParam)}
                    >
                      <span>{language === 'bn' ? currentBanner.ctaLabelBn : currentBanner.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </AnimatedButton>
                    <AnimatedButton
                      variant="glass"
                      size="lg"
                      onClick={() => navigate('tracking')}
                    >
                      {t('navTrack')}
                    </AnimatedButton>
                  </div>
                </motion.div>
              </AnimatePresence>

              {heroBanners.length > 1 && (
                <div className="mt-8 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() => setSlideIndex((i) => (i - 1 + heroBanners.length) % heroBanners.length)}
                    className="h-9 w-9 rounded-xl glass-panel-subtle inline-flex items-center justify-center hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setSlideIndex((i) => (i + 1) % heroBanners.length)}
                    className="h-9 w-9 rounded-xl glass-panel-subtle inline-flex items-center justify-center hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="ml-2 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    0{slideIndex + 1} / 0{heroBanners.length}
                  </span>
                </div>
              )}
            </div>

            <div className="order-1 lg:order-2 lg:col-span-7 relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:min-h-full overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentBanner.image}
                  src={currentBanner.image}
                  alt={currentBanner.title}
                  referrerPolicy="no-referrer"
                  initial={{opacity: 0, scale: 1.04}}
                  animate={{opacity: 1, scale: 1}}
                  exit={{opacity: 0}}
                  transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#e5f2f9]/55 via-transparent to-transparent dark:from-[#04131f]/68 lg:from-[#e5f2f9]/30 pointer-events-none" />
            </div>
          </div>
        </section>
      )}

      {/* Trust Strip — clean unboxed glass metrics row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {title: language === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery', desc: language === 'bn' ? 'পণ্য দেখে মূল্য পরিশোধ' : 'Inspect parcel before paying'},
          {title: language === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery', desc: `${formatBDT(store.shipping.freeDeliveryThreshold)}+ orders nationwide`},
          {title: language === 'bn' ? '৭ দিনের এক্সচেঞ্জ' : '7-Day Exchange', desc: language === 'bn' ? 'সহজ রিটার্ন ও রিফান্ড' : 'Simple returns & warranty'},
          {title: language === 'bn' ? 'সরাসরি বিক্রেতা' : 'Direct From Owner', desc: language === 'bn' ? '১০০% আসল পণ্যের নিশ্চয়তা' : 'Authentic single-vendor stock'},
        ].map((item, idx) => (
          <AnimatedCard key={item.title} index={idx} className="p-4 sm:p-5">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.desc}</p>
          </AnimatedCard>
        ))}
      </section>

      {/* Flash Sale Countdown Strip */}
      {store.settings.showFlashSale && flashSaleProducts.length > 0 && !countdown.ended && (
        <section className="glass-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-500" />
                <span>{t('flashSaleTitle')}</span>
              </h2>
              <div className="flex items-center gap-1 font-mono-tabular text-xs font-semibold">
                <span className="glass-panel-strong px-2 py-1 rounded-lg">{countdown.hh}</span>
                <span>:</span>
                <span className="glass-panel-strong px-2 py-1 rounded-lg">{countdown.mm}</span>
                <span>:</span>
                <span className="glass-panel-strong px-2 py-1 rounded-lg">{countdown.ss}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="text-xs font-medium text-[var(--brand-accent)] hover:underline cursor-pointer"
            >
              {t('shopAll')}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {flashSaleProducts.map((p) => {
              const price = p.discountedPrice ?? p.regularPrice;
              const discountPct =
                p.discountedPrice && p.regularPrice > p.discountedPrice
                  ? Math.round(((p.regularPrice - p.discountedPrice) / p.regularPrice) * 100)
                  : 0;
              const stockPct = Math.min(100, Math.max(12, Math.round((p.stock / 30) * 100)));
              return (
                <div
                  key={p.id}
                  onClick={() => navigate('product', p.slug)}
                  className="glass-panel-subtle p-3 rounded-2xl space-y-2.5 cursor-pointer hover:bg-white/75 dark:hover:bg-white/10 transition-colors flex flex-col"
                >
                  <div className="aspect-[4/3] rounded-xl overflow-hidden">
                    <ProductVisual product={p} className="w-full h-full" />
                  </div>
                  <p className="text-xs font-semibold line-clamp-1">{language === 'bn' ? p.nameBn : p.name}</p>
                  <div className="flex items-baseline gap-1.5 font-mono-tabular">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{formatBDT(price)}</span>
                    {discountPct > 0 && (
                      <span className="text-[11px] font-medium text-[var(--brand-accent)]">-{discountPct}%</span>
                    )}
                  </div>
                  <div className="space-y-1 mt-auto">
                    <div className="h-1.5 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--brand-accent)]"
                        style={{width: `${stockPct}%`}}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="tabular-nums">{p.stock} left</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(p.id, {quantity: 1});
                        }}
                        className="font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                      >
                        + {t('addToCart')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Collectible Voucher Center */}
      {activeCoupons.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
              <Tag className="h-5 w-5 text-[var(--brand-accent)]" />
              <span>{language === 'bn' ? 'ভাউচার সেন্টার' : 'Voucher Center'}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'bn' ? 'চেকআউটে ব্যবহারের জন্য সংগ্রহ করুন' : 'Collect vouchers to apply at checkout'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {activeCoupons.map((coupon) => {
              const collected = collectedVouchers.includes(coupon.code.toUpperCase());
              return (
                <div
                  key={coupon.id}
                  className="glass-panel p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-lg font-bold font-mono-tabular text-[var(--brand-accent)]">
                      {coupon.type === 'percentage' ? `${coupon.value}% OFF` : formatBDT(coupon.value)}
                    </p>
                    <p className="text-xs font-mono-tabular font-semibold truncate">{coupon.code}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Min spend {formatBDT(coupon.minPurchase)}
                    </p>
                  </div>
                  <AnimatedButton
                    variant={collected ? 'glass' : 'primary'}
                    size="sm"
                    onClick={() => collectVoucher(coupon.code)}
                  >
                    {collected ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>{language === 'bn' ? 'সংগৃহীত' : 'Saved'}</span>
                      </>
                    ) : (
                      <span>{language === 'bn' ? 'সংগ্রহ' : 'Collect'}</span>
                    )}
                  </AnimatedButton>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Featured Collection with Segmented Filter Tabs */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('featuredCollection')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {language === 'bn'
                ? 'বাংলাদেশের দৈনন্দিন ও উৎসবের জন্য বাছাইকৃত পণ্যসমূহ।'
                : 'Handpicked electronics, timepieces, heritage apparel, and botanical essentials.'}
            </p>
          </div>
          <AnimatedButton variant="glass" size="sm" onClick={() => navigate('products')}>
            <span>{t('shopAll')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </AnimatedButton>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-white dark:text-slate-950'
                    : 'glass-panel-subtle text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-collection-tab"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-xl bg-[var(--brand-accent)]"
                  />
                )}
                <span className="relative z-[1]">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {filteredProducts.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </section>

      {/* 3. Curated Categories Bento Row */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('categoriesTitle')}
          </h2>
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="text-sm font-medium text-[var(--brand-accent)] hover:underline whitespace-nowrap cursor-pointer"
          >
            {t('shopAll')}
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
          {store.categories
            .filter((c) => c.featured)
            .slice(0, 4)
            .map((cat, idx) => (
              <AnimatedCard
                key={cat.id}
                index={idx}
                interactive
                onClick={() => navigate('categories', cat.id)}
                className="group overflow-hidden"
              >
                <div className="aspect-[4/3] relative overflow-hidden bg-slate-200/70 dark:bg-slate-800/70">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-slate-600 dark:text-slate-300">
                      {cat.name}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                    <p className="text-sm font-semibold">
                      {language === 'bn' ? cat.nameBn : cat.name}
                    </p>
                    <p className="text-xs text-white/80 line-clamp-1 mt-0.5">{cat.description}</p>
                  </div>
                </div>
              </AnimatedCard>
            ))}
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {language === 'bn' ? 'সম্প্রতি দেখা পণ্য' : 'Recently Viewed'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Customer Reviews & Newsletter */}
      {(store.settings.showReviews || store.settings.showNewsletter) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {store.settings.showReviews && (
            <div className={`${store.settings.showNewsletter ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t('customerReviews')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {approvedReviews.map((review, idx) => (
                  <AnimatedCard key={review.id} index={idx} className="p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-0.5 text-amber-500 mb-2">
                        {Array.from({length: review.rating}).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                        ))}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{review.title}</p>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {review.comment}
                      </p>
                    </div>
                    <p className="mt-3 pt-2.5 border-t border-slate-900/8 dark:border-white/8 text-xs text-slate-500 dark:text-slate-400">
                      {review.userName} · Verified Buyer
                    </p>
                  </AnimatedCard>
                ))}
              </div>
            </div>
          )}

          {store.settings.showNewsletter && (
            <div className={`${store.settings.showReviews ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
              <div className="glass-panel p-6 sm:p-8 h-full flex flex-col justify-center">
                {subState === 'success' ? (
                  <SuccessAnimation
                    title="You're subscribed"
                    subtitle="We'll notify you when new SHIKDER SHOP releases go live."
                  />
                ) : (
                  <>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {t('newsletterTitle')}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t('newsletterDesc')}
                    </p>
                    <form onSubmit={handleSubscribe} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="glass-input flex-1 h-11 px-4 rounded-xl text-sm"
                      />
                      <AnimatedButton
                        type="submit"
                        variant="primary"
                        size="md"
                        className="h-11"
                        loading={subState === 'loading'}
                      >
                        {t('subscribe')}
                      </AnimatedButton>
                    </form>
                    {subState === 'error' && subError && <ErrorAnimation message={subError} className="mt-3" />}
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
