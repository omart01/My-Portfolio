import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import HELLO from '../data/hello';

/*
 * Starting screen, shown over the hero before the portfolio opens.
 * The lanyard behind it stays live; pulling it (see App) opens the portfolio.
 * The greeting is written like Apple's "hello" (motion after Framer's AppleHelloEffect),
 * it holds, then it fades into the next language.
 */

const GREETINGS = [
  { text: 'Hello, Omar here', lang: 'en' },
  { text: 'مرحبًا، عمر هنا', lang: 'ar' },
  { text: 'Hola, Omar aquí', lang: 'es' }
];
const ALL = Object.values(HELLO);
const W = Math.max(...ALL.map(g => g.w));
const TOP = Math.max(...ALL.map(g => g.y)); // greetings share one baseline
const H = TOP + Math.max(...ALL.map(g => g.h - g.y));

export default function Onboarding({ hand, leaving, onEnter, onDone }) {
  const root = useRef(null);
  const ink = useRef(null);
  const [index, setIndex] = useState(0);
  const greeting = GREETINGS[index];
  const art = HELLO[greeting.lang];
  const reduce = prefersReducedMotion();

  // Write one greeting, hold, dissolve, then move to the next language.
  useEffect(() => {
    if (reduce || leaving) return undefined;
    const g = ink.current;
    const paths = [...g.querySelectorAll('path')];
    const lens = paths.map(p => p.getTotalLength());
    // Motion from Framer's AppleHelloEffect: each stroke draws with ease-in-out while fading in
    // (Apple's pace: "h" 0.8s, "ello" 2.8s), the next starting 0.1s before the last one ends.
    const tl = gsap.timeline({ delay: index === 0 ? 0.5 : 0.15, onComplete: () => setIndex(i => (i + 1) % GREETINGS.length) });
    tl.set(g, { autoAlpha: 1 });
    let at = 0;
    paths.forEach((p, i) => {
      const dur = 0.12 + lens[i] / 1900; // ~2x faster than Apple's pace
      gsap.set(p, { strokeDasharray: lens[i] + 1, strokeDashoffset: lens[i] + 1, opacity: 0 });
      tl.to(p, { strokeDashoffset: 0, duration: dur, ease: 'sine.inOut' }, at)
        .to(p, { opacity: 1, duration: Math.min(0.35, dur / 2), ease: 'none' }, at);
      at += dur - 0.05;
    });
    tl.to(g, { autoAlpha: 0, duration: 0.35, ease: 'power1.inOut' }, '+=0.7');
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
      <svg className="hello" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={greeting.text} lang={greeting.lang}>
        <g
          ref={ink}
          key={greeting.lang}
          className="hello__ink"
          transform={`translate(${(W - art.w) / 2} ${TOP - art.y})`}
          style={reduce ? undefined : { opacity: 0 }}
        >
          {art.p.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
      <p className="onboarding__hint">Grab the lanyard.</p>
    </div>
  );
}
