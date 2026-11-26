import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });
await page.waitForSelector('#projectGrid > .card');
await page.click('#matrixToggle');
await page.addScriptTag({ content: readFileSync('node_modules/axe-core/axe.min.js', 'utf8') });

const results = await page.evaluate(async () => {
  return await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
  });
});

const summary = results.violations.reduce((acc, violation) => {
  acc[violation.impact || 'minor'] = (acc[violation.impact || 'minor'] || 0) + 1;
  return acc;
}, {});

console.log(JSON.stringify({
  passes: results.passes.length,
  incomplete: results.incomplete.length,
  violations: summary,
  details: results.violations.map(violation => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.length,
    targets: violation.nodes.slice(0, 5).map(node => node.target.join(' ')),
  })),
}, null, 2));

await browser.close();
process.exit((summary.critical || 0) + (summary.serious || 0) ? 1 : 0);
