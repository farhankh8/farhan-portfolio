import { chromium } from 'playwright';
import { copyFileSync, mkdirSync } from 'node:fs';

const url = 'http://127.0.0.1:3101/';
mkdirSync('screenshots/video', { recursive: true });
const browser = await chromium.launch();
const sizes = [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844]];

for (const [width, height] of sizes) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.7);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 35));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(350);
  await page.waitForSelector('#projectGrid > .card');
  await page.screenshot({ path: `screenshots/qa-after-full-${width}.png`, fullPage: true });
  for (const [name, selector] of [['hero', '.hero'], ['marquee', '#capabilities'], ['projects', '#work']]) {
    await page.locator(selector).screenshot({ path: `screenshots/qa-after-${name}-${width}.png` });
  }

  const m = await page.evaluate(() => {
    const rect = el => el.getBoundingClientRect();
    const absTop = el => Math.round(rect(el).top + window.scrollY);
    const absBottom = el => Math.round(rect(el).bottom + window.scrollY);
    const left = el => Math.round(rect(el).left);
    const hero = document.querySelector('.hero');
    const title = document.querySelector('.hero-title');
    const lh = parseFloat(getComputedStyle(title).lineHeight);
    const cap = document.querySelector('#capabilities');
    const shell = document.querySelector('.marquee-shell');
    const active = document.querySelector('.nav-link[aria-current="true"]');
    const dotStyles = active ? getComputedStyle(active, '::before') : null;
    const cards = [...document.querySelectorAll('#projectGrid > .card')];
    const rowMap = {};
    cards.forEach(card => {
      const key = absTop(card);
      (rowMap[key] ||= []).push({
        id: card.querySelector('.case-index').textContent.trim(),
        top: absTop(card),
        height: Math.round(rect(card).height),
        bottom: absBottom(card),
      });
    });
    return {
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hero: {
        height: Math.round(rect(hero).height),
        paddingTop: getComputedStyle(hero).paddingTop,
        paddingBottom: getComputedStyle(hero).paddingBottom,
        titleFontSize: getComputedStyle(title).fontSize,
        titleLineHeight: getComputedStyle(title).lineHeight,
        titleLines: Math.round(rect(title).height / lh),
        proofColumns: getComputedStyle(document.querySelector('.hero-proof')).gridTemplateColumns.split(' ').length,
      },
      alignment: {
        nav: left(document.querySelector('.site-header .container')),
        hero: left(document.querySelector('.hero .container')),
        capabilities: left(document.querySelector('#capabilities .container')),
        tagline: left(document.querySelector('.tagline .container')),
        work: left(document.querySelector('#work .container')),
      },
      rhythm: {
        sectionPadding: getComputedStyle(document.querySelector('#work')).paddingTop,
        taglinePadding: getComputedStyle(document.querySelector('.tagline')).paddingTop,
        heroBottom: absBottom(hero),
        capabilitiesTop: absTop(cap),
        marqueeTop: absTop(shell),
        marqueeBottom: absBottom(shell),
        heroToCapabilities: absTop(cap) - absBottom(hero),
        capabilitiesToMarquee: absTop(shell) - absTop(cap),
        marqueeWidth: Math.round(rect(shell).width),
        marqueeLeft: left(shell),
      },
      navDot: dotStyles ? { width: dotStyles.width, height: dotStyles.height, radius: dotStyles.borderRadius, background: dotStyles.backgroundColor } : null,
      cards: {
        rows: rowMap,
        footerGaps: cards.map(card => Math.round(rect(card).bottom - rect(card.querySelector('.case-links')).bottom)),
        chipRows: cards.map(card => new Set([...card.querySelectorAll('.case-chip')].map(c => Math.round(rect(c).top))).size),
        panelHeights: cards.map(card => Math.round(rect(card.querySelector('.case-visual')).height)),
        transform: getComputedStyle(cards[0]).transform,
        cardCount: cards.length,
      },
      marquee: (() => {
        const host = document.querySelector('[data-marquee]');
        const track = host.querySelector('.track');
        return {
          rows: document.querySelectorAll('.marquee-shell').length,
          groups: Number(host.dataset.groups || 0),
          pillsPerGroup: host.querySelectorAll('.group:not(.group--clone) .skill-pill').length,
          loopWidth: Number(host.dataset.loopWidth || 0),
          duration: getComputedStyle(track).animationDuration,
          speed: Math.round(Number(host.dataset.loopWidth || 0) / parseFloat(getComputedStyle(track).animationDuration || 1)),
          wrap: getComputedStyle(host).flexWrap,
          animation: getComputedStyle(track).animationName,
          playState: getComputedStyle(track).animationPlayState,
        };
      })(),
    };
  });
  console.log(`VIEWPORT ${width}x${height}`, JSON.stringify(m), 'errors', errors);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#projectGrid > .card');
  for (const key of ['all', 'data', 'full-stack', 'ai']) {
    await page.click(`[data-filter="${key}"]`);
    await page.waitForTimeout(60);
    console.log(`FILTER ${key}`, await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#projectGrid > .card')];
      const visible = cards.filter(c => !c.hidden);
      const regular = visible.filter(c => !c.classList.contains('case-card--feature') && !c.classList.contains('case-card--wide'));
      const orphan = regular.find(c => c.classList.contains('card--orphan'));
      return {
        visible: visible.map(c => c.querySelector('.case-index').textContent.trim()),
        count: document.getElementById('filterCount').textContent,
        orphan: orphan ? orphan.querySelector('.case-index').textContent.trim() : null,
        orphanWidth: orphan ? Math.round(orphan.getBoundingClientRect().width) : null,
        gridWidth: Math.round(document.getElementById('projectGrid').getBoundingClientRect().width),
      };
    }));
  }
  await context.close();
}

{
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: 'screenshots/video', size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#projectGrid > .card');
  await page.locator('.marquee-shell').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const samples = [];
  for (let index = 0; index <= 100; index += 1) {
    const sample = await page.evaluate(() => {
      const host = document.querySelector('[data-marquee]');
      const groups = [...host.querySelectorAll('.group')].map(g => g.getBoundingClientRect());
      const gaps = groups.slice(1).map((r, i) => r.left - groups[i].right);
      const tx = new DOMMatrixReadOnly(getComputedStyle(host.querySelector('.track')).transform).m41;
      return {
        tx: Math.round(tx * 10) / 10,
        unionLeft: Math.round(Math.min(...groups.map(r => r.left)) * 10) / 10,
        unionRight: Math.round(Math.max(...groups.map(r => r.right)) * 10) / 10,
        maxGap: Math.round(Math.max(0, ...gaps.map(Math.abs)) * 100) / 100,
        covered: Math.min(...groups.map(r => r.left)) <= 0 && Math.max(...groups.map(r => r.right)) >= window.innerWidth,
      };
    });
    samples.push(sample);
    if (index === 0 || index === 50 || index === 100) {
      const label = index === 0 ? '0s' : index === 50 ? '5s' : '10s';
      await page.locator('.marquee-shell').screenshot({ path: `screenshots/qa-marquee-frame-${label}.png` });
    }
    await page.waitForTimeout(100);
  }
  const videoPath = await page.video().path();
  copyFileSync(videoPath, 'screenshots/qa-marquee-1920-10s.webm');
  await context.close();
  const steps = samples.slice(1).map((s, i) => Math.round((s.tx - samples[i].tx) * 10) / 10);
  const wraps = steps.filter(v => v > 100).length;
  const normalSteps = steps.filter(v => v <= 0);
  console.log('MARQUEE 10S', JSON.stringify({
    samples: samples.length,
    coveredEverySample: samples.every(s => s.covered),
    maxGroupGap: Math.max(...samples.map(s => s.maxGap)),
    minUnionLeft: Math.min(...samples.map(s => s.unionLeft)),
    maxUnionRight: Math.max(...samples.map(s => s.unionRight)),
    wraps,
    firstStep: steps[0],
    minStep: Math.min(...normalSteps),
    maxStep: Math.max(...normalSteps),
    startTx: samples[0].tx,
    endTx: samples.at(-1).tx,
    video: 'screenshots/qa-marquee-1920-10s.webm',
  }));
}

{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#projectGrid > .card');
  const duration = await page.evaluate(() => {
    const animation = document.querySelector('.track').getAnimations()[0];
    animation.pause();
    return animation.effect.getTiming().duration;
  });
  const setTime = async t => {
    await page.evaluate(v => { document.querySelector('.track').getAnimations()[0].currentTime = v; }, t);
    await page.waitForTimeout(120);
    return page.evaluate(() => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.track')).transform).m41);
  };
  await setTime(1000);
  await page.locator('.marquee-shell').screenshot(); // warm up the compositor
  const txStart = await setTime(1000);
  const start = await page.locator('.marquee-shell').screenshot({ path: 'screenshots/qa-marquee-seam-start.png' });
  await setTime(duration - 1000);
  await page.locator('.marquee-shell').screenshot({ path: 'screenshots/qa-marquee-seam-before.png' });
  const txWrap = await setTime(duration + 1000);
  const wrap = await page.locator('.marquee-shell').screenshot({ path: 'screenshots/qa-marquee-seam-wrap.png' });
  console.log('MARQUEE SEAM', JSON.stringify({
    duration,
    txStart,
    txWrap,
    identicalPixels: start.equals(wrap),
    startBytes: start.length,
    wrapBytes: wrap.length,
  }));
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#projectGrid > .card');
  console.log('REDUCED MOTION', await page.evaluate(() => ({
    animation: getComputedStyle(document.querySelector('.track')).animationName,
    duration: getComputedStyle(document.querySelector('.track')).animationDuration,
    visibleGroups: [...document.querySelectorAll('.group')].filter(g => getComputedStyle(g).display !== 'none').length,
    shellWidth: Math.round(document.querySelector('.marquee-shell').getBoundingClientRect().width),
    shellLeft: Math.round(document.querySelector('.marquee-shell').getBoundingClientRect().left),
    scrollWidth: document.documentElement.scrollWidth,
  })));
  await page.locator('#capabilities').screenshot({ path: 'screenshots/qa-after-marquee-reduced-1440.png' });
  await context.close();
}

await browser.close();
