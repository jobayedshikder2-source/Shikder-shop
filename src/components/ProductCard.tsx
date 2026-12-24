import React, {useState} from 'react';
import {Eye, Heart, Scale, ShoppingBag, Star} from 'lucide-react';
import type {Product} from '../types/shop';
import {useShop} from '../context/ShopContext';
import {formatBDT} from '../data/bangladesh';
import {ProductVisual} from './ProductVisual';
import {AnimatedButton, AnimatedCard, AnimatedIcon} from './motion';

export const ProductCard: React.FC<{product: Product; index?: number}> = ({product, index = 0}) => {
  const {
    language,
    store,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    setQuickViewProductId,
    addToCart,
    navigate,
    t,
  } = useShop();
  const [addedState, setAddedState] = useState<'idle' | 'success'>('idle');

  const isSaved = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const category = store.categories.find((c) => c.id === product.categoryId);
  const displayName = language === 'bn' ? product.nameBn : product.name;
  const price = product.discountedPrice ?? product.regularPrice;
  const hasDiscount = product.discountedPrice !== null && product.discountedPrice < product.regularPrice;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product.id, {quantity: 1});
    setAddedState('success');
    window.setTimeout(() => setAddedState('idle'), 1100);
  };

  return (
    <AnimatedCard
      index={index}
      interactive
      onClick={() => navigate('product', product.slug)}
      className="group flex flex-col overflow-hidden h-full"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <ProductVisual product={product} className="w-full h-full" />
        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="h-9 w-9 sm:h-8 sm:w-8 rounded-xl glass-panel-strong inline-flex items-center justify-center text-slate-700 dark:text-slate-100 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <AnimatedIcon triggerKey={isSaved ? 'saved' : 'unsaved'} type={isSaved ? 'pulse' : 'none'}>
              <Heart className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
            </AnimatedIcon>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProductId(product.id);
            }}
            aria-label="Quick view product"
            title="Quick View"
            className="hidden sm:inline-flex h-8 w-8 rounded-xl glass-panel-strong items-center justify-center text-slate-700 dark:text-slate-100 hover:text-[var(--brand-accent)] transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(product.id);
            }}
            aria-label={isCompared ? 'Remove from compare' : 'Add to compare'}
            title={isCompared ? 'In Compare List' : 'Compare'}
            className={`hidden sm:inline-flex h-8 w-8 rounded-xl glass-panel-strong items-center justify-center transition-opacity cursor-pointer ${
              isCompared
                ? 'text-[var(--brand-accent)] opacity-100'
                : 'text-slate-700 dark:text-slate-100 hover:text-[var(--brand-accent)] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">{language === 'bn' ? category?.nameBn : category?.name}</span>
          <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mt-1 sm:mt-1.5 text-[13px] sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 sm:line-clamp-1">
          {displayName}
        </h3>

        <div className="mt-1.5 sm:mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono-tabular">
          <span className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white">{formatBDT(price)}</span>
          {hasDiscount && (
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-through">
              {formatBDT(product.regularPrice)}
            </span>
          )}
          <span className="hidden sm:inline ml-auto text-[11px] font-sans text-slate-500 dark:text-slate-400">
            {product.stock > 0 ? t('inStock') : t('outOfStock')}
          </span>
        </div>

        <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-900/8 dark:border-white/8 flex items-center gap-2 mt-auto">
          <AnimatedButton
            variant={product.stock > 0 ? 'primary' : 'outline'}
            size="sm"
            fullWidth
            className="h-10 sm:h-9 px-2 sm:px-3.5 text-[11px] sm:text-xs"
            disabled={product.stock <= 0}
            feedback={addedState}
            onClick={handleQuickAdd}
          >
            {addedState === 'success' ? (
              <span>{t('added')}</span>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{product.stock > 0 ? t('addToCart') : t('outOfStock')}</span>
              </>
            )}
          </AnimatedButton>
        </div>
      </div>
    </AnimatedCard>
  );
};
