import type { Transition, Variants } from 'motion/react';

/**
 * Unified editorial motion curves & timings for HUMAN ERROR.
 * Calm, deliberate, weighted — echoing page-turn and camera dolly pacing.
 */
export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
export const EASE_EXIT = [0.4, 0, 1, 1] as const;

export const TRANSITION_EDITORIAL: Transition = {
  duration: 0.62,
  ease: EASE_EDITORIAL,
};

export const TRANSITION_PAGE_ENTER: Transition = {
  duration: 0.34,
  ease: EASE_EDITORIAL,
};

export const TRANSITION_PAGE_EXIT: Transition = {
  duration: 0.16,
  ease: EASE_EXIT,
};

export const TRANSITION_DRAWER: Transition = {
  duration: 0.32,
  ease: EASE_EDITORIAL,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_PAGE_ENTER,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: TRANSITION_PAGE_EXIT,
  },
};

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_EDITORIAL,
  },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.04,
    },
  },
};

export const heroLineVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.72,
      ease: EASE_EDITORIAL,
    },
  },
};
