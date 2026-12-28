import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import SplitText from './reactbits/SplitText';
import { getLenis, gsap, prefersReducedMotion } from '../lib/motion';
import { jobs } from '../data/experience';

/*
 * "How I got here." – career stages as papers pinned to the page's own dark wall, joined by one thread.
 * Wide screens: the section sticks and scrolling walks sideways along the wall.
 * Small screens / reduced motion: the same papers hang down one vertical thread.
 * Each paper is a damped pendulum on its pin: it swings with the scroll and when the pointer brushes it.
 */

const BASE = import.meta.env.BASE_URL;
const WALL = '(min-width: 901px) and (min-height: 640px)';
const REST = [-1.6, 1.4, -0.8, 1.8, -1]; // resting tilt of each paper, degrees
const SPRING = 60;
const DAMP = 3.2;
const clamp = gsap.utils.clamp;

function Face({ job, heading: H = 'h3' }) {
  return (
    <>
      <p className="paper__row">
        <span>{job.dates}</span>
        <span>{job.type}</span>
      </p>
      {job.icon && <img className="paper__sticker" src={BASE + job.icon} alt="" width="56" height="56" />}
      <H className="paper__company">{job.company}</H>
      <p className="paper__title">{job.title}</p>
      {job.stat && (
        <p className="paper__stat">
          <strong>{job.stat[0]}</strong> {job.stat[1]}
        </p>
      )}
      <p className="paper__line">{job.line}</p>
    </>
  );
}

const Place = ({ job }) => <span>{[job.place, job.length].filter(Boolean).join(' · ')}</span>;

export default function Experience() {
  const root = useRef(null);
  const track = useRef(null);
  const path = useRef(null);
  const dialog = useRef(null);
  const sheet = useRef(null);
  const source = useRef(null); // the pinned paper that is currently opened
  const closing = useRef(false);
  const [open, setOpen] = useState(null);
  const reduce = prefersReducedMotion();
  const [wall, setWall] = useState(() => !reduce && window.matchMedia(WALL).matches);

  useEffect(() => {
    const mq = window.matchMedia(WALL);
    const on = () => setWall(!reduce && mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [reduce]);

  // Layout + one ticker for the sideways walk, the thread and the swinging papers.
  useLayoutEffect(() => {
    const section = root.current;
    const wallEl = track.current;
    const line = path.current;
    const papers = [...wallEl.querySelectorAll('.paper')].map((el, i) => ({
      el,
      shade: el.querySelector('.paper__shade'),
      pin: el.querySelector('.pin'),
      rest: REST[i % REST.length],
      a: 0, // swing angle on top of the resting tilt
      v: 0,
      x: 0,
      y: 0,
      w: 0,
      pinned: false
    }));
    let dist = 0;
    let vw = 0;
    let vh = 0;
    let total = 0;
    let steps = []; // thread length at evenly spaced samples, to draw it up to a position on the wall
    let last = null;

    const measure = () => {
      vw = document.documentElement.clientWidth;
      vh = window.innerHeight;
      dist = wall ? Math.max(0, wallEl.scrollWidth - vw) : 0;
      section.style.height = wall ? `calc(100svh + ${dist}px)` : '';
      papers.forEach(p => {
        p.w = p.el.offsetWidth;
        p.x = p.el.offsetLeft + p.w / 2;
        p.y = p.el.offsetTop + 14;
      });
      // The thread sags a little between pins (sideways) or sways between them (downwards).
      let d = wall ? `M ${papers[0].x - vw * 0.9} ${-20}` : `M ${papers[0].x} ${papers[0].y}`;
      papers.forEach((p, i) => {
        const q = i ? papers[i - 1] : wall ? { x: p.x - vw * 0.9, y: -20 } : null;
        if (!q) return;
        const mx = (q.x + p.x) / 2 + (wall ? 0 : (i % 2 ? 1 : -1) * 30);
        const my = (q.y + p.y) / 2 + (wall ? 70 : 0);
        d += ` Q ${mx} ${my} ${p.x} ${p.y}`;
      });
      line.setAttribute('d', d);
      total = line.getTotalLength();
      line.style.strokeDasharray = `${total} ${total}`;
      steps = Array.from({ length: 121 }, (_, i) => {
        const l = (total * i) / 120;
        const pt = line.getPointAtLength(l);
        return [wall ? pt.x : pt.y, l];
      });
    };

    const lengthAt = pos => {
      const i = steps.findIndex(s => s[0] >= pos);
      if (i < 0) return total;
      if (i === 0) return 0;
      const [a, la] = steps[i - 1];
      const [b, lb] = steps[i];
      return la + ((pos - a) / (b - a || 1)) * (lb - la);
    };

    const frame = (time, delta) => {
      const r = section.getBoundingClientRect();
      const walked = clamp(0, dist, -r.top);
      if (wall) wallEl.style.transform = `translate3d(${-walked}px,0,0)`;
      // The thread runs just ahead of the reader.
      const tip = wall ? walked + vw * 0.86 - Math.max(0, r.top) * 0.9 : vh * 0.8 - wallEl.getBoundingClientRect().top;
      line.style.strokeDashoffset = total - lengthAt(tip);

      const dt = Math.min(delta / 1000, 1 / 30);
      const pos = wall ? walked : -r.top;
      const speed = last === null ? 0 : clamp(-3000, 3000, (pos - last) / Math.max(delta / 1000, 1 / 240));
      last = pos;
      papers.forEach((p, i) => {
        if (!p.pinned && tip > (wall ? p.x : p.y)) {
          p.pinned = true; // thread reaches the pin: it goes in, the paper gives a small swing
          p.v += i % 2 ? -26 : 26;
          gsap.fromTo(p.pin, { scale: 1.7, y: -10 }, { scale: 1, y: 0, duration: 0.6, ease: 'expo.out' });
        }
        const drive = wall ? speed * 0.09 : speed * 0.025 * (i % 2 ? -1 : 1);
        p.v += (drive - SPRING * p.a - DAMP * p.v) * dt;
        p.a = clamp(-7, 7, p.a + p.v * dt);
        p.el.style.transform = `rotate(${(p.rest + p.a).toFixed(3)}deg)`;
        if (wall) {
          // Papers sit in the light around the middle of the wall and fall into shade at its edges.
          const off = Math.abs(p.x - walked - vw / 2) / (vw / 2);
          p.shade.style.opacity = clamp(0, 0.6, (off - 0.45) * 0.9).toFixed(3);
        }
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wallEl);
    window.addEventListener('resize', measure);

    if (reduce) {
      papers.forEach(p => (p.el.style.transform = `rotate(${p.rest}deg)`));
      line.style.strokeDashoffset = 0;
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', measure);
      };
    }

    frame(0, 16);
    let running = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === running) return;
      running = e.isIntersecting;
      last = null;
      if (running) gsap.ticker.add(frame);
      else {
        frame(0, 16); // settle at the end position
        gsap.ticker.remove(frame);
      }
    }, { rootMargin: '20% 0px' });
    io.observe(section);

    // Brush a paper with the pointer and it swings the way you moved.
    const brush = e => {
      if (e.pointerType !== 'mouse') return;
      const p = papers.find(q => q.el.contains(e.target));
      if (p) p.v += clamp(-9, 9, -e.movementX * 0.35);
    };
    wallEl.addEventListener('pointermove', brush);

    return () => {
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(frame);
      window.removeEventListener('resize', measure);
      wallEl.removeEventListener('pointermove', brush);
      section.style.height = '';
      wallEl.style.transform = '';
      papers.forEach(p => {
        p.el.style.transform = '';
        p.shade.style.opacity = '';
      });
    };
  }, [wall, reduce]);

  // Keyboard: bring the focused paper into view (the wall moves with the page scroll).
  const onFocus = e => {
    if (!wall || !e.target.matches(':focus-visible')) return;
    const el = e.target.closest('.paper');
    const top = root.current.getBoundingClientRect().top + window.scrollY;
    const x = el.offsetLeft + el.offsetWidth / 2 - document.documentElement.clientWidth / 2;
    const max = root.current.offsetHeight - window.innerHeight;
    getLenis()?.scrollTo(top + clamp(0, max, x), { duration: 0.8 });
  };

  // Take a paper off the wall: it flies from its pin to the middle, straightens and shows the details.
  const from = () => {
    const el = source.current;
    const a = el.getBoundingClientRect();
    const box = sheet.current;
    gsap.set(box, { clearProps: 'transform' });
    const b = box.getBoundingClientRect();
    return {
      x: a.left + a.width / 2 - (b.left + b.width / 2),
      y: a.top + a.height / 2 - (b.top + b.height / 2),
      scale: el.offsetWidth / b.width,
      rotation: Number(gsap.getProperty(el, 'rotation')) || 0
    };
  };

  const show = (job, e) => {
    if (open) return;
    source.current = e.currentTarget.closest('.paper');
    flushSync(() => setOpen(job));
    dialog.current.showModal();
    sheet.current.focus({ preventScroll: true }); // start reading at the top
    getLenis()?.stop();
    if (reduce) return;
    const start = from();
    source.current.style.visibility = 'hidden';
    gsap.fromTo('.reader__dim', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' });
    gsap.fromTo(sheet.current, start, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.9, ease: 'expo.out' });
    gsap.fromTo(sheet.current.querySelectorAll('[data-more]'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.05, delay: 0.15, ease: 'expo.out' });
  };

  const hide = () => {
    if (!open || closing.current) return;
    closing.current = true;
    const end = () => {
      const el = source.current;
      el.style.visibility = '';
      dialog.current.close();
      getLenis()?.start();
      closing.current = false;
      setOpen(null);
    };
    if (reduce) return end();
    const now = { x: gsap.getProperty(sheet.current, 'x'), y: gsap.getProperty(sheet.current, 'y'), scale: gsap.getProperty(sheet.current, 'scale'), rotation: gsap.getProperty(sheet.current, 'rotation') };
    gsap.killTweensOf(sheet.current);
    const back = from();
    gsap.to('.reader__dim', { opacity: 0, duration: 0.5, ease: 'power2.inOut', overwrite: true });
    gsap.to(sheet.current.querySelectorAll('[data-more]'), { opacity: 0, duration: 0.2, overwrite: true });
    gsap.fromTo(sheet.current, now, { ...back, duration: 0.55, ease: 'power3.inOut', onComplete: end });
  };

  return (
    <section className={`exp${wall ? ' exp--wall' : ''}`} id="experience" ref={root} aria-labelledby="exp-title">
      <span id="exp-title" className="sr-only">How I got here.</span>
      <div className="exp__view">
        <div className="exp__track" ref={track}>
          <svg className="exp__thread" aria-hidden="true"><path ref={path} /></svg>
          <SplitText
            tag="h2"
            text="How I got here."
            className="exp__title"
            splitType="chars"
            delay={22}
            duration={1.1}
            ease="expo.out"
            from={{ opacity: 0, y: 60 }}
            to={{ opacity: 1, y: 0 }}
            textAlign="left"
          />
          {jobs.map(job => (
            <article key={job.id} className={`paper paper--${job.paper}`}>
              <span className={`pin${job.current ? ' pin--now' : ''}`} aria-hidden="true" />
              <Face job={job} />
              <div className="paper__foot">
                <Place job={job} />
                {job.more.length > 0 && (
                  <button type="button" className="paper__open" aria-label={`Read more about ${job.company}`} aria-haspopup="dialog" onFocus={onFocus} onClick={e => show(job, e)}>
                    Read more
                  </button>
                )}
              </div>
              {job.current && <img className="paper__portrait" src={`${BASE}card/card-portrait.webp`} alt="" draggable="false" />}
              <span className="paper__shade" aria-hidden="true" />
            </article>
          ))}
        </div>
      </div>

      <dialog className="reader" ref={dialog} aria-label={open ? open.company : undefined} onCancel={e => (e.preventDefault(), hide())} onClick={e => !sheet.current?.contains(e.target) && hide()}>
        <div className="reader__dim" />
        {open && (
          <div className={`reader__sheet paper--${open.paper}`} ref={sheet} tabIndex={-1} data-lenis-prevent>
            <Face job={open} heading="h2" />
            <ul className="paper__more">
              {open.more.map(m => <li key={m} data-more>{m}</li>)}
            </ul>
            <div className="paper__foot" data-more>
              <Place job={open} />
              <button type="button" className="paper__open" onClick={hide}>Pin it back</button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
