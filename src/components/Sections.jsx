import { useState } from 'react';
import { site } from '../data/site';
import SplitHeading from './SplitHeading';

export function Clients() {
  const row = [...site.clients, ...site.clients];
  return (
    <section className="clients" aria-label="Clients">
      <p className="clients__label">Trusted by</p>
      <div className="marquee">
        <ul className="marquee__track">
          {row.map((c, i) => (
            <li key={i} aria-hidden={i >= site.clients.length}>
              {c}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section className="section about" id="about">
      <div className="about__photo" data-reveal="image">
        <img src={`${import.meta.env.BASE_URL}card/portrait.webp`} alt={`Portrait of ${site.name}`} loading="lazy" data-parallax />
      </div>
      <div className="about__text">
        <SplitHeading>About</SplitHeading>
        <p className="lead" data-reveal>
          {site.about.lead}
        </p>
        <p data-reveal>{site.about.body}</p>
        <div className="tools" data-reveal>
          <h3>Tools</h3>
          <ul>
            {site.about.tools.map(t => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Services() {
  return (
    <section className="section" id="services">
      <div className="section__head">
        <SplitHeading>What I do</SplitHeading>
      </div>
      <div className="services">
        {site.services.map((s, i) => (
          <article className="service" key={s.title} data-reveal>
            <span className="service__num">{String(i + 1).padStart(2, '0')}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section className="section">
      <div className="section__head">
        <SplitHeading>How we'll work</SplitHeading>
      </div>
      <ol className="steps">
        {site.process.map(s => (
          <li key={s.title} data-reveal>
            <span className="steps__line" aria-hidden="true" />
            <strong>{s.title}</strong>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Testimonials() {
  if (!site.testimonials.length) return null;
  return (
    <section className="section">
      <div className="section__head">
        <SplitHeading>Kind words</SplitHeading>
      </div>
      <div className="quotes">
        {site.testimonials.map((t, i) => (
          <figure className="quote" key={i} data-reveal>
            <blockquote>“{t.quote}”</blockquote>
            <figcaption>
              <strong>{t.name}</strong> — {t.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Contact() {
  const [status, setStatus] = useState('idle');

  const submit = async e => {
    e.preventDefault();
    if (site.formspreeId === 'YOUR_FORM_ID') {
      setStatus('unconfigured');
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch(`https://formspree.io/f/${site.formspreeId}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(e.currentTarget)
      });
      if (!res.ok) throw new Error();
      setStatus('sent');
      e.currentTarget.reset();
    } catch {
      setStatus('error');
    }
  };

  const messages = {
    sending: 'Sending…',
    sent: "Thanks! I'll reply within 48 hours.",
    error: `Something went wrong. Please email ${site.email} instead.`,
    unconfigured: 'The form isn’t connected yet. Add your Formspree ID in src/data/site.js.'
  };

  return (
    <section className="section contact" id="contact">
      <SplitHeading className="contact__title">Have a project in mind?</SplitHeading>
      <p data-reveal>Tell me about it. I reply within 48 hours.</p>
      <a className="contact__email" href={`mailto:${site.email}`} data-reveal data-magnetic>
        {site.email}
      </a>

      <form className="form" onSubmit={submit} data-reveal>
        <label>
          Name
          <input name="name" required autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Budget
          <select name="budget" defaultValue="$1k – $5k">
            <option>Under $1k</option>
            <option>$1k – $5k</option>
            <option>$5k – $15k</option>
            <option>$15k+</option>
          </select>
        </label>
        <label className="form__full">
          Project details
          <textarea name="message" rows={5} required />
        </label>
        <button className="btn" type="submit" disabled={status === 'sending'} data-magnetic>
          Send message
        </button>
        <p className="form__status" role="status">
          {messages[status] || ''}
        </p>
      </form>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <p>
        © {new Date().getFullYear()} {site.name}
      </p>
      <ul className="socials">
        {site.socials.map(s => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="me noopener noreferrer">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      <a href="#top" className="footer__top">
        Back to top ↑
      </a>
    </footer>
  );
}
