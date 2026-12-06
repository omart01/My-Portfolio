import { useEffect, useRef, useState } from 'react';
import { site } from '../data/site';
import { getLenis, gsap, EASE, prefersReducedMotion } from '../lib/motion';

const links = [
  ['Work', '#work'],
  ['About', '#about'],
  ['Services', '#services']
];

export default function Nav() {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);

  // Hide on scroll down, reveal on scroll up; glass background once past the top.
  useEffect(() => {
    const el = ref.current;
    let last = 0;
    const onScroll = y => {
      el.classList.toggle('is-scrolled', y > 40);
      if (Math.abs(y - last) < 6) return;
      el.classList.toggle('is-tucked', y > last && y > 160 && !el.classList.contains('is-open'));
      last = y;
    };
    const lenis = getLenis();
    if (lenis) {
      const h = ({ scroll }) => onScroll(scroll);
      lenis.on('scroll', h);
      return () => lenis.off('scroll', h);
    }
    const h = () => onScroll(window.scrollY);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(ref.current, { yPercent: -100, autoAlpha: 0, duration: 1.2, ease: EASE.out, delay: 0.1, clearProps: 'transform' });
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const lenis = getLenis();
    if (open) lenis?.stop();
    else lenis?.start();
  }, [open]);

  return (
    <header className={`nav${open ? ' is-open' : ''}`} ref={ref}>
      <a className="nav__logo" href="#top" onClick={() => setOpen(false)}>
        {site.name}
        <span>.</span>
      </a>
      <button
        className="nav__toggle"
        aria-expanded={open}
        aria-controls="nav-links"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(o => !o)}
      >
        <span />
        <span />
      </button>
      <nav className="nav__links" id="nav-links">
        {links.map(([label, href]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a href="#contact" className="btn btn--small" onClick={() => setOpen(false)} data-magnetic>
          Let's talk
        </a>
      </nav>
    </header>
  );
}
