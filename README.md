# My Portfolio

A fast, dependency-free portfolio site for a visual designer: plain HTML, CSS and JavaScript, with no build step.

**Sections:** hero · client logos · filterable work grid with a project lightbox (images or video) · about · services · process · testimonials · contact form · social links.

## Project structure

```
index.html              Page content (text, sections, SEO tags)
assets/css/style.css    Styling. Colors and fonts are set at the top in :root
assets/js/projects.js   Your projects. Edit this to update the Work section
assets/js/main.js       Filters, lightbox, mobile menu, scroll animations
assets/img/work/        Project images
assets/img/og/          Social share image
```

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

---

## What you need to supply

Work through this list. Every item marked `TODO` in `index.html` is one of these.

### 1. Positioning (do this first)
- [ ] **One-line headline:** what you do and for whom (hero title)
- [ ] **Subheadline:** your role, city or "remote", and your main specialties
- [ ] **Availability status:** for example "Available for projects — Q1 2027"
- [ ] **Main services:** 3–4 (the "What I do" cards)

### 2. Work (the most important part)
- [ ] **6–9 strongest projects.** Cut anything you wouldn't want to be hired for again.
- [ ] For each project: a **cover image** (4:3, about 1600px wide, WebP or JPG under 300 KB)
- [ ] For each project: **2–6 detail images** or a **video link** (YouTube, Vimeo or .mp4)
- [ ] For each project: **title, client, year, category, a 1–2 sentence summary with a result, and tags**
- [ ] Optional: a **Behance or live link** for full case studies
- [ ] Mark your 1–2 best pieces as `featured: true`

### 3. About
- [ ] **Portrait photo** (4:5 ratio, good light, simple background) saved as `assets/img/portrait.jpg`
- [ ] **Short bio:** 3–4 sentences in first person
- [ ] **Stats:** years of experience, number of projects, number of clients
- [ ] **Tools / software list**

### 4. Social proof
- [ ] **Client names or logos.** Use SVG or transparent PNG logos, in white or one color.
- [ ] **2–3 testimonials:** a quote, the person's name, role and company. Ask past clients for them.

### 5. Contact and links
- [ ] **Public email address.** Ideally on your own domain, for example hello@yourname.com.
- [ ] **Form endpoint:** sign up at [formspree.io](https://formspree.io), create a form and replace `YOUR_FORM_ID`
- [ ] **Social profile URLs:** Behance, Dribbble, Instagram and LinkedIn (remove the ones you don't use)

### 6. Brand and SEO
- [ ] **Accent color and fonts:** change `--accent`, `--display` and `--font` in `style.css`
- [ ] **Favicon:** replace the letter "Y" in the inline favicon, or add your logo mark
- [ ] **Share image:** 1200×630 PNG or JPG in `assets/img/og/`, then update the `og:image` tag
- [ ] **Page title and meta description** in the `<head>`
- [ ] **Domain name**, for example yourname.com (about $10–15 a year)

## Deploy

Any static host works. Pick one:

- **Vercel:** import this GitHub repo at vercel.com/new. Leave the framework set to "Other", with no build command.
- **Netlify:** drag the folder onto app.netlify.com/drop, or connect the repo.
- **GitHub Pages:** go to repo Settings → Pages → Deploy from branch → `main` / root.

Then connect your custom domain in the host's dashboard.

## Image tips
- Export as **WebP** at 80% quality. Keep covers under 300 KB.
- Keep every cover the same aspect ratio so the grid looks tidy.
- Show work **in context** (mockups, real placements) as well as flat artwork.
