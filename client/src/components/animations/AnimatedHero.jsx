import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export function AnimatedHero({
  imageSrc,
  imageAlt,
  children,
  className = '',
  id = 'hero',
}) {
  const containerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.15]);

  return (
    <section
      id={id}
      ref={containerRef}
      className={`relative min-h-screen w-full overflow-hidden flex flex-col justify-center bg-forest-950 ${className}`}
    >
      {/* Slowly zooming + parallaxed hero backdrop */}
      <motion.div
        style={shouldReduceMotion ? undefined : { y: backgroundY }}
        className="absolute inset-0 -top-10 -bottom-10 will-change-transform"
      >
        <motion.img
          src={imageSrc}
          alt={imageAlt}
          initial={shouldReduceMotion ? { scale: 1 } : { scale: 1.14 }}
          animate={
            shouldReduceMotion
              ? { scale: 1 }
              : { scale: [1.12, 1.03, 1.07] }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  duration: 22,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }
          }
          className="h-full w-full object-cover object-center"
        />
      </motion.div>

      {/* Atmospheric layered gradients */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(15,36,25,0.62) 0%, rgba(15,36,25,0.34) 44%, rgba(15,36,25,0.84) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 35%, rgba(212,185,150,0.14), transparent 55%)',
        }}
      />

      {/* Foreground hero content */}
      <motion.div
        style={shouldReduceMotion ? undefined : { opacity: contentOpacity }}
        className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:pt-32 sm:pb-20"
      >
        {children}
      </motion.div>
    </section>
  );
}
