import { motion, useReducedMotion } from 'framer-motion';

export function FloatingPanel({
  children,
  className = '',
  floatDistance = 6,
  duration = 6,
  variant = 'light',
  animateFloat = true,
}) {
  const shouldReduceMotion = useReducedMotion();
  const baseSurface = variant === 'dark' ? 'glass-panel-dark' : 'glass-panel';

  return (
    <motion.div
      animate={
        shouldReduceMotion || !animateFloat
          ? undefined
          : { y: [0, -floatDistance, 0] }
      }
      transition={
        shouldReduceMotion || !animateFloat
          ? undefined
          : {
              duration,
              repeat: Infinity,
              ease: 'easeInOut',
            }
      }
      className={`${baseSurface} rounded-3xl shadow-xl ${className}`}
    >
      {children}
    </motion.div>
  );
}
