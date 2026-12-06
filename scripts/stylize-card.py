import sys, numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageChops
rng = np.random.default_rng(7)
src = Image.open(sys.argv[1]).convert("RGBA")
W, H = 1024, 1440
scale = 0.95
src = src.resize((round(src.width*scale), round(src.height*scale)), Image.LANCZOS)
ox, oy = (W - src.width)//2 + 6, 168
layer = Image.new("RGBA", (W, H + 200), (0,0,0,0)); layer.paste(src, (ox, oy), src)
alpha = layer.split()[3]
rgb = layer.convert("RGB")

# --- illustrated grayscale ---
base = ImageOps.grayscale(rgb).filter(ImageFilter.MedianFilter(5))
g = np.asarray(base, dtype=np.float32) / 255
a = np.asarray(alpha, dtype=np.float32) / 255
# local contrast (high-pass boost)
blur = np.asarray(ImageOps.grayscale(rgb).filter(ImageFilter.GaussianBlur(18)), dtype=np.float32)/255
g = np.clip(g + (g - blur) * 0.9, 0, 1)
# tone curve: lift skin toward light gray, deep blacks
g = np.clip((g - 0.05) / 0.66, 0, 1) ** 0.95 * 0.92
# ink detail: edge emphasis
edges = np.asarray(base.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32)/255
g = np.clip(g - edges * 0.9, 0, 1)
# soft posterize for painterly facets
g = np.round(g * 7) / 7 * 0.35 + g * 0.65
# scratch / grain texture
noise = rng.random(g.shape).astype(np.float32)
streak = np.asarray(Image.fromarray((noise*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1)).resize((g.shape[1]//3, g.shape[0]//3)).resize((g.shape[1], g.shape[0]), Image.BICUBIC), dtype=np.float32)/255
g = np.clip(g + (streak - 0.5) * 0.10 + (noise - 0.5) * 0.04, 0, 1)
# white dust specks on dark areas (like the original's sweater)
specks = (rng.random(g.shape) > 0.9985).astype(np.float32)
specks = np.asarray(Image.fromarray((specks*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)), dtype=np.float32)/255 * (rng.random(g.shape) > 0.4)
g = np.maximum(g, specks * (g < 0.18) * 0.7)

# --- rough sticker outline ---
mask = alpha.point(lambda v: 255 if v > 110 else 0)
grown = mask.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MaxFilter(31))
gn = np.asarray(grown.filter(ImageFilter.GaussianBlur(5)), dtype=np.float32)/255
lump = np.asarray(Image.fromarray((rng.random((60, 52))*255).astype(np.uint8)).resize((gn.shape[1], gn.shape[0]), Image.BICUBIC), dtype=np.float32)/255
fine = rng.random(gn.shape).astype(np.float32)
outline = (gn + (lump - 0.5) * 0.35 + (fine - 0.5) * 0.12) > 0.5
outline = np.asarray(Image.fromarray((outline*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)), dtype=np.float32)/255
# outline fill: off-white with light texture, faint gray rim
rim = np.clip(outline - np.asarray(Image.fromarray((outline*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)), dtype=np.float32)/255, 0, 1)
fill = 0.89 + (streak - 0.5) * 0.08 - rim * (0.25 + fine * 0.35)

# composite on white card
card = np.ones_like(g)
card = np.where(outline > 0.5, fill, card)
card = card * (1 - a) + g * a
img = Image.fromarray((np.clip(card, 0, 1) * 255).astype(np.uint8)).crop((0, 0, W, H)).convert("RGB")
img.save(sys.argv[2], quality=90)
print("saved", img.size)
