import { useEffect, useRef, useState } from 'react';
import Work from './Work';
import { createDesk } from '../lib/deskScene';
import { screenMatrix } from '../lib/screenMatrix';
import { getLenis, gsap, prefersReducedMotion } from '../lib/motion';

/*
 * Under the wall there is a desk. Scrolling opens the laptop and moves the camera into its display,
 * which is the real "Selected Works" section: live HTML warped onto the screen every frame, so when the
 * camera arrives it is simply the page. Reduced motion or no WebGL: the section shows on its own.
 */

const STEPS = [1, 0.8, 0.62, 0.5]; // 3D resolution, from full to slowest devices
const TRAVEL = 2.7; // screens of scrolling from arriving at the desk to being inside the display
const clamp01 = gsap.utils.clamp(0, 1);
const span = (v, a, b) => clamp01((v - a) / (b - a));
const inOut = gsap.parseEase('sine.inOut');

// Outline of the display: rounded top corners and a notch, both shrinking to a plain rectangle as k goes to 0
function displayShape({ notch, corner }, k, w, h) {
  if (k <= 0) return '';
  const c = corner * k;
  const d = notch[1] * k;
  const r = Math.min(d, notch[1] * 0.3);
  const a = (w - notch[0]) / 2;
  const b = (w + notch[0]) / 2;
  return `path("M0 ${c}A${c} ${c} 0 0 1 ${c} 0H${a}V${d - r}A${r} ${r} 0 0 0 ${a + r} ${d}H${b - r}A${r} ${r} 0 0 0 ${b} ${d - r}V0H${w - c}A${c} ${c} 0 0 1 ${w} ${c}V${h}H0Z")`;
}

export default function Desk() {
  const root = useRef(null);
  const canvas = useRef(null);
  const glow = useRef(null);
  const screen = useRef(null);
  const page = useRef(null);
  const bemo = useRef(null);
  const scene = useRef(null);
  const knob = useRef(null);
  const shade = useRef(null);
  const [lampOn, setLampOn] = useState(true);
  const switchLamp = () => {
    if (!scene.current) return;
    scene.current.setLamp(!lampOn);
    setLampOn(!lampOn);
  };
  const [flat, setFlat] = useState(prefersReducedMotion);

  useEffect(() => {
    if (flat) return undefined;
    const section = root.current;
    const el = screen.current;
    let desk = null;
    let vw = 0;
    let vh = 0;
    let extra = 0; // how much taller than the screen the work section is
    let near = false;
    let inside = null;
    let cut = null; // the display's notch and corners
    let shaped = -1;
    const rays = document.querySelector('.page-bg .side-rays'); // the page's light beam
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const fit = () => {
      if (!desk) return;
      cut = desk.resize(vw, vh);
      shaped = -1;
    };
    const measure = () => {
      if (!canvas.current) return; // switched to the flat version
      const view = canvas.current.parentElement;
      vw = view.clientWidth;
      vh = view.clientHeight;
      extra = Math.max(0, page.current.offsetHeight - vh);
      section.style.height = `${Math.round(vh * (1 + TRAVEL) + extra)}px`;
      fit();
    };

    // The beam dims to nothing while the desk arrives, so the lamp takes over as the only light.
    const dimBeam = walked => {
      const left = 1 - inOut(span(walked, -vh, -0.12 * vh));
      rays.style.opacity = left;
      rays.style.display = left > 0 ? '' : 'none'; // also pauses its rendering
      return left;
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

    let lastWalked = -1;
    let rest = false;
    let busy = false; // Bemo or the lamp is changing
    const frame = time => {
      const walked = -section.getBoundingClientRect().top;
      const beam = dimBeam(walked);
      const lid = inOut(span(walked, -0.5 * vh, 0.4 * vh));
      const dolly = inOut(span(walked, 0.1 * vh, TRAVEL * vh));
      const on = span(lid, 0.6, 0.95);
      const power = inOut(span(walked, -0.6 * vh, -0.2 * vh)); // the lamp comes on as you arrive
      page.current.style.transform = `translate3d(0,${-Math.min(extra, Math.max(0, walked - TRAVEL * vh))}px,0)`;
      const now = walked >= TRAVEL * vh - 0.5;
      if (now !== inside) {
        inside = now;
        section.classList.toggle('is-inside', now);
        if (now) {
          el.style.transform = 'none';
          el.style.clipPath = '';
          shaped = -1;
        }
      }
      if (now) return; // fully inside: it is just a page, nothing to draw
      if (!desk) return; // still loading: the wall stays empty for a moment
      const moving = walked !== lastWalked || Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.002;
      if (walked !== lastWalked) desk.bemo.wake();
      lastWalked = walked;
      pace(time, moving);
      if (!moving && !busy && (rest = !rest)) return; // only the steam moves: half the frames are enough
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const { quad, lampAt, bemoAt, knobAt, shadeAt, lit, busy: stillMoving } = desk.render({ lid, dolly, on, power, beam, px: mouse.x, py: mouse.y, time });
      busy = stillMoving;
      [[bemo, bemoAt], [knob, knobAt], [shade, shadeAt]].forEach(([button, [x, y, size]]) => {
        button.current.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${size / 100})`;
        button.current.style.visibility = dolly < 0.45 ? 'visible' : 'hidden';
      });
      glow.current.style.transform = `translate3d(${lampAt[0]}px,${lampAt[1]}px,0) scale(${lampAt[2]})`;
      glow.current.style.opacity = lit * (1 - dolly);
      el.style.opacity = quad ? on : 0;
      if (quad) el.style.transform = screenMatrix(1, quad, vw, vh);
      // the display's own shape gives way to a plain page at the very end
      const shape = 1 - span(dolly, 0.8, 0.97);
      if (shape !== shaped) {
        shaped = shape;
        el.style.clipPath = displayShape(cut, shape, vw, vh);
      }
    };

    const onMove = e => {
      if (e.pointerType !== 'mouse') return;
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      desk?.bemo.wake();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(page.current);
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', onMove, { passive: true });

    // Build the scene while the visitor is still on the wall, so arriving never stutters.
    let started = false;
    let gone = false;
    const build = async () => {
      if (started || gone) return;
      started = true;
      let made;
      try {
        made = await createDesk(canvas.current);
      } catch {
        if (!gone) setFlat(true);
        return;
      }
      if (gone) return made.dispose();
      desk = scene.current = made;
      fit();
      desk.render({ lid: 0, dolly: 0, on: 0, power: 1, beam: 1, px: 0, py: 0, time: 0 });
      canvas.current.classList.add('is-ready');
    };
    const idle = window.requestIdleCallback ? requestIdleCallback(build, { timeout: 2500 }) : setTimeout(build, 1200);

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === near) return;
      near = e.isIntersecting;
      if (near) {
        build();
        gsap.ticker.add(frame);
      } else {
        gsap.ticker.remove(frame);
        dimBeam(-section.getBoundingClientRect().top);
      }
    }, { rootMargin: '10% 0px' });
    io.observe(section);

    return () => {
      gone = true;
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(frame);
      window.cancelIdleCallback?.(idle);
      clearTimeout(idle);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      rays.style.opacity = rays.style.display = '';
      desk?.dispose();
      section.style.height = '';
    };
  }, [flat]);

  // Keyboard: focusing something in the display goes straight into it.
  const onFocus = e => {
    if (flat || !e.target.matches(':focus-visible') || root.current.classList.contains('is-inside')) return;
    const top = root.current.getBoundingClientRect().top + window.scrollY;
    getLenis()?.scrollTo(top + TRAVEL * window.innerHeight + 1, { duration: 1.4 });
  };

  if (flat) {
    return (
      <div className="desk desk--flat">
        <Work onScreen />
      </div>
    );
  }
  return (
    <div className="desk" ref={root}>
      <div className="desk__view">
        <div className="desk__glow" ref={glow} aria-hidden="true" />
        <canvas className="desk__canvas" ref={canvas} aria-hidden="true" key="desk" />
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
        <div className="desk__screen" ref={screen} onFocus={onFocus}>
          <div ref={page}>
            <Work onScreen />
          </div>
        </div>
      </div>
    </div>
  );
}
