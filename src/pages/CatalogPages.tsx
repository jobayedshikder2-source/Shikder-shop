import React, {useEffect, useMemo, useState} from 'react';
import {Heart, MessageCircle, Minus, Plus, RotateCcw, Scale, ShoppingBag, SlidersHorizontal, Star, Truck} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {ProductCard} from '../components/ProductCard';
import {ProductVisual} from '../components/ProductVisual';
import {AnimatedButton, AnimatedCard, AnimatedIcon} from '../components/motion';
import {BD_DIVISIONS, formatBDT} from '../data/bangladesh';

export const CatalogPage: React.FC<{mode: 'products' | 'categories' | 'search'}> = ({mode}) => {
  const {store, language, routeParam, searchQuery, setSearchQuery, navigate, t} = useShop();
  const [selectedCategory, setSelectedCategory] = useState<string>(
    mode === 'categories' && routeParam ? routeParam : 'all',
  );
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState<number>(0);
  const [flashOnly, setFlashOnly] = useState(false);
  const [freeDeliveryOnly, setFreeDeliveryOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const effectiveQuery = mode === 'search' ? routeParam || searchQuery : searchQuery;

  const filtered = useMemo(() => {
    const q = effectiveQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : null;
    const maxP = maxPrice !== '' ? Number(maxPrice) : null;
    let list = store.products.filter((p) => p.active);
    if (selectedCategory !== 'all') list = list.filter((p) => p.categoryId === selectedCategory);
    if (selectedBrand !== 'all') list = list.filter((p) => p.brandId === selectedBrand);
    if (inStockOnly) list = list.filter((p) => p.stock > 0);
    if (flashOnly) list = list.filter((p) => p.flashSale);
    if (freeDeliveryOnly) {
      list = list.filter((p) => (p.discountedPrice ?? p.regularPrice) >= store.shipping.freeDeliveryThreshold);
    }
    if (minRating > 0) list = list.filter((p) => p.rating >= minRating);
    if (minP !== null && !Number.isNaN(minP)) {
      list = list.filter((p) => (p.discountedPrice ?? p.regularPrice) >= minP);
    }
    if (maxP !== null && !Number.isNaN(maxP)) {
      list = list.filter((p) => (p.discountedPrice ?? p.regularPrice) <= maxP);
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q),
      );
    }
    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => (a.discountedPrice ?? a.regularPrice) - (b.discountedPrice ?? b.regularPrice));
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => (b.discountedPrice ?? b.regularPrice) - (a.discountedPrice ?? a.regularPrice));
    } else if (sortBy === 'rating') {
      list = [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [
    effectiveQuery,
    flashOnly,
    freeDeliveryOnly,
    inStockOnly,
    maxPrice,
    minPrice,
    minRating,
    selectedBrand,
    selectedCategory,
    sortBy,
    store.products,
    store.shipping.freeDeliveryThreshold,
  ]);

  const title =
    mode === 'search'
      ? `Search results${effectiveQuery ? ` for “${effectiveQuery}”` : ''}`
      : mode === 'categories'
        ? t('categoriesTitle')
        : t('allProducts');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            {filtered.length} product{filtered.length === 1 ? '' : 's'} available
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="glass-input h-10 px-3.5 rounded-xl text-sm w-full sm:w-64"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort products"
            className="glass-input h-10 px-3 rounded-xl text-sm flex-1 sm:flex-none min-w-[140px]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden h-10 px-3.5 rounded-xl glass-panel-subtle inline-flex items-center gap-1.5 text-sm font-medium shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4 text-[var(--brand-accent)]" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Category segmented filter row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategory === 'all' ? 'btn-accent' : 'glass-panel-subtle hover:bg-white/70 dark:hover:bg-white/10'
          }`}
        >
          All Categories
        </button>
        {store.categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat.id ? 'btn-accent' : 'glass-panel-subtle hover:bg-white/70 dark:hover:bg-white/10'
            }`}
          >
            {language === 'bn' ? cat.nameBn : cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block lg:col-span-3 lg:sticky lg:top-24 glass-panel p-5 space-y-5`}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4 text-[var(--brand-accent)]" />
            <span>Filters</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Brand</p>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="glass-input w-full h-10 px-3 rounded-xl text-sm"
            >
              <option value="all">All Brands</option>
              {store.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Price Range (৳)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="glass-input h-9 px-2.5 rounded-xl text-xs font-mono-tabular"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="glass-input h-9 px-2.5 rounded-xl text-xs font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Minimum Rating</p>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="glass-input w-full h-10 px-3 rounded-xl text-sm"
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4★ &amp; above</option>
              <option value={3}>3★ &amp; above</option>
            </select>
          </div>
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded accent-[var(--brand-accent)] h-4 w-4"
              />
              <span>In stock only</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={flashOnly}
                onChange={(e) => setFlashOnly(e.target.checked)}
                className="rounded accent-[var(--brand-accent)] h-4 w-4"
              />
              <span>Flash Sale only</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={freeDeliveryOnly}
                onChange={(e) => setFreeDeliveryOnly(e.target.checked)}
                className="rounded accent-[var(--brand-accent)] h-4 w-4"
              />
              <span>Free Delivery eligible</span>
            </label>
          </div>
          <AnimatedButton
            variant="ghost"
            size="sm"
            fullWidth
            onClick={() => {
              setSelectedCategory('all');
              setSelectedBrand('all');
              setInStockOnly(false);
              setFlashOnly(false);
              setFreeDeliveryOnly(false);
              setMinPrice('');
              setMaxPrice('');
              setMinRating(0);
              setSearchQuery('');
              setSortBy('featured');
            }}
          >
            Reset filters
          </AnimatedButton>
        </aside>

        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="glass-panel p-12 text-center">
              <p className="text-base font-semibold">No matching products found</p>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Try clearing your search or switching categories.
              </p>
              <AnimatedButton variant="primary" size="sm" className="mt-4" onClick={() => navigate('products')}>
                View All Products
              </AnimatedButton>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {filtered.map((product, idx) => (
                <ProductCard key={product.id} product={product} index={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ProductDetailsPage: React.FC = () => {
  const {
    store,
    language,
    routeParam,
    addToCart,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    markProductViewed,
    askProductQuestion,
    navigate,
    user,
    addReview,
    t,
  } = useShop();
  const product = store.products.find((p) => p.slug === routeParam || p.id === routeParam) || store.products[0];
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(product?.variants[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [estDivision, setEstDivision] = useState('Dhaka');
  const [estDistrict, setEstDistrict] = useState('Dhaka');

  useEffect(() => {
    if (product?.id) {
      markProductViewed(product.id);
      setSelectedVariantId(product.variants[0]?.id || '');
      setImageIndex(0);
    }
  }, [markProductViewed, product?.id, product?.variants]);

  if (!product) return null;

  const variant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const basePrice = product.discountedPrice ?? product.regularPrice;
  const price = Math.max(0, basePrice + (variant?.priceDelta ?? 0));
  const maxStock = variant ? variant.stock : product.stock;
  const category = store.categories.find((c) => c.id === product.categoryId);
  const brand = store.brands.find((b) => b.id === product.brandId);
  const isSaved = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const productReviews = store.reviews.filter((r) => r.productId === product.id && r.status === 'approved');
  const productQuestions = (store.questions || []).filter((q) => q.productId === product.id);
  const related = store.products.filter((p) => p.id !== product.id && p.active).slice(0, 4);

  const divObj = BD_DIVISIONS.find((d) => d.name === estDivision) || BD_DIVISIONS[0];
  const isEstDhaka = estDistrict.toLowerCase() === 'dhaka';
  const estFee =
    price * qty >= store.shipping.freeDeliveryThreshold
      ? 0
      : isEstDhaka
        ? store.shipping.insideDhaka
        : store.shipping.outsideDhaka;
  const estDays = isEstDhaka ? store.shipping.estimatedDaysDhaka : store.shipping.estimatedDaysOutside;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('login');
      return;
    }
    if (!reviewTitle.trim() || !reviewComment.trim()) return;
    const res = await addReview({
      productId: product.id,
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
    });
    if (res.ok) {
      setReviewTitle('');
      setReviewComment('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <button type="button" onClick={() => navigate('home')} className="hover:underline cursor-pointer">
          {t('navHome')}
        </button>
        <span>/</span>
        <button type="button" onClick={() => navigate('products')} className="hover:underline cursor-pointer">
          {category?.name || 'Catalog'}
        </button>
        <span>/</span>
        <span className="text-slate-900 dark:text-white truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module (Sticky Gallery Left + Purchase Panel Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-24">
          <div className="glass-panel overflow-hidden aspect-[4/3]">
            <ProductVisual product={product} imageIndex={imageIndex} className="w-full h-full" />
          </div>
          {product.images.length > 1 && (
            <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  className={`h-16 w-20 sm:h-20 sm:w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-colors cursor-pointer ${
                    i === imageIndex ? 'border-[var(--brand-accent)]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-panel p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{brand?.name || 'Shikder Shop'} · <span className="font-mono-tabular">{product.sku}</span></span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)} ({product.reviewCount})
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            {language === 'bn' ? product.nameBn : product.name}
          </h1>

          <div className="flex items-baseline gap-3 font-mono-tabular">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatBDT(price)}</span>
            {product.discountedPrice && (
              <span className="text-sm text-slate-500 line-through">{formatBDT(product.regularPrice)}</span>
            )}
            <span className="ml-auto text-xs font-sans font-medium text-emerald-700 dark:text-emerald-400">
              {maxStock > 0 ? `${maxStock} available` : t('outOfStock')}
            </span>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{product.description}</p>

          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Select Option: {variant?.color} — {variant?.size}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--brand-accent)] text-white dark:text-slate-950'
                          : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{backgroundColor: v.colorHex}}
                      />
                      <span>{v.color} · {v.size}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center glass-panel-subtle p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="h-9 w-9 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center font-mono-tabular text-sm font-medium">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, maxStock), q + 1))}
                aria-label="Increase quantity"
                className="h-9 w-9 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <AnimatedButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={maxStock <= 0}
              onClick={() =>
                addToCart(product.id, {
                  variantId: variant?.id,
                  size: variant?.size,
                  color: variant?.color,
                  quantity: qty,
                  openDrawer: true,
                })
              }
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{t('addToCart')}</span>
            </AnimatedButton>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <AnimatedButton
              variant="glass"
              size="md"
              className="col-span-2 sm:col-span-1"
              disabled={maxStock <= 0}
              onClick={() => {
                addToCart(product.id, {
                  variantId: variant?.id,
                  size: variant?.size,
                  color: variant?.color,
                  quantity: qty,
                });
                navigate('checkout');
              }}
            >
              {t('buyNow')}
            </AnimatedButton>
            <AnimatedButton variant="outline" size="md" onClick={() => toggleWishlist(product.id)}>
              <AnimatedIcon triggerKey={isSaved ? 'on' : 'off'} type="pulse">
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              </AnimatedIcon>
              <span>{isSaved ? 'Saved' : 'Wishlist'}</span>
            </AnimatedButton>
            <AnimatedButton variant={isCompared ? 'glass' : 'outline'} size="md" onClick={() => toggleCompare(product.id)}>
              <Scale className={`h-4 w-4 ${isCompared ? 'text-[var(--brand-accent)]' : ''}`} />
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </AnimatedButton>
          </div>

          {/* Bangladesh Delivery & Return Estimator */}
          <div className="pt-4 border-t border-slate-900/8 dark:border-white/8 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-[var(--brand-accent)] mt-0.5" />
              <div className="flex-1 space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {language === 'bn' ? 'ডেলিভারি চার্জ ও সময় অনুমান' : 'Delivery Estimator (Bangladesh)'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={estDivision}
                    onChange={(e) => {
                      const next = BD_DIVISIONS.find((d) => d.name === e.target.value) || BD_DIVISIONS[0];
                      setEstDivision(next.name);
                      setEstDistrict(next.districts[0].name);
                    }}
                    className="glass-input h-8 px-2 rounded-lg text-xs"
                  >
                    {BD_DIVISIONS.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                  <select
                    value={estDistrict}
                    onChange={(e) => setEstDistrict(e.target.value)}
                    className="glass-input h-8 px-2 rounded-lg text-xs"
                  >
                    {divObj.districts.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                  <span>ETA: {estDays}</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {estFee === 0 ? 'Free Delivery' : formatBDT(estFee)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Free delivery on orders over {formatBDT(store.shipping.freeDeliveryThreshold)}. {product.shippingInfo}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
              <RotateCcw className="h-4 w-4 shrink-0 text-[var(--brand-accent)] mt-0.5" />
              <p>7-day easy return &amp; exchange policy · Cash on Delivery inspection available.</p>
            </div>
          </div>

          {product.specifications.length > 0 && (
            <div className="pt-4 border-t border-slate-900/8 dark:border-white/8">
              <h2 className="text-sm font-semibold mb-3">Specifications</h2>
              <dl className="divide-y divide-slate-900/8 dark:divide-white/8 text-xs">
                {product.specifications.map((s) => (
                  <div key={s.label} className="py-2 flex items-center justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">{s.label}</dt>
                    <dd className="font-medium text-right">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold tracking-tight">Reviews ({productReviews.length})</h2>
          {productReviews.length === 0 ? (
            <div className="glass-panel p-6 text-sm text-slate-600 dark:text-slate-300">
              No reviews yet. Be the first to share your experience.
            </div>
          ) : (
            productReviews.map((r) => (
              <AnimatedCard key={r.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{r.title}</p>
                  <span className="inline-flex items-center gap-0.5 text-amber-500">
                    {Array.from({length: r.rating}).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                    ))}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
                <p className="mt-2.5 text-xs text-slate-500">{r.userName} · {new Date(r.createdAt).toLocaleDateString()}</p>
              </AnimatedCard>
            ))
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 glass-panel p-6 space-y-3.5 h-fit">
          <h3 className="text-base font-semibold">Write a Review</h3>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Rating</label>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="glass-input w-full h-10 px-3 rounded-xl text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={reviewTitle}
            onChange={(e) => setReviewTitle(e.target.value)}
            placeholder="Review headline"
            className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
          />
          <textarea
            required
            rows={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Share product quality, fit, or delivery speed..."
            className="glass-input w-full p-3.5 rounded-xl text-sm resize-none"
          />
          <AnimatedButton type="submit" variant="primary" size="md" fullWidth>
            Submit Review
          </AnimatedButton>
        </form>
      </section>

      {/* Product Q&A */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-[var(--brand-accent)]" />
            <span>{language === 'bn' ? 'পণ্য সম্পর্কে প্রশ্ন ও উত্তর' : 'Questions & Answers'} ({productQuestions.length})</span>
          </h2>
          {productQuestions.length === 0 ? (
            <div className="glass-panel p-6 text-sm text-slate-600 dark:text-slate-300">
              No questions yet. Ask about sizing, warranty, or delivery timing.
            </div>
          ) : (
            productQuestions.map((q) => (
              <AnimatedCard key={q.id} className="p-5 space-y-2.5">
                <p className="text-sm font-semibold">Q: {q.question}</p>
                <p className="text-[11px] text-slate-500">
                  Asked by {q.userName} · {new Date(q.createdAt).toLocaleDateString()}
                </p>
                {q.answer ? (
                  <div className="pt-2.5 border-t border-slate-900/8 dark:border-white/8 text-sm text-slate-700 dark:text-slate-200">
                    <p><span className="font-semibold text-[var(--brand-accent)]">A:</span> {q.answer}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {q.answeredBy || 'SHIKDER SHOP'}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Waiting for seller reply.</p>
                )}
              </AnimatedCard>
            ))
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!user) {
              navigate('login');
              return;
            }
            if (!questionText.trim()) return;
            const res = await askProductQuestion(product.id, questionText);
            if (res.ok) setQuestionText('');
          }}
          className="lg:col-span-5 glass-panel p-6 space-y-3.5 h-fit"
        >
          <h3 className="text-base font-semibold">
            {language === 'bn' ? 'বিক্রেতাকে প্রশ্ন করুন' : 'Ask the Seller'}
          </h3>
          <textarea
            required
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder={user ? 'Ask about warranty, original packaging, or delivery...' : 'Sign in to ask the seller a question'}
            className="glass-input w-full p-3.5 rounded-xl text-sm resize-none"
          />
          <AnimatedButton type="submit" variant="primary" size="md" fullWidth>
            {user ? 'Submit Question' : 'Sign In to Ask'}
          </AnimatedButton>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-bold tracking-tight mb-4 sm:mb-5">You may also like</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {related.map((p, idx) => (
            <ProductCard key={p.id} product={p} index={idx} />
          ))}
        </div>
      </section>

      {/* Mobile Sticky Bottom Buy Bar (replaces global tab bar on product route) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-nav border-t border-white/75 dark:border-sky-200/20 border-b-0 px-3 py-2.5 pb-safe print:hidden">
        <div className="flex items-center gap-2.5 max-w-lg mx-auto">
          <div className="min-w-0 pr-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none truncate">
              {variant?.color || product.name}
            </p>
            <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white mt-0.5 leading-tight">
              {formatBDT(price * qty)}
            </p>
          </div>
          <AnimatedButton
            variant="glass"
            size="md"
            className="flex-1 h-11 px-3 text-xs"
            disabled={maxStock <= 0}
            onClick={() =>
              addToCart(product.id, {
                variantId: variant?.id,
                size: variant?.size,
                color: variant?.color,
                quantity: qty,
                openDrawer: true,
              })
            }
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>{t('addToCart')}</span>
          </AnimatedButton>
          <AnimatedButton
            variant="primary"
            size="md"
            className="flex-1 h-11 px-3 text-xs"
            disabled={maxStock <= 0}
            onClick={() => {
              addToCart(product.id, {
                variantId: variant?.id,
                size: variant?.size,
                color: variant?.color,
                quantity: qty,
              });
              navigate('checkout');
            }}
          >
            {t('buyNow')}
          </AnimatedButton>
        </div>
      </div>
    </div>
  );
};
