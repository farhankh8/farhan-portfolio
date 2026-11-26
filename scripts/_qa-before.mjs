import { chromium } from 'playwright';

const url = 'http://127.0.0.1:3101/';
const browser = await chromium.launch();
const targets = [
  ['hero', '.hero'],
  ['marquee', '#capabilities'],
  ['projects', '#work'],
];
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
];

for (const [width, height] of sizes) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.7);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `screenshots/qa-before-full-${width}.png`, fullPage: true });
  for (const [name, selector] of targets) {
    await page.locator(selector).screenshot({ path: `screenshots/qa-before-${name}-${width}.png` });
  }
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    heroHeight: Math.round(document.querySelector('.hero').getBoundingClientRect().height),
    navLeft: Math.round(document.querySelector('.site-header .container').getBoundingClientRect().left),
    heroLeft: Math.round(document.querySelector('.hero .container').getBoundingClientRect().left),
    workLeft: Math.round(document.querySelector('#work .container').getBoundingClientRect().left),
    marqueeWidth: Math.round(document.querySelector('.marquee-shell').getBoundingClientRect().width),
    marqueeLeft: Math.round(document.querySelector('.marquee-shell').getBoundingClientRect().left),
    marqueeRows: document.querySelectorAll('.marquee-shell').length,
    cardHeights: [...document.querySelectorAll('.case-card')].map(e => Math.round(e.getBoundingClientRect().height)),
    cardTops: [...document.querySelectorAll('.case-card')].map(e => Math.round(e.getBoundingClientRect().top + window.scrollY)),
  }));
  console.log(width, JSON.stringify(metrics));
  await page.close();
}
await browser.close();
