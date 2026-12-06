// Shared motion system: one smooth-scroll engine and one set of eases/durations,
// so every animation on the page moves with the same feel.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export const EASE = {
  out: 'expo.out', // entrances
  inOut: 'power3.inOut', // moves between two states
  soft: 'power2.out' // small UI feedback
};
export const DUR = { fast: 0.5, base: 1.1, slow: 1.6 };

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({
    duration: 1.15,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo-out: fast start, long glide
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4
  });
  // Drive Lenis from GSAP's ticker so scroll and ScrollTrigger animations share one frame clock.
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export const getLenis = () => lenis;

export function scrollToTarget(target) {
  if (lenis) lenis.scrollTo(target, { offset: -20, duration: 1.4 });
  else document.querySelector(target)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export { gsap, ScrollTrigger };
