import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';

/*
 * Starting screen, shown over the hero before the portfolio opens.
 * The lanyard behind it stays live; pulling it (see App) opens the portfolio.
 * The greeting is written on like Apple's "hello": a soft edge sweeps along the line in
 * reading direction, it holds, then it dissolves into the next language.
 */

const GREETINGS = [
  { text: 'Hello, Omar here', lang: 'en' },
  { text: 'مرحبًا، عمر هنا', lang: 'ar', rtl: true },
  { text: 'Hola, Omar aquí', lang: 'es' }
];
const W = 1200;
const H = 240;

export default function Onboarding({ hand, leaving, onEnter, onDone }) {
  const root = useRef(null);
  const text = useRef(null);
  const wipe = useRef(null);
  const [index, setIndex] = useState(0);
  const greeting = GREETINGS[index];
  const reduce = prefersReducedMotion();

  // Write one greeting on, hold, dissolve, then move to the next language.
  useEffect(() => {
    if (reduce || leaving) return undefined;
    const el = text.current;
    const tl = gsap.timeline({ delay: index === 0 ? 0.9 : 0.15, onComplete: () => setIndex(i => (i + 1) % GREETINGS.length) });
    tl.set(el, { autoAlpha: 1, y: 6, filter: 'blur(0px)' })
      .set(wipe.current, { attr: { x: -W - 100 } })
      .to(wipe.current, { attr: { x: 120 }, duration: 2.3, ease: 'power1.inOut' }, 0)
      .to(el, { y: 0, duration: 2.3, ease: 'power3.out' }, 0)
      .to(el, { autoAlpha: 0, y: -10, filter: 'blur(10px)', duration: 0.9, ease: 'power2.in' }, '+=1.8');
    return () => tl.kill();
  }, [index, leaving, reduce]);

  // Leave: the screen dissolves upward, then the portfolio takes over.
  useEffect(() => {
    if (!leaving) return undefined;
    const tween = gsap.to(root.current, {
      autoAlpha: 0,
      y: -24,
      filter: 'blur(12px)',
      duration: reduce ? 0.01 : 0.7,
      ease: 'power2.in',
      onComplete: onDone
    });
    return () => tween.kill();
  }, [leaving, reduce, onDone]);

  // Keyboard fallback for the drag gesture.
  useEffect(() => {
    const onKey = e => (e.key === 'Enter' || e.key === ' ') && onEnter();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEnter]);

  return (
    <div className={`onboarding${hand ? ` is-${hand}` : ''}`} ref={root}>
      <svg className="hello" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={GREETINGS[0].text}>
        <defs>
          <linearGradient id="hello-edge" x1="0" x2={W * 2} gradientUnits="userSpaceOnUse">
            <stop offset="0.47" stopColor="#fff" />
            <stop offset="0.52" stopColor="#000" />
          </linearGradient>
          <mask id="hello-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <g transform={greeting.rtl ? `matrix(-1 0 0 1 ${W} 0)` : undefined}>
              <rect ref={wipe} x={reduce ? 120 : -W - 100} y="0" width={W * 2} height={H} fill="url(#hello-edge)" />
            </g>
          </mask>
        </defs>
        <text
          ref={text}
          key={greeting.lang}
          className={`hello__text hello__text--${greeting.lang}`}
          x={W / 2}
          y={H * 0.66}
          textAnchor="middle"
          direction={greeting.rtl ? 'rtl' : 'ltr'}
          lang={greeting.lang}
          mask="url(#hello-mask)"
          style={reduce ? undefined : { opacity: 0 }}
        >
          {greeting.text}
        </text>
      </svg>
      <p className="onboarding__hint">Grab the lanyard.</p>
    </div>
  );
}
