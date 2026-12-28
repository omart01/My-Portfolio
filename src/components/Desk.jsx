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

const TRAVEL = 2.7; // screens of scrolling from arriving at the desk to being inside the display
const clamp01 = gsap.utils.clamp(0, 1);
const span = (v, a, b) => clamp01((v - a) / (b - a));
const inOut = gsap.parseEase('sine.inOut');

export default function Desk() {
  const root = useRef(null);
  const canvas = useRef(null);
  const glow = useRef(null);
  const screen = useRef(null);
  const page = useRef(null);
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
    const rays = document.querySelector('.page-bg .side-rays'); // the page's light beam
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const measure = () => {
      const view = canvas.current.parentElement;
      vw = view.clientWidth;
      vh = view.clientHeight;
      extra = Math.max(0, page.current.offsetHeight - vh);
      section.style.height = `${Math.round(vh * (1 + TRAVEL) + extra)}px`;
      desk?.resize(vw, vh);
    };

    // The beam dims to nothing while the desk arrives, so the lamp takes over as the only light.
    const dimBeam = walked => {
      const left = 1 - inOut(span(walked, -vh, -0.12 * vh));
      rays.style.opacity = left;
      rays.style.display = left > 0 ? '' : 'none'; // also pauses its rendering
      return left;
    };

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
        if (now) el.style.transform = 'none';
      }
      if (now) return; // fully inside: it is just a page, nothing to draw
      if (!desk) return; // still loading: the wall stays empty for a moment
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const { quad, lampAt } = desk.render({ lid, dolly, on, power, beam, px: mouse.x, py: mouse.y, time });
      glow.current.style.transform = `translate3d(${lampAt[0]}px,${lampAt[1]}px,0) scale(${lampAt[2]})`;
      glow.current.style.opacity = power * (1 - dolly);
      el.style.opacity = quad ? on : 0;
      if (quad) el.style.transform = screenMatrix(1, quad, vw, vh);
    };

    const onMove = e => {
      if (e.pointerType !== 'mouse') return;
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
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
      desk = made;
      desk.resize(vw, vh);
      desk.render({ lid: 0, dolly: 0, on: 0, power: 1, beam: 1, px: 0, py: 0, time: 0 });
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
        <div className="desk__screen" ref={screen} onFocus={onFocus}>
          <div ref={page}>
            <Work onScreen />
          </div>
        </div>
      </div>
    </div>
  );
}
