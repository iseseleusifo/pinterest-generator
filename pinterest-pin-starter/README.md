# Pinterest Pin Starter

Minimal SVG to PNG Pinterest pin generator using your brand colours and placeholder assets.

## What is included
- 5 sample pin rows in `data/pins.csv`
- SVG-first generator in `src/generate.js`
- PNG export at `1000 x 1500`
- Placeholder photo block and logo block

## Brand settings already added
- Green: `#003C25`
- Aqua: `#A5CDBE` and `#7FCBB3`
- Orange: `#E07A3F`
- Background: `#F5F5F0`
- Text: `#1F1F1F`
- Heading font: Exo
- Body font: Lato

## Setup
```bash
npm install
npm run generate
```

Generated files will appear in `/output`.

## CSV columns
- `template`
- `title`
- `subtitle`
- `cta`
- `image`
- `output_name`

## Notes
- Right now, `image` is only a label shown in the placeholder box.
- Real image placement can be added next.
- Real logo placement can be added next.
- If you want exact brand typography in PNG exports, add the actual font files locally and wire them into the render step.
