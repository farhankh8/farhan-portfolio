import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });

const report = await page.evaluate(() => {
  const title = document.title;
  const description = document.querySelector('meta[name="description"]').content;
  const ogDescription = document.querySelector('meta[property="og:description"]').content;
  const jsonLd = document.querySelector('script[type="application/ld+json"]');
  let parsed = null;
  try { parsed = JSON.parse(jsonLd.textContent); } catch (error) { parsed = { error: String(error) }; }
  return {
    title,
    titleLength: title.length,
    descriptionLength: description.length,
    ogDescriptionLength: ogDescription.length,
    ogImage: document.querySelector('meta[property="og:image"]').content,
    ogType: document.querySelector('meta[property="og:type"]').content,
    ogTitle: document.querySelector('meta[property="og:title"]').content,
    twitterCard: document.querySelector('meta[name="twitter:card"]').content,
    favicons: [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(link => link.getAttribute('href')),
    jsonLdType: parsed['@type'] || parsed.error,
    jsonLdName: parsed.name,
    jsonLdSameAs: parsed.sameAs,
  };
});

const dims = execFileSync('powershell', ['-NoProfile', '-Command', `
Add-Type -AssemblyName System.Drawing
foreach ($f in @('og-image.png','favicon-32.png','apple-touch-icon.png')) {
  $i = [System.Drawing.Image]::FromFile((Resolve-Path $f))
  "$f=$($i.Width)x$($i.Height)"
  $i.Dispose()
}`], { encoding: 'utf8' }).trim().split(/\r?\n/).reduce((acc, line) => {
  const [name, value] = line.split('=');
  acc[name] = value;
  return acc;
}, {});

console.log(JSON.stringify({
  ...report,
  dims,
  files: {
    robots: existsSync('robots.txt'),
    sitemap: existsSync('sitemap.xml'),
    sitemapHasPrivacy: readFileSync('sitemap.xml', 'utf8').includes('/privacy'),
    robotsHasSitemap: readFileSync('robots.txt', 'utf8').includes('/sitemap.xml'),
  },
  errors,
}, null, 2));

const failures = (report.titleLength < 60 ? 0 : 1)
  + (report.descriptionLength < 160 ? 0 : 1)
  + (report.ogDescriptionLength < 160 ? 0 : 1)
  + (report.ogType === 'website' ? 0 : 1)
  + (report.twitterCard === 'summary_large_image' ? 0 : 1)
  + (report.jsonLdType === 'Person' ? 0 : 1)
  + (dims['og-image.png'] === '1200x630' ? 0 : 1)
  + (dims['favicon-32.png'] === '32x32' ? 0 : 1)
  + (dims['apple-touch-icon.png'] === '180x180' ? 0 : 1)
  + errors.length;

await browser.close();
process.exit(failures ? 1 : 0);
