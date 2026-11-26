/**
 * Regenerate assets/KH_Mohammad_Farhan_CV.pdf from the plain text CV.
 *
 * No third party dependency: the PDF is a small, uncompressed, text-only
 * document using the standard Helvetica fonts. Run with `npm run cv-pdf`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'assets', 'KH_Mohammad_Farhan_CV.txt');
const output = path.join(root, 'assets', 'KH_Mohammad_Farhan_CV.pdf');

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const LEFT = 48;
const RIGHT = PAGE_W - 48;
const TOP = PAGE_H - 52;
const BOTTOM = 52;
const LEADING = 12.4;

/** Helvetica is WinAnsi; map anything outside it to a readable ASCII form. */
function ascii(value) {
  return value
    .replace(/₹/g, 'INR ')
    .replace(/[—–−]/g, '-')
    .replace(/·|•/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/é/g, 'e')
    .replace(/[^\x20-\x7E]/g, '');
}

function escapePdf(value) {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrap(text, maxChars) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if ((line + ' ' + word).length <= maxChars) {
      line += ' ' + word;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

const raw = readFileSync(source, 'utf8').replace(/\r/g, '');
const pages = [];
let commands = [];
let y = TOP;

function newPage() {
  if (commands.length) pages.push(commands.join('\n'));
  commands = [];
  y = TOP;
}

function rule() {
  if (y < BOTTOM + LEADING) newPage();
  commands.push(
    '0.851 0.643 0.255 RG 0.7 w',
    `${LEFT} ${y.toFixed(2)} m ${RIGHT} ${y.toFixed(2)} l S`,
    '0 0 0 rg'
  );
  y -= LEADING * 0.7;
}

function textLine(text, bold, indent = 0) {
  if (y < BOTTOM) newPage();
  const font = bold ? '/F2' : '/F1';
  const size = bold ? 10 : 9.2;
  commands.push(
    'BT',
    `${font} ${size} Tf`,
    `1 0 0 1 ${(LEFT + indent).toFixed(2)} ${y.toFixed(2)} Tm`,
    `(${escapePdf(text)}) Tj`,
    'ET'
  );
  y -= LEADING;
}

for (const original of raw.split('\n')) {
  const line = ascii(original.trimEnd());
  if (/^=+$/.test(line)) {
    rule();
    continue;
  }
  if (!line.trim()) {
    y -= LEADING * 0.45;
    continue;
  }

  const indent = (line.match(/^ */)[0].length / 2) * 7;
  const trimmed = line.trim();
  const isHeading = /^[A-Z][A-Z0-9 /&',.-]+$/.test(trimmed) && trimmed.length > 3;
  const maxChars = isHeading ? 74 : 96 - Math.round(indent / 4.6);
  const parts = wrap(trimmed, maxChars);

  parts.forEach((part, index) => {
    textLine(part, isHeading, index === 0 ? indent : indent + 10);
    if (index === 0 && isHeading) y -= LEADING * 0.35;
  });
  y -= LEADING * 0.15;
}
pages.push(commands.join('\n'));

// Assemble the PDF: catalog, pages tree, two fonts, one content stream per
// page, and a small info dictionary. Offsets are calculated from byte lengths.
const objects = [];
const push = value => objects.push(value === null ? Buffer.alloc(0) : Buffer.from(value, 'latin1'));

push('<< /Type /Catalog /Pages 2 0 R >>');
const pageIds = pages.map((_, index) => 5 + index * 2);
const kids = pageIds.map(id => `${id} 0 R`).join(' ');
push(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

pages.forEach((content, index) => {
  const pageId = 5 + index * 2;
  const contentId = pageId + 1;
  push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
  );
  const bytes = Buffer.from(content + '\n', 'latin1');
  push(null);
  objects[objects.length - 1] = Buffer.concat([
    Buffer.from(`<< /Length ${bytes.length} >>\nstream\n`, 'latin1'),
    bytes,
    Buffer.from('endstream', 'latin1'),
  ]);
});

const infoId = objects.length + 1;
push(
  '<< /Title (KH Mohammad Farhan - Curriculum Vitae) ' +
    '/Author (KH Mohammad Farhan) /Producer (portfolio CV generator) >>'
);

let pdf = '%PDF-1.4\n';
const offsets = [0];
objects.forEach((object, index) => {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${index + 1} 0 obj\n${object.toString('latin1')}\nendobj\n`;
});

const xref = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (let i = 1; i <= objects.length; i++) {
  pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
}
pdf +=
  `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\n` +
  `startxref\n${xref}\n%%EOF\n`;

writeFileSync(output, Buffer.from(pdf, 'latin1'));
console.log(`Wrote ${path.relative(root, output)} (${pages.length} pages)`);
