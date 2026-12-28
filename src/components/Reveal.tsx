import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { EASE_EDITORIAL } from '../lib/motion';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Scroll-triggered editorial reveal using unified Motion engine.
 * Uses viewport.amount="some" so tall/mobile sections never get stuck invisible.
 */
export function Reveal({ children, className = '', delayMs = 0 }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.58,
        delay: delayMs / 1000,
        ease: EASE_EDITORIAL,
      }}
      className={`reveal-section ${className}`}
    >
      {children}
    </motion.div>
  );
}
