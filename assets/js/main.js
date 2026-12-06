(() => {
  const projects = window.PROJECTS || [];
  const grid = document.getElementById('project-grid');
  const filtersEl = document.querySelector('.filters');
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Filters ----
  const categories = ['All', ...new Set(projects.map(p => p.category).filter(Boolean))];
  filtersEl.innerHTML = categories.map((c, i) =>
    `<button role="tab" aria-selected="${i === 0}" data-filter="${esc(c)}">${esc(c)}</button>`).join('');

  // ---- Grid ----
  grid.innerHTML = projects.map((p, i) => `
    <button class="card${p.featured ? ' card--featured' : ''} reveal" data-index="${i}" data-category="${esc(p.category)}">
      <div class="card__img"><img src="${esc(p.cover)}" alt="${esc(p.title)} — ${esc(p.category)}" loading="lazy"></div>
      <div class="card__info">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.category)} · ${esc(p.year)}</p>
      </div>
    </button>`).join('');

  filtersEl.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const f = btn.dataset.filter;
    filtersEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b === btn));
    grid.querySelectorAll('.card').forEach(card => {
      card.hidden = f !== 'All' && card.dataset.category !== f;
    });
  });

  // ---- Lightbox ----
  const lb = document.getElementById('lightbox');
  const media = lb.querySelector('.lightbox__media');
  const mediaFor = p => {
    if (p.video) {
      if (/\.(mp4|webm)$/i.test(p.video)) return `<video src="${esc(p.video)}" controls autoplay muted playsinline></video>`;
      return `<iframe src="${esc(p.video)}" allow="autoplay; fullscreen" allowfullscreen title="${esc(p.title)}"></iframe>`;
    }
    return [p.cover, ...(p.images || [])].map(src => `<img src="${esc(src)}" alt="${esc(p.title)}">`).join('');
  };

  grid.addEventListener('click', e => {
    const card = e.target.closest('.card');
    if (!card) return;
    const p = projects[card.dataset.index];
    media.innerHTML = mediaFor(p);
    lb.querySelector('.lightbox__meta').textContent = `${p.client} · ${p.year}`;
    lb.querySelector('h3').textContent = p.title;
    lb.querySelector('.lightbox__desc').textContent = p.summary || '';
    lb.querySelector('.lightbox__tags').innerHTML = (p.tags || []).map(t => `<li>${esc(t)}</li>`).join('');
    const link = lb.querySelector('.lightbox__link');
    link.hidden = !p.link;
    if (p.link) link.href = p.link;
    lb.showModal();
  });

  const closeLb = () => { lb.close(); media.innerHTML = ''; };
  lb.querySelector('.lightbox__close').addEventListener('click', closeLb);
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  lb.addEventListener('cancel', () => { media.innerHTML = ''; });

  // ---- Mobile nav ----
  const toggle = document.querySelector('.nav__toggle');
  const links = document.getElementById('nav-links');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', !open);
    links.classList.toggle('is-open', !open);
  });
  links.addEventListener('click', e => {
    if (e.target.tagName === 'A') { toggle.setAttribute('aria-expanded', 'false'); links.classList.remove('is-open'); }
  });

  // ---- Scroll reveal ----
  const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('is-visible'));

  document.getElementById('year').textContent = new Date().getFullYear();
})();
