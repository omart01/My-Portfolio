// Builds the lanyard card art in the same layout as the React Bits demo card:
// front = illustrated portrait on white, light-grey mark top-left, mono handle top-right
// back  = large light-grey mark in the centre, site URL at the bottom
// strap = black band with the white mark in the middle (repeats along the strap)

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

export async function buildCardFaces({ portrait, initials, handle, url }) {
  await Promise.all([
    document.fonts.load('700 100px "Host Grotesk"'),
    document.fonts.load('400 40px "JetBrains Mono"'),
    document.fonts.load('500 40px "Host Grotesk"')
  ]).catch(() => {});

  const photo = await loadImage(portrait);
  const W = 1024;
  const H = 1440;

  // Front
  const [front, f] = canvas(W, H);
  f.drawImage(photo, 0, 0, W, H);
  f.fillStyle = '#dedede';
  f.font = '700 150px "Host Grotesk", sans-serif';
  f.textBaseline = 'alphabetic';
  f.fillText(initials, 78, 238);
  f.fillStyle = '#111111';
  f.font = '400 46px "JetBrains Mono", ui-monospace, monospace';
  f.textAlign = 'right';
  f.fillText(handle, W - 84, 118);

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

  // Strap
  const [strap, s] = canvas(1025, 250);
  s.fillStyle = '#0b0b0d';
  s.fillRect(0, 0, 1025, 250);
  s.fillStyle = '#ffffff';
  s.textAlign = 'center';
  s.textBaseline = 'middle';
  s.font = '700 112px "Host Grotesk", sans-serif';
  s.fillText(initials, 512, 132);

  const [frontUrl, backUrl, strapUrl] = await Promise.all([toUrl(front), toUrl(back), toUrl(strap)]);
  return { front: frontUrl, back: backUrl, strap: strapUrl };
}
