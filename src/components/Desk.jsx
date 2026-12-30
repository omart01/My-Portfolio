import { useCallback, useEffect, useRef, useState } from 'react';
import Book, { PageText } from './Book';
import Greeting from './Greeting';
import SideRays from './reactbits/SideRays';
import { pages } from '../data/about';
import { RAYS } from '../data/site';
import { createDesk } from '../lib/deskScene';
import { COUNT } from '../lib/bookPages';
import { loading } from '../lib/loading';
import { screenMatrix } from '../lib/screenMatrix';
import { getLenis, gsap, holdScroll, jumpToTop, prefersReducedMotion } from '../lib/motion';

/*
 * The way in: Omar's desk at night, with the Mac idling on its screensaver. Everything on the desk can be touched, and
 * the notebook can be picked up and read (see Book). Scrolling, or waking the Mac, moves the camera into the display,
 * and the screensaver dissolves into the hero (`next`). Reduced motion or no WebGL: a plain version.
 */

const STEPS = [1, 0.8, 0.62, 0.5]; // 3D resolution, from full to slowest devices
const DIVE = 2; // screens of scrolling from the desk to filling the view with the display
const TRAVEL = 2.4; // …and to the hero moving on with the page; matches .desk's height
const clamp01 = gsap.utils.clamp(0, 1);
const span = (v, a, b) => clamp01((v - a) / (b - a));
const inOut = gsap.parseEase('sine.inOut');
const BEAM = <SideRays {...RAYS} />; // the page's own light, so the display and the hero match

// Outline of the display: rounded top corners and a notch, both shrinking to a plain rectangle as k goes to 0
function displayShape({ notch, corner, full: [w, h] }, k) {
  if (k <= 0) return 'none';
  const c = corner * k;
  const d = notch[1] * k;
  const r = Math.min(d, notch[1] * 0.3);
  const a = (w - notch[0]) / 2;
  const b = (w + notch[0]) / 2;
  return `path("M0 ${c}A${c} ${c} 0 0 1 ${c} 0H${a}V${d - r}A${r} ${r} 0 0 0 ${a + r} ${d}H${b - r}A${r} ${r} 0 0 0 ${b} ${d - r}V0H${w - c}A${c} ${c} 0 0 1 ${w} ${c}V${h}H0Z")`;
}

// next: ref to what lies behind the screen. onReady: the scene is up. onArrive(true | false): the visitor is through the screen, or back at the desk.
export default function Desk({ next, onReady, onArrive }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const still = useRef(null); // the desk as a picture while the notebook is read…
  const soft = useRef(null); // …and the same out of focus
  const glow = useRef(null);
  const screen = useRef(null);
  const saver = useRef(null);
  const light = useRef(null);
  const words = useRef(null);
  const hint = useRef(null);
  const bemo = useRef(null);
  const knob = useRef(null);
  const shade = useRef(null);
  const book = useRef(null);
  const scene = useRef(null);
  const view = useRef({ lift: 0, at: 0, side: 0, size: [0, 0] });
  const peek = useRef({ v: 0 }); // the cover lifting under the pointer
  const [flat, setFlat] = useState(prefersReducedMotion);
  const [lampOn, setLampOn] = useState(true);
  const [awake, setAwake] = useState(false); // the screensaver is running
  const [reading, setReading] = useState(null); // null, or { single }

  const switchLamp = () => {
    if (!scene.current) return;
    scene.current.setLamp(!lampOn);
    setLampOn(!lampOn);
  };
  const lift = v => gsap.to(peek.current, { v, duration: 0.6, ease: 'power3.out', overwrite: true });

  const read = () => {
    if (!scene.current || reading) return;
    lift(0);
    scene.current.writeBook();
    setReading({ single: scene.current.isSingle() });
  };
  const putBack = useCallback(() => {
    view.current.lift = 0;
    setReading(null);
  }, []);

  useEffect(() => {
    if (!reading) return undefined;
    const release = holdScroll();
    return () => {
      release();
      book.current?.focus({ preventScroll: true });
    };
  }, [reading]);

  const wake = () => {
    const to = root.current.getBoundingClientRect().top + window.scrollY + TRAVEL * window.innerHeight;
    getLenis()?.scrollTo(to, { duration: 3, easing: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
  };

  useEffect(() => {
    if (flat) return undefined;
    const section = root.current;
    const el = screen.current;
    const hero = next.current;
    const rays = document.querySelector('.page-bg .side-rays'); // the page's light beam, off while the lamp is the light
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const intro = { near: 1, on: 0, power: 0, down: 0 }; // close to Bemo, display, lamp, vines
    let desk = null;
    let story = null;
    let vw = 0;
    let vh = 0;
    let cut = null; // the display's size, notch and corners
    let shaped = -1;
    let passed = -1;
    let near = false;
    let lifted = false;
    let begun = false; // everything is loaded
    const release = holdScroll(); // until Bemo has counted and the camera has backed off
    let settings = null; // of the last frame drawn
    let drawn = ''; // the last book pose drawn

    const fit = () => {
      if (!desk) return;
      cut = desk.resize(vw, vh);
      saver.current.style.width = `${cut.full[0]}px`;
      saver.current.style.height = `${cut.full[1]}px`;
      shaped = -1;
      drawn = '';
      if (lifted) photograph();
      if (begun) desk.writeBook(); // phones held upright get larger type, one page at a time
      setReading(r => (r && r.single !== desk.isSingle() ? { single: desk.isSingle() } : r));
    };
    const measure = () => {
      if (!canvas.current) return; // switched to the flat version
      const box = canvas.current.parentElement;
      if (box.clientWidth === vw && box.clientHeight === vh) return;
      vw = box.clientWidth;
      vh = box.clientHeight;
      fit();
    };

    // From the display into the page: same dark, same light, so the swap is not seen. Only then does the hero drop in. Runs even before the scene is up.
    const pass = walked => {
      if (!light.current) return; // switched to the flat version
      const through = inOut(span(walked, DIVE * vh, (DIVE + 0.16) * vh));
      if (through === passed) return;
      passed = through;
      rays.style.opacity = through;
      rays.style.display = through ? '' : 'none'; // also pauses its rendering
      hero.style.visibility = through ? '' : 'hidden';
      section.classList.toggle('is-through', through === 1);
      el.style.opacity = 1 - through;
      light.current.style.display = through === 1 ? 'none' : ''; // pauses it as well
      if (through === 1) onArrive(true);
      else if (through === 0) onArrive(false);
    };

    // Slow device: lower the 3D resolution a step. If a step brings nothing, undo it and stop trying.
    let level = 0;
    let last = 0;
    let sum = 0;
    let count = 0;
    let before = 0; // average frame time before the latest step down
    const pace = (time, moving) => {
      const dt = time - last;
      last = time;
      if (!moving || dt > 0.25 || level < 0) return;
      sum += dt;
      if (++count < 30) return;
      const average = sum / count;
      sum = count = 0;
      if (before && average > before * 0.92) {
        desk.setQuality(STEPS[level - 1]);
        level = -1;
      } else if (average > 1 / 48 && level < STEPS.length - 1) {
        before = average;
        desk.setQuality(STEPS[++level]);
      } else before = 0;
    };

    // Picking up and putting back the notebook. In between the desk is a photograph, so only the book is drawn.
    const photograph = () => desk.snapshot([[still.current, 1], [soft.current, 0.25]], { ...settings, peek: 0 });
    const readBook = () => {
      const v = view.current;
      if (!lifted) {
        lifted = true;
        photograph();
        desk.setQuality(undefined, true);
        section.classList.add('is-reading');
      }
      const pose = `${v.lift},${v.at},${v.side}`;
      if (pose === drawn) return;
      drawn = pose;
      v.size = desk.read(v);
      const dim = inOut(span(v.lift, 0.1, 0.9));
      soft.current.style.opacity = dim;
      light.current.style.display = dim === 1 ? 'none' : '';
      el.style.opacity = 1 - dim;
    };
    const putDown = () => {
      lifted = false;
      drawn = '';
      desk.putBack();
      desk.setQuality(undefined, false);
      section.classList.remove('is-reading');
      soft.current.style.opacity = 0;
      light.current.style.display = '';
      el.style.opacity = 1;
    };

    // The display outgrows the window on the way in: the beam's corner stays in view, and ends where the hero has it
    const aim = ([x, y], scale) => {
      const toX = Math.min(0, (vw - x) / scale - (vw + cut.full[0]) / 2);
      const toY = Math.max(0, -y / scale - (vh - cut.full[1]) / 2);
      light.current.style.transform = `translate3d(${toX}px,${toY}px,0)`;
    };

    let lastWalked = -1;
    let rest = false;
    let busy = false; // something on the desk is moving by itself
    const frame = time => {
      const walked = -section.getBoundingClientRect().top;
      pass(walked);
      if (!begun) return; // Bemo is still counting
      if (view.current.lift > 0) return readBook();
      if (lifted) putDown();
      const dolly = inOut(span(walked, 0.04 * vh, DIVE * vh));
      // the greeting fills the window on the way in; on narrow screens it would not fit, so it leaves earlier
      hint.current.style.opacity = 1 - span(dolly, 0.25, 0.6);
      words.current.style.opacity = desk.isSingle() ? 1 - span(dolly, 0.45, 0.8) : 1 - span(walked, (DIVE - 0.35) * vh, (DIVE - 0.02) * vh);
      section.classList.toggle('is-close', dolly > 0.5);
      if (dolly === 1) {
        if (el.style.transform !== 'none') {
          el.style.transform = saver.current.style.clipPath = 'none';
          aim([0, 0], 1);
          saver.current.style.opacity = shaped = 1;
          section.classList.add('is-inside');
        }
        return; // the display fills the view: nothing to draw
      }
      section.classList.remove('is-inside');
      const moving = walked !== lastWalked || Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.002 || intro.down < 1 || intro.near > 0;
      if (walked !== lastWalked) desk.bemo.wake();
      lastWalked = walked;
      pace(time, moving);
      if (!moving && !busy && !gsap.isTweening(peek.current) && (rest = !rest)) return; // only the steam moves: half the frames are enough
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      settings = { lid: 1, down: intro.down, dolly, on: intro.on, power: intro.power, near: intro.near, peek: peek.current.v, px: mouse.x, py: mouse.y, time };
      const { quad, lampAt, bemoAt, knobAt, shadeAt, bookAt, lit, busy: stillMoving } = desk.render(settings);
      busy = stillMoving;
      [[bemo, bemoAt], [knob, knobAt], [shade, shadeAt], [book, bookAt]].forEach(([button, [x, y, size]]) => {
        button.current.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${size / 100})`;
        button.current.style.visibility = dolly < 0.4 && intro.near < 0.02 ? 'visible' : 'hidden';
      });
      glow.current.style.transform = `translate3d(${lampAt[0]}px,${lampAt[1]}px,0) scale(${lampAt[2]})`;
      glow.current.style.opacity = lit * (1 - dolly);
      saver.current.style.opacity = intro.on;
      if (quad) {
        el.style.transform = screenMatrix(1, quad, vw, vh);
        aim(quad[0], (quad[1][0] - quad[0][0]) / vw);
      }
      const shape = 1 - span(dolly, 0.8, 0.97);
      if (shape !== shaped) {
        shaped = shape;
        saver.current.style.clipPath = displayShape(cut, shape);
      }
    };

    const onMove = e => {
      if (e.pointerType !== 'mouse') return;
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      desk?.bemo.wake();
    };

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', onMove, { passive: true });

    let gone = false;
    (async () => {
      let made;
      try {
        made = await createDesk(canvas.current, k => loading.step(0.25 + 0.5 * k));
      } catch {
        if (!gone) setFlat(true);
        return;
      }
      if (gone) return made.dispose();
      desk = scene.current = made;
      fit();
      onReady();
      let page = 0;
      await made.writeBook(() => loading.step(0.75 + (0.25 * ++page) / COUNT));
      if (gone) return;
      desk.render({ lid: 1, dolly: 0, peek: 0, px: 0, py: 0, time: 0, ...intro }); // the first frame is the heaviest: draw it now
      await loading.done();
      if (gone) return;
      // The real Bemo takes over from his portrait, in the same place and with the same face. Then the camera backs off:
      // someone's dark office, the lamp and what it falls on, and last the idle Mac. Later the notebook stirs.
      jumpToTop();
      begun = true;
      made.bemo.show(['joy', 1.4], ['calm', 0.1]);
      canvas.current.classList.add('is-ready');
      // The first frames on screen can take a slow device a while; the entrance must not run on meanwhile
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      if (gone) return;
      story = gsap.timeline()
        .call(loading.leave, null, 0.35)
        .call(made.bemo.poke, null, 0.85)
        .to(intro, { near: 0, duration: 2.6, ease: 'power2.inOut' }, 1.35)
        .to(intro, { power: 1, duration: 1.8, ease: 'sine.inOut' }, 1.9)
        .to(intro, { down: 1, duration: 1.7, ease: 'sine.inOut' }, 2.3)
        .to(intro, { on: 1, duration: 0.9, ease: 'sine.inOut' }, 3)
        .call(() => setAwake(true), null, 3.5)
        .call(release, null, 3.7)
        .to(peek.current, { v: 0.2, duration: 0.7, ease: 'power2.out' }, 8.5)
        .to(peek.current, { v: 0, duration: 0.9, ease: 'power2.inOut' }, 9.4);
    })();

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === near) return;
      near = e.isIntersecting;
      setAwake(near && intro.on === 1);
      if (near) gsap.ticker.add(frame);
      else {
        gsap.ticker.remove(frame);
        pass(-section.getBoundingClientRect().top);
      }
    }, { rootMargin: '10% 0px' });
    io.observe(section);

    return () => {
      gone = true;
      io.disconnect();
      story?.kill();
      release();
      gsap.ticker.remove(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      rays.style.opacity = rays.style.display = '';
      hero.style.visibility = '';
      desk?.dispose();
      scene.current = null;
    };
  }, [flat, next, onReady, onArrive]);

  useEffect(() => {
    if (!flat) return;
    onReady();
    onArrive(true);
    loading.step(1);
    loading.done().then(loading.leave);
  }, [flat, onReady, onArrive]);

  if (flat) {
    return (
      <section className="desk desk--flat" aria-label="About me">
        <div className="desk__hello"><Greeting /></div>
        <div className="desk__about">
          {pages.filter(p => p.kind !== 'sketch').map(p => <PageText key={p.title} page={p} />)}
        </div>
      </section>
    );
  }

  return (
    <section className="desk" ref={root} aria-label="Omar’s desk">
      <div className="desk__view">
        <div className="desk__glow" ref={glow} aria-hidden="true" />
        <canvas className="desk__still" ref={still} aria-hidden="true" />
        <canvas className="desk__canvas" ref={canvas} aria-hidden="true" key="desk" />
        <div className="desk__screen" ref={screen}>
          <button type="button" className="saver" ref={saver} onClick={wake} tabIndex={reading ? -1 : 0}>
            <span className="saver__light" ref={light} aria-hidden="true">{BEAM}</span>
            <span className="saver__words" ref={words}>
              <Greeting playing={awake && !reading} />
              <span className="saver__hint" ref={hint}>{window.matchMedia('(pointer: coarse)').matches ? 'Tap to wake' : 'Click to wake'}</span>
            </span>
          </button>
        </div>
        <canvas className="desk__still desk__still--soft" ref={soft} aria-hidden="true" />
        <button
          type="button"
          className="desk__press desk__book"
          ref={book}
          aria-label="Omar’s notebook: about me"
          aria-haspopup="dialog"
          onClick={read}
          onPointerEnter={e => e.pointerType === 'mouse' && !reading && lift(0.22)}
          onPointerLeave={() => lift(0)}
          onFocus={e => e.target.matches(':focus-visible') && !reading && lift(0.22)}
          onBlur={() => lift(0)}
        />
        <button
          type="button"
          className="desk__press desk__bemo"
          ref={bemo}
          aria-label="Bemo, the desk robot"
          onClick={() => scene.current?.bemo.poke()}
          onPointerEnter={e => e.pointerType === 'mouse' && scene.current?.bemo.setHover(true)}
          onPointerLeave={() => scene.current?.bemo.setHover(false)}
          onFocus={e => e.target.matches(':focus-visible') && scene.current?.bemo.setHover(true)}
          onBlur={() => scene.current?.bemo.setHover(false)}
        />
        <button type="button" className="desk__press desk__switch" ref={knob} role="switch" aria-checked={lampOn} aria-label="Desk lamp" onClick={switchLamp} />
        <button type="button" className="desk__press desk__shade" ref={shade} tabIndex={-1} aria-hidden="true" onClick={switchLamp} />
      </div>
      {reading && <Book key={String(reading.single)} view={view} single={reading.single} onClosed={putBack} />}
    </section>
  );
}
