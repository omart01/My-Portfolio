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
// `pages` > 1 stacks extra pages below so the film can scroll the screen like a recording.
function Screen({ kind, pages = 1 }) {
  return (
    <div className={`screen screen--${kind}`}>
      <div className="screen__track" data-scroll={pages > 1 ? pages : undefined}>
        <div className="screen__page">
          <span className="screen__bar" />
          <span className="screen__hero" />
          <span className="screen__line" />
          <span className="screen__line screen__line--short" />
          <span className="screen__grid">
            <i /><i /><i /><i />
          </span>
        </div>
        {pages > 1 && (
          <div className="screen__page screen__page--more">
            <span className="screen__line" />
            <span className="screen__grid">
              <i /><i /><i /><i /><i /><i />
            </span>
            <span className="screen__line screen__line--short" />
          </div>
        )}
      </div>
    </div>
  );
}

// Front-view iPhone (iPhone_Mockup_4.psd): flat front shot used as the film's opening "camera" shot.
function PhoneFront() {
  return (
    <div className="phone-front">
      <img className="phone-front__frame" src={`${BASE}work/iphone-front.webp`} alt="" draggable="false" />
      <div className="phone-front__screen">
        <Screen kind="app" pages={2} />
        <span className="phone__island" />
      </div>
      <img className="phone-front__glare" src={`${BASE}work/iphone-front-glare.webp`} alt="" draggable="false" />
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
      <div className="phone" ref={box}>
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

// Web projects: silver MacBook + iPhone scene (from the supplied PSD). Both screens are live HTML
// warped onto the PSD's screen quads and multiplied onto the frame, exactly like its smart objects,
// so the frame's notch, island and rounded display corners stay on top.
const SCENE_W = 2837; // cropped PSD size (px), the space the quads are measured in
const SCENE_QUADS = {
  laptop: [[48.82, 244.0], [1690.17, 44.72], [1907.12, 1182.56], [278.18, 1475.07]],
  phone: [[2409.33, 483.92], [2795.57, 568.01], [2621.13, 1479.23], [2242.29, 1379.01]]
};
const SCENE_SIZES = { laptop: [378, 245.5], phone: [295, 639] }; // 3024 × 1964 @ 1/8, 1179 × 2556 @ 1/4

function Laptop() {
  const box = useRef(null);
  const screens = useRef({});
  useLayoutEffect(() => {
    const fit = () => {
      const k = box.current.offsetWidth / SCENE_W;
      for (const id in SCENE_QUADS) {
        const [w, h] = SCENE_SIZES[id];
        screens.current[id].style.transform = screenMatrix(k, SCENE_QUADS[id], w, h);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="laptop" ref={box}>
      <img className="laptop__frame" src={`${BASE}work/devices.webp`} alt="" draggable="false" />
      {['laptop', 'phone'].map(id => (
        <div key={id} className={`scene__screen scene__screen--${id}`} ref={el => (screens.current[id] = el)}>
          <Screen kind={id === 'laptop' ? 'web' : 'app'} pages={id === 'laptop' ? 2 : 1} />
        </div>
      ))}
      <img className="laptop__glare" src={`${BASE}work/devices-glare.webp`} alt="" draggable="false" />
    </div>
  );
}

// Device "film", in the spirit of slapps' video mockups, made from 2D PSD shots:
//   App:  front iPhone swings in (3D turn) → camera pushes in while the screen scrolls →
//         zoom-through cut → angled iPhone pair settles.
//   Web:  camera starts close on the MacBook display while it scrolls → pulls out to the full scene.
// Swap the shots for real 3D models later; the timing can stay.
function film(stageEl) {
  const tl = gsap.timeline();
  gsap.set(stageEl.querySelectorAll('.shot'), { x: 0, y: 0, rotation: 0, scale: 1, filter: 'none' }); // undo the exit tween / earlier films
  const front = stageEl.querySelector('.shot--front');
  const pair = stageEl.querySelector('.shot--pair');
  const scene = stageEl.querySelector('.shot--scene');
  const scroll = track => {
    const pages = Number(track.dataset.scroll);
    return { yPercent: -100 * (pages - 1) * 0.82, duration: 2.1, ease: 'sine.inOut' };
  };

  gsap.set(stageEl, { clearProps: 'clipPath' });
  if (front && pair) {
    const track = front.querySelector('[data-scroll]');
    gsap.set(pair, { autoAlpha: 0 });
    gsap.set(track, { yPercent: 0 });
    tl.fromTo(front, { autoAlpha: 0, rotationY: -38, rotationX: 14, rotationZ: -6, scale: 0.78, y: 70, filter: 'blur(0px)' },
      { autoAlpha: 1, rotationY: 0, rotationX: 0, rotationZ: 0, scale: 1, y: 0, duration: 1.4, ease: 'power3.inOut' }, 0)
      .to(front, { scale: 1.08, duration: 2.3, ease: 'sine.inOut' }, 1.2)
      .to(track, scroll(track), 1.1)
      .to(front, { scale: 1.6, autoAlpha: 0, filter: 'blur(14px)', duration: 0.6, ease: 'power2.in' }, 3.3)
      .fromTo(pair, { autoAlpha: 0, scale: 0.86, filter: 'blur(10px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out' }, 3.62)
      .fromTo(pair.querySelectorAll('.phone'), { x: 50 }, { x: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' }, 3.62); // inner .phone: the slots keep their CSS offsets
  } else if (scene) {
    const track = scene.querySelector('[data-scroll]');
    gsap.set(track, { yPercent: 0 });
    // Laptop display centre, as a share of the scene (from the PSD quad).
    // While zoomed in, the stage frames the shot like a camera; the frame opens up as it pulls out.
    tl.fromTo(stageEl, { clipPath: 'inset(0% 0% 0% 0% round 20px)' }, { clipPath: 'inset(-40% -40% -40% -40% round 0px)', duration: 1.8, ease: 'power3.inOut', clearProps: 'clipPath' }, 1.5)
      .fromTo(scene, { autoAlpha: 0, scale: 1.9, transformOrigin: '34% 36%' }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, 0)
      .to(track, scroll(track), 0.3)
      .to(scene, { scale: 1, duration: 1.8, ease: 'power3.inOut' }, 1.5);
  }
  return tl;
}

export default function Work() {
  const root = useRef(null);
  const card = useRef(null);
  const stage = useRef(null);
  const busy = useRef(false);
  const reel = useRef(null); // the running device film
  const seen = useRef(false); // has the stage been scrolled into view yet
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
    reel.current?.kill();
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
  // The device side plays a short slapps-style "film" built from the PSD shots (see film()).
  useLayoutEffect(() => {
    const el = card.current;
    if (reduce || !el) return undefined;
    const tl = gsap.timeline({ onComplete: () => (busy.current = false) });
    const stageEl = el.querySelector('.work__stage');
    reel.current = film(stageEl);
    let io;
    if (!seen.current) {
      // First project: hold the film until the stage is properly in view.
      reel.current.pause(0);
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        seen.current = true;
        io.disconnect();
        reel.current?.play(0);
      }, { threshold: 0.45 });
      io.observe(stageEl);
    }
    tl.fromTo(el.querySelectorAll('[data-w="text"]'), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, 0.08)
      .fromTo(el.querySelectorAll('[data-w="tag"]'), { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 0.25);
    return () => {
      tl.kill();
      io?.disconnect();
      reel.current?.kill();
    };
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
              {!reduce && (
                <div key="front" className="shot shot--front" data-w="device">
                  <PhoneFront />
                </div>
              )}
              <div key="pair" className="shot shot--pair" data-w="device">
                <Phone back />
                <Phone />
              </div>
            </>
          ) : (
            <div key="scene" className="shot shot--scene" data-w="device">
              <Laptop />
            </div>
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
