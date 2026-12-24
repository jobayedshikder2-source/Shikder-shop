import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ArrowRight, Minus, Plus, Scale, ShoppingBag, Star, X} from 'lucide-react';
import {useShop} from '../context/ShopContext';
import {formatBDT} from '../data/bangladesh';
import {ProductVisual} from './ProductVisual';
import {AnimatedButton, AnimatedModal} from './motion';

export const QuickViewModal: React.FC = () => {
  const {
    store,
    language,
    quickViewProductId,
    setQuickViewProductId,
    addToCart,
    navigate,
    t,
  } = useShop();

  const product = useMemo(
    () => store.products.find((p) => p.id === quickViewProductId) || null,
    [quickViewProductId, store.products],
  );

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || '');
      setQty(1);
    }
  }, [product]);

  const variant = product?.variants.find((v) => v.id === selectedVariantId) || product?.variants[0];
  const basePrice = product ? product.discountedPrice ?? product.regularPrice : 0;
  const price = Math.max(0, basePrice + (variant?.priceDelta ?? 0));
  const maxStock = product ? (variant ? variant.stock : product.stock) : 0;
  const brand = product ? store.brands.find((b) => b.id === product.brandId) : null;

  return (
    <AnimatedModal
      open={Boolean(product)}
      onClose={() => setQuickViewProductId(null)}
      title={product ? (language === 'bn' ? product.nameBn : product.name) : ''}
    >
      {product && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div className="aspect-[4/3] rounded-xl overflow-hidden glass-panel-subtle">
              <ProductVisual product={product} className="w-full h-full" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {brand?.name || 'SHIKDER SHOP'} ·{' '}
                  <span className="font-mono-tabular">{product.sku}</span>
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {product.rating.toFixed(1)}
                </span>
              </div>

              <div className="flex items-baseline gap-2 font-mono-tabular">
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatBDT(price)}
                </span>
                {product.discountedPrice && (
                  <span className="text-xs text-slate-500 line-through">
                    {formatBDT(product.regularPrice)}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                {product.shortDescription || product.description}
              </p>

              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {maxStock > 0 ? `${maxStock} in stock` : t('outOfStock')}
              </p>
            </div>
          </div>

          {product.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {language === 'bn' ? 'অপশন নির্বাচন করুন:' : 'Option:'} {variant?.color} · {variant?.size}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {product.variants.map((v) => {
                  const active = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--brand-accent)] text-white dark:text-slate-950'
                          : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{backgroundColor: v.colorHex}}
                      />
                      <span>
                        {v.color} · {v.size}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <div className="inline-flex items-center glass-panel-subtle p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-7 text-center font-mono-tabular text-xs font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, maxStock), q + 1))}
                aria-label="Increase quantity"
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <AnimatedButton
              variant="primary"
              size="md"
              fullWidth
              disabled={maxStock <= 0}
              onClick={() => {
                addToCart(product.id, {
                  variantId: variant?.id,
                  size: variant?.size,
                  color: variant?.color,
                  quantity: qty,
                  openDrawer: true,
                });
                setQuickViewProductId(null);
              }}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{t('addToCart')}</span>
            </AnimatedButton>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <AnimatedButton
              variant="glass"
              size="sm"
              disabled={maxStock <= 0}
              onClick={() => {
                addToCart(product.id, {
                  variantId: variant?.id,
                  size: variant?.size,
                  color: variant?.color,
                  quantity: qty,
                });
                setQuickViewProductId(null);
                navigate('checkout');
              }}
            >
              {t('buyNow')}
            </AnimatedButton>
            <AnimatedButton
              variant="outline"
              size="sm"
              onClick={() => {
                setQuickViewProductId(null);
                navigate('product', product.slug);
              }}
            >
              <span>{language === 'bn' ? 'বিস্তারিত দেখুন' : 'Full Details'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </AnimatedButton>
          </div>
        </div>
      )}
    </AnimatedModal>
  );
};

export const CompareFloatingBar: React.FC = () => {
  const {store, language, compareIds, toggleCompare, clearCompare, addToCart, navigate} = useShop();
  const [openModal, setOpenModal] = useState(false);

  const products = useMemo(
    () =>
      compareIds
        .map((id) => store.products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [compareIds, store.products],
  );

  const specLabels = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.specifications.forEach((s) => set.add(s.label)));
    return Array.from(set).slice(0, 6);
  }, [products]);

  return (
    <>
      <AnimatePresence>
        {products.length > 0 && (
          <motion.div
            initial={{opacity: 0, y: 24}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 24}}
            transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
            className="fixed bottom-[74px] md:bottom-4 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 glass-panel-strong px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-3 max-w-xl shadow-2xl print:hidden"
          >
            <Scale className="h-4 w-4 text-[var(--brand-accent)] shrink-0" />
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="relative h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-white/60 dark:border-white/15"
                  title={p.name}
                >
                  <ProductVisual product={p} className="w-full h-full" />
                  <button
                    type="button"
                    aria-label={`Remove ${p.name} from compare`}
                    onClick={() => toggleCompare(p.id)}
                    className="absolute inset-0 bg-black/0 hover:bg-black/45 flex items-center justify-center text-white opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap tabular-nums">
                {products.length}/3
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <AnimatedButton variant="primary" size="sm" onClick={() => setOpenModal(true)}>
                {language === 'bn' ? 'তুলনা করুন' : 'Compare'}
              </AnimatedButton>
              <button
                type="button"
                aria-label="Clear compare list"
                onClick={clearCompare}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-rose-500 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatedModal
        open={openModal && products.length > 0}
        onClose={() => setOpenModal(false)}
        title={language === 'bn' ? 'পণ্যের তুলনা' : 'Compare Products'}
      >
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs text-left border-collapse min-w-[440px]">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/10">
                <th className="py-2 pr-3 text-slate-500 font-medium w-24">Feature</th>
                {products.map((p) => (
                  <th key={p.id} className="py-2 px-2 align-top">
                    <div className="space-y-1.5">
                      <div className="h-20 w-full rounded-lg overflow-hidden glass-panel-subtle">
                        <ProductVisual product={p} className="w-full h-full" />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenModal(false);
                          navigate('product', p.slug);
                        }}
                        className="font-semibold text-slate-900 dark:text-white hover:underline line-clamp-1 text-left cursor-pointer"
                      >
                        {language === 'bn' ? p.nameBn : p.name}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
              <tr>
                <td className="py-2.5 pr-3 text-slate-500">Price</td>
                {products.map((p) => (
                  <td key={p.id} className="py-2.5 px-2 font-mono-tabular font-semibold">
                    {formatBDT(p.discountedPrice ?? p.regularPrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-slate-500">Rating</td>
                {products.map((p) => (
                  <td key={p.id} className="py-2.5 px-2 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {p.rating.toFixed(1)} ({p.reviewCount})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-slate-500">Brand</td>
                {products.map((p) => {
                  const brand = store.brands.find((b) => b.id === p.brandId);
                  return (
                    <td key={p.id} className="py-2.5 px-2">
                      {brand?.name || 'SHIKDER SHOP'}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-slate-500">Stock</td>
                {products.map((p) => (
                  <td key={p.id} className="py-2.5 px-2 tabular-nums">
                    {p.stock > 0 ? `${p.stock} available` : 'Out of stock'}
                  </td>
                ))}
              </tr>
              {specLabels.map((label) => (
                <tr key={label}>
                  <td className="py-2.5 pr-3 text-slate-500">{label}</td>
                  {products.map((p) => {
                    const spec = p.specifications.find((s) => s.label === label);
                    return (
                      <td key={p.id} className="py-2.5 px-2">
                        {spec?.value || '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="py-3 pr-3" />
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-2">
                    <AnimatedButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      disabled={p.stock <= 0}
                      onClick={() => {
                        addToCart(p.id, {quantity: 1, openDrawer: true});
                        setOpenModal(false);
                      }}
                    >
                      Add
                    </AnimatedButton>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </AnimatedModal>
    </>
  );
};
