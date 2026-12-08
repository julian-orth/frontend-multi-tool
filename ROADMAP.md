# Frontend Multitool – Roadmap

## Context

- **Solo project:** Developed and maintained by a single person.
- **Open source:** The code is public on GitHub; the app runs at [frontend-multi-tool.vercel.app](https://frontend-multi-tool.vercel.app/).
- **Principles:** No backend, no tracking, no cookies beyond the locale preference. Privacy, speed and UX first.

## Shipped

- 15 client-side tools (JSON, UUID, encoding, regex, color, gradients, palettes, timestamps, text diff, JWT, hashes, passwords, Markdown, CSS minifier, QR codes)
- German/English with locale-prefixed routes
- Tool search on the homepage, favorites, dark mode
- SEO metadata, Open Graph image, sitemap and robots.txt
- Accessibility pass (focus states, contrast, keyboard navigation)
- Tool registry with a validator and a generator script for new tools

## Next

- Translate the remaining machine-translated German help texts by hand
- Keyboard shortcuts
- Settings page (tool defaults, theme)

## Backlog

- HTML minifier/beautifier
- SVG optimizer
- Unit converter
- QR code reader
- Image to Base64 encoder
- JWT encoder
- Regex explainer
- Tool state sync (localStorage, IndexedDB) and config export/import
