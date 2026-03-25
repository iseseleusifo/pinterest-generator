import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'pins.csv');
const photosDir = path.join(root, 'assets', 'photos');
const outputDir = path.join(root, 'output');

const BRAND = {
  width: 1000,
  height: 1500,
  colors: {
    green: '#003C25',
    aqua1: '#A5CDBE',
    aqua2: '#7FCBB3',
    orange: '#E07A3F',
    bg: '#F5F5F0',
    text: '#1F1F1F',
    white: '#FFFFFF'
  },
  fonts: {
    heading: 'Exo, Arial, sans-serif',
    body: 'Lato, Arial, sans-serif'
  },
  brandText: 'Paws & Hemp'
};

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map(line => {
    const values = splitCsvLine(line);
    return Object.fromEntries(headers.map((h, i) => [h, values[i] || '']));
  });
}

function splitCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text, maxCharsPerLine = 22, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxCharsPerLine) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function templateLabel(template) {
  const labels = {
    blog: 'BLOG TEASER',
    tips: 'QUICK TIPS',
    quote: 'INSIGHT',
    comparison: 'COMPARISON'
  };
  return labels[template] || 'PIN';
}

function buildOverlaySvg(row) {
  const { width, height, colors, fonts, brandText } = BRAND;
  const titleLines = wrapText(row.title, 23, 4);
  const subtitleLines = wrapText(row.subtitle, 34, 2);
  const label = templateLabel(row.template);

  const titleFontSize = row.template === 'quote' ? 64 : 72;
  const titleLineHeight = row.template === 'quote' ? 76 : 82;

  const titleTspans = titleLines.map((line, i) => (
    `<tspan x="86" dy="${i === 0 ? 0 : titleLineHeight}">${escapeXml(line)}</tspan>`
  )).join('');

  const subtitleTspans = subtitleLines.map((line, i) => (
    `<tspan x="86" dy="${i === 0 ? 0 : 42}">${escapeXml(line)}</tspan>`
  )).join('');

  return `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="photoFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.22"/>
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#000000" flood-opacity="0.12"/>
      </filter>
    </defs>

    <rect x="0" y="0" width="1000" height="760" fill="url(#photoFade)"/>

    <g filter="url(#shadow)">
      <rect x="42" y="640" width="916" height="792" rx="42" fill="${colors.white}"/>
    </g>

    <rect x="86" y="690" width="218" height="54" rx="27" fill="${colors.green}"/>
    <text x="195" y="726" text-anchor="middle" fill="${colors.white}" font-family="${fonts.body}" font-size="24" font-weight="700">${label}</text>

    <rect x="86" y="772" width="76" height="8" rx="4" fill="${colors.orange}"/>

    <text x="86" y="844" fill="${colors.green}" font-family="${fonts.heading}" font-size="${titleFontSize}" font-weight="800">${titleTspans}</text>

    <text x="86" y="1172" fill="${colors.text}" font-family="${fonts.body}" font-size="34" font-weight="500">${subtitleTspans}</text>

    <rect x="86" y="1280" width="272" height="82" rx="20" fill="${colors.orange}" stroke="${colors.green}" stroke-width="3"/>
    <text x="222" y="1333" text-anchor="middle" fill="${colors.white}" font-family="${fonts.body}" font-size="28" font-weight="800">${escapeXml(row.cta)}</text>

    <text x="914" y="1331" text-anchor="end" fill="${colors.green}" font-family="${fonts.heading}" font-size="32" font-weight="800">${escapeXml(brandText)}</text>
    <text x="914" y="1360" text-anchor="end" fill="${colors.text}" font-family="${fonts.body}" font-size="15" font-weight="600" letter-spacing="1.5">PET WELLNESS</text>
  </svg>`;
}

async function buildPhoto(row) {
  const imagePath = path.join(photosDir, row.image);
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Missing image: ${row.image}`);
  }

  return sharp(imagePath)
    .resize(BRAND.width, 760, { fit: 'cover', position: 'attention' })
    .modulate({ brightness: 0.96, saturation: 1.03 })
    .toBuffer();
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const csv = fs.readFileSync(dataPath, 'utf8');
  const rows = parseCsv(csv);

  for (const row of rows) {
    const photoBuffer = await buildPhoto(row);
    const overlaySvg = buildOverlaySvg(row);
    const pngPath = path.join(outputDir, `${row.output_name}.png`);

    await sharp({
      create: {
        width: BRAND.width,
        height: BRAND.height,
        channels: 4,
        background: BRAND.colors.bg
      }
    })
      .composite([
        { input: photoBuffer, top: 0, left: 0 },
        { input: Buffer.from(overlaySvg), top: 0, left: 0 }
      ])
      .png({ compressionLevel: 9 })
      .toFile(pngPath);

    console.log(`Generated ${path.basename(pngPath)}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});