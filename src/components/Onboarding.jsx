import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import HELLO from '../data/hello';

/*
 * Starting screen, shown over the hero before the portfolio opens.
 * The lanyard behind it stays live; pulling it (see App) opens the portfolio.
 * The greeting is written like Apple's "hello": one pen line traced stroke by stroke at an
 * even speed, it holds, then it dissolves into the next language.
 */

const GREETINGS = [
  { text: 'Hello, Omar here', lang: 'en' },
  { text: 'مرحبًا، عمر هنا', lang: 'ar' },
  { text: 'Hola, Omar aquí', lang: 'es' }
];
const W = Math.max(...Object.values(HELLO).map(g => g.w));
const H = Math.max(...Object.values(HELLO).map(g => g.h));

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
    const total = lens.reduce((a, b) => a + b, 0);
    const pen = gsap.timeline({ paused: true });
    paths.forEach((p, i) => {
      gsap.set(p, { strokeDasharray: lens[i] + 1, strokeDashoffset: lens[i] + 1, opacity: 0 });
      pen.set(p, { opacity: 1 }).to(p, { strokeDashoffset: 0, duration: lens[i] / total, ease: 'none' });
    });
    const tl = gsap.timeline({ delay: index === 0 ? 0.9 : 0.2, onComplete: () => setIndex(i => (i + 1) % GREETINGS.length) });
    tl.set(g, { autoAlpha: 1, filter: 'blur(0px)', y: 0 })
      .to(pen, { progress: 1, duration: 3.2, ease: 'power1.inOut' })
      .to(g, { autoAlpha: 0, y: -8, filter: 'blur(8px)', duration: 0.8, ease: 'power2.in' }, '+=1.6');
    return () => {
      tl.kill();
      pen.kill();
    };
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
          strokeWidth={art.s * 0.85}
          transform={`translate(${(W - art.w) / 2} ${(H - art.h) / 2})`}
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
