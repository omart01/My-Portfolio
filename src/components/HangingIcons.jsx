import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';

/*
 * App icons hanging from the top of the hero on thin ropes.
 * Each one is a damped pendulum (rope angle) with a second spring for the icon's own tilt,
 * so it lags behind the rope a little like a real weight. A soft breeze keeps them alive,
 * the pointer can brush them, and they can be grabbed and thrown.
 * Everything renders with transforms on one shared GSAP ticker, and stops while offscreen.
 */

const BASE = import.meta.env.BASE_URL;

export const TOOLS = [
  { id: 'figma', name: 'Figma' },
  { id: 'claude', name: 'Claude' },
  { id: 'mobbin', name: 'Mobbin' },
  { id: 'framer', name: 'Framer' },
  { id: 'chatgpt', name: 'ChatGPT' }
];

// x: anchor across the hero width, len: rope length as a share of the hero height.
const LAYOUT = {
  wide: {
    figma: { x: 0.1, len: 0.33 },
    claude: { x: 0.215, len: 0.17 },
    mobbin: { x: 0.32, len: 0.27 },
    framer: { x: 0.69, len: 0.21 },
    chatgpt: { x: 0.85, len: 0.32 }
  },
  narrow: {
    figma: { x: 0.05, len: 0.11 },
    chatgpt: { x: 0.105, len: 0.34 },
    claude: { x: 0.16, len: 0.2 },
    mobbin: { x: 0.85, len: 0.27 },
    framer: { x: 0.95, len: 0.12 }
  }
};

const G = 2600; // px/s², tuned for a ~1.6–2s swing period
const DAMP = 0.85;
const TILT_K = 140;
const TILT_C = 10;
const MAX_ANGLE = 1.25;

export default function HangingIcons({ wide }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    const hero = el.parentElement; // kept: it can no longer be asked for once this is removed
    const items = [...el.querySelectorAll('[data-tool]')];
    const reduce = prefersReducedMotion();
    const layout = wide ? LAYOUT.wide : LAYOUT.narrow;

    const state = items.map((node, i) => ({
      node,
      rope: node.querySelector('.hang__rope'),
      icon: node.querySelector('.hang__icon'),
      id: node.dataset.tool,
      theta: reduce ? 0 : (i % 2 ? 1 : -1) * (0.18 + 0.05 * i),
      omega: 0,
      tilt: 0,
      tiltV: 0,
      len: 0,
      lenV: 0,
      target: 0,
      delay: reduce ? 0 : 0.55 + i * 0.11,
      phase: i * 1.7,
      drag: null
    }));

    let W = 0;
    let H = 0;
    let iconSize = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      W = r.width;
      H = r.height;
      iconSize = state[0]?.icon.offsetWidth || 64;
      state.forEach(s => {
        const conf = layout[s.id];
        const len = conf.len * H;
        s.x = conf.x * W;
        s.target = Math.max(40, len);
        if (reduce || s.started) s.len = s.started ? s.len : s.target;
      });
    };
    measure();
    state.forEach(s => {
      // Start above the hero edge, then drop in on the rope.
      s.len = reduce ? s.target : -(iconSize + 40);
    });

    const render = s => {
      const ropeLen = Math.max(0, s.len);
      s.node.style.transform = `translate3d(${s.x}px,0,0) rotate(${-s.theta}rad)`; // θ > 0 swings right
      s.rope.style.transform = `scaleY(${ropeLen})`;
      s.icon.style.transform = `translate3d(-50%, ${s.len}px, 0) rotate(${-s.tilt}rad)`;
    };
    state.forEach(render);
    if (reduce) return undefined;

    let t = 0;
    const tick = (time, deltaMs) => {
      const dt = Math.min(deltaMs / 1000, 1 / 30);
      t += dt;
      for (const s of state) {
        if (t < s.delay) continue;
        s.started = true;
        // Rope settles to length with a little bounce (the drop).
        s.lenV += (220 * (s.target - s.len) - 14 * s.lenV) * dt;
        s.len += s.lenV * dt;

        const L = Math.max(s.len, 30) + iconSize * 0.5;
        let accel;
        if (s.drag) {
          const prev = s.theta;
          s.theta += (s.drag.theta - s.theta) * Math.min(1, dt * 24);
          s.omega = (s.theta - prev) / dt;
          accel = 0;
        } else {
          const breeze = 0.22 * (Math.sin(t * 0.7 + s.phase) + 0.6 * Math.sin(t * 1.9 + s.phase * 2.3));
          accel = -(G / L) * Math.sin(s.theta) - DAMP * s.omega + breeze;
          s.omega += accel * dt;
          s.theta += s.omega * dt;
          if (Math.abs(s.theta) > MAX_ANGLE) {
            s.theta = Math.sign(s.theta) * MAX_ANGLE;
            s.omega *= -0.4;
          }
        }
        // The icon lags behind the rope's swing.
        s.tiltV += (-TILT_K * s.tilt - TILT_C * s.tiltV - accel * 0.55 - s.lenV * 0.004) * dt;
        s.tilt += s.tiltV * dt;
        s.tilt = Math.max(-0.6, Math.min(0.6, s.tilt));
        render(s);
      }
    };

    // Run only while the hero is on screen.
    let running = false;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        gsap.ticker.add(tick);
        running = true;
      } else if (!entry.isIntersecting && running) {
        gsap.ticker.remove(tick);
        running = false;
      }
    });
    io.observe(el);

    // Pointer: brush past an icon to push it; press to grab and throw.
    let last = null;
    const local = e => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, time: performance.now() };
    };
    const angleTo = (s, p) => Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.atan2(p.x - s.x, Math.max(1, p.y))));
    const onMove = e => {
      const p = local(e);
      const grabbed = state.find(s => s.drag?.id === e.pointerId);
      if (e.pointerType === 'mouse') hero.classList.toggle('is-over-tool', !!(!grabbed && hit(p)));
      if (grabbed) {
        grabbed.drag.theta = angleTo(grabbed, p);
      } else if (last && e.pointerType === 'mouse') {
        const vx = (p.x - last.x) / Math.max(8, p.time - last.time); // px/ms
        for (const s of state) {
          const L = s.len + iconSize * 0.5;
          const cx = s.x + Math.sin(s.theta) * L;
          const cy = Math.cos(s.theta) * L;
          const d = Math.hypot(p.x - cx, p.y - cy);
          if (d < iconSize * 0.75) s.omega += (vx * 1.6) / Math.max(1, L / 100);
        }
      }
      last = p;
    };
    // The icons sit behind the lanyard canvas, so hits are tested by hand rather than via event targets.
    const hit = p =>
      state.find(s => {
        const L = s.len + iconSize * 0.5;
        const cx = s.x + Math.sin(s.theta) * L;
        const cy = Math.cos(s.theta) * L;
        return Math.abs(p.x - cx) < iconSize * 0.55 && Math.abs(p.y - cy) < iconSize * 0.55;
      });
    const onDown = e => {
      const p = local(e);
      if (p.y < 0 || p.y > H) return;
      const s = hit(p);
      if (!s) return;
      s.drag = { id: e.pointerId, theta: angleTo(s, p) };
      s.node.classList.add('is-dragging');
      document.documentElement.classList.add('is-grabbing');
    };
    // Touch: stop the page from scrolling when a finger lands on an icon, so it can be dragged.
    const onTouchStart = e => {
      const t = e.touches[0];
      if (t && hit(local(t))) e.preventDefault();
    };
    const onUp = e => {
      for (const s of state) {
        if (s.drag?.id !== e.pointerId) continue;
        s.drag = null;
        s.node.classList.remove('is-dragging');
        document.documentElement.classList.remove('is-grabbing');
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('pointerdown', onDown, true);
    hero.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      io.disconnect();
      ro.disconnect();
      if (running) gsap.ticker.remove(tick);
      window.removeEventListener('pointerdown', onDown, true);
      hero.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [wide]);

  return (
    <div className="hang" ref={root}>
      <p className="sr-only">Tools I design with: {TOOLS.map(t => t.name).join(', ')}.</p>
      {TOOLS.map(tool => (
        <div
          key={tool.id}
          className="hang__item"
          data-tool={tool.id}
          aria-hidden="true"
        >
          <span className="hang__rope" />
          <img className="hang__icon" src={`${BASE}icons/${tool.id}.webp`} alt="" draggable="false" title={tool.name} />
        </div>
      ))}
    </div>
  );
}
