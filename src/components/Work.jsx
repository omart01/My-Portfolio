import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chapters, projects } from '../data/work';
import { createPasses } from '../lib/passes';
import { prefersReducedMotion } from '../lib/motion';

/*
 * Work samples: one pass per project, hanging in a row. The chosen one comes forward and the others make room; the
 * background, the name in the headline and the books under the passes follow it. It moves on by itself until the visitor
 * takes over (hover, tap, swipe, keyboard, or the pause button). The movement is in lib/passes.js.
 */

const BASE = import.meta.env.BASE_URL;
const PACE = 3000; // ms per project while it plays

// Simple shapes for the demo projects
const MARKS = {
  burst: <path d="M50 8v84M8 50h84M20 20l60 60M80 20L20 80" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />,
  leaf: <path d="M14 86C10 38 40 10 90 12c2 48-26 78-76 74Zm0 0 44-44" fill="none" stroke="currentColor" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />,
  sun: <><circle cx="50" cy="50" r="22" fill="currentColor" /><path d="M50 6v12M50 82v12M6 50h12M82 50h12M19 19l8 8M73 73l8 8M81 19l-8 8M27 73l-8 8" stroke="currentColor" strokeWidth="9" strokeLinecap="round" /></>,
  ring: <><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="16" /><circle cx="74" cy="26" r="13" fill="currentColor" /></>,
  steps: <path d="M8 92V64h28V36h28V8h28v84Z" fill="currentColor" />
};

function Mark({ project }) {
  return project.icon
    ? <img className="mark" src={BASE + project.icon} alt="" draggable="false" />
    : <svg className="mark" viewBox="0 0 100 100" aria-hidden="true">{MARKS[project.mark]}</svg>;
}

// Where the blurred marks float in the background: left %, top %, size (vmin), turn
const FLOATS = [[3, 6, 15, -14], [17, 48, 10, 12], [31, 14, 12, 8], [38, 62, 13, -10], [52, 40, 9, 16], [63, 72, 12, -6], [70, 20, 14, 10], [82, 52, 17, -12], [93, 12, 11, 6], [90, 80, 13, 14]];

export default function Work() {
  const root = useRef(null);
  const passes = useRef(null);
  const [active, setActive] = useState(0);
  const [before, setBefore] = useState(null); // the project we came from, on its way out
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [near, setNear] = useState(false);
  const project = projects[active];
  const now = useRef(0);

  const show = index => {
    const next = (index + projects.length) % projects.length;
    if (next === now.current) return;
    setBefore(now.current);
    now.current = next;
    setActive(next);
  };
  const choose = index => {
    setPlaying(false);
    show(index);
  };
  const chosen = useRef(choose);
  chosen.current = choose;

  useLayoutEffect(() => {
    passes.current = createPasses(root.current, { projects, base: BASE, still: prefersReducedMotion(), onChoose: i => chosen.current(i) });
    return () => passes.current.dispose();
  }, []);

  useLayoutEffect(() => passes.current.show(active), [active]);

  // The passes drop in when the section arrives, and everything rests while it is out of sight
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      passes.current.run(e.isIntersecting);
      if (e.intersectionRatio > 0.5) passes.current.drop();
      setNear(e.intersectionRatio > 0.5);
    }, { threshold: [0, 0.51] });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !near) return undefined;
    const t = setTimeout(() => show(active + 1), PACE);
    return () => clearTimeout(t);
  }, [playing, near, active]);

  return (
    <section className="work" id="work" ref={root} aria-labelledby="work-title" style={{ '--accent': project.accent }}>
      <div className="work__wash" aria-hidden="true">
        {projects.map((p, i) => (
          <div key={p.id} className={`wash${i === active ? ' is-on' : ''}`} style={{ '--a': p.wash[0], '--b': p.wash[1], '--c': p.wash[2] }} />
        ))}
        {[before, active].map(i => i !== null && (
          <div key={projects[i].id} className={`floats${i === active ? '' : ' is-leaving'}`} style={{ color: projects[i].accent }}>
            {FLOATS.map(([x, y, size, turn], k) => (
              <span key={k} style={{ left: `${x}%`, top: `${y}%`, width: `${size}vmin`, rotate: `${turn}deg`, animationDelay: `${k * -1.7}s` }}><Mark project={projects[i]} /></span>
            ))}
          </div>
        ))}
      </div>

      <div className="passes">
        {projects.map((p, i) => (
          <button key={p.id} type="button" className="pass" aria-pressed={i === active} aria-label={`${p.name}, ${p.kind}`} style={{ '--card': p.card, '--ink': p.ink, '--strap': p.strap }} onClick={() => choose(i)} onFocus={e => e.target.matches(':focus-visible') && choose(i)}>
            <span className="pass__shadow" />
            <span className="pass__strap" />
            <span className="pass__turn">
              <i className="pass__edge" /><i className="pass__edge" /><i className="pass__edge" />
              <span className="pass__face">
                <span className="pass__top">Omar Khaled</span>
                <Mark project={p} />
                <span className="pass__name">{p.name}</span>
                <span className="pass__kind">{p.kind}</span>
                <span className="pass__shine" />
              </span>
            </span>
            <span className="pass__clip" />
          </button>
        ))}
      </div>

      <div className="books" aria-hidden="true">
        {chapters.map((title, i) => (
          <div key={title} className={`mini mini--${i % 4}`}>
            <span className="mini__shadow" />
            <span className="mini__turn">
              <i className="mini__back" /><i className="mini__spine" /><i className="mini__pages" />
              <span className="mini__front"><b>{title}</b><span className="mini__mark">{projects.map(p => <Mark key={p.id} project={p} />)}</span></span>
            </span>
          </div>
        ))}
      </div>

      <div className="work__foot">
        <h2 className="work__title" id="work-title">
          <span className="sr-only">Selected works</span>
          <span aria-hidden="true">
            Selected works
            <br />
            for{' '}
            <span className="roll">
              {before !== null && <Word key={`out-${before}-${active}`} text={`${projects[before].name}.`} out color={projects[before].accent} />}
              <Word key={active} text={`${project.name}.`} />
            </span>
          </span>
        </h2>
        <div className="work__actions">
          <button type="button" className="work__play" aria-label={playing ? 'Pause' : 'Play through the projects'} onClick={() => setPlaying(!playing)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">{playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.6v10.8L13 8z" />}</svg>
          </button>
          {/* '#' until the case study exists: stay here instead of jumping to the top */}
          <a className="work__open" href={project.href} onClick={e => project.href === '#' && e.preventDefault()}>View case study</a>
        </div>
      </div>
    </section>
  );
}

// The project's name, rolling in letter by letter
function Word({ text, out, color }) {
  return (
    <span className={`word${out ? ' word--out' : ''}`} style={{ color }}>
      {[...text].map((c, i) => <i key={i} style={{ animationDelay: `${out ? i * 6 : 110 + i * 26}ms` }}>{c === ' ' ? '\u00a0' : c}</i>)}
    </span>
  );
}
