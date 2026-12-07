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

  // Intro: the kicker floats in; the headline is animated by SplitText.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: EASE.out } })
        .to('[data-hero="badge"]', { autoAlpha: 1, y: 0, duration: 1.1 }, 0.2)
        .to('[data-hero="fade"]', { autoAlpha: 1, y: 0, duration: 1.2 }, 1.4);
    }, root);
    return () => ctx.revert();
  }, []);

  // Liquid glass: the light hotspot follows the pointer across the kicker.
  const moveGlare = e => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <section className="hero" id="top" ref={root}>
      {/* Refraction map for the liquid-glass kicker (applied where the browser supports SVG backdrop filters). */}
      <svg className="sr-only" aria-hidden="true" focusable="false">
        <filter id="liquid-glass" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="4" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="22" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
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
            size={wide ? 0.31 : 0.3}
            strapLength={wide ? 0.2 : 0.35}
            anchor="center"
          />
        )}
      </div>
      <HangingIcons wide={wide} />

      {/* Bottom: kicker + headline */}
      <div className="hero__copy">
        <p className="hero__badge glass" data-hero="badge" onPointerMove={moveGlare}>
          <span className="glass__refract" aria-hidden="true" />
          <span className="pulse" />
          <span className="glass__label">{site.available}</span>
        </p>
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
