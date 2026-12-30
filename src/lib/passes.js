// The movement of the work section: passes swinging on their straps, and the books that follow the chosen one.
// Every pass hangs from a point that springs to its place in the row. Its swing and its turn come from how that point
// moves, so when one comes forward the whole row reacts. Only transforms are written, on GSAP's ticker.
import { gsap } from './motion';

const REST = 0.72; // size of a pass that is not chosen
const clamp = gsap.utils.clamp;
const spring = (o, key, to, k, c, dt) => {
  const v = `${key}V`;
  const a = k * (to - o[key]) - c * o[v];
  o[v] += a * dt;
  o[key] += o[v] * dt;
  return a;
};

export function createPasses(root, { projects, base, still, onChoose }) {
  const area = root.querySelector('.passes');
  const shelf = root.querySelector('.books');
  const passes = [...root.querySelectorAll('.pass')].map((el, i) => ({
    el, i,
    strap: el.querySelector('.pass__strap'), turn: el.querySelector('.pass__turn'),
    shine: el.querySelector('.pass__shine'), shadow: el.querySelector('.pass__shadow'),
    x: 0, xV: 0, s: REST, sV: 0, y: 0, yV: 0, yaw: 0, yawV: 0, swing: 0, swingV: 0, wait: 0.05 + i * 0.07
  }));
  const books = [...root.querySelectorAll('.mini')].map((el, i) => ({
    el, i, turn: el.querySelector('.mini__turn'), shadow: el.querySelector('.mini__shadow'), marks: [...el.querySelectorAll('.mark')],
    x: 0, xV: 0, y: 0, yV: 0, flip: 0, flipV: 0, flipTo: 0, wait: 0.5 + i * 0.06, due: 0, wears: -1, next: 0
  }));
  const art = projects.map(p => (p.art ? `url("${new URL(base + p.art, document.baseURI).href}")` : 'none')); // whole addresses: a stylesheet reads them
  let active = 0;
  let W = 1;
  let cardW = 1;
  let cardH = 1;
  let gap = 1; // between books
  let shown = books.length;
  let places = [];
  let dropped = still;
  let time = 0;
  let pointer = null; // [x, y, vx]
  let running = false;
  let narrow = false; // phones and upright tablets

  // Where every pass hangs: evenly, with more room around the chosen one. On narrow screens the row slides instead.
  const arrange = () => {
    const side = narrow ? 0 : W * -0.014;
    const share = i => (i === active ? 1.75 : Math.abs(i - active) === 1 ? 1.02 : 0.94);
    const total = projects.reduce((n, _, i) => n + share(i), 0);
    const unit = narrow ? cardW * 0.74 : (W - 2 * side) / total;
    let at = side;
    places = projects.map((_, i) => {
      const mid = at + (share(i) * unit) / 2;
      at += share(i) * unit;
      return mid;
    });
    if (narrow) {
      const shift = clamp(W - at, 0, W / 2 - places[active]);
      places = places.map(x => x + shift);
    }
  };
  const rowStart = () => {
    const width = (shown - 1) * gap;
    const edge = gap * 0.8;
    return clamp(edge, Math.max(edge, W - edge - width), places[active] - width * (places[active] / W));
  };
  const wear = (b, p) => {
    b.wears = p;
    b.el.style.setProperty('--card', projects[p].card);
    b.el.style.setProperty('--deep', projects[p].strap);
    b.el.style.setProperty('--soft', projects[p].light[0]);
    b.el.style.setProperty('--art', art[p]);
    b.el.classList.toggle('has-art', !!projects[p].art);
    b.el.style.setProperty('--ink', projects[p].ink);
    b.marks.forEach((m, k) => { m.style.display = k === p ? '' : 'none'; });
  };

  const settle = () => { // no movement: everything in its place
    passes.forEach(p => Object.assign(p, { x: places[p.i], xV: 0, s: p.i === active ? 1 : REST, yaw: restYaw(p), swing: 0 }));
    books.forEach(b => {
      b.x = rowStart() + b.i * gap;
      if (b.wears !== active) wear(b, active);
    });
    draw();
  };
  const restYaw = p => (p.i === active ? (pointer ? clamp(-14, 14, (pointer[0] - p.x) * 0.06) : 0) : (p.x < places[active] ? 1 : -1) * (18 + Math.abs(p.x - places[active]) / W * 16 + (p.i % 3) * 5));

  const measure = () => {
    W = area.clientWidth;
    narrow = window.innerWidth <= 760 || window.innerWidth < window.innerHeight;
    const first = passes[0].el;
    cardW = first.offsetWidth;
    cardH = first.offsetHeight;
    const book = books[0].el.offsetWidth;
    shown = W < 700 ? 5 : books.length;
    gap = narrow ? Math.min(book * 1.36, (W - book * 1.4) / (shown - 1)) : book * 1.62;
    books.forEach(b => { b.el.style.display = b.i < shown ? '' : 'none'; });
    arrange();
    if (!dropped) {
      passes.forEach(p => { p.y = -cardH * 1.7; }); // waiting above the rail…
      books.forEach(b => { b.y = cardH * 1.6; }); // …and below the edge
    }
    if (still || !running) settle();
  };

  const draw = () => {
    passes.forEach(p => {
      p.el.style.transform = `translate3d(${p.x - cardW / 2}px,${p.y}px,0) rotate(${p.swing}rad) scale(${p.s})`;
      p.el.style.zIndex = p.i === active ? 30 : Math.round(p.s * 20);
      p.turn.style.transform = `perspective(900px) rotateY(${p.yaw}deg)`;
      p.strap.style.transform = `scaleX(${Math.max(0.22, Math.cos((p.yaw * 0.8 * Math.PI) / 180))})`;
      p.shine.style.transform = `translate3d(${clamp(-70, 70, p.yaw * 1.4 + p.swing * 120)}%,0,0)`;
      p.shadow.style.transform = `translate3d(${10 - p.swing * 60}%,${8 + p.s * 6}%,0) scaleX(${Math.max(0.3, Math.cos((p.yaw * Math.PI) / 180))})`;
    });
    const mid = (shown - 1) / 2;
    books.forEach(b => {
      if (b.i >= shown) return;
      const arc = ((b.i - mid) / mid) ** 2 * 7;
      const lean = clamp(-26, 26, b.xV * 0.02) + (b.i - mid) * 1.3;
      b.el.style.transform = `translate3d(${b.x}px,${b.y + arc}px,0) translateX(-50%) rotate(${lean}deg)`;
      b.turn.style.transform = `perspective(700px) rotateX(${clamp(-14, 14, b.flipV * 0.02)}deg) rotateY(${b.flip + 12 * Math.sin(b.i * 2.1)}deg)`;
      b.shadow.style.transform = `translate3d(16%,10%,0) scaleX(${Math.max(0.2, Math.abs(Math.cos((b.flip * Math.PI) / 180)))})`;
    });
  };

  const step = dt => {
    time += dt;
    passes.forEach(p => {
      const a = spring(p, 'x', places[p.i], 62, 13, dt);
      spring(p, 's', p.i === active ? 1 : REST, 90, 13, dt);
      if (dropped && (p.wait -= dt) < 0) spring(p, 'y', 0, 120, 12, dt);
      const reach = cardH * 1.1;
      const breeze = 0.1 * Math.sin(time * 0.9 + p.i * 1.7);
      p.swingV += (-17 * p.swing - 1.7 * p.swingV + (a / reach) * 0.55 + breeze) * dt;
      p.swing = clamp(-0.6, 0.6, p.swing + p.swingV * dt);
      p.yawV += (-24 * (p.yaw - restYaw(p)) - 3.4 * p.yawV + (a / reach) * 38) * dt;
      p.yaw = clamp(-78, 78, p.yaw + p.yawV * dt);
    });
    const start = rowStart();
    books.forEach(b => {
      // each one follows a little later than the one before it
      spring(b, 'x', start + b.i * gap, 46 - b.i * 1.6, 11, dt);
      if (dropped && (b.wait -= dt) < 0) spring(b, 'y', 0, 70, 11, dt);
      if (b.due && time > b.due) {
        b.due = 0;
        b.flipTo += 360;
      }
      spring(b, 'flip', b.flipTo, 26, 8.6, dt);
      if (b.wears !== b.next && b.flipTo - b.flip < 200 && !b.due) wear(b, b.next); // changed while its back is turned
    });
  };

  const tick = (_, delta) => {
    let left = Math.min(delta / 1000, 0.1);
    while (left > 0) {
      const dt = Math.min(left, 1 / 90);
      step(dt);
      left -= dt;
    }
    draw();
  };

  // Hovering: by position, so passes sliding under a resting pointer do not take over
  const over = (x, y) => {
    const hit = p => Math.abs(x - p.x) < (cardW * p.s) / 2 && y < cardH * p.s * 1.02;
    return hit(passes[active]) ? active : (passes.filter(hit).sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x))[0]?.i ?? -1);
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    const box = area.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const i = over(x, y);
    pointer = i < 0 ? null : [x, y];
    if (i < 0) return;
    passes[i].swingV -= clamp(-12, 12, e.movementX) * 0.02; // brushed by the pointer
    if (i !== active && dropped) onChoose(i);
  };
  const onLeave = () => { pointer = null; };
  let from = null;
  const onDown = e => { from = e.pointerType === 'mouse' ? null : e.clientX; };
  const onUp = e => {
    if (from !== null && Math.abs(e.clientX - from) > 45) onChoose(active + (e.clientX < from ? 1 : -1));
    from = null;
  };
  area.addEventListener('pointermove', onMove);
  area.addEventListener('pointerleave', onLeave);
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointerup', onUp);
  const ro = new ResizeObserver(measure);
  ro.observe(root);
  books.forEach(b => wear(b, 0));
  measure();

  return {
    show(i) {
      active = i;
      arrange();
      if (still) return settle();
      books.forEach(b => {
        b.next = i;
        if (dropped) b.due = b.due || time + 0.08 + b.i * 0.045;
      });
      return undefined;
    },
    drop() {
      dropped = true;
    },
    run(on) {
      if (still || on === running) return;
      running = on;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    },
    dispose() {
      gsap.ticker.remove(tick);
      ro.disconnect();
      area.removeEventListener('pointermove', onMove);
      area.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerup', onUp);
    }
  };
}
