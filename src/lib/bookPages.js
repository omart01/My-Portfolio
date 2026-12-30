// Draws the notebook's pages: ruled cream paper, set in the site's typeface, with handwriting for the asides.
// Everything is measured in page units (PAGE_W × PAGE_H); `big` is the larger type for phones, one page at a time.
import { belongs, cover, pages } from '../data/about';
import { loadFont } from './deskProps';
import handwriting from '@fontsource/reenie-beanie/files/reenie-beanie-latin-400-normal.woff2?url';

export const PAGE_W = 1035;
export const PAGE_H = 1395;
const INK = '#23252b';
const SOFT = '#4b473d';
const RULE = 62; // distance between two lines, the first at TOP
const TOP = 105;
const LEFT = 88;
const COLUMN = PAGE_W - 2 * LEFT;
const SANS = '"Host Grotesk", system-ui, sans-serif';

export const loadHandwriting = () => loadFont('Desk hand', handwriting);
export const loadType = () => Promise.all([400, 600].map(w => document.fonts.load(`${w} 40px "Host Grotesk"`))).catch(() => {});

// A pen in a hand that never draws quite straight
function penFor(g, seed) {
  const wob = n => (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 2 * n;
  const line = (x1, y1, x2, y2, width = 8) => { // a hand never draws quite straight
    g.lineWidth = width * 1.35;
    g.beginPath();
    g.moveTo(x1 + wob(4), y1 + wob(4));
    g.quadraticCurveTo((x1 + x2) / 2 + wob(9), (y1 + y2) / 2 + wob(9), x2 + wob(4), y2 + wob(4));
    g.stroke();
  };
  const box = (x, y, bw, bh, width) => {
    line(x - 5, y, x + bw + 4, y, width);
    line(x + bw, y - 5, x + bw, y + bh + 5, width);
    line(x + bw + 5, y + bh, x - 4, y + bh, width);
    line(x, y + bh + 4, x, y - 5, width);
  };
  const cross = (x, y, bw, bh) => { box(x, y, bw, bh, 7); line(x, y, x + bw, y + bh, 5); line(x + bw, y, x, y + bh, 5); };
  const ring = (x, y, r, width = 7) => {
    g.lineWidth = width;
    g.beginPath();
    g.ellipse(x, y, r + wob(3), r + wob(3), wob(1), 0.2, 6.75);
    g.stroke();
  };
  const arrow = (x1, y1, x2, y2) => {
    line(x1, y1, x2, y2, 7);
    const a = Math.atan2(y2 - y1, x2 - x1);
    [2.6, -2.6].forEach(t => line(x2, y2, x2 + Math.cos(a + t) * 34, y2 + Math.sin(a + t) * 34, 7));
  };
  const text = (s, x, y, size, tilt = -0.02) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.font = `${size}px "Desk hand", cursive`;
    g.lineWidth = size / 30;
    g.fillText(s, 0, 0);
    g.strokeText(s, 0, 0); // a slightly heavier pen
    g.restore();
  };
  return { line, box, cross, ring, arrow, text };
}

function drawPaper(g, left) {
  g.fillStyle = '#f0e9da';
  g.fillRect(0, 0, PAGE_W, PAGE_H);
  g.fillStyle = 'rgb(96 108 98 / 0.3)';
  for (let y = TOP; y < PAGE_H - 70; y += RULE) g.fillRect(65, y, PAGE_W - 130, 2.5);
  // turning darker where it dips into the spine
  const x = left ? PAGE_W : 0;
  const dip = g.createLinearGradient(x, 0, left ? PAGE_W - 120 : 120, 0);
  dip.addColorStop(0, 'rgb(50 35 20 / 0.5)');
  dip.addColorStop(0.35, 'rgb(60 42 26 / 0.16)');
  dip.addColorStop(1, 'rgb(70 50 30 / 0)');
  g.fillStyle = dip;
  g.fillRect(left ? PAGE_W - 120 : 0, 0, 120, PAGE_H);
}

const setType = (g, size, weight = 400, color = INK) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${SANS}`;
  g.letterSpacing = `${weight > 500 ? -0.035 * size : 0}px`;
};

function wrap(g, words, width) {
  const lines = [''];
  words.split(' ').forEach(w => {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${w}` : w;
    if (g.measureText(longer).width > width) lines.push(w);
    else lines[lines.length - 1] = longer;
  });
  return lines;
}

const SKETCHES = [
  ({ line, box, text, arrow }) => {
    // Left page: the idea in words
    text('InnoKid', 90, 225, 205);
    line(90, 270, 610, 256, 10);
    line(120, 296, 560, 284, 7);
    text('draft 1', 690, 215, 105, -0.05);
    ['one clear action', 'big & easy to tap', 'show the next step'].forEach((s, i) => {
      const y = 450 + i * 150;
      box(95, y - 62, 58, 58, 8);
      if (i < 2) { line(104, y - 38, 124, y - 12, 10); line(124, y - 12, 172, y - 84, 10); }
      text(s, 200, y, 112);
    });
    ['open', 'pick', 'do', 'done'].forEach((s, i) => {
      const x = 85 + i * 232;
      box(x, 940, 168, 120, 8);
      text(s, x + 18, 1026, 80, 0);
      if (i < 3) arrow(x + 178, 1000, x + 222, 1000);
    });
    line(860, 1080, 850, 1160, 6);
    line(850, 1160, 170, 1165, 6);
    arrow(170, 1165, 168, 1082);
    text('again!', 420, 1280, 105);
  },
  ({ line, box, text, arrow, ring, cross }) => {
    // Right page: two screens and the notes around them
    const phone = (x, y) => {
      box(x, y, 300, 590, 11);
      line(x + 110, y + 28, x + 190, y + 28, 9);
      line(x + 6, y + 505, x + 294, y + 505, 7);
      [60, 150, 240].forEach(dx => ring(x + dx, y + 548, 20));
    };
    const a = 130;
    const b = 570;
    text('home', a + 50, 165, 105);
    text('detail', b + 45, 165, 105);
    phone(a, 215);
    ring(a + 60, 310, 32);
    line(a + 115, 298, a + 250, 298);
    line(a + 115, 326, a + 200, 326, 6);
    cross(a + 32, 375, 236, 130);
    [0, 1].forEach(i => [0, 1].forEach(j => box(a + 32 + i * 126, 535 + j * 82, 110, 66, 7)));
    phone(b, 215);
    cross(b + 28, 285, 244, 190);
    line(b + 32, 515, b + 230, 515, 9);
    [552, 584].forEach(y => line(b + 32, y, b + 262, y, 5));
    box(b + 40, 620, 220, 68, 9);
    for (let i = 0; i < 9; i++) line(b + 52 + i * 23, 680, b + 68 + i * 23, 630, 5); // shaded button
    arrow(a + 312, 440, b - 14, 440);
    text('4 choices', a - 40, 1015, 105);
    arrow(a + 140, 925, a + 120, 715);
    text('1 button', b + 20, 1015, 105);
    arrow(b + 175, 925, b + 160, 706);
  }
];

function drawPage(g, page, index, big) {
  const left = index % 2 === 1;
  const pen = penFor(g, 7 + index * 31);
  const row = n => TOP + n * RULE - 13; // baseline of text standing on line n
  drawPaper(g, left);
  g.strokeStyle = g.fillStyle = INK;
  g.lineCap = g.lineJoin = 'round';

  if (page.kind === 'sketch') return SKETCHES[left ? 0 : 1](pen);
  if (page.kind === 'title') {
    setType(g, big ? 176 : 168, 600);
    g.fillText(page.title, LEFT - 6, row(8));
    pen.line(LEFT, row(8) + 40, LEFT + 560, row(8) + 28, 9);
    page.text.forEach((t, i) => {
      setType(g, big ? 54 : 46, i ? 400 : 600, i ? SOFT : INK);
      g.fillText(t, LEFT, row(11 + i));
    });
    g.fillStyle = g.strokeStyle = INK;
    pen.text(page.note, 560, row(17), 110, -0.05);
    pen.arrow(830, row(17) + 40, 950, row(17) + 34);
    return undefined;
  }

  setType(g, big ? 96 : 88, 600);
  const title = wrap(g, page.title, COLUMN);
  title.forEach((t, i) => g.fillText(t, LEFT - 3, row(2 + i * 1.6)));
  let n = 2 + (title.length - 1) * 1.6 + 2;
  n = Math.ceil(n);

  page.text?.forEach(p => {
    setType(g, big ? 52 : 47);
    wrap(g, p, COLUMN).forEach(t => g.fillText(t, LEFT, row(n++)));
    n += 1;
  });

  page.stats?.forEach(([value, label]) => {
    setType(g, big ? 168 : 156, 600);
    g.fillText(value, LEFT - 6, row(n + 2));
    const wide = g.measureText(value).width;
    g.strokeStyle = INK;
    pen.line(LEFT, row(n + 2) + 24, LEFT + wide, row(n + 2) + 18, 7);
    setType(g, big ? 48 : 44, 400, SOFT);
    wrap(g, label, COLUMN).forEach((t, i) => g.fillText(t, LEFT, row(n + 3.35 + i)));
    n += big ? 6 : 5.6;
  });

  if (page.path) {
    const x = LEFT + 26;
    const gap = 4;
    pen.line(x, row(n) - 10, x, row(n + gap * (page.path.length - 1)) - 20, 6);
    page.path.forEach(([name, dates], i) => {
      const y = row(n + i * gap);
      const now = i === page.path.length - 1;
      g.fillStyle = now ? '#0c9468' : '#f0e9da';
      g.beginPath();
      g.arc(x, y - 16, 20, 0, 7);
      g.fill();
      g.strokeStyle = INK;
      pen.ring(x, y - 16, 21, 6);
      setType(g, big ? 60 : 54, 600);
      g.fillText(name, LEFT + 92, y);
      setType(g, big ? 46 : 42, 400, SOFT);
      g.fillText(dates, LEFT + 92, y + RULE);
      if (now) {
        g.fillStyle = g.strokeStyle = INK;
        pen.text('here', LEFT + 560, y + 6, 105, -0.06);
        pen.arrow(LEFT + 535, y - 18, LEFT + 410, y - 14);
      }
    });
  }

  if (page.note) {
    g.fillStyle = g.strokeStyle = INK;
    pen.text(page.note, LEFT + 40, row(Math.max(n + 2, 16)), 118, -0.045);
  }
  setType(g, 32, 400, SOFT);
  g.textAlign = left ? 'left' : 'right';
  g.fillText(String(index), left ? LEFT : PAGE_W - LEFT, PAGE_H - 30);
  return undefined;
}

// Endpapers: the page's own light, printed on navy
function drawEnd(g, first) {
  g.fillStyle = '#10204a';
  g.fillRect(0, 0, PAGE_W, PAGE_H);
  [['16 185 129', 0.15, 0.2, 0.55], ['99 102 241', 0.85, 0.72, 0.6]].forEach(([rgb, x, y, a]) => {
    const r = g.createRadialGradient(x * PAGE_W, y * PAGE_H, 0, x * PAGE_W, y * PAGE_H, 900);
    r.addColorStop(0, `rgb(${rgb} / ${a})`);
    r.addColorStop(1, `rgb(${rgb} / 0)`);
    g.fillStyle = r;
    g.fillRect(0, 0, PAGE_W, PAGE_H);
  });
  if (!first) return;
  g.fillStyle = '#f0e9da';
  g.beginPath();
  g.roundRect(190, 530, PAGE_W - 380, 290, 18);
  g.fill();
  g.textAlign = 'center';
  setType(g, 36, 400, SOFT);
  g.fillText(belongs[0], PAGE_W / 2, 625);
  g.fillStyle = g.strokeStyle = INK;
  g.lineWidth = 4;
  g.font = '122px "Desk hand", cursive';
  g.fillText(belongs[1], PAGE_W / 2, 755);
  g.strokeText(belongs[1], PAGE_W / 2, 755);
}

// Front of the cover: stitching along the edge and the title in pale foil
export function drawCover(g, w, h) {
  const k = w / PAGE_W;
  g.scale(k, k);
  const H = h / k;
  g.strokeStyle = 'rgb(150 172 224 / 0.6)';
  g.lineWidth = 5;
  g.setLineDash([17, 11]);
  g.beginPath();
  g.roundRect(34, 34, PAGE_W - 68, H - 68, 56);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#f0e2c0';
  g.font = `600 176px ${SANS}`;
  g.letterSpacing = '-6px';
  g.fillText(cover.title, 120, 330);
  g.font = `400 62px ${SANS}`;
  g.letterSpacing = '0px';
  g.fillText(cover.name, 126, H - 130);
}

// index 0 is the inside of the cover, then the pages, then the inside of the back
export const COUNT = pages.length + 2;
export const paint = (index, big) => (g, w) => {
  g.scale(w / PAGE_W, w / PAGE_W);
  if (index === 0 || index === COUNT - 1) drawEnd(g, index === 0);
  else drawPage(g, pages[index - 1], index - 1, big);
};

// Height map of pebbled leather that repeats without a seam: rounded cells with creases between them
export function drawLeather(g, w, h) {
  const N = 13;
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = Array.from({ length: N * N }, () => [rnd() * 0.8 + 0.1, rnd() * 0.8 + 0.1]);
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x / w) * N;
      const v = (y / h) * N;
      const cx = Math.floor(u);
      const cy = Math.floor(v);
      let near = 9;
      let next = 9;
      for (let j = cy - 1; j <= cy + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          const [a, b] = dots[((j + N) % N) * N + ((i + N) % N)];
          const d = Math.hypot(i + a - u, j + b - v);
          if (d < near) { next = near; near = d; } else if (d < next) next = d;
        }
      const k = (y * w + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * Math.min(1, (next - near) * 2.2) ** 0.6;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}
