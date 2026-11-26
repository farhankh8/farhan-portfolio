import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
await page.goto('http://127.0.0.1:3101/', { waitUntil: 'networkidle' });
await page.waitForSelector('#projectGrid > .card');
await page.click('#matrixToggle');

const report = await page.evaluate(() => {
  const headings = [...document.querySelectorAll('h1,h2,h3,h4')]
    .map(element => element.textContent.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const body = document.body.innerText;
  const banned = [
    'Immediate joiner', 'Notice period: Immediate', 'Web dev intern', 'DQ score',
    'entry level', 'full stack', 'Full stack', 'multi tenant', 'four tier',
    'role based', 'semi structured', 'zero downtime', 'follow up', 'AP, RE',
    'FI/CO (certified)', 'AI & Cloud', 'six platforms, built and measured',
    'worldwide', 'Roles outside the GCC', 'BENGALURU', '5 platforms',
    'Data-quality score', 'Professional certifications',
  ];
  const required = [
    'Six platforms, built and measured', 'Available now',
    'Web development intern', 'Data-quality checks passing (synthetic data)',
    'Download CV (PDF)', 'Full-stack', 'entry-level', 'role-based', 'four-tier',
    'semi-structured', 'zero-downtime', 'multi-tenant', 'follow-up',
    'General Ledger, AP, AR', 'course certificate',
    'BCA in Artificial Intelligence and Cloud Computing (CGPA 8.10)',
    'Roles in India need no sponsorship',
    'Panels show representative sample data, not client data',
    'Open to roles in India and across the GCC',
  ];
  const cards = [...document.querySelectorAll('#projectGrid > .card')].map(card => ({
    id: card.querySelector('.case-index').textContent.trim(),
    status: card.querySelector('.status-pill').textContent.trim(),
    links: [...card.querySelectorAll('.case-links a')].map(a => `${a.textContent.trim()}:${a.getAttribute('href')}`),
  }));

  return {
    lowerCaseHeadings: headings.filter(text => !/^[A-Z0-9]/.test(text)),
    doubleSpaces: (body.match(/ {2,}/g) || []).length,
    bannedFound: banned.filter(phrase => body.includes(phrase)),
    requiredMissing: required.filter(phrase => !body.toLowerCase().includes(phrase.toLowerCase())),
    availableNowCount: (body.match(/Available now/g) || []).length,
    sampleBadgeCount: document.querySelectorAll('.sample-badge').length,
    liveDemoCount: document.querySelectorAll('.case-links a[href], .case-links a').length && [...document.querySelectorAll('.case-links a')].filter(a => a.textContent.trim() === 'Live demo').length,
    cards,
  };
});

const failures = report.lowerCaseHeadings.length + report.doubleSpaces
  + report.bannedFound.length + report.requiredMissing.length + errors.length
  + (report.availableNowCount === 2 ? 0 : 1)
  + (report.sampleBadgeCount === 6 ? 0 : 1);

console.log(JSON.stringify(report, null, 2), 'errors', errors);
await browser.close();
process.exit(failures ? 1 : 0);
