import { useEffect, useRef } from 'react';
import { getLenis, gsap, EASE, prefersReducedMotion } from '../lib/motion';

const Media = ({ p }) => {
  if (p.video) {
    if (/\.(mp4|webm)$/i.test(p.video)) return <video src={p.video} controls autoPlay muted playsInline />;
    return <iframe src={p.video} allow="autoplay; fullscreen" allowFullScreen title={p.title} />;
  }
  return [p.cover, ...(p.images || [])].map((src, i) => <img key={i} src={src} alt={`${p.title} ${i + 1}`} />);
};

export default function ProjectViewer({ project, onClose }) {
  const dialog = useRef(null);
  const closing = useRef(false);

  useEffect(() => {
    const d = dialog.current;
    if (!project) return;
    closing.current = false;
    d.showModal();
    getLenis()?.stop();
    if (!prefersReducedMotion()) {
      gsap.fromTo(d, { autoAlpha: 0, y: 40, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: EASE.out });
      gsap.fromTo(d.querySelectorAll('[data-in]'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06, delay: 0.15, ease: EASE.out });
    }
  }, [project]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const d = dialog.current;
    const done = () => {
      d.close();
      getLenis()?.start();
      onClose();
    };
    if (prefersReducedMotion()) return done();
    gsap.to(d, { autoAlpha: 0, y: 24, scale: 0.98, duration: 0.45, ease: 'power2.in', onComplete: done });
  };

  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-labelledby="viewer-title"
      onCancel={e => {
        e.preventDefault();
        close();
      }}
      onClick={e => e.target === dialog.current && close()}
      data-lenis-prevent
    >
      {project && (
        <>
          <button className="viewer__close" aria-label="Close" onClick={close}>
            ×
          </button>
          <div className="viewer__media">
            <Media p={project} />
          </div>
          <div className="viewer__info">
            <p className="viewer__meta" data-in>
              {project.client} · {project.year}
            </p>
            <h3 id="viewer-title" data-in>
              {project.title}
            </h3>
            <p className="viewer__desc" data-in>
              {project.summary}
            </p>
            <ul className="viewer__tags" data-in>
              {(project.tags || []).map(t => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {project.link && (
              <a className="btn btn--small" href={project.link} target="_blank" rel="noopener noreferrer" data-in>
                View full case study
              </a>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
