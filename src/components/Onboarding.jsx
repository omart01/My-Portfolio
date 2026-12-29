import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import HELLO from '../data/hello';

/*
 * Starting screen: "Hello, Omar here" is written once, like Apple's "hello"
 * (motion after Framer's AppleHelloEffect), and the hero follows on its own.
 * Enter, Space or a click goes straight there.
 */
export default function Onboarding({ ready, leaving, onWritten, onDone }) {
  const root = useRef(null);
  const ink = useRef(null);
  const reduce = prefersReducedMotion();

  useEffect(() => {
    if (!ready || leaving) return undefined;
    if (reduce) {
      const t = setTimeout(onWritten, 1200);
      return () => clearTimeout(t);
    }
    const paths = [...ink.current.querySelectorAll('path')];
    const tl = gsap.timeline({ delay: 0.25, onComplete: onWritten });
    tl.set(ink.current, { autoAlpha: 1 });
    // Each stroke draws with ease-in-out while fading in, the next starting just before the last one ends.
    let at = 0;
    paths.forEach(p => {
      const length = p.getTotalLength();
      const dur = 0.12 + length / 1900; // ~2x faster than Apple's pace
      gsap.set(p, { strokeDasharray: length + 1, strokeDashoffset: length + 1, opacity: 0 });
      tl.to(p, { strokeDashoffset: 0, duration: dur, ease: 'sine.inOut' }, at)
        .to(p, { opacity: 1, duration: Math.min(0.35, dur / 2), ease: 'none' }, at);
      at += dur - 0.05;
    });
    tl.to({}, { duration: 0.6 }); // a moment to read it
    return () => tl.kill();
  }, [ready, leaving, reduce, onWritten]);

  // Leave: the greeting dissolves upward while the hero comes in underneath.
  useEffect(() => {
    if (!leaving) return undefined;
    const tween = gsap.to(root.current, {
      autoAlpha: 0,
      y: -24,
      filter: 'blur(12px)',
      duration: reduce ? 0.01 : 0.6,
      ease: 'power2.in',
      onComplete: onDone
    });
    return () => tween.kill();
  }, [leaving, reduce, onDone]);

  useEffect(() => {
    const onKey = e => (e.key === 'Enter' || e.key === ' ') && onWritten();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onWritten]);

  return (
    <div className="onboarding" ref={root} onClick={onWritten}>
      <svg className="hello" viewBox={`0 0 ${HELLO.w} ${HELLO.h}`} role="img" aria-label="Hello, Omar here">
        <g ref={ink} className="hello__ink" style={reduce ? undefined : { opacity: 0 }}>
          {HELLO.p.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
    </div>
  );
}
