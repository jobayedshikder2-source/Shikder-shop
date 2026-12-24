import React, {useMemo} from 'react';
import {useShop} from '../context/ShopContext';

export const BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000c1e88211b6f9ba18d88de282_18b6663a.png';

// Calibrated to the uploaded logo's average accent color rgb(156, 9, 235)
// so CSS hue-rotate maps accurately to the active website theme accent.
const BASE_HUE_DEG = 291;

function hexToHue(hex: string): number | null {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.02) return null;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export const BrandLogo: React.FC<{
  sizeClass?: string;
  className?: string;
  alt?: string;
}> = ({sizeClass = 'h-9 w-9', className = '', alt = 'SHIKDER SHOP logo'}) => {
  const {store, theme} = useShop();

  const filterStyle = useMemo<React.CSSProperties>(() => {
    const activeHex = theme === 'dark' ? '#38bdf8' : store.settings.accentColor || '#0284C7';
    const targetHue = hexToHue(activeHex);
    if (targetHue === null) {
      return {filter: 'grayscale(1) contrast(1.08)'};
    }
    let delta = targetHue - BASE_HUE_DEG;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return {
      filter: `hue-rotate(${Math.round(delta)}deg) saturate(1.18) brightness(${theme === 'dark' ? 1.18 : 1.08})`,
    };
  }, [store.settings.accentColor, theme]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-950 ring-1 ring-[var(--brand-accent)]/45 shadow-sm ${sizeClass} ${className}`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt={alt}
        referrerPolicy="no-referrer"
        style={filterStyle}
        className="h-full w-full object-cover scale-[1.04] select-none pointer-events-none"
      />
    </span>
  );
};
