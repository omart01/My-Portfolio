// Builds the lanyard card art in the same layout as the React Bits demo card:
// front = illustrated portrait on white, mono role top-left, mono handle top-right
// back  = large light-grey mark in the centre, site URL at the bottom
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

export async function buildCardFaces({ portrait, initials, role, handle, url, strapLogo }) {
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
  // Role (left) and handle (right) share one line and one size, set below the punch slot.
  const mono = size => `400 ${size}px "JetBrains Mono", ui-monospace, monospace`;
  const LABEL_Y = 196; // baseline, below the slot (slot ends ~y 105)
  const room = W / 2 - 84 - 24; // half the card minus the edge margin and a centre gap
  f.font = mono(100);
  const widest = Math.max(f.measureText(role || '').width, f.measureText(handle || '').width);
  const size = Math.min(56, Math.floor((100 * room) / Math.max(widest, 1)));
  f.font = mono(size);
  f.fillStyle = '#111111';
  f.textBaseline = 'alphabetic';
  if (role) {
    f.textAlign = 'left';
    f.fillText(role, 84, LABEL_Y);
  }
  f.textAlign = 'right';
  f.fillText(handle, W - 84, LABEL_Y);

  // Back
  const [back, b] = canvas(W, H);
  b.fillStyle = '#ffffff';
  b.fillRect(0, 0, W, H);
  b.fillStyle = '#e2e2e2';
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.font = '700 400px "Host Grotesk", sans-serif';
  b.fillText(initials, W / 2, H / 2 - 20);
  b.fillStyle = '#111111';
  b.font = '500 50px "Host Grotesk", sans-serif';
  b.fillText(url, W / 2, H - 132);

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
