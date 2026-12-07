// Builds the lanyard card art in the same layout as the React Bits demo card:
// front = illustrated portrait on white, mono role top-left, mono handle top-right
// back  = a quote with its author (falls back to the initials and site URL)
// strap = black band with the logo running along its length (repeats along the strap);
//         falls back to the initials when no logo is given

const loadImage = src =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};

const toUrl = c => new Promise(r => c.toBlob(b => r(URL.createObjectURL(b)), 'image/png'));

export async function buildCardFaces({ portrait, name, initials, role, handle, url, quote, strapLogo }) {
  await Promise.all([
    document.fonts.load('700 100px "Host Grotesk"'),
    document.fonts.load('400 40px "JetBrains Mono"'),
    document.fonts.load('500 40px "Host Grotesk"')
  ]).catch(() => {});

  const [photo, logo] = await Promise.all([loadImage(portrait), strapLogo ? loadImage(strapLogo).catch(() => null) : null]);
  const W = 1024;
  const H = 1440;

  // Front
  const [front, f] = canvas(W, H);
  f.drawImage(photo, 0, 0, W, H);
  // Role (left) and handle (right) sit beside the punch slot at the original size.
  // Tight side margins give them room; the role wraps onto a second line if it still doesn't fit.
  const mono = size => `400 ${size}px "JetBrains Mono", ui-monospace, monospace`;
  const SIZE = 46;
  const LINE = 52; // line height for a wrapped role
  const TOP = 118; // first baseline, level with the slot
  const MARGIN = 44; // from the card edge
  const room = W / 2 - 112 - 22 - MARGIN; // card centre minus half the slot, a gap, and the margin
  f.font = mono(SIZE);
  f.fillStyle = '#111111';
  f.textBaseline = 'alphabetic';
  const fit = text => {
    // one line if it fits, otherwise break between words; shrink only if a single word is too wide
    if (f.measureText(text).width <= room) return { lines: [text], size: SIZE };
    const lines = [];
    for (const word of text.split(' ')) {
      const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && f.measureText(next).width <= room) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    const widest = Math.max(...lines.map(l => f.measureText(l).width));
    return { lines, size: Math.min(SIZE, Math.floor((SIZE * room) / widest)) };
  };
  if (role) {
    const { lines, size } = fit(role);
    f.font = mono(size);
    f.textAlign = 'left';
    lines.forEach((line, i) => f.fillText(line, MARGIN, TOP + i * LINE));
  }
  if (handle) {
    f.font = mono(SIZE);
    const size = Math.min(SIZE, Math.floor((SIZE * room) / Math.max(f.measureText(handle).width, 1)));
    f.font = mono(size);
    f.textAlign = 'right';
    f.fillText(handle, W - MARGIN, TOP);
  }

  // Name, in white on the dark sweater at the bottom of the card
  if (name) {
    f.font = '700 100px "Host Grotesk", sans-serif';
    const nameSize = Math.min(100, Math.floor((100 * (W - 2 * MARGIN - 40)) / f.measureText(name).width));
    f.font = `700 ${nameSize}px "Host Grotesk", sans-serif`;
    f.textAlign = 'center';
    f.textBaseline = 'alphabetic';
    f.fillStyle = '#ffffff';
    f.shadowColor = 'rgba(0, 0, 0, 0.6)';
    f.shadowBlur = 18;
    f.fillText(name, W / 2, H - 92);
    f.shadowColor = 'transparent';
    f.shadowBlur = 0;
  }

  // Back
  const [back, b] = canvas(W, H);
  b.fillStyle = '#ffffff';
  b.fillRect(0, 0, W, H);
  if (quote?.text) {
    const QX = 110; // side margin
    const maxW = W - QX * 2;
    const qSize = 88;
    const qLine = qSize * 1.12;
    b.font = `600 ${qSize}px "Host Grotesk", sans-serif`;
    const lines = [];
    for (const word of quote.text.split(' ')) {
      const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && b.measureText(next).width <= maxW) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    // block: opening mark, quote lines, author; centred vertically
    const markH = 150;
    const blockH = markH + lines.length * qLine + 110;
    let y = (H - blockH) / 2;
    b.fillStyle = '#e2e2e2';
    b.textAlign = 'left';
    b.textBaseline = 'alphabetic';
    b.font = '700 300px "Host Grotesk", sans-serif';
    b.fillText('“', QX - 12, y + 250);
    y += markH;
    b.fillStyle = '#111111';
    b.font = `600 ${qSize}px "Host Grotesk", sans-serif`;
    lines.forEach(line => {
      y += qLine;
      b.fillText(line, QX, y);
    });
    if (quote.author) {
      b.fillStyle = '#6b6b6b';
      b.font = '400 40px "JetBrains Mono", ui-monospace, monospace';
      b.fillText(`— ${quote.author}`, QX, y + 100);
    }
  } else {
    b.fillStyle = '#e2e2e2';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.font = '700 400px "Host Grotesk", sans-serif';
    b.fillText(initials, W / 2, H / 2 - 20);
    b.fillStyle = '#111111';
    b.font = '500 50px "Host Grotesk", sans-serif';
    b.fillText(url, W / 2, H - 132);
  }

  // Strap: the image's width runs along the strap, its height spans the strap's width.
  const SW = logo ? 1500 : 1025;
  const [strap, s] = canvas(SW, 250);
  s.fillStyle = '#0b0b0d';
  s.fillRect(0, 0, SW, 250);
  if (logo) {
    const h = 74; // logo height as a share of the 250px strap width
    const w = (logo.width / logo.height) * h;
    // Rotated 180° so the logo reads bottom-to-top along the hanging strap.
    s.save();
    s.translate(SW / 2, 125);
    s.rotate(Math.PI);
    s.drawImage(logo, -w / 2, -h / 2, w, h);
    s.restore();
  } else {
    s.fillStyle = '#ffffff';
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.font = '700 112px "Host Grotesk", sans-serif';
    s.fillText(initials, SW / 2, 132);
  }

  const [frontUrl, backUrl, strapUrl] = await Promise.all([toUrl(front), toUrl(back), toUrl(strap)]);
  return { front: frontUrl, back: backUrl, strap: strapUrl };
}
