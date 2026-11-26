/* Footer QA: screenshots at five viewports plus layout/interaction checks. */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:3101/';
const SHOTS = path.resolve('screenshots');
const REPORT = path.resolve('screenshots/footer-qa-report.json');

const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
];

const checks = [];
const check = (name, pass, detail) => {
  checks.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

function parseColor(value) {
  const nums = String(value).match(/[\d.]+/g)?.map(Number) ?? [];
  return { r: nums[0] ?? 0, g: nums[1] ?? 0, b: nums[2] ?? 0, a: nums[3] ?? 1 };
}

function luminance({ r, g, b }) {
  const channel = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a, b) {
  const one = luminance(a);
  const two = luminance(b);
  const [hi, lo] = one > two ? [one, two] : [two, one];
  return (hi + 0.05) / (lo + 0.05);
}

async function ready(page) {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // The project grid renders when it first nears the viewport. Let it settle
  // before measuring anchors so late layout shifts do not skew scroll checks.
  await page.evaluate(() => {
    const work = document.getElementById('work');
    window.scrollTo(0, Math.max(0, work.offsetTop - 400));
  });
  await page.waitForFunction(
    () => document.querySelectorAll('#projectGrid .case-card').length > 0 &&
      !document.getElementById('projectGrid').classList.contains('is-loading'),
    null,
    { timeout: 20000 }
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
}

async function screenshotPage(page, viewport, label) {
  await page.addStyleTag({
    content: '.site-header,.back-to-top,.toast{display:none!important}',
  });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);

  await page.screenshot({
    path: path.join(SHOTS, `footer-viewport-${label}.png`),
    animations: 'disabled',
  });
  await page.locator('.footer').screenshot({
    path: path.join(SHOTS, `footer-element-${label}.png`),
    animations: 'disabled',
  });
}

async function measure(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      return el ? el.getBoundingClientRect().toJSON() : null;
    };
    const footer = document.querySelector('.footer');
    const watermark = document.querySelector('.footer-watermark');
    const headline = document.querySelector('.footer-headline');
    const eyebrow = document.querySelector('.footer-eyebrow');
    const explore = document.querySelector('.footer-explore');
    const elsewhere = document.querySelector('.footer-elsewhere');
    const grid = document.querySelector('.footer-inner');
    const bottom = document.querySelector('.footer-bottom');
    const lineHeight = parseFloat(getComputedStyle(headline).lineHeight);

    window.scrollTo(9999, window.scrollY);
    const horizontalScroll = window.scrollX;

    return {
      innerWidth: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      horizontalScroll,
      footerOverflow: getComputedStyle(footer).overflow,
      footerTopBorder: getComputedStyle(footer).borderTopWidth,
      footerBg: getComputedStyle(footer).backgroundColor,
      watermarkStroke: getComputedStyle(watermark.querySelector('text')).stroke,
      watermarkFill: getComputedStyle(watermark.querySelector('text')).fill,
      watermarkDash: getComputedStyle(watermark.querySelector('text')).strokeDasharray,
      watermarkFontWeight: getComputedStyle(watermark.querySelector('text')).fontWeight,
      watermarkUserSelect: getComputedStyle(watermark).userSelect,
      watermarkPointerEvents: getComputedStyle(watermark).pointerEvents,
      watermarkBottom: watermark.getBoundingClientRect().bottom,
      footerBottom: footer.getBoundingClientRect().bottom,
      headlineFont: getComputedStyle(headline).fontFamily,
      headlineFontSize: getComputedStyle(headline).fontSize,
      headlineLetterSpacing: getComputedStyle(headline).letterSpacing,
      headlineLineHeight: lineHeight,
      headlineLines: Math.round(headline.getBoundingClientRect().height / lineHeight),
      headlineLeft: headline.getBoundingClientRect().left,
      containerLeft: grid.getBoundingClientRect().left,
      eyebrowTop: eyebrow.getBoundingClientRect().top,
      eyebrowColor: getComputedStyle(eyebrow).color,
      exploreTop: explore.getBoundingClientRect().top,
      elsewhereTop: elsewhere.getBoundingClientRect().top,
      exploreLeft: explore.getBoundingClientRect().left,
      elsewhereLeft: elsewhere.getBoundingClientRect().left,
      exploreBottom: explore.getBoundingClientRect().bottom,
      elsewhereTopEdge: elsewhere.getBoundingClientRect().top,
      gridColumns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      bottomColumns: getComputedStyle(bottom).gridTemplateColumns.split(' ').length,
      bottomColor: getComputedStyle(bottom).color,
      bottomFontSize: getComputedStyle(bottom).fontSize,
      bottomLetterSpacing: getComputedStyle(bottom).letterSpacing,
      linkColor: getComputedStyle(document.querySelector('.footer-link-list a')).color,
      accentColor: getComputedStyle(document.querySelector('.footer-headline-accent')).color,
      minTapHeight: Math.min(
        ...Array.from(document.querySelectorAll('.footer a')).map((a) => a.getBoundingClientRect().height)
      ),
    };
  });
}

const browser = await chromium.launch({ headless: true });

try {
  fs.mkdirSync(SHOTS, { recursive: true });

  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await ready(page);
    await screenshotPage(page, viewport, viewport.name);

    const m = await measure(page);
    const tag = viewport.name;

    check(`${tag} · no horizontal scroll`,
      m.docScrollWidth <= m.innerWidth && m.bodyScrollWidth <= m.innerWidth && m.horizontalScroll === 0,
      `scrollWidth=${m.docScrollWidth}/${m.bodyScrollWidth}, innerWidth=${m.innerWidth}, scrollX=${m.horizontalScroll}`);

    check(`${tag} · headline left matches container`,
      Math.abs(m.headlineLeft - m.containerLeft) < 1,
      `headline=${m.headlineLeft.toFixed(1)}, container=${m.containerLeft.toFixed(1)}`);

    check(`${tag} · watermark clipped by footer bottom`,
      m.watermarkBottom > m.footerBottom + 1 && m.footerOverflow === 'hidden',
      `watermarkBottom=${m.watermarkBottom.toFixed(1)}, footerBottom=${m.footerBottom.toFixed(1)}, overflow=${m.footerOverflow}`);

    const stroke = parseColor(m.watermarkStroke);
    check(`${tag} · gold dotted outline, no fill`,
      m.watermarkFill === 'none' && stroke.r > 190 && stroke.g > 140 && stroke.g < 190 && stroke.b < 100 &&
      stroke.a >= 0.45 && stroke.a <= 0.7 && /[\d.]+px,?\s+[\d.]+px/.test(m.watermarkDash),
      `fill=${m.watermarkFill}, stroke=${m.watermarkStroke}, dash=${m.watermarkDash}`);

    check(`${tag} · watermark is decorative`,
      m.watermarkPointerEvents === 'none' && m.watermarkUserSelect === 'none',
      `pointer-events=${m.watermarkPointerEvents}, user-select=${m.watermarkUserSelect}`);

    check(`${tag} · muted text passes WCAG AA`,
      contrast(parseColor(m.bottomColor), parseColor(m.footerBg)) >= 4.5 &&
      contrast(parseColor(m.linkColor), parseColor(m.footerBg)) >= 4.5,
      `bottom=${contrast(parseColor(m.bottomColor), parseColor(m.footerBg)).toFixed(2)}:1, links=${contrast(parseColor(m.linkColor), parseColor(m.footerBg)).toFixed(2)}:1`);

    if (viewport.width >= 900) {
      check(`${tag} · desktop 12-column grid`, m.gridColumns === 12, `tracks=${m.gridColumns}`);
      check(`${tag} · column tops align with eyebrow`,
        Math.abs(m.eyebrowTop - m.exploreTop) < 1 && Math.abs(m.eyebrowTop - m.elsewhereTop) < 1,
        `eyebrow=${m.eyebrowTop.toFixed(1)}, explore=${m.exploreTop.toFixed(1)}, elsewhere=${m.elsewhereTop.toFixed(1)}`);
      check(`${tag} · bottom bar is one row`, m.bottomColumns === 3, `tracks=${m.bottomColumns}`);
    }

    if (viewport.width < 900 && viewport.width >= 600) {
      check(`${tag} · tablet two-column links`,
        m.gridColumns === 2 && Math.abs(m.exploreTop - m.elsewhereTop) < 1 && m.elsewhereLeft > m.exploreLeft,
        `tracks=${m.gridColumns}, exploreLeft=${m.exploreLeft.toFixed(1)}, elsewhereLeft=${m.elsewhereLeft.toFixed(1)}`);
    }

    if (viewport.width < 600) {
      check(`${tag} · mobile single column`,
        m.gridColumns === 1 && m.bottomColumns === 1 && m.elsewhereTopEdge >= m.exploreBottom,
        `gridTracks=${m.gridColumns}, bottomTracks=${m.bottomColumns}`);
      check(`${tag} · headline at most 3 lines`, m.headlineLines <= 3, `lines=${m.headlineLines}`);
      check(`${tag} · 44px tap targets`, m.minTapHeight >= 44, `minHeight=${m.minTapHeight.toFixed(1)}`);
    }

    await context.close();
  }

  // Links, focus ring, hover arrow and reveal behaviour.
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await ready(page);

  const smooth = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  check('Anchor scrolling is smooth', smooth === 'smooth', `scroll-behavior=${smooth}`);
  // Make link-position assertions deterministic; the CSS rules above are still verified.
  // The site skips offscreen sections with content-visibility, which changes
  // their height when they become visible and shifts anchor landing positions.
  await page.addStyleTag({
    content: 'html{scroll-behavior:auto!important}' +
      '#capabilities,#profile,#work,#pipeline,#cases,#credentials,#approach,' +
      '#roles,#faq,#contact{content-visibility:visible!important}',
  });

  const expectedExplore = [
    ['#top', 'top'],
    ['#work', 'work'],
    ['#capabilities', 'capabilities'],
    ['#pipeline', 'pipeline'],
    ['#credentials', 'credentials'],
    ['#faq', 'faq'],
    ['#contact', 'contact'],
  ];

  for (const [href, id] of expectedExplore) {
    const link = page.locator(`.footer-explore a[href="${href}"]`);
    const count = await link.count();
    const targetExists = await page.locator(`#${id}`).count();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForFunction((expected) => location.hash === expected, href, { timeout: 3000 });
    await page.waitForTimeout(120);
    const state = await page.evaluate((targetId) => {
      const el = document.getElementById(targetId);
      const box = el.getBoundingClientRect();
      return { hash: location.hash, top: box.top, bottom: box.bottom, scrollY: window.scrollY };
    }, id);
    // The page already combines html scroll-padding-top (96px) with
    // .section scroll-margin-top (88px), so a landed section sits ~184px down.
    check(`Explore ${href} scrolls to #${id}`,
      count === 1 && targetExists === 1 && state.hash === href &&
      state.top >= -2 && state.top <= 220 && state.scrollY >= 0,
      `hash=${state.hash}, targetTop=${state.top.toFixed(1)}, scrollY=${state.scrollY.toFixed(0)}`);
  }

  const expectedElsewhere = [
    ['mailto:khmohammadfarhan.job@gmail.com', '', ''],
    ['https://github.com/farhankh8', '_blank', 'noopener noreferrer'],
    ['https://www.linkedin.com/in/khmohammadfarhan/', '_blank', 'noopener noreferrer'],
    ['/assets/KH_Mohammad_Farhan_CV.pdf', '_blank', 'noopener noreferrer'],
  ];

  const elsewhere = await page.locator('.footer-elsewhere .footer-link-list a').evaluateAll((links) =>
    links.map((a) => ({
      href: a.getAttribute('href'),
      target: a.getAttribute('target') ?? '',
      rel: a.getAttribute('rel') ?? '',
      text: a.textContent.trim(),
    }))
  );

  expectedElsewhere.forEach(([href, target, rel], index) => {
    const actual = elsewhere[index];
    check(`Elsewhere ${href}`,
      actual?.href === href && actual?.target === target && actual?.rel === rel && actual?.text.length > 0,
      actual ? `text="${actual.text}", target="${actual.target}", rel="${actual.rel}"` : 'missing link');
  });

  const pdfStatus = await page.evaluate(async () => {
    const response = await fetch('/assets/KH_Mohammad_Farhan_CV.pdf', { method: 'HEAD' });
    return response.status;
  });
  check('CV PDF URL resolves', pdfStatus === 200, `HTTP ${pdfStatus}`);

  const privacyStatus = await page.evaluate(async () => {
    const response = await fetch('/privacy.html', { method: 'HEAD' });
    return response.status;
  });
  check('Privacy link resolves', privacyStatus === 200 && await page.locator('.footer-bottom-left a[href="privacy.html"]').count() === 1, `HTTP ${privacyStatus}`);

  // Keyboard focus ring: Tab into the footer so :focus-visible is active.
  await page.locator('.footer-cta').focus();
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return {
      inFooter: Boolean(el.closest('.footer')),
      visible: el.matches(':focus-visible'),
      width: style.outlineWidth,
      color: style.outlineColor,
      offset: style.outlineOffset,
    };
  });
  check('Keyboard focus ring is 2px amber at 3px offset',
    focus.inFooter && focus.visible && focus.width === '2px' && focus.offset === '3px' &&
    parseColor(focus.color).r === 217 && parseColor(focus.color).g === 164,
    `visible=${focus.visible}, width=${focus.width}, color=${focus.color}, offset=${focus.offset}`);

  // Hover arrow shift.
  const arrow = page.locator('.footer-elsewhere a[href^="https://github.com/"] .footer-arrow');
  await arrow.scrollIntoViewIfNeeded();
  const before = await arrow.evaluate((el) => getComputedStyle(el).transform);
  await page.locator('.footer-elsewhere a[href^="https://github.com/"]').hover();
  await page.waitForTimeout(250);
  const after = await arrow.evaluate((el) => getComputedStyle(el).transform);
  check('↗ arrow shifts 2px up and right on hover',
    before !== after && after.includes('2, -2'),
    `before=${before}, after=${after}`);

  // Reveal delays with motion enabled.
  const motionContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const motionPage = await motionContext.newPage();
  await ready(motionPage);
  const delays = await motionPage.locator('.footer-reveal').evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).transitionDelay)
  );
  check('Scroll reveal uses 80ms stagger',
    delays.length === 3 && delays[0].startsWith('0s') && delays[1].startsWith('0.08s') && delays[2].startsWith('0.16s'),
    `delays=${delays.join(', ')}`);

  await motionContext.close();

  // Optional numbered habit cards.
  const habits = await page.locator('.habit-card').evaluateAll((cards) =>
    cards.map((card) => ({
      number: card.querySelector('.habit-number')?.textContent.trim(),
      borderTop: getComputedStyle(card).borderTopColor,
      borderTopWidth: getComputedStyle(card).borderTopWidth,
      title: card.querySelector('.habit-title')?.textContent.trim(),
      copy: card.querySelector('.habit-copy')?.textContent.trim(),
    }))
  );
  check('How I work uses four numbered amber-rail cards',
    habits.length === 4 &&
    habits.map((h) => h.number).join(',') === '01,02,03,04' &&
    habits.every((h) => h.borderTopWidth === '2px' && parseColor(h.borderTop).r === 217 && h.title && h.copy),
    habits.map((h) => `${h.number} ${h.title}`).join(' | '));

  await context.close();
} catch (error) {
  check('QA script completed', false, error?.stack ?? String(error));
} finally {
  await browser.close();
}

const failures = checks.filter((c) => !c.pass);
fs.writeFileSync(REPORT, JSON.stringify({
  generatedAt: new Date().toISOString(),
  baseURL: BASE,
  viewports: viewports.map((v) => v.name),
  total: checks.length,
  passed: checks.length - failures.length,
  failed: failures.length,
  checks,
}, null, 2));

console.log(`\n${checks.length - failures.length}/${checks.length} checks passed. Report: ${REPORT}`);
if (failures.length) process.exitCode = 1;
