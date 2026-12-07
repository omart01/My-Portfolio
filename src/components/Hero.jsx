import { useEffect, useRef, useState } from 'react';
import SideRays from './reactbits/SideRays';
import Lanyard from './reactbits/Lanyard';
import SplitText from './reactbits/SplitText';
import HangingIcons from './HangingIcons';
import { site } from '../data/site';
import { buildCardFaces } from '../lib/cardFaces';
import { gsap, EASE, prefersReducedMotion } from '../lib/motion';

const useMedia = query => {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = e => setMatch(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return match;
};

// `entered`: false while the onboarding screen is up; the headline and icons enter once it is true.
export default function Hero({ entered = true, onLanyard }) {
  const root = useRef(null);
  const [faces, setFaces] = useState(null);
  const wide = useMedia('(min-width: 901px)');
  const short = useMedia('(max-height: 800px)'); // shorter laptop screens: smaller card so it clears the copy
  const mid = useMedia('(max-width: 1100px)'); // copy stacks here, so the card has less room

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

  // Intro: the headline is animated by SplitText; the body copy fades in after it.
  useEffect(() => {
    if (!entered || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: EASE.out } })
        .to('[data-hero="intro"]', { autoAlpha: 1, y: 0, duration: 1.1 }, 0.1)
        .to('[data-hero="fade"]', { autoAlpha: 1, y: 0, duration: 1.2 }, 1.4);
    }, root);
    return () => ctx.revert();
  }, [entered]);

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
            size={wide ? (mid ? (short ? 0.36 : 0.4) : short ? 0.42 : 0.5) : short ? 0.35 : 0.39}
            strapLength={wide ? 0.15 : 0.28}
            damping={0.68}
            elasticity={0.32}
            breeze={0.35}
            anchor="center"
            onInteract={onLanyard}
          />
        )}
      </div>
      {entered && <HangingIcons wide={wide} />}

      {/* Bottom: headline on the left, body copy on the right */}
      {entered && (
        <div className="hero__copy">
          <div className="hero__lead">
            {site.intro && (
              <p className="hero__intro" data-hero="intro">
                {site.intro}
              </p>
            )}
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
              textAlign="left"
            />
          </div>
          {site.subtitle && (
            <p className="hero__sub" data-hero="fade">
              {site.subtitle}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
