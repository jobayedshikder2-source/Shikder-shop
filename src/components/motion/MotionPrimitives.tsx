import React from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Check, X, AlertCircle, Info, Loader2} from 'lucide-react';
import {
  cardVariants,
  dropdownVariants,
  modalVariants,
  overlayVariants,
  pageVariants,
  sidebarLeftVariants,
  sidebarRightVariants,
  SPRING_SNAPPY,
  toastVariants,
} from './presets';

export type IconMotionType = 'bounce' | 'pulse' | 'shake' | 'rotate' | 'glide' | 'none';

export const AnimatedIcon: React.FC<{
  children: React.ReactNode;
  triggerKey?: number | string | boolean;
  type?: IconMotionType;
  className?: string;
}> = ({children, triggerKey, type = 'none', className = ''}) => {
  const getAnimate = () => {
    switch (type) {
      case 'bounce':
        return {scale: [1, 1.28, 0.92, 1.08, 1], y: [0, -4, 0]};
      case 'pulse':
        return {scale: [1, 1.32, 0.95, 1.12, 1]};
      case 'shake':
        return {rotate: [0, -14, 14, -10, 10, -4, 0]};
      case 'rotate':
        return {rotate: 90};
      case 'glide':
        return {x: [0, 2, 0]};
      default:
        return {};
    }
  };

  return (
    <motion.span
      key={triggerKey !== undefined ? String(triggerKey) : undefined}
      className={`inline-flex items-center justify-center ${className}`}
      animate={triggerKey ? getAnimate() : undefined}
      whileHover={type === 'rotate' ? {rotate: 90} : type === 'glide' ? {x: 2} : {scale: 1.08}}
      whileTap={{scale: 0.9}}
      transition={{duration: 0.36, ease: [0.16, 1, 0.3, 1]}}
    >
      {children}
    </motion.span>
  );
};

export const AnimatedCard: React.FC<{
  children: React.ReactNode;
  index?: number;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}> = ({children, index = 0, className = '', interactive = false, onClick}) => (
  <motion.div
    custom={index}
    variants={cardVariants}
    initial="hidden"
    animate="visible"
    whileHover={interactive ? {y: -3, transition: {duration: 0.2, ease: [0.16, 1, 0.3, 1]}} : undefined}
    whileTap={interactive ? {scale: 0.99} : undefined}
    onClick={onClick}
    className={`glass-panel transition-shadow duration-200 hover:shadow-[var(--shadow-glass-hover)] ${interactive ? 'cursor-pointer' : ''} ${className}`}
  >
    {children}
  </motion.div>
);

export const AnimatedPage: React.FC<{
  children: React.ReactNode;
  pageKey: string;
  className?: string;
}> = ({children, pageKey, className = ''}) => (
  <motion.div
    key={pageKey}
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    className={className}
  >
    {children}
  </motion.div>
);

export const AnimatedModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({open, onClose, title, children, maxWidthClass = 'max-w-lg'}) => {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
        >
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`relative z-10 w-full ${maxWidthClass} max-h-[88dvh] sm:max-h-[90vh] overflow-y-auto glass-panel-strong p-4 sm:p-6 pb-safe text-slate-900 dark:text-slate-100`}
          >
            {title && (
              <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-900/10 dark:border-white/10">
                <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <AnimatedIcon type="rotate">
                    <X className="h-4 w-4" />
                  </AnimatedIcon>
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const AnimatedSidebar: React.FC<{
  open: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  title?: string;
  widthClass?: string;
  children: React.ReactNode;
}> = ({open, onClose, side = 'right', title, widthClass = 'w-full max-w-md', children}) => {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title || 'Panel'}>
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          />
          <motion.aside
            variants={side === 'left' ? sidebarLeftVariants : sidebarRightVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`relative z-10 h-full ${widthClass} ${side === 'right' ? 'ml-auto' : 'mr-auto'} glass-panel-strong rounded-none flex flex-col text-slate-900 dark:text-slate-100`}
          >
            {title && (
              <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-900/10 dark:border-white/10">
                <h2 className="text-base font-semibold tracking-tight">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <AnimatedIcon type="rotate">
                    <X className="h-4 w-4" />
                  </AnimatedIcon>
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const AnimatedDropdown: React.FC<{
  open: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({open, children, className = ''}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        variants={dropdownVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`glass-panel-strong z-40 ${className}`}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export const AnimatedToast: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({toasts, onDismiss}) => (
  <div className="fixed bottom-[76px] md:bottom-4 right-3 sm:right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2rem)] pointer-events-none">
    <AnimatePresence initial={false}>
      {toasts.map((t) => (
        <motion.div
          key={t.id}
          layout
          variants={toastVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          role="status"
          aria-live="polite"
          className="pointer-events-auto glass-panel-strong p-3.5 flex items-start gap-3 text-slate-900 dark:text-slate-100"
        >
          <span
            className={`mt-0.5 shrink-0 h-6 w-6 rounded-lg inline-flex items-center justify-center ${
              t.type === 'success'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : t.type === 'error'
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
            }`}
          >
            {t.type === 'success' ? (
              <Check className="h-3.5 w-3.5" />
            ) : t.type === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : (
              <Info className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{t.title}</p>
            {t.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 p-0.5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

export const AnimatedCounter: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}> = ({value, prefix = '', suffix = '', decimals = 0, className = ''}) => {
  const [display, setDisplay] = React.useState(value);
  const prevRef = React.useRef(0);

  React.useEffect(() => {
    const start = prevRef.current;
    const end = value;
    const duration = 520;
    const startTime = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const formatted = display.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export const LoadingSpinner: React.FC<{label?: string; className?: string}> = ({
  label = 'Loading...',
  className = '',
}) => (
  <div className={`inline-flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300 ${className}`}>
    <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-accent)]" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

export const SuccessAnimation: React.FC<{title: string; subtitle?: string}> = ({title, subtitle}) => (
  <motion.div
    initial={{opacity: 0, scale: 0.92}}
    animate={{opacity: 1, scale: 1}}
    transition={SPRING_SNAPPY}
    className="flex flex-col items-center text-center py-6"
    role="status"
  >
    <div className="h-16 w-16 rounded-full bg-emerald-500/15 flex items-center justify-center mb-4">
      <svg className="h-9 w-9 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none">
        <motion.path
          d="M5 13l4 4L19 7"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{pathLength: 0}}
          animate={{pathLength: 1}}
          transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
        />
      </svg>
    </div>
    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    {subtitle && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md">{subtitle}</p>}
  </motion.div>
);

export const ErrorAnimation: React.FC<{message: string; className?: string}> = ({message, className = ''}) => (
  <motion.div
    initial={{opacity: 0, x: 0}}
    animate={{opacity: 1, x: [0, -6, 6, -4, 4, 0]}}
    transition={{duration: 0.36}}
    role="alert"
    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-700 dark:text-rose-300 ${className}`}
  >
    <AlertCircle className="h-4 w-4 shrink-0" />
    <span>{message}</span>
  </motion.div>
);
