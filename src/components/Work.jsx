import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { projects } from '../data/work';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion';
import SplitText from './reactbits/SplitText';
import SpecularButton from './reactbits/SpecularButton';

/*
 * "Selected Works": one featured project at a time, sitting directly on the page (no card).
 * Left: icon, name, description, CTA. Centre: device mockups (focal point). Right: tags / metadata.
 * Below: Previous / Next, App | Web filter and app-icon thumbnails.
 * Switching plays an out → swap → in sequence; swipe and arrow keys also switch.
 */

const META = ['Type', 'Industry', 'Country'];
// Shared SpecularButton look (React Bits config), tuned per use with size/radius.
const SPEC = {
  tint: '#ffffff',
  tintOpacity: 0.04,
  textColor: '#f5f5f5',
  lineColor: '#ffffff',
  baseColor: '#525252',
  intensity: 1,
  idleIntensity: 0.35,
  shineSize: 10,
  shineFade: 34,
  thickness: 1.2,
  glow: 1,
  followMouse: true,
  proximity: 250
};

const BASE = import.meta.env.BASE_URL;

// Placeholder screen: tinted gradient + skeleton UI. Swap for a real <img> per project later.
function Screen({ kind }) {
  return (
    <div className={`screen screen--${kind}`}>
      <span className="screen__bar" />
      <span className="screen__hero" />
      <span className="screen__line" />
      <span className="screen__line screen__line--short" />
      <span className="screen__grid">
        <i /><i /><i /><i />
      </span>
    </div>
  );
}

function Phone({ back }) {
  return (
    <div className={`phone-slot${back ? ' phone-slot--back' : ''}`}>
      <div className="phone" data-w="device">
        <div className="phone__screen">
          <Screen kind="app" />
          <span className="phone__island" />
        </div>
      </div>
    </div>
  );
}

function Laptop() {
  return (
    <div className="laptop" data-w="device">
      <div className="laptop__lid">
        <div className="laptop__screen">
          <Screen kind="web" />
          <span className="laptop__notch" />
        </div>
      </div>
      <div className="laptop__base" />
    </div>
  );
}

export default function Work() {
  const root = useRef(null);
  const card = useRef(null);
  const stage = useRef(null);
  const busy = useRef(false);
  const [type, setType] = useState('app');
  const [shown, setShown] = useState(projects[0].id);
  const reduce = prefersReducedMotion();

  const list = projects.filter(p => p.type === type);
  const project = projects.find(p => p.id === shown);

  // Play the outgoing animation, then swap content (the incoming animation runs in the layout effect).
  const go = (id, nextType = type) => {
    if (id === shown || busy.current) return;
    const swap = () => {
      setType(nextType);
      setShown(id);
    };
    if (reduce) return swap();
    busy.current = true;
    gsap
      .timeline({ onComplete: swap })
      .to(card.current.querySelectorAll('[data-w="text"]'), { y: -14, autoAlpha: 0, duration: 0.28, stagger: 0.03, ease: 'power2.in' }, 0)
      .to(card.current.querySelectorAll('[data-w="device"]'), { x: -40, y: 10, autoAlpha: 0, rotate: -3, duration: 0.4, stagger: 0.05, ease: 'power2.in' }, 0)
      .to(card.current.querySelectorAll('[data-w="tag"]'), { autoAlpha: 0, duration: 0.2 }, 0);
  };

  const step = dir => {
    const i = list.findIndex(p => p.id === shown);
    go(list[(i + dir + list.length) % list.length].id);
  };

  // Incoming animation for the newly shown project.
  useLayoutEffect(() => {
    const el = card.current;
    if (reduce || !el) return undefined;
    const tl = gsap.timeline({ onComplete: () => (busy.current = false) });
    tl.fromTo(el.querySelectorAll('[data-w="device"]'), { x: 60, y: 30, autoAlpha: 0, rotate: 4 }, { x: 0, y: 0, autoAlpha: 1, rotate: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0)
      .fromTo(el.querySelectorAll('[data-w="text"]'), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, 0.08)
      .fromTo(el.querySelectorAll('[data-w="tag"]'), { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 0.25);
    return () => tl.kill();
  }, [shown, reduce]);

  // Section reveal on scroll (the title reveals itself via SplitText).
  useEffect(() => {
    if (reduce) return undefined;
    const tween = gsap.from(root.current.querySelectorAll('[data-reveal]'), {
      y: 60,
      autoAlpha: 0,
      duration: 1.2,
      stagger: 0.1,
      ease: 'expo.out',
      scrollTrigger: { trigger: root.current, start: 'top 70%', once: true }
    });
    ScrollTrigger.refresh();
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [reduce]);

  // Gentle tilt of the mockups toward the pointer.
  useEffect(() => {
    if (reduce || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const el = stage.current;
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    const move = e => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
    };
    const leave = () => (rx(0), ry(0));
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  });

  // Arrow keys while the section is on screen; horizontal swipe on the card.
  useEffect(() => {
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    io.observe(card.current);
    const key = e => {
      if (!visible) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    let x0 = null;
    const down = e => (x0 = e.pointerType === 'mouse' ? null : e.clientX);
    const up = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      x0 = null;
    };
    const el = card.current;
    window.addEventListener('keydown', key);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    return () => {
      io.disconnect();
      window.removeEventListener('keydown', key);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
    };
  });

  const tint = { filter: project.hue ? `hue-rotate(${project.hue}deg)` : undefined };

  const index = list.findIndex(p => p.id === shown);

  return (
    <section className="work" id="work" ref={root} aria-labelledby="work-title">
      <SplitText
        tag="h2"
        text="Selected Works"
        className="work__title"
        splitType="chars"
        delay={22}
        duration={1.1}
        ease="expo.out"
        from={{ opacity: 0, y: 60 }}
        to={{ opacity: 1, y: 0 }}
        textAlign="left"
      />
      <span id="work-title" className="sr-only">Selected Works</span>

      <div className="work__body" ref={card}>
        <div className="work__info" data-reveal>
          <img className="work__icon" src={BASE + project.icon} alt="" style={tint} data-w="text" width="96" height="96" />
          <h3 className="work__name" data-w="text">{project.name}</h3>
          <p className="work__desc" data-w="text">{project.desc}</p>
          <div data-w="text">
            <SpecularButton {...SPEC} as="a" href={project.href} size="lg" radius={18} className="work__cta">
              View case study <span aria-hidden="true">→</span>
            </SpecularButton>
          </div>
        </div>

        <div className={`work__stage work__stage--${project.type}`} ref={stage} style={tint} data-reveal>
          {project.type === 'app' ? (
            <>
              <Phone back />
              <Phone />
            </>
          ) : (
            <Laptop />
          )}
        </div>

        <aside className="work__meta" data-reveal aria-label="Project details">
          <p className="work__count" data-w="tag">
            {String(index + 1).padStart(2, '0')} <span>/ {String(list.length).padStart(2, '0')}</span>
          </p>
          <dl>
            {project.tags.map((t, i) => (
              <div key={META[i]} data-w="tag">
                <dt>{META[i]}</dt>
                <dd>{t}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      <nav className="work__nav" aria-label="Projects" data-reveal>
        <SpecularButton {...SPEC} size="md" radius={16} className="work__step" onClick={() => step(-1)} aria-label="Previous project">
          <span aria-hidden="true">←</span> <span className="work__step-label">Previous</span>
        </SpecularButton>
        <div className="work__picker">
          <div className={`work__filter is-${type}`}>
            <span className="work__pill" aria-hidden="true" />
            {['app', 'web'].map(t => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => type !== t && go(projects.find(p => p.type === t).id, t)}>
                {t === 'app' ? 'App' : 'Web'}
              </button>
            ))}
          </div>
          <div className="work__thumbs">
            {list.map(p => (
              <button key={p.id} type="button" aria-label={p.name} aria-pressed={p.id === shown} onClick={() => go(p.id)}>
                <img src={BASE + p.icon} alt="" style={p.hue ? { filter: `hue-rotate(${p.hue}deg)` } : undefined} />
              </button>
            ))}
          </div>
        </div>
        <SpecularButton {...SPEC} size="md" radius={16} className="work__step" onClick={() => step(1)} aria-label="Next project">
          <span className="work__step-label">Next</span> <span aria-hidden="true">→</span>
        </SpecularButton>
      </nav>
    </section>
  );
}
