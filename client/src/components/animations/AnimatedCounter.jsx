import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

export function AnimatedCounter({
  to,
  from = 0,
  duration = 1.6,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(shouldReduceMotion ? to : from);
  const currentValueRef = useRef(shouldReduceMotion ? to : from);

  useEffect(() => {
    if (!isInView) return;

    if (shouldReduceMotion) {
      currentValueRef.current = to;
      setDisplayValue(to);
      return;
    }

    const startValue = currentValueRef.current;
    const controls = animate(startValue, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate(latest) {
        currentValueRef.current = latest;
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();
  }, [isInView, to, duration, shouldReduceMotion]);

  const formatted = Number(displayValue).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
