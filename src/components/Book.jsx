import { useEffect, useRef, useState } from 'react';
import { belongs, pages } from '../data/about';
import { gsap } from '../lib/motion';

/*
 * Reading the notebook. The book itself is drawn by the desk's 3D scene; this holds how far it is opened, everything
 * that turns its pages (click, drag, keys, buttons) and the same words as real text for screen readers.
 * view: shared with the desk, which draws { lift, at, side } every frame.
 */
const LAST = pages.length / 2 + 1; // the final spread

// The stops along the way: whole spreads, or page by page when only one fits (side: -1 left, 1 right)
const stopsFor = single => {
  const spreads = Array.from({ length: LAST }, (_, i) => i + 1);
  if (!single) return spreads.map(at => ({ at, side: 0 }));
  return spreads.flatMap(at => [{ at, side: -1 }, { at, side: 1 }]).slice(1, -1); // without the endpapers
};
const pagesAt = ({ at, side }) => [side <= 0 && 2 * at - 3, side >= 0 && 2 * at - 2].filter(i => i !== false && i >= 0 && i < pages.length).map(i => pages[i]);

const clamp = gsap.utils.clamp;

export default function Book({ view, single, onClosed }) {
  const dialog = useRef(null);
  const move = useRef(null); // { to, drag… }
  const [stops] = useState(() => stopsFor(single));
  const [stop, setStop] = useState(0);
  const end = stops.length - 1;

  useEffect(() => {
    const v = view.current;
    const place = () => {
      const i = Math.min(end - 1, Math.floor(v.step));
      const k = v.step - i;
      const a = stops[i];
      const b = stops[i + 1];
      v.at = (a.at + (b.at - a.at) * k) * v.open;
      v.side = a.side + (b.side - a.side) * k;
    };
    v.step = v.open = v.at = v.lift = 0;
    let target = 0;
    let closing = false;

    const go = (to, quick) => {
      target = clamp(0, end, to);
      setStop(target);
      const far = Math.abs(target - v.step);
      gsap.to(v, { step: target, duration: quick ? 0.35 + 0.5 * far : 0.95 + 0.25 * Math.max(0, far - 1), ease: quick ? 'power2.out' : 'power2.inOut', overwrite: 'auto', onUpdate: place });
    };
    const shut = () => {
      if (closing) return;
      closing = true;
      gsap.killTweensOf(v);
      const riffle = 0.55 + 0.1 * v.at; // the pages fall shut together, the thicker the longer
      gsap.timeline({ onUpdate: place, onComplete: onClosed })
        .to(v, { open: 0, duration: riffle, ease: 'power2.inOut' })
        .to(v, { lift: 0, duration: 0.9, ease: 'power3.inOut' }, riffle * 0.55);
      dialog.current.classList.remove('is-open');
    };
    move.current = { by: n => !closing && go(target + n), shut };

    dialog.current.showModal();
    dialog.current.focus({ preventScroll: true });
    dialog.current.classList.add('is-open');
    // Up off the desk first; the cover opens as it arrives
    gsap.timeline({ onUpdate: place })
      .to(v, { lift: 1, duration: 1.15, ease: 'power3.inOut' })
      .to(v, { open: 1, duration: 1.15, ease: 'power2.inOut' }, 0.62);

    // Drag a page across, or click the half you want to turn
    const el = dialog.current;
    let grab = null;
    const down = e => {
      if (closing || e.button || e.target.closest('button')) return;
      grab = { x: e.clientX, y: e.clientY, from: target, dx: 0, t: e.timeStamp, on: false };
    };
    const drag = e => {
      if (!grab) return;
      grab.dx = e.clientX - grab.x;
      if (!grab.on) {
        if (Math.abs(grab.dx) < 8) return;
        grab.on = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add('is-dragging');
        gsap.killTweensOf(v, 'step');
        grab.base = v.step;
      }
      v.step = clamp(Math.max(0, grab.from - 1), Math.min(end, grab.from + 1), grab.base - grab.dx / (view.current.size[0] * (single ? 0.9 : 0.8)));
      place();
    };
    const drop = e => {
      if (!grab) return;
      const g = grab;
      grab = null;
      el.classList.remove('is-dragging');
      if (g.on) {
        const speed = g.dx / Math.max(1, e.timeStamp - g.t);
        const pull = v.step - g.from;
        const turned = e.type === 'pointerup' && (Math.abs(pull) > 0.35 || (Math.abs(speed) > 0.35 && Math.abs(pull) > 0.04));
        go(g.from + (turned ? Math.sign(pull) : 0), true);
        return;
      }
      if (e.type !== 'pointerup') return;
      const [bw, bh] = view.current.size;
      const x = e.clientX - window.innerWidth / 2;
      const y = e.clientY - window.innerHeight / 2;
      if (Math.abs(x) > bw / 2 + 24 || Math.abs(y) > bh / 2 + 40) shut();
      else move.current.by(x > 0 ? 1 : -1);
    };
    const key = e => {
      const n = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (!n) return;
      e.preventDefault();
      move.current.by(n);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', drag);
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('keydown', key);
    return () => {
      gsap.killTweensOf(v);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', drag);
      el.removeEventListener('pointerup', drop);
      el.removeEventListener('pointercancel', drop);
      el.removeEventListener('keydown', key);
    };
  }, [view, stops, end, single, onClosed]);

  return (
    <dialog className="book" ref={dialog} tabIndex={-1} aria-label="About me, a notebook" onCancel={e => (e.preventDefault(), move.current.shut())}>
      <button type="button" className="book__button book__close" onClick={() => move.current.shut()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        <span className="sr-only">Close the notebook</span>
      </button>
      <div className="book__nav">
        <button type="button" className="book__button" aria-disabled={stop === 0} onClick={() => move.current.by(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6l-6 6 6 6" /></svg>
          <span className="sr-only">Previous page</span>
        </button>
        <span className="book__count" aria-hidden="true">{stop + 1} / {stops.length}</span>
        <button type="button" className="book__button" aria-disabled={stop === end} onClick={() => move.current.by(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6" /></svg>
          <span className="sr-only">Next page</span>
        </button>
      </div>
      <div className="sr-only" aria-live="polite">
        {stop === 0 && <p>{belongs.join(' ')}</p>}
        {pagesAt(stops[stop]).map(p => <PageText key={p.title} page={p} />)}
      </div>
    </dialog>
  );
}

// A page as plain text
export function PageText({ page }) {
  return (
    <section>
      <h2>{page.title}</h2>
      {page.text?.map(t => <p key={t}>{t}</p>)}
      {page.path && <ul>{page.path.map(([name, dates]) => <li key={name}>{name}, {dates}</li>)}</ul>}
      {page.stats && <ul>{page.stats.map(([n, label]) => <li key={label}>{n} {label}</li>)}</ul>}
    </section>
  );
}
