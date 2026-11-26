import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
const page = await context.newPage();
const client = await context.newCDPSession(page);
await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

await page.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      window.__long.push({
        start: Math.round(entry.startTime),
        duration: Math.round(entry.duration),
        attribution: entry.attribution.map(a => ({ name: a.name, containerType: a.containerType, containerName: a.containerName })),
      });
    }
  }).observe({ entryTypes: ['longtask'] });

  window.__timings = [];
  const original = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms, ...args) => original(function wrapped(...cbArgs) {
    const start = performance.now();
    try {
      return fn.apply(this, cbArgs);
    } finally {
      window.__timings.push({
        ms: Math.round((performance.now() - start) * 10) / 10,
        fn: String(fn).slice(0, 110),
      });
    }
  }, ms, ...args);
});

await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const data = await page.evaluate(() => ({ timings: window.__timings, long: window.__long }));
console.log('LONG', JSON.stringify(data.long, null, 2));
console.log('TIMINGS', JSON.stringify(data.timings.filter(item => item.ms > 10), null, 2));
await browser.close();
