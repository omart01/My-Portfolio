import { useEffect, useRef, useState } from 'react';
import SideRays from './reactbits/SideRays';
import Lanyard from './reactbits/Lanyard';
import SplitText from './reactbits/SplitText';
import HangingIcons from './HangingIcons';
import { site } from '../data/site';
import { buildCardFaces } from '../lib/cardFaces';
import { gsap, EASE, prefersReducedMotion } from '../lib/motion';

export default function Hero() {
  const root = useRef(null);
  const [faces, setFaces] = useState(null);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 901px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const onChange = e => setWide(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let urls;
    buildCardFaces({
      portrait: `${import.meta.env.BASE_URL}card/card-portrait.webp`,
      strapLogo: `${import.meta.env.BASE_URL}brand/logo-white.png`,
      initials: site.initials,
      quote: site.cardQuote,
      role: site.cardRole,
      handle: site.handle,
      url: site.url
    })
      .then(f => {
        urls = f;
        setFaces(f);
      })
      .catch(() => setFaces({ front: `${import.meta.env.BASE_URL}card/card-portrait.webp` }));
    return () => urls && Object.values(urls).forEach(u => URL.revokeObjectURL(u));
  }, []);

  // Intro: the headline is animated by SplitText; the scroll cue fades in after it.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: EASE.out } })
        .to('[data-hero="fade"]', { autoAlpha: 1, y: 0, duration: 1.2 }, 1.4);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__bg" aria-hidden="true">
        <SideRays rayColor1="#10b981" rayColor2="#6366f1" />
      </div>

      {/* Top: lanyard (canvas spans the hero so the card never clips) + hanging tools */}
      <div className="hero__lanyard">
        {faces && (
          <Lanyard
            frontImage={faces.front}
            backImage={faces.back}
            strapImage={faces.strap}
            clipImage={`${import.meta.env.BASE_URL}brand/logo-white.png`}
            clipImageScale={0.82}
            metal="graphite"
            size={wide ? 0.4 : 0.34}
            strapLength={wide ? 0.26 : 0.38}
            damping={0.68}
            elasticity={0.32}
            breeze={0.35}
            anchor="center"
          />
        )}
      </div>
      <HangingIcons wide={wide} />

      {/* Bottom: headline */}
      <div className="hero__copy">
        <SplitText
          tag="h1"
          text={site.headline}
          className="hero__title"
          splitType="chars"
          delay={22}
          duration={1.1}
          ease="expo.out"
          from={{ opacity: 0, y: 60 }}
          to={{ opacity: 1, y: 0 }}
          trigger="load"
          textAlign="center"
        />
        {site.subtitle && (
          <p className="hero__sub" data-hero="fade">
            {site.subtitle}
          </p>
        )}
      </div>

      <a href="#work" className="hero__scroll" data-hero="fade" aria-label="Scroll to work">
        <span />
      </a>
    </section>
  );
}
