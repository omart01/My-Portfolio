# My Portfolio

A smooth, motion-led portfolio built with React and Vite.

- **Hero:** the top half holds a draggable 3D [Lanyard](https://reactbits.dev/components/lanyard) badge with your portrait, flanked by skeuomorphic app icons (Figma, Claude, Mobbin, Framer, ChatGPT) that hang on thin ropes, swing in a soft breeze and can be grabbed and thrown. The bottom half has the headline on the left, animated with [Split Text](https://reactbits.dev/text-animations/split-text), and a short intro paragraph on the right. Behind everything is the [Side Rays](https://reactbits.dev/backgrounds/side-rays) background in emerald and indigo.
- **Motion:** Lenis smooth scrolling and GSAP drive every animation on one shared frame clock. That covers masked headline reveals, image curtain wipes, parallax, the animated project filter (GSAP Flip), a nav that hides as you scroll down, and magnetic buttons. Visitors with reduced motion turned on get a calm, static version.
- **Sections:** clients marquee · filterable work grid with a project viewer · about · services · process · testimonials · contact form.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open the URL it prints (usually http://localhost:5173).

To make a production build, run `npm run build`. The output goes to `dist/`.

## Where to edit

| What | File |
| --- | --- |
| Name, handle, headline, stats, services, testimonials, email, socials | `src/data/site.js` |
| Projects | `src/data/projects.js` (images go in `public/work/`) |
| Colours and fonts | top of `src/styles.css` (`:root`) |
| Motion timing and easing | `src/lib/motion.js` |
| Lanyard card layout (mark, handle, back, strap) | `src/lib/cardFaces.js` |
| Hanging app icons (positions, rope lengths, physics) | `src/components/HangingIcons.jsx` |
| App icon art | `scripts/app-icons.html`, rendered to `public/icons/` with `scripts/render-icons.cjs` |

Every placeholder is marked `TODO`.

## The lanyard card

The card copies the React Bits demo card's style: a black-and-white illustrated cut-out with a rough white sticker outline, a light-grey mark top-left and a monospace handle top-right.

- The portrait art lives in `public/card/card-portrait.webp`.
- The site draws your initials, handle and URL onto the card, and the strap, when the page loads. They come from `site.js`, so you can edit the text without touching any images.
- To make the card art from a new photo, remove the background and then run `scripts/stylize-card.py`:

```bash
python3 scripts/stylize-card.py cutout.png public/card/card-portrait.webp
```

`cutout.png` is the photo with its background removed, as a PNG with transparency.

## What you still need to supply

- [ ] Name, initials, handle and URL (`site.js`)
- [ ] Real stats: years, projects, clients
- [ ] 6–9 projects with covers (4:3, ~1600px, WebP under 300 KB) and detail images or videos
- [ ] Client names or logos, and 2–3 real testimonials
- [ ] Email address and a [Formspree](https://formspree.io) form ID
- [ ] Social links
- [ ] Share image (1200×630) saved as `public/og-image.jpg`, plus the page title and description in `index.html`

## Deploy

- **Vercel:** import the repo. It detects Vite automatically: build command `npm run build`, output folder `dist`.
- **Netlify:** set the same build command and output folder.
- **GitHub Pages:** works too, because all asset paths are relative.

## Credits

The Lanyard, Side Rays and Split Text components come from [React Bits](https://reactbits.dev) by David Haz. They are used under its license (`src/components/reactbits/LICENSE.md`), which allows using them in a website. Side Rays and Split Text are unmodified. Lanyard has one local addition: the `clipImage` prop, which prints the logo in `public/brand/` on the strap clip.

App logos (Figma, Claude, Framer, OpenAI/ChatGPT, Mobbin) belong to their owners and are shown only to name the tools used. The Figma, Claude and Framer marks come from Simple Icons, the OpenAI mark from SVGL, and the Mobbin mark is a hand trace of its logo.
