import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
const page = await context.newPage();
const client = await context.newCDPSession(page);
await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

await client.send('Tracing.start', {
  categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,blink.user_timing,v8.execute',
  options: 'record-as-much-as-possible',
  transferMode: 'ReportEvents',
});

await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });
await page.waitForTimeout(3500);

const events = [];
client.on('Tracing.dataCollected', ({ value }) => events.push(...value));
const done = new Promise(resolve => client.once('Tracing.tracingComplete', resolve));
await client.send('Tracing.end');
await done;

const totals = {};
for (const event of events) {
  if (!event.dur) continue;
  totals[event.name] = (totals[event.name] || 0) + event.dur / 1000;
}
console.log('TOTALS_MS');
console.log(JSON.stringify(Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 20), null, 2));

const nav = events.find(event => event.name === 'navigationStart');
const navTs = nav ? nav.ts : Math.min(...events.map(event => event.ts));
const longTasks = events
  .filter(event => event.name === 'RunTask' && event.dur > 100000)
  .sort((a, b) => a.ts - b.ts)
  .map(event => {
    const children = events.filter(child => child.ts >= event.ts && child.ts <= event.ts + event.dur && child.name !== 'RunTask');
    return {
      atMs: Math.round((event.ts - navTs) / 1000),
      durMs: Math.round(event.dur / 1000),
      children: children.filter(child => child.dur > 5000).map(child => child.name).slice(0, 12),
    };
  });
console.log('LONG_TASKS');
console.log(JSON.stringify(longTasks, null, 2));

const task = events
  .filter(event => event.name === 'RunTask' && event.dur > 200000)
  .sort((a, b) => b.dur - a.dur)[0];
if (task) {
  const start = task.ts;
  const end = task.ts + task.dur;
  const inside = events
    .filter(event => event.ts >= start && event.ts <= end && event.name !== 'RunTask')
    .sort((a, b) => a.ts - b.ts)
    .map(event => ({
      name: event.name,
      atMs: Math.round((event.ts - start) / 1000),
      durMs: Math.round(event.dur / 1000),
      args: JSON.stringify(event.args || {}).slice(0, 400),
    }));
  console.log('LONGEST_TASK', Math.round(task.dur / 1000), 'ms');
  console.log(JSON.stringify(inside.filter(event => event.durMs > 2 || event.name.includes('Function') || event.name.includes('Timer')).slice(0, 80), null, 2));
}
await browser.close();
