import React, { forwardRef } from 'react';
import { motion, HTMLMotionProps } from 'motion/react';

export interface PageTransitionProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition = forwardRef<HTMLDivElement, PageTransitionProps>(
  ({ children, className, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={className}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] as const }}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

PageTransition.displayName = 'PageTransition';