# Ziloof — Gold Reserve Kachi Ghani Mustard Oil

Premium single cold-pressed mustard oil brand website.

## Structure

```
ziloof/
├── index.html          # Main website (single-page)
├── css/
│   └── style.css       # All styles
├── js/
│   └── main.js         # Nav scroll + contact form
├── images/
│   ├── bottle.png      # Product bottle
│   ├── seed-to-bottle.png  # Process infographic
│   └── uses.png        # Uses infographic
├── netlify.toml        # Netlify deployment config
└── README.md
```

## Hosting on Netlify

1. Push this folder to a GitHub repository
2. Log in to [Netlify](https://netlify.com)
3. Click **Add new site → Import an existing project**
4. Connect your GitHub account and select the repository
5. Leave build settings blank (static site — no build command needed)
6. Set **Publish directory** to `.` (root)
7. Click **Deploy site**

Your site will be live within seconds at a `*.netlify.app` URL.

## Sections

- **Hero** — Landing with bottle, feature chips, CTA
- **Our Story** — Brand narrative
- **Quality** — 4 feature cards (100% Natural, Cold Pressed, High Smoke Point, Bold Taste)
- **From Seed to Bottle** — Process infographic
- **Everyday Uses** — Cooking · Pickling · Dressing · Skincare
- **Contact** — Form + info + B2B enquiries

## Challenge Club

Unlisted campaign page at `/challenges/`. Do not link to it from the site. Guide: `docs/HOW_TO_ADD_A_CHALLENGE.md`.

## Seasonal celebrations

Festival greetings are scheduled in `assets/celebrations/celebration-calendar.json`. Guide: `assets/celebrations/README.md`.

## Homepage content

- Add a product: copy one `<article class="range-card">` in `index.html` (section `our-oils`) and set its `data-` attributes, image, size and link.
- Amazon Brand Store: once approved, change the `href` on `.buy-card--amazon` in `index.html`.
- Testimonials: edit `data/testimonials.json` (hidden while `enabled` is false).
- FAQ: `<details>` blocks in `index.html` (section `faq`).
- Social links are written into each page's HTML; there is no shared configuration.
