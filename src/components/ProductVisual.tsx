import React, {useState} from 'react';
import type {Product} from '../types/shop';

const StudioSvgArt: React.FC<{kind: NonNullable<Product['svgArt']>}> = ({kind}) => {
  if (kind === 'earbuds') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-teal-50 dark:from-slate-800 dark:via-slate-900 dark:to-teal-950/60">
        <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-md" aria-hidden="true">
          <rect x="64" y="42" width="112" height="96" rx="34" fill="#ffffff" fillOpacity="0.88" stroke="#94a3b8" strokeOpacity="0.4" strokeWidth="2" />
          <line x1="64" y1="86" x2="176" y2="86" stroke="#cbd5e1" strokeWidth="1.5" />
          <ellipse cx="102" cy="70" rx="14" ry="11" fill="#0f766e" fillOpacity="0.9" />
          <ellipse cx="138" cy="70" rx="14" ry="11" fill="#0f766e" fillOpacity="0.9" />
          <rect x="111" y="106" width="18" height="4" rx="2" fill="#0f766e" />
        </svg>
      </div>
    );
  }
  if (kind === 'wallet') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-200 via-neutral-100 to-amber-50 dark:from-stone-900 dark:via-slate-900 dark:to-amber-950/40">
        <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-md" aria-hidden="true">
          <rect x="46" y="48" width="148" height="92" rx="16" fill="#4a3123" />
          <rect x="54" y="56" width="132" height="76" rx="11" fill="none" stroke="#b08968" strokeOpacity="0.45" strokeDasharray="4 4" strokeWidth="1.5" />
          <path d="M46 78 h148 v28 h-148 z" fill="#3b261a" fillOpacity="0.65" />
          <rect x="132" y="82" width="62" height="22" rx="11" fill="#6f4e37" stroke="#d4a373" strokeOpacity="0.4" />
          <circle cx="145" cy="93" r="4" fill="#d4a373" />
        </svg>
      </div>
    );
  }
  if (kind === 'lamp') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 via-zinc-100 to-amber-50/70 dark:from-slate-800 dark:via-zinc-900 dark:to-slate-950">
        <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-md" aria-hidden="true">
          <ellipse cx="120" cy="146" rx="46" ry="9" fill="#94a3b8" fillOpacity="0.35" />
          <rect x="86" y="138" width="68" height="8" rx="4" fill="#64748b" />
          <rect x="116" y="66" width="8" height="74" rx="3" fill="#94a3b8" />
          <path d="M68 68 C68 38, 172 38, 172 68 Z" fill="#fef3c7" fillOpacity="0.92" stroke="#e2e8f0" strokeWidth="2" />
          <ellipse cx="120" cy="68" rx="52" ry="9" fill="#fde68a" fillOpacity="0.7" />
        </svg>
      </div>
    );
  }
  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-50 via-stone-100 to-teal-50/60 dark:from-amber-950/40 dark:via-slate-900 dark:to-teal-950/40">
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-md" aria-hidden="true">
        <rect x="102" y="30" width="36" height="24" rx="4" fill="#1e293b" />
        <rect x="109" y="54" width="22" height="10" fill="#d97706" fillOpacity="0.6" />
        <rect x="78" y="64" width="84" height="88" rx="14" fill="#b45309" fillOpacity="0.88" stroke="#fef3c7" strokeOpacity="0.45" strokeWidth="2" />
        <rect x="92" y="88" width="56" height="44" rx="6" fill="#0f172a" fillOpacity="0.86" />
        <line x1="102" y1="104" x2="138" y2="104" stroke="#f59e0b" strokeOpacity="0.7" strokeWidth="2" />
        <line x1="108" y1="116" x2="132" y2="116" stroke="#fde68a" strokeOpacity="0.6" strokeWidth="1.5" />
      </svg>
    </div>
  );
};

export const ProductVisual: React.FC<{
  product: Product;
  imageIndex?: number;
  className?: string;
  imgClassName?: string;
}> = ({product, imageIndex = 0, className = '', imgClassName = ''}) => {
  const [failed, setFailed] = useState(false);
  const src = product.images[imageIndex] || product.images[0];

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800/70 ${className}`}>
        <img
          src={src}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <StudioSvgArt kind={product.svgArt || 'fragrance'} />
    </div>
  );
};
