import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { projects } from '../data/work';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion';
import SplitText from './reactbits/SplitText';
import SpecularButton from './reactbits/SpecularButton';

/*
 * "Selected Works": one featured project at a time, sitting directly on the page (no card).
 * Left: icon + name, description, CTA. Centre: device mockups (focal point). Right: tags.
 * Above the info (left column, on its own): App | Web filter and app-icon thumbnails.
 * Switching plays an out → swap → in sequence; swipe and arrow keys also switch.
 */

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

// iPhone mockup (from the supplied PSD): frame + glare are images; the screen is live HTML
// warped onto the PSD's screen quad with a projective matrix, so any screen content fits the angle.
const PHONE_W = 892; // PSD frame size (px), the space the quad is measured in
const PHONE_H = 2281;
const QUAD = [[82.59, 96.04], [879.63, 31.81], [876.19, 2121.95], [83.0, 2275.04]]; // TL, TR, BR, BL
const SCREEN_W = 330; // screen element's own size (1320 × 2868 @ 1/4)
const SCREEN_H = 717;

// Projective map of a W×H element onto a quad (TL, TR, BR, BL), scaled by k, as a CSS matrix3d.
function screenMatrix(k, quad = QUAD, W = SCREEN_W, H = SCREEN_H) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad.map(([x, y]) => [x * k, y * k]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return `matrix3d(${a / W},${d / W},0,${g / W},${b / H},${e / H},0,${h / H},0,0,1,0,${x0},${y0},0,1)`;
}

function Phone({ back }) {
  const box = useRef(null);
  const screen = useRef(null);
  useLayoutEffect(() => {
    const fit = () => { screen.current.style.transform = screenMatrix(box.current.offsetHeight / PHONE_H); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={`phone-slot${back ? ' phone-slot--back' : ''}`}>
      <div className="phone" ref={box} data-w="device">
        <img className="phone__frame" src={`${BASE}work/iphone.webp`} alt="" draggable="false" />
        <div className="phone__screen" ref={screen}>
          <Screen kind="app" />
          <span className="phone__island" />
        </div>
        <img className="phone__glare" src={`${BASE}work/iphone-glare.webp`} alt="" draggable="false" />
      </div>
    </div>
  );
}

// MacBook Pro 16 mockup (from the supplied SVG): frame image; the live screen is warped onto the
// display quad and clipped to the display shape (rounded corners + notch) with the SVG's own mask.
const MAC_W = 1356;
const MAC_QUAD = [[527.576, 54.234], [1077.48, 8.27], [982.52, 415.087], [415, 417.128]];
const MAC_SCREEN_W = 432; // 3456 × 2234 @ 1/8
const MAC_SCREEN_H = 279;
// Set inline so the URL resolves against the page, not the stylesheet in /assets.
const MAC_MASK = { WebkitMaskImage: `url(${BASE}work/macbook-screen.svg)`, maskImage: `url(${BASE}work/macbook-screen.svg)` };

function Laptop() {
  const box = useRef(null);
  const screen = useRef(null);
  useLayoutEffect(() => {
    const fit = () => { screen.current.style.transform = screenMatrix(box.current.offsetWidth / MAC_W, MAC_QUAD, MAC_SCREEN_W, MAC_SCREEN_H); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="laptop" ref={box} data-w="device">
      <img className="laptop__frame" src={`${BASE}work/macbook.webp`} alt="" draggable="false" />
      <div className="laptop__display" style={MAC_MASK}>
        <div className="laptop__screen" ref={screen}>
          <Screen kind="web" />
        </div>
      </div>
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
        <div className="work__side">
          <nav className="work__nav" aria-label="Projects" data-reveal>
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
          </nav>
          <div className="work__info" data-reveal>
            <div className="work__head" data-w="text">
              <img className="work__icon" src={BASE + project.icon} alt="" style={tint} width="64" height="64" />
              <h3 className="work__name">{project.name}</h3>
            </div>
            <p className="work__desc" data-w="text">{project.desc}</p>
            <div data-w="text">
              <SpecularButton {...SPEC} as="a" href={project.href} size="lg" radius={8} className="work__cta">
                View case study <span aria-hidden="true">→</span>
              </SpecularButton>
            </div>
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

        <ul className="work__meta" data-reveal aria-label="Project tags">
          {project.tags.map(t => (
            <li key={t} data-w="tag">{t}</li>
          ))}
        </ul>
      </div>

    </section>
  );
}
