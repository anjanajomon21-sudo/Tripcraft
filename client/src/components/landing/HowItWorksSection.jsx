import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  RevealOnScroll,
  SmoothScrollSection,
  StaggerContainer,
  StaggerItem,
} from '../animations';
import { HOW_IT_WORKS_STEPS } from '../../data/sampleDestinations';

export function HowItWorksSection({ onExploreClick }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <SmoothScrollSection
      id="how-it-works"
      ariaLabelledBy="how-it-works-heading"
      className="py-20 sm:py-28 bg-offwhite"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealOnScroll direction="up" className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-forest-700">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-forest-950 tracking-tight"
          >
            From rough idea to an effortless route in four steps.
          </h2>
          <p className="mt-4 text-base text-forest-900/75 leading-relaxed">
            Built to respect both your curiosity and your clock—balancing scenic stops, dining,
            budget limits, and real road geography.
          </p>
        </RevealOnScroll>

        <StaggerContainer
          staggerDelay={0.1}
          className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {HOW_IT_WORKS_STEPS.map((item) => (
            <StaggerItem key={item.step}>
              <div className="h-full rounded-3xl bg-white border border-sand-200/85 p-6 sm:p-7 shadow-sm hover:shadow-lg transition-shadow duration-300 flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center justify-center rounded-2xl bg-forest-800 text-sand-200 font-display text-2xl font-semibold w-12 h-12 shadow-sm">
                    {item.step}
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-semibold text-forest-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-forest-900/75 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 h-[2px] w-12 rounded-full bg-sand-300" />
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <RevealOnScroll direction="up" delay={0.15} className="mt-12 flex justify-center">
          <motion.button
            type="button"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.04, y: -2 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={onExploreClick}
            className="inline-flex items-center gap-2.5 rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-7 py-3.5 text-sm font-semibold shadow-md transition-colors cursor-pointer"
          >
            Explore Sample Destinations
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </RevealOnScroll>
      </div>
    </SmoothScrollSection>
  );
}
