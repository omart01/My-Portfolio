import { Fragment, useEffect, useRef, useState } from 'react';
import SideRays from './reactbits/SideRays';
import Lanyard from './reactbits/Lanyard';
import { site } from '../data/site';
import { buildCardFaces } from '../lib/cardFaces';
import { gsap, EASE, prefersReducedMotion } from '../lib/motion';

export default function Hero() {
  const root = useRef(null);
  const [faces, setFaces] = useState(null);
  const [grabbed, setGrabbed] = useState(false);

  useEffect(() => {
    let urls;
    buildCardFaces({ portrait: `${import.meta.env.BASE_URL}card/card-portrait.webp`, initials: site.initials, handle: site.handle, url: site.url })
      .then(f => {
        urls = f;
        setFaces(f);
      })
      .catch(() => setFaces({ front: `${import.meta.env.BASE_URL}card/card-portrait.webp` }));
    return () => urls && Object.values(urls).forEach(u => URL.revokeObjectURL(u));
  }, []);

  // Intro: lines rise out of masks, then copy and stats follow, numbers count up.
  useEffect(() => {
    const el = root.current;
    const counters = el.querySelectorAll('[data-count]');
    if (prefersReducedMotion()) {
      counters.forEach(c => (c.textContent = c.dataset.count));
      return undefined;
    }
    let ctx;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: EASE.out } });
        tl.to('[data-hero="badge"]', { autoAlpha: 1, y: 0, duration: 1 }, 0.15)
          .to('[data-hero="line"]', { y: 0, yPercent: 0, duration: 1.3, stagger: 0.035 }, 0.25)
          .to('[data-hero="fade"]', { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08 }, 0.75)
          .to('[data-hero="stat"]', { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.09 }, 0.9)
          .to('[data-hero="divider"]', { scaleY: 1, duration: 1, stagger: 0.09, ease: EASE.inOut }, 1);
        counters.forEach((c, i) => {
          const n = { v: 0 };
          tl.to(n, { v: +c.dataset.count, duration: 1.8, ease: 'power3.out', onUpdate: () => (c.textContent = Math.round(n.v)) }, 1 + i * 0.09);
        });
      }, el);
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__bg" aria-hidden="true">
        <SideRays rayColor1="#10b981" rayColor2="#6366f1" />
      </div>

      <div className="hero__inner">
        <div className="hero__copy">
          <p className="hero__badge" data-hero="badge">
            <span className="pulse" /> {site.available}
          </p>

          {/* 1. Headline */}
          <h1 className="hero__title" aria-label={site.headline}>
            {site.headline.split(' ').map((word, i) => (
              <Fragment key={i}>
                <span className="mask" aria-hidden="true">
                  <span className="mask__inner" data-hero="line">{word}</span>
                </span>{' '}
              </Fragment>
            ))}
          </h1>

          {/* 2. Subtitle */}
          {site.subtitle && (
            <p className="hero__sub" data-hero="fade">
              {site.subtitle}
            </p>
          )}

          {/* 3. Experience | Projects | Clients */}
          <ul className="stats">
            {site.stats.map((s, i) => (
              <li key={s.label} className="stats__item">
                {i > 0 && <span className="stats__divider" data-hero="divider" aria-hidden="true" />}
                <div data-hero="stat">
                  <strong className="stats__value">
                    <span data-count={s.value}>0</span>
                    <span className="stats__suffix">{s.suffix}</span>
                  </strong>
                  <span className="stats__label">{s.label}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* 4. Lanyard */}
        <div className="hero__lanyard" onPointerDown={() => setGrabbed(true)}>
          {faces && (
            <Lanyard
              frontImage={faces.front}
              backImage={faces.back}
              strapImage={faces.strap}
              size={0.5}
              anchor="center"
            />
          )}
          <span className={`hero__hint${grabbed ? ' is-hidden' : ''}`} aria-hidden="true">
            Grab the card
          </span>
        </div>
      </div>

      <a href="#work" className="hero__scroll" data-hero="fade" aria-label="Scroll to work">
        <span />
      </a>
    </section>
  );
}
