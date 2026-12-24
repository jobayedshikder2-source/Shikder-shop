import React, {useRef, useState} from 'react';
import {motion, type HTMLMotionProps} from 'framer-motion';
import {Check, AlertCircle, Loader2} from 'lucide-react';
import {SPRING_SNAPPY} from './presets';

export type ButtonVariant = 'primary' | 'glass' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';
export type ButtonFeedbackState = 'idle' | 'loading' | 'success' | 'error';

export interface AnimatedButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  feedback?: ButtonFeedbackState;
  disableRipple?: boolean;
  fullWidth?: boolean;
}

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'btn-accent shadow-sm hover:shadow-md',
  glass:
    'glass-panel-subtle text-slate-900 dark:text-slate-100 hover:bg-white/75 dark:hover:bg-slate-800/75 border border-white/60 dark:border-white/15',
  ghost:
    'bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-900/6 dark:hover:bg-white/10',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 shadow-sm',
  outline:
    'bg-transparent border border-slate-300/90 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-white/40 dark:hover:bg-white/5',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-10 px-4.5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-sm gap-2.5 rounded-2xl',
  icon: 'h-10 w-10 rounded-xl justify-center',
};

export const AnimatedButton = React.forwardRef<HTMLButtonElement, AnimatedButtonProps>(
  (
    {
      children,
      className = '',
      variant = 'glass',
      size = 'md',
      loading = false,
      feedback = 'idle',
      disableRipple = false,
      fullWidth = false,
      onClick,
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const [ripples, setRipples] = useState<RippleItem[]>([]);
    const nextId = useRef(0);
    const isBusy = loading || feedback === 'loading';
    const isDisabled = disabled || isBusy;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) return;
      if (!disableRipple) {
        const rect = e.currentTarget.getBoundingClientRect();
        const rSize = Math.max(rect.width, rect.height);
        const id = ++nextId.current;
        setRipples((prev) => [
          ...prev.slice(-3),
          {id, x: e.clientX - rect.left - rSize / 2, y: e.clientY - rect.top - rSize / 2, size: rSize},
        ]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((item) => item.id !== id));
        }, 540);
      }
      onClick?.(e);
    };

    const effectiveVariant =
      feedback === 'success'
        ? 'bg-emerald-600 text-white hover:bg-emerald-600'
        : feedback === 'error'
          ? 'bg-rose-600 text-white hover:bg-rose-600'
          : variantClasses[variant];

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        onClick={handleClick}
        whileHover={isDisabled ? undefined : {scale: 1.025}}
        whileTap={isDisabled ? undefined : {scale: 0.96}}
        animate={feedback === 'error' ? {x: [0, -6, 6, -4, 4, 0]} : {x: 0}}
        transition={feedback === 'error' ? {duration: 0.34} : SPRING_SNAPPY}
        className={`relative overflow-hidden inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 select-none cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-55 disabled:cursor-not-allowed ${effectiveVariant} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {ripples.map((r) => (
          <span
            key={r.id}
            className="shikder-ripple"
            style={{width: r.size, height: r.size, left: r.x, top: r.y}}
            aria-hidden="true"
          />
        ))}
        {isBusy && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        {!isBusy && feedback === 'success' && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
        {!isBusy && feedback === 'error' && <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span className="relative z-[1] inline-flex items-center gap-inherit">{children}</span>
      </motion.button>
    );
  },
);
AnimatedButton.displayName = 'AnimatedButton';
