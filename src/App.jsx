import { useEffect, useState } from 'react';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Work from './components/Work';
import ProjectViewer from './components/ProjectViewer';
import { Clients, About, Services, Process, Testimonials, Contact, Footer } from './components/Sections';
import { startSmoothScroll, scrollToTarget, gsap, ScrollTrigger, EASE, prefersReducedMotion } from './lib/motion';

startSmoothScroll();

export default function App() {
  const [project, setProject] = useState(null);

  // Smooth in-page anchor links through Lenis.
  useEffect(() => {
    const onClick = e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      e.preventDefault();
      scrollToTarget(a.getAttribute('href'));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Scroll-driven motion for everything below the hero.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      // Headings: words rise out of masks.
      gsap.utils.toArray('[data-split]').forEach(h => {
        gsap.to(h.querySelectorAll('.mask__inner'), {
          y: 0,
          yPercent: 0,
          duration: 1.3,
          stagger: 0.06,
          ease: EASE.out,
          scrollTrigger: { trigger: h, start: 'top 88%', once: true }
        });
      });

      // Generic blocks: fade and lift, batched so siblings cascade.
      ScrollTrigger.batch('[data-reveal]:not([data-reveal="image"])', {
        start: 'top 90%',
        once: true,
        onEnter: els => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.09, ease: EASE.out })
      });

      // Project cards & images: curtain wipe, image settles from a slight zoom.
      ScrollTrigger.batch('[data-card], [data-reveal="image"]', {
        start: 'top 92%',
        once: true,
        onEnter: els =>
          els.forEach((el, i) => {
            const media = el.querySelector('.card__media') || el;
            gsap.to(media, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1.4, delay: i * 0.1, ease: EASE.out });
            gsap.to(el.querySelector('.card__info'), { autoAlpha: 1, y: 0, duration: 1.1, delay: 0.25 + i * 0.1, ease: EASE.out });
          })
      });

      // Gentle parallax inside image frames (scrubbed to scroll, so it glides with Lenis).
      gsap.utils.toArray('[data-parallax]').forEach(img => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
      });

      // Process timeline lines draw across.
      gsap.utils.toArray('.steps__line').forEach((line, i) => {
        gsap.to(line, { scaleX: 1, duration: 1.4, delay: i * 0.12, ease: EASE.inOut, scrollTrigger: { trigger: line, start: 'top 90%', once: true } });
      });

      // Magnetic buttons: follow the cursor slightly, spring back on leave.
      if (window.matchMedia('(hover: hover)').matches) {
        gsap.utils.toArray('[data-magnetic]').forEach(el => {
          const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
          const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
          el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.25);
            y((e.clientY - r.top - r.height / 2) * 0.35);
          });
          el.addEventListener('pointerleave', () => {
            x(0);
            y(0);
          });
        });
      }
    });
    // Recalculate trigger positions once images and fonts have settled.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts.ready.then(refresh);
    return () => {
      window.removeEventListener('load', refresh);
      ctx.revert();
    };
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Clients />
        <Work onOpen={setProject} />
        <About />
        <Services />
        <Process />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
      <ProjectViewer project={project} onClose={() => setProject(null)} />
    </>
  );
}
