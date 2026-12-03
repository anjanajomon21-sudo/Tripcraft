import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export function ParallaxSection({
  children,
  speed = 60,
  className = '',
  innerClassName = '',
}) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-speed, speed]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={shouldReduceMotion ? undefined : { y }}
        className={`will-change-transform ${innerClassName}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
