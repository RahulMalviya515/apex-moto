# Apex Auto — Cinematic Website

## Run on Windows
1. Extract the ZIP completely.
2. Open the extracted `apex-auto-cinematic` folder in VS Code. Ensure `package.json` is visible in this folder.
3. In that folder's terminal, run:

```bash
npm install
npm run dev
```

4. Open the local URL printed by Vite (usually `http://localhost:5173`). For a production build run `npm run build`; preview it with `npm run preview`.

If `npm install` reports ENOENT for `package.json`, the terminal is in the wrong folder. Use File Explorer to open the folder containing `package.json`, type `cmd` in the address bar and press Enter.

## Features
- Sticky translucent navigation with desktop and mobile menus.
- Main sections ordered Home → Services → Our Work → Approach → Contact.
- Lenis and GSAP ScrollTrigger synchronized through one GSAP ticker on desktop; native touch and reduced-motion scrolling are retained.
- Four-scene pinned approach sequence on desktop and natural-flow scenes on mobile/reduced motion.
- Four-slide interactive automotive gallery.
- Service detail dialog for each of the four service cards.
- Image width/height attributes to reserve layout space and reduce CLS.
- Luxury editorial typography (Cormorant Garamond and Manrope) loaded from Google Fonts.

## Images
Images are externally hosted from Unsplash CDN and require internet access. Check image availability and applicable licensing before production. Image URLs and `width`/`height` attributes are in `index.html`.

## Customisation
- `index.html`: copy, image URLs, section order and service details dialog markup.
- `styles.css`: typography, colours, layout, header, carousel and responsive rules.
- `script.js`: Lenis/GSAP integration, scroll sequence, navigation, carousel, service dialog and form validation.
- `package.json`: dependencies and commands.

## Known limitation
The quote form validates locally but does not send or store enquiries. Connect a real form endpoint before launch. The latest dependency installation and production build could not be verified in the authoring environment due to an install timeout; see `QA-REPORT.md`.

## Latest recovery pass
- Hero uses a Pexels-hosted MP4 with a poster/fallback image; video is muted, inline, and disabled for reduced-motion users.
- Approach now appears directly after Home. Desktop and mobile navigation use Home → Approach → Services → Our Work → Contact.
- Fixed header is always on top. Anchor navigation computes a scroll coordinate to avoid Lenis target resolution problems around pinned sections.
- Video is remote and requires internet; if it fails, the hero poster/fallback remains.


### Photography update (16 Oct 2026)
Approach, service, project-gallery and contact imagery now use distinct externally hosted photographs from Pexels and PxHere. The hero remains the existing video. Images require an internet connection when the site is viewed.
