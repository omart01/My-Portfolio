# My Portfolio

A smooth, motion-led portfolio built with React and Vite.

- **Hero:** a three-line headline, a subtitle and animated stats (Experience | Projects | Clients). Behind it is the [Side Rays](https://reactbits.dev/backgrounds/side-rays) background in emerald and indigo. On the right hangs a draggable 3D [Lanyard](https://reactbits.dev/components/lanyard) badge with your portrait.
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

The Lanyard and Side Rays components come from [React Bits](https://reactbits.dev) by David Haz. They are used under its license (`src/components/reactbits/LICENSE.md`), which allows using them in a website. Side Rays is unmodified. Lanyard has one local addition: the `clipImage` prop, which prints the logo in `public/brand/` on the strap clip.
