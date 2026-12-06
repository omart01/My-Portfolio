import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Flip } from 'gsap/Flip';
import { projects } from '../data/projects';
import { gsap, ScrollTrigger, EASE } from '../lib/motion';
import SplitHeading from './SplitHeading';

gsap.registerPlugin(Flip);

export default function Work({ onOpen }) {
  const categories = useMemo(() => ['All', ...new Set(projects.map(p => p.category))], []);
  const [filter, setFilter] = useState('All');
  const grid = useRef(null);
  const flipState = useRef(null);

  const choose = c => {
    if (c === filter) return;
    flipState.current = Flip.getState(grid.current.querySelectorAll('.card'));
    setFilter(c);
  };

  // Smoothly morph the grid between filter states.
  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, {
      duration: 0.8,
      ease: EASE.inOut,
      absolute: true,
      scale: true,
      nested: true,
      onEnter: els => gsap.fromTo(els, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.7, delay: 0.2, ease: EASE.out }),
      onLeave: els => gsap.to(els, { autoAlpha: 0, scale: 0.94, duration: 0.4, ease: EASE.soft }),
      onComplete: () => ScrollTrigger.refresh()
    });
    flipState.current = null;
  }, [filter]);

  return (
    <section className="section" id="work">
      <div className="section__head">
        <SplitHeading>Selected work</SplitHeading>
        <div className="filters" role="tablist" aria-label="Filter projects" data-reveal>
          {categories.map(c => (
            <button key={c} role="tab" aria-selected={c === filter} onClick={() => choose(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid" ref={grid}>
        {projects.map((p, i) => {
          const hidden = filter !== 'All' && p.category !== filter;
          return (
            <button
              key={p.title}
              className={`card${p.featured ? ' card--featured' : ''}${hidden ? ' is-hidden' : ''}`}
              data-flip-id={p.title}
              data-card
              onClick={() => onOpen(p)}
              tabIndex={hidden ? -1 : 0}
              aria-hidden={hidden}
            >
              <div className="card__media">
                <img src={p.cover} alt={`${p.title} — ${p.category}`} loading={i < 2 ? 'eager' : 'lazy'} data-parallax />
                <span className="card__view">View project</span>
              </div>
              <div className="card__info">
                <h3>{p.title}</h3>
                <p>
                  {p.category} · {p.year}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
