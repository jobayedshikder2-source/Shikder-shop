import type {Transition, Variants} from 'framer-motion';

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 30,
  mass: 0.75,
};

export const SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const EASE_OUT_EXPO: Transition = {
  duration: 0.28,
  ease: [0.16, 1, 0.3, 1],
};

export const EASE_FAST: Transition = {
  duration: 0.16,
  ease: [0.16, 1, 0.3, 1],
};

export const pageVariants: Variants = {
  initial: {opacity: 0, y: 12},
  animate: {opacity: 1, y: 0, transition: {duration: 0.26, ease: [0.16, 1, 0.3, 1]}},
  exit: {opacity: 0, y: -8, transition: {duration: 0.16, ease: [0.4, 0, 1, 1]}},
};

export const cardVariants: Variants = {
  hidden: {opacity: 0, y: 14},
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      delay: Math.min(index * 0.04, 0.24),
      ease: [0.16, 1, 0.3, 1],
    },
  }),
};

export const overlayVariants: Variants = {
  hidden: {opacity: 0},
  visible: {opacity: 1, transition: {duration: 0.18}},
  exit: {opacity: 0, transition: {duration: 0.14}},
};

export const modalVariants: Variants = {
  hidden: {opacity: 0, scale: 0.95, y: 12},
  visible: {opacity: 1, scale: 1, y: 0, transition: SPRING_SNAPPY},
  exit: {opacity: 0, scale: 0.96, y: 8, transition: {duration: 0.14}},
};

export const dropdownVariants: Variants = {
  hidden: {opacity: 0, y: -6, scale: 0.97},
  visible: {opacity: 1, y: 0, scale: 1, transition: {duration: 0.16, ease: [0.16, 1, 0.3, 1]}},
  exit: {opacity: 0, y: -4, scale: 0.97, transition: {duration: 0.12}},
};

export const toastVariants: Variants = {
  hidden: {opacity: 0, x: 48, scale: 0.95},
  visible: {opacity: 1, x: 0, scale: 1, transition: SPRING_SNAPPY},
  exit: {opacity: 0, x: 36, scale: 0.95, transition: {duration: 0.15}},
};

export const sidebarLeftVariants: Variants = {
  hidden: {x: '-100%'},
  visible: {x: 0, transition: {duration: 0.28, ease: [0.16, 1, 0.3, 1]}},
  exit: {x: '-100%', transition: {duration: 0.2, ease: [0.4, 0, 1, 1]}},
};

export const sidebarRightVariants: Variants = {
  hidden: {x: '100%'},
  visible: {x: 0, transition: {duration: 0.28, ease: [0.16, 1, 0.3, 1]}},
  exit: {x: '100%', transition: {duration: 0.2, ease: [0.4, 0, 1, 1]}},
};
