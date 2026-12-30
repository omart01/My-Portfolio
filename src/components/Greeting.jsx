import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import HELLO from '../data/hello';

/*
 * "hello, Omar here", written stroke by stroke like Apple's "hello" (motion after Framer's AppleHelloEffect).
 * As the Mac's screensaver it is written, rests, fades and is written again while `playing`.
 */
export default function Greeting({ playing = true }) {
  const ink = useRef(null);
  const story = useRef(null);
  const still = prefersReducedMotion();

  useEffect(() => {
    if (still) return undefined;
    const paths = [...ink.current.querySelectorAll('path')];
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 });
    // Each stroke draws with ease-in-out while fading in, the next starting just before the last one ends.
    let at = 0;
    paths.forEach(p => {
      const length = p.getTotalLength();
      const dur = 0.12 + length / 1900;
      tl.fromTo(p, { strokeDasharray: length + 1, strokeDashoffset: length + 1 }, { strokeDashoffset: 0, duration: dur, ease: 'sine.inOut' }, at)
        .fromTo(p, { opacity: 0 }, { opacity: 1, duration: Math.min(0.35, dur / 2), ease: 'none' }, at);
      at += dur - 0.05;
    });
    tl.to(ink.current, { opacity: 0, duration: 1.4, ease: 'sine.inOut' }, at + 9);
    story.current = tl;
    return () => tl.kill();
  }, [still]);

  useEffect(() => {
    story.current?.paused(!playing);
  }, [playing]);

  return (
    <svg className="hello" viewBox={`0 0 ${HELLO.w} ${HELLO.h}`} role="img" aria-label="hello, Omar here">
      <g ref={ink} className="hello__ink">
        {HELLO.p.map((d, i) => (
          <path key={i} d={d} style={still ? undefined : { opacity: 0 }} />
        ))}
      </g>
    </svg>
  );
}
