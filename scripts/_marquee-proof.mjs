import { chromium } from 'playwright';

const browser = await chromium.launch();

for (const mode of ['no-preference', 'reduce']) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: mode });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });
  await page.waitForSelector('#projectGrid > .card');
  await page.locator('.marquee-shell').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  const read = () => page.evaluate(() => {
    const host = document.querySelector('[data-marquee]');
    const track = host.querySelector('.track');
    const style = getComputedStyle(track);
    const groups = [...host.querySelectorAll('.group')];
    const rects = groups.map(group => group.getBoundingClientRect());
    const gaps = rects.slice(1).map((rect, index) => rect.left - rects[index].right);
    return {
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      animationName: style.animationName,
      animationDuration: style.animationDuration,
      animationPlayState: style.animationPlayState,
      groupElements: groups.length,
      visibleGroups: groups.filter(group => getComputedStyle(group).display !== 'none').length,
      hiddenClones: groups.filter(group => group.getAttribute('aria-hidden') === 'true').length,
      inertClones: groups.filter(group => group.hasAttribute('inert')).length,
      groupWidth: Number(host.dataset.loopWidth || 0),
      tx: Math.round(new DOMMatrixReadOnly(style.transform).m41 * 100) / 100,
      maxGroupGap: Math.round(Math.max(0, ...gaps.map(Math.abs)) * 100) / 100,
      covered: Math.min(...rects.map(rect => rect.left)) <= 0 && Math.max(...rects.map(rect => rect.right)) >= window.innerWidth,
    };
  });

  const first = await read();
  await page.waitForTimeout(2000);
  const second = await read();
  console.log(`MOTION ${mode}`, JSON.stringify({
    first,
    after2s: second,
    moved: first.tx !== second.tx,
    deltaPx: Math.round((second.tx - first.tx) * 100) / 100,
    errors,
  }));

  await page.evaluate(() => { document.querySelector('.track').getAnimations()[0].pause(); });
  for (const [time, label] of [[0, '0s'], [5000, '5s'], [10000, '10s']]) {
    await page.evaluate(t => { document.querySelector('.track').getAnimations()[0].currentTime = t; }, time);
    await page.waitForTimeout(120);
    await page.locator('.marquee-shell').screenshot({ path: `screenshots/qa-marquee-${mode}-${label}.png` });
  }

  await page.click('#marqueeToggle');
  const paused = await page.evaluate(() => ({
    ariaPressed: document.getElementById('marqueeToggle').getAttribute('aria-pressed'),
    ariaLabel: document.getElementById('marqueeToggle').getAttribute('aria-label'),
    playState: getComputedStyle(document.querySelector('.track')).animationPlayState,
  }));
  await page.click('#marqueeToggle');
  const playing = await page.evaluate(() => ({
    ariaPressed: document.getElementById('marqueeToggle').getAttribute('aria-pressed'),
    ariaLabel: document.getElementById('marqueeToggle').getAttribute('aria-label'),
    playState: getComputedStyle(document.querySelector('.track')).animationPlayState,
  }));
  console.log(`TOGGLE ${mode}`, JSON.stringify({ paused, playing }));
  await context.close();
}

await browser.close();
