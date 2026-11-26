/**
 * KH Mohammad Farhan — portfolio controller
 *
 * Motion rules on this page: one easing curve, transform and opacity only,
 * one continuously looping skills marquee, and every reveal fires once.
 */

// The hero and marquee ship in HTML, so controller work can wait until after
// first paint. Each unit runs in its own idle task, keeping long tasks short.
function whenIdle(task) {
  return new Promise(resolve => {
    window.setTimeout(() => {
      task();
      resolve();
    }, 0);
  });
}

function initDeferredSections() {
  const targets = Array.from(document.querySelectorAll(
    '#capabilities, #profile, #work, #pipeline, #cases, #credentials, ' +
    '#approach, #roles, #faq, #contact, .hero-preview'
  ));
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach(target => target.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px' }
  );
  targets.forEach(target => observer.observe(target));
}

async function startApp() {
  const run = async (name, fn) => {
    const start = performance.now();
    await whenIdle(fn);
    if (location.search.includes('debug')) {
      console.log('INIT', name, Math.round(performance.now() - start));
    }
  };
  await run('sections', () => initDeferredSections());
  await run('skills', () => initSkills());
  await run('projects', () => initProjects());
  await run('header', () => initHeader());
  await run('menu', () => initMobileMenu());
  await run('reveals', () => initReveals());
  await run('tagline', () => initTagline());
  await run('backtotop', () => initBackToTop());
  await run('contact', () => initContactForm());
  await run('copy', () => initCopyButtons());
}

function scheduleStart() {
  startApp();
}

if (document.readyState === 'complete') {
  scheduleStart();
} else {
  window.addEventListener('load', scheduleStart, { once: true });
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------------------
   1. Header: surface on scroll, current section marked in the navigation
   -------------------------------------------------------------------------- */
function initHeader() {
  const header = document.getElementById('siteHeader');
  const links = Array.from(document.querySelectorAll('.nav-link'));
  const sections = links
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  let ticking = false;

  function update() {
    ticking = false;

    header.classList.toggle('is-scrolled', window.scrollY > 8);

    // The current section is the last one whose top has passed a probe line
    // a little below the header.
    const probe = window.scrollY + Math.min(220, window.innerHeight * 0.35);
    let currentId = '';

    sections.forEach(section => {
      if (section.offsetTop <= probe) currentId = section.id;
    });

    links.forEach(link => {
      const isCurrent = link.getAttribute('href') === '#' + currentId;
      if (isCurrent) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}

/* --------------------------------------------------------------------------
   2. Mobile navigation
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const toggle = document.getElementById('menuToggle');
  const panel = document.getElementById('mobilePanel');
  if (!toggle || !panel) return;

  const links = Array.from(panel.querySelectorAll('a'));

  function open() {
    panel.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    panel.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    document.body.style.overflow = '';
  }

  toggle.addEventListener('click', () => {
    if (panel.classList.contains('is-open')) {
      close();
    } else {
      open();
    }
  });

  links.forEach(link => link.addEventListener('click', close));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.classList.contains('is-open')) {
      close();
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 1024 && panel.classList.contains('is-open')) {
      close();
    }
  });
}

/* --------------------------------------------------------------------------
   3. Section reveals, fired once
   -------------------------------------------------------------------------- */
function initReveals() {
  const items = Array.from(document.querySelectorAll('.reveal:not([data-reveal-bound])'));
  if (!items.length) return;

  items.forEach(item => item.setAttribute('data-reveal-bound', 'true'));

  if (reducedMotion || !('IntersectionObserver' in window)) {
    items.forEach(item => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
  );

  items.forEach(item => observer.observe(item));
}

/* --------------------------------------------------------------------------
   4. Tagline reveal, word by word, as each word crosses the trigger line
   -------------------------------------------------------------------------- */
function initTagline() {
  // The words are already wrapped in HTML. Rebuilding them here would force
  // a full hero relayout, so only collect the existing spans.
  const words = Array.from(document.querySelectorAll('.tagline-word'));
  if (!words.length) return;

  if (reducedMotion) {
    words.forEach(word => word.classList.add('is-lit'));
    return;
  }

  const trigger = window.innerHeight * 0.72;
  let ticking = false;

  function update() {
    ticking = false;
    words.forEach(word => {
      if (word.classList.contains('is-lit')) return;
      const box = word.getBoundingClientRect();
      if (box.top <= trigger) word.classList.add('is-lit');
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', update);
}

/* --------------------------------------------------------------------------
   5. Back to top
   -------------------------------------------------------------------------- */
function initBackToTop() {
  const button = document.getElementById('backToTop');
  if (!button) return;

  let ticking = false;

  function update() {
    ticking = false;
    button.classList.toggle('is-visible', window.scrollY > 600);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  update();
}

/* --------------------------------------------------------------------------
   6. Contact form
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const button = document.getElementById('contactBtn');
  const buttonLabel = document.getElementById('contactBtnLabel');
  const status = document.getElementById('formStatus');

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function fieldOf(input) {
    return input.closest('[data-field]');
  }

  function validateField(input) {
    const wrapper = fieldOf(input);
    if (!wrapper) return true;

    let valid = true;
    const value = input.value.trim();

    if (input.required && value === '') {
      valid = false;
    } else if (input.type === 'email' && value !== '' && !EMAIL.test(value)) {
      valid = false;
    }

    wrapper.classList.toggle('has-error', !valid);
    if (input.setAttribute) input.setAttribute('aria-invalid', String(!valid));
    return valid;
  }

  form.querySelectorAll('input[required], textarea[required]').forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      const wrapper = fieldOf(input);
      if (wrapper && wrapper.classList.contains('has-error')) validateField(input);
    });
  });

  function setStatus(kind, message) {
    if (!status) return;
    status.className = 'form-status is-visible form-status--' + kind;
    status.textContent = message;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();

    const required = Array.from(form.querySelectorAll('input[required], textarea[required]'));
    const allValid = required.map(validateField).every(Boolean);

    if (!allValid) {
      setStatus('error', 'Some fields need attention before this can be sent.');
      const firstBad = form.querySelector('.has-error input, .has-error textarea');
      if (firstBad) firstBad.focus();
      return;
    }

    const originalLabel = buttonLabel.textContent;
    button.disabled = true;
    buttonLabel.textContent = 'Sending';

    const payload = new FormData(form);

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      body: payload,
      headers: { Accept: 'application/json' },
    })
      .then(async response => {
        button.disabled = false;
        buttonLabel.textContent = originalLabel;

        if (response.ok) {
          form.reset();
          setStatus('ok', 'Message sent. I usually reply within two working days.');
          showToast('Message sent');
        } else {
          const result = await response.json().catch(() => ({}));
          setStatus('error', 'The send failed. Email me directly and I will pick it up.');
          console.error('Web3Forms error:', result);
        }
      })
      .catch(error => {
        button.disabled = false;
        buttonLabel.textContent = originalLabel;
        setStatus('error', 'The send failed. Email me directly and I will pick it up.');
        console.error('Web3Forms error:', error);
      });
  });
}

/* --------------------------------------------------------------------------
   7. Copy buttons and toast
   -------------------------------------------------------------------------- */
function initCopyButtons() {
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', () => {
      const value = button.getAttribute('data-copy');
      const done = () => showToast('Email address copied');

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(done).catch(fallbackCopy.bind(null, value, done));
      } else {
        fallbackCopy(value, done);
      }
    });
  });
}

function fallbackCopy(value, done) {
  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand('copy');
  } catch (error) {
    console.error('Copy failed:', error);
  }
  document.body.removeChild(area);
  done();
}

let toastTimer;

function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMsg');
  if (!toast || !toastMessage) return;

  toastMessage.textContent = message;
  toast.classList.add('is-visible');

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2600);
}

/* --------------------------------------------------------------------------
   8. Skills: one data set drives the marquee and the full matrix
   -------------------------------------------------------------------------- */
/** @typedef {'Built'|'Working'|'Training'} SkillLevel */
/** @typedef {{name:string,short?:string,level:SkillLevel,family:number,group:string,row?:1|2}} Skill */

/** @type {Skill[]} */
const SKILLS = [
  // Engineering and cloud — languages and frontend
  { name: 'Python', level: 'Built', family: 0, group: 'Languages and frontend', row: 1 },
  { name: 'JavaScript', level: 'Built', family: 0, group: 'Languages and frontend', row: 1 },
  { name: 'TypeScript', level: 'Built', family: 0, group: 'Languages and frontend', row: 1 },
  { name: 'SQL', level: 'Built', family: 0, group: 'Languages and frontend' },
  { name: 'HTML5 and CSS3', level: 'Built', family: 0, group: 'Languages and frontend' },
  { name: 'React', level: 'Built', family: 0, group: 'Languages and frontend', row: 1 },
  { name: 'Next.js', level: 'Built', family: 0, group: 'Languages and frontend', row: 1 },
  { name: 'Tailwind CSS and Vite', level: 'Built', family: 0, group: 'Languages and frontend' },

  // Engineering and cloud — backend and APIs
  { name: 'Node.js', level: 'Built', family: 0, group: 'Backend and APIs', row: 1 },
  { name: 'Express', level: 'Built', family: 0, group: 'Backend and APIs', row: 1 },
  { name: 'REST APIs', level: 'Built', family: 0, group: 'Backend and APIs' },
  { name: 'Python FastAPI', short: 'FastAPI', level: 'Built', family: 0, group: 'Backend and APIs', row: 1 },
  { name: 'NestJS', level: 'Working', family: 0, group: 'Backend and APIs', row: 1 },
  { name: 'Prisma and Mongoose', level: 'Working', family: 0, group: 'Backend and APIs' },

  // Engineering and cloud — data stores
  { name: 'PostgreSQL', level: 'Working', family: 0, group: 'Data stores', row: 1 },
  { name: 'MongoDB', level: 'Working', family: 0, group: 'Data stores', row: 1 },
  { name: 'MySQL', level: 'Working', family: 0, group: 'Data stores' },
  { name: 'Redis', level: 'Working', family: 0, group: 'Data stores' },

  // Engineering and cloud — application architecture
  { name: 'Multi-tenant design', level: 'Working', family: 0, group: 'Application architecture' },
  { name: 'Role-Based Access Control', level: 'Working', family: 0, group: 'Application architecture' },
  { name: 'Authentication and authorisation', level: 'Working', family: 0, group: 'Application architecture' },
  { name: 'Background job processing', level: 'Working', family: 0, group: 'Application architecture' },
  { name: 'Application state management', level: 'Working', family: 0, group: 'Application architecture' },

  // Engineering and cloud — delivery and cloud
  { name: 'Git and GitHub', level: 'Built', family: 0, group: 'Delivery and cloud' },
  { name: 'Docker', level: 'Working', family: 0, group: 'Delivery and cloud', row: 1 },
  { name: 'Docker Compose', level: 'Working', family: 0, group: 'Delivery and cloud' },
  { name: 'GitHub Actions', level: 'Working', family: 0, group: 'Delivery and cloud', row: 1 },
  { name: 'Vercel and Render', level: 'Working', family: 0, group: 'Delivery and cloud' },
  { name: 'AWS fundamentals', level: 'Training', family: 0, group: 'Delivery and cloud' },

  // Engineering and cloud — testing and security
  { name: 'JWT and TOTP 2FA', level: 'Working', family: 0, group: 'Testing and security' },
  { name: 'API security and rate limiting', level: 'Working', family: 0, group: 'Testing and security' },
  { name: 'Playwright', level: 'Working', family: 0, group: 'Testing and security', row: 1 },
  { name: 'Jest', level: 'Working', family: 0, group: 'Testing and security' },
  { name: 'Pytest', level: 'Working', family: 0, group: 'Testing and security', row: 1 },

  // Data and business intelligence — data analytics
  { name: 'Python data analysis', level: 'Built', family: 1, group: 'Data analytics' },
  { name: 'Data cleaning', level: 'Built', family: 1, group: 'Data analytics' },
  { name: 'Data visualisation', level: 'Built', family: 1, group: 'Data analytics' },
  { name: 'Data preparation', level: 'Working', family: 1, group: 'Data analytics' },
  { name: 'Data transformation', level: 'Working', family: 1, group: 'Data analytics' },
  { name: 'Statistical analysis', level: 'Working', family: 1, group: 'Data analytics' },
  { name: 'Data modelling', level: 'Working', family: 1, group: 'Data analytics' },

  // Data and business intelligence — business intelligence (shipped in AEROVISION 360)
  { name: 'Microsoft Power BI', short: 'Power BI', level: 'Built', family: 1, group: 'Business intelligence', row: 2 },
  { name: 'DAX', level: 'Built', family: 1, group: 'Business intelligence', row: 2 },
  { name: 'Power Query', level: 'Built', family: 1, group: 'Business intelligence', row: 2 },
  { name: 'Star schema modelling', level: 'Built', family: 1, group: 'Business intelligence' },
  { name: 'Dashboard development', level: 'Built', family: 1, group: 'Business intelligence' },
  { name: 'Analytical reporting', level: 'Built', family: 1, group: 'Business intelligence' },
  { name: 'Business intelligence', level: 'Built', family: 1, group: 'Business intelligence' },

  // Data and business intelligence — advanced Excel
  { name: 'Pivot tables and pivot charts', level: 'Training', family: 1, group: 'Advanced Excel' },
  { name: 'XLOOKUP, VLOOKUP, INDEX MATCH', level: 'Training', family: 1, group: 'Advanced Excel' },
  { name: 'SUMIF, SUMIFS, COUNTIF, COUNTIFS', level: 'Training', family: 1, group: 'Advanced Excel' },
  { name: 'IF and nested logic', level: 'Training', family: 1, group: 'Advanced Excel' },
  { name: 'Conditional formatting and validation', level: 'Training', family: 1, group: 'Advanced Excel' },

  // Data and business intelligence — data engineering
  { name: 'Data ingestion and schema validation', level: 'Built', family: 1, group: 'Data engineering' },
  { name: 'Parquet and columnar storage', level: 'Built', family: 1, group: 'Data engineering' },
  { name: 'Analytical aggregation', level: 'Built', family: 1, group: 'Data engineering' },
  { name: 'Data quality checks', level: 'Working', family: 1, group: 'Data engineering' },
  { name: 'DuckDB', level: 'Built', family: 1, group: 'Data engineering', row: 2 },
  { name: 'PyArrow', level: 'Built', family: 1, group: 'Data engineering', row: 2 },
  { name: 'Decimal128', level: 'Built', family: 1, group: 'Data engineering', row: 2 },

  // Data and business intelligence — artificial intelligence
  { name: 'Artificial intelligence', level: 'Training', family: 1, group: 'Artificial intelligence' },
  { name: 'Data science', level: 'Training', family: 1, group: 'Artificial intelligence' },
  { name: 'Gemini and Claude API integration', level: 'Built', family: 1, group: 'Artificial intelligence' },
  { name: 'Local LLM tooling with Ollama', short: 'Ollama', level: 'Built', family: 1, group: 'Artificial intelligence', row: 1 },

  // Enterprise systems and finance — ERP and enterprise systems
  { name: 'Enterprise resource planning', level: 'Training', family: 2, group: 'ERP and enterprise systems' },
  { name: 'SAP S/4HANA Finance', short: 'SAP S/4HANA', level: 'Training', family: 2, group: 'ERP and enterprise systems', row: 2 },
  { name: 'SAP FI/CO concepts', level: 'Training', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Tally ERP', level: 'Training', family: 2, group: 'ERP and enterprise systems' },
  { name: 'General Ledger', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Chart of accounts', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Debit and credit fundamentals', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Journal entries', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Trial balance concepts', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Accounts payable', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Accounts receivable', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Asset accounting concepts', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Purchase and sales workflows', level: 'Working', family: 2, group: 'ERP and enterprise systems' },
  { name: 'Business process analysis', level: 'Working', family: 2, group: 'ERP and enterprise systems' },

  // Enterprise systems and finance — financial accounting
  { name: 'Financial accounting', level: 'Training', family: 2, group: 'Financial accounting' },
  { name: 'Financial reporting', level: 'Training', family: 2, group: 'Financial accounting' },
  { name: 'Indian GST concepts', level: 'Training', family: 2, group: 'Financial accounting' },
  { name: 'GCC VAT concepts', level: 'Training', family: 2, group: 'Financial accounting' },
  { name: 'Invoice workflows', level: 'Working', family: 2, group: 'Financial accounting' },

  // Enterprise systems and finance — products and platforms
  { name: 'Full-stack development', level: 'Working', family: 2, group: 'Products and platforms' },
  { name: 'SaaS product management', level: 'Training', family: 2, group: 'Products and platforms' },
  { name: 'Product management', level: 'Training', family: 2, group: 'Products and platforms' },
];

const SKILL_FAMILIES = [
  {
    title: 'Engineering and cloud',
    note: 'Project references: FreelanceFlow, Roamind, AI Business Intelligence Platform, FusionOS.',
  },
  {
    title: 'Data and business intelligence',
    note: 'Project references: AEROVISION 360, AI Business Intelligence Platform, Financial Data Engine.',
  },
  {
    title: 'Enterprise systems and finance',
    note: 'ERP, accounting and tax entries are knowledge and learning areas. They do not describe professional SAP implementation or tax advisory qualifications.',
  },
];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function levelTag(skill) {
  return `<span class="level-tag level--${skill.level.toLowerCase()}">${skill.level.toLowerCase()}</span>`;
}

function buildMarquee() {
  // Two identical groups ship in HTML. The CSS duration is fixed at 67s
  // (4020px at 60px/s), so JavaScript never has to force a layout read.
  const host = document.querySelector('[data-marquee]');
  if (!host) return;

  const track = host.querySelector('.track');
  if (!track || track.children.length < 2) return;

  [...track.children].forEach((group, index) => {
    group.classList.toggle('group--clone', index > 0);
    if (index > 0) {
      group.setAttribute('aria-hidden', 'true');
      group.setAttribute('inert', '');
    } else {
      group.removeAttribute('aria-hidden');
      group.removeAttribute('inert');
    }
  });

  host.dataset.groups = String(track.children.length);
  host.dataset.loopWidth = '4020';
}

function renderSkillMatrix() {
  const host = document.getElementById('skillMatrix');
  if (!host) return;

  host.innerHTML = SKILL_FAMILIES.map((family, familyIndex) => {
    const groups = [...new Set(SKILLS.filter(skill => skill.family === familyIndex).map(skill => skill.group))];
    const columns = groups.map(group => {
      const rows = SKILLS.filter(skill => skill.family === familyIndex && skill.group === group)
        .map(skill => `<li><span class="name">${escapeHtml(skill.name)}</span>${levelTag(skill)}</li>`)
        .join('');
      return `<div class="matrix-group"><h4 class="matrix-group__title">${escapeHtml(group)}</h4><ul class="matrix-list">${rows}</ul></div>`;
    }).join('');

    return `<section class="matrix-family">
      <h3 class="matrix-family__title">${escapeHtml(family.title)}</h3>
      <div class="matrix-groups">${columns}</div>
      <p class="panel-note">${escapeHtml(family.note)}</p>
    </section>`;
  }).join('');
}

function initMarqueeToggle() {
  const shell = document.querySelector('.marquee-shell');
  const button = document.getElementById('marqueeToggle');
  if (!shell || !button) return;

  button.addEventListener('click', () => {
    const paused = shell.classList.toggle('is-paused');
    const label = paused ? 'Play skills marquee' : 'Pause skills marquee';
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', label);
    button.title = label;
  });
}

function initSkills() {
  buildMarquee();
  initMarqueeToggle();

  // The marquee uses a fixed CSS duration; no layout measurement is needed.

  // Start the loop only when the marquee is near the viewport. Above the fold
  // on phones it never animates, which keeps first-paint work low.
  const shell = document.querySelector('.marquee-shell');
  if (shell && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          shell.classList.add('is-running');
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(shell);
  } else if (shell) {
    shell.classList.add('is-running');
  }

  const toggle = document.getElementById('matrixToggle');
  const matrix = document.getElementById('skillMatrix');
  const label = document.getElementById('matrixToggleLabel');
  if (!toggle || !matrix || !label) return;

  // The full matrix is hidden by default; build its rows on first open so
  // first paint does not pay for markup nobody can see yet.
  let matrixRendered = false;
  toggle.addEventListener('click', () => {
    if (!matrixRendered) {
      renderSkillMatrix();
      matrixRendered = true;
    }
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!isOpen));
    matrix.hidden = isOpen;
    label.textContent = isOpen ? 'Show full skill matrix' : 'Hide full skill matrix';
  });
}

/* --------------------------------------------------------------------------
   9. Projects: one typed array renders every card in the Work section
   -------------------------------------------------------------------------- */
/** @typedef {{label:string,href:string,kind:'live'|'repo'|'case'|'private'}} ProjectLink */
/** @typedef {{value:string,label:string}} Metric */
/** @typedef {{id:string,title:string,stack:string,status:string,statusKind:string,badge?:string,summary:string,more:string,categories:string[],chips:string[],metrics:Metric[],panelType:'ledger'|'bars'|'invoice'|'itinerary'|'modules'|'pipeline',panel:object,links:ProjectLink[],featured?:boolean,wide?:boolean}} Project */

/** @type {Project[]} */
const PROJECTS = [
  {
    id: '01',
    title: 'AI Business Intelligence and Data Analytics Platform',
    stack: 'Next.js 16 · NestJS · Python 3.11 · DuckDB · PyArrow · PostgreSQL 16',
    status: 'Private repository',
    statusKind: 'private',
    summary: 'Financial analytics platform that ingests business data, processes it with exact-decimal arithmetic (Python DuckDB + PyArrow, Decimal128), and generates reconciled reporting.',
    more: '2,061 automated tests verify data integrity. A dead letter queue supports job replay.',
    categories: ['data', 'ai', 'enterprise'],
    chips: ['Data ingestion', 'Validation and preparation', 'Analytical processing', 'Financial reporting', 'AI dashboards'],
    metrics: [
      { value: '2,061', label: 'Automated tests, zero failures' },
      { value: 'Decimal128', label: 'Exact decimal currency type' },
      { value: '0.4s', label: 'Cold boot of the launcher' },
      { value: 'DLQ', label: 'Dead letter queue with job replay' },
    ],
    panelType: 'ledger',
    panel: {
      type: 'ledger',
      caption: 'ai business intelligence · revenue reconciliation',
      title: 'Recognised revenue',
      period: 'October 2026',
      kpis: [
        { label: 'Revenue', value: '₹482,140', note: 'vs Sep +6.4%' },
        { label: 'Variance', value: '₹0.00', note: 'Decimal128', accent: true },
        { label: 'Rows processed', value: '41,206', note: '12 source files' },
      ],
      charts: [
        {
          title: 'Recognised revenue by month', unit: 'INR',
          aria: 'Recognised revenue rose from 289,700 rupees in April to 482,140 rupees in October 2026.',
          bars: [60, 71, 74, 77, 83, 94, 100],
          axis: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
        },
        {
          title: 'Pipeline throughput', unit: 'last 7 days',
          aria: 'Rows processed per day, with the current day highlighted.',
          bars: [44, 58, 51, 72, 66, 81, 100],
          axis: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        },
      ],
      ledger: {
        title: 'Ledger match', note: '3 of 41,206 rows',
        head: ['Document', 'Ledger', 'Amount', 'Status'],
        rows: [
          ['INV-4471', 'GL-01142', '₹124,800', 'Matched'],
          ['INV-4472', 'GL-01143', '₹88,412', 'Matched'],
          ['INV-4473', 'GL-01144', '₹210,355', 'Review'],
        ],
      },
      foot: ['Decimal128 exact-decimal currency', '2,061 tests passing', 'Variance ₹0.00 after 3 flagged rows reviewed'],
    },
    links: [
      { label: 'Private repository', href: 'https://github.com/farhankh8/-ai-business-intelligence-platform-', kind: 'private' },
    ],
    featured: true,
  },
  {
    id: '02',
    title: 'AEROVISION 360',
    stack: 'Power BI Desktop · DAX · Power Query M · Python · Advanced Excel',
    status: 'Case study published',
    statusKind: 'case',
    summary: 'A business intelligence model for airline commercial performance across ten global carriers, covering passenger revenue, network capacity and operational efficiency on a single dimensional model.',
    more: '34 data manifests are verified by SHA-256 hash so silent source changes surface before a refresh.',
    categories: ['data'],
    chips: ['Revenue performance', 'ASK and RPK', 'Passenger yield', 'Load factor', 'Route comparisons'],
    metrics: [
      { value: '54', label: 'Validated DAX measures' },
      { value: '120', label: 'Visuals across 5 dashboards' },
      { value: '16', label: 'Semantic tables in the model' },
      { value: '609/609', label: 'Unit tests passing' },
    ],
    panelType: 'bars',
    panel: {
      type: 'bars',
      caption: 'aerovision 360 · commercial performance',
      title: 'Load factor by carrier',
      period: 'Oct 2026',
      bars: [
        { name: 'Singapore', width: 100, value: '86.4%' },
        { name: 'Emirates', width: 97, value: '84.2%', lead: true },
        { name: 'IndiGo', width: 96, value: '82.9%' },
        { name: 'Qatar', width: 94, value: '81.6%' },
        { name: 'Etihad', width: 92, value: '79.8%' },
      ],
      foot: ['Star schema, 16 tables', '10 carriers modelled', '34 of 34 manifests verified by SHA-256'],
    },
    links: [
      { label: 'Case study', href: 'https://aerovision-360-platform.vercel.app/', kind: 'case' },
      { label: 'Repository', href: 'https://github.com/farhankh8/aerovision-360-platform', kind: 'repo' },
    ],
  },
  {
    id: '03',
    title: 'FreelanceFlow',
    stack: 'React 19 · Vite 8 · Node.js · Express 5 · MongoDB Atlas · Razorpay · jsPDF',
    status: 'Live',
    statusKind: 'live',
    summary: 'Full-stack freelance operations platform with project management, invoicing, time tracking, payments, and role-based access control.',
    more: 'GST-oriented tax calculations and TOTP 2FA security.',
    categories: ['full-stack', 'enterprise'],
    chips: ['Client and project operations', 'Tasks and workflows', 'Time tracking', 'GST invoices', 'Business reporting'],
    metrics: [
      { value: '322', label: 'Deployments to production' },
      { value: '4 tiers', label: 'Admin, manager, worker, viewer' },
      { value: 'GST', label: 'Automatic tax split on invoices' },
      { value: 'TOTP 2FA', label: 'With Helmet CSP and rate limiting' },
    ],
    panelType: 'invoice',
    panel: {
      type: 'invoice',
      caption: 'freelanceflow · invoice',
      title: 'INV-2026-0142',
      period: 'due 30 days',
      rows: [
        ['Service retainer', '96,000'],
        ['Platform build', '48,000'],
        ['Support', '12,000'],
        ['Taxable value', '156,000'],
        ['CGST 9%', '14,040'],
        ['SGST 9%', '14,040'],
        ['Total', '184,080', 'sum'],
      ],
      foot: ['Zod validated', 'Razorpay', 'jsPDF export'],
    },
    links: [
      { label: 'Live demo', href: 'https://freelanceflow-blue-delta.vercel.app', kind: 'live' },
      { label: 'Repository', href: 'https://github.com/farhankh8/freelanceflow', kind: 'repo' },
    ],
  },
  {
    id: '04',
    title: 'Roamind',
    stack: 'Next.js 16 · React 19 · Firebase · Gemini and Claude APIs · Leaflet · Tailwind CSS 4',
    status: 'Live',
    statusKind: 'live',
    summary: 'Itinerary generation, destination research, budget planning and visa rules in one place.',
    more: 'Live currency, weather and air quality data sit alongside offline trip caching in a progressive web app.',
    categories: ['full-stack', 'ai'],
    chips: ['AI itineraries', 'Destination research', 'Budget planning', 'Stay and activity research', 'Currency and weather'],
    metrics: [
      { value: '50+', label: 'Country visa rule sets' },
      { value: '2 models', label: 'Gemini and Claude itinerary generation' },
      { value: 'Live', label: 'Currency, weather and AQI' },
      { value: 'PWA', label: 'Offline trip caching' },
    ],
    panelType: 'itinerary',
    panel: {
      type: 'itinerary',
      caption: 'roamind · itinerary',
      title: 'Mangalore to Lisbon',
      period: '6 days · AI drafted',
      days: [
        { day: 'Day 1', text: 'Mangalore to Lisbon · departure' },
        { day: 'Day 2', text: 'Lisbon · arrival, Alfama at dusk' },
        { day: 'Day 3', text: 'Belém · tram 28, Jerónimos monastery, pastéis and river light' },
        { day: 'Day 4', text: 'Sintra · day trip, coastal train' },
        { day: 'Day 5', text: 'Alfama · walk, Fado evening' },
        { day: 'Day 6', text: 'Lisbon · departure, visa check' },
      ],
      foot: ['Gemini + Claude', '50+ visa rule sets', 'Live INR conversion'],
    },
    links: [
      { label: 'Live demo', href: 'https://roamind.vercel.app', kind: 'live' },
      { label: 'Repository', href: 'https://github.com/farhankh8/roamind', kind: 'repo' },
    ],
  },
  {
    id: '05',
    title: 'FusionOS',
    stack: 'Next.js 15 · NestJS · TypeScript · PostgreSQL · Prisma · Ollama · Docker',
    status: 'In development',
    statusKind: 'wip',
    summary: 'Multi-tenant enterprise platform in development, connecting authentication, payroll, finance, CRM, and analytics with a local LLM (Ollama) and Prisma-validated CI/CD pipeline.',
    more: 'Modules: auth, organisation, employees, attendance, leave, payroll, finance, CRM, projects, documents, assets, analytics and automation.',
    categories: ['full-stack', 'enterprise', 'ai'],
    chips: ['Organisation and people', 'Attendance and leave', 'Payroll', 'Finance and CRM', 'AI automation'],
    metrics: [
      { value: '13', label: 'Modules from auth to automation' },
      { value: 'Local LLM', label: 'Ollama inside the deployment' },
      { value: 'Multi-tenant', label: 'One schema, many organisations' },
      { value: 'CI/CD', label: 'Prisma validation and secret scanning' },
    ],
    panelType: 'modules',
    panel: {
      type: 'modules',
      caption: 'fusionos · module map',
      title: 'Modules',
      period: '13 modules + command centre',
      modules: ['Auth', 'Organisation', 'Employees', 'Attendance', 'Leave', 'Payroll', 'Finance', 'CRM', 'Projects', 'Documents', 'Assets', 'Analytics', 'Automation'],
      wide: 'AI command centre',
      foot: ['Multi-tenant', 'Local Ollama', 'Docker'],
    },
    links: [
      { label: 'Repository', href: 'https://github.com/farhankh8/fusionos', kind: 'repo' },
    ],
  },
  {
    id: '06',
    title: 'Hospital 360',
    stack: 'Next.js 15 · React 19 · TypeScript · FastAPI · Python · DuckDB',
    status: 'Live',
    statusKind: 'live',
    badge: 'Synthetic data only',
    summary: 'Full-stack healthcare intelligence platform built on synthetic data — from raw generation to executive dashboards.',
    more: '10 hospitals, two years, 1.58M+ records, 58 analytical tables and 21 dashboard pages.',
    categories: ['data', 'full-stack', 'ai'],
    chips: ['Data generation', 'ETL pipeline and DuckDB modelling', 'FastAPI', 'ECharts dashboards', 'Synthetic data'],
    metrics: [
      { value: '1.58M', label: 'Synthetic records' },
      { value: '58', label: 'Analytical tables' },
      { value: '21', label: 'Dashboard pages' },
      { value: '100%', label: 'Data-quality checks passing (synthetic data)' },
    ],
    panelType: 'pipeline',
    panel: {
      type: 'pipeline',
      caption: 'hospital-360 · healthcare analytics',
      title: 'Data pipeline',
      period: 'synthetic data, ETL, DuckDB',
      modules: ['Generation', 'ETL', 'DuckDB', 'FastAPI', 'ECharts', 'Dashboard'],
      foot: ['Synthetic data only', 'Live dashboard', 'API health'],
    },
    links: [
      { label: 'Live demo', href: 'https://hospital360-web.vercel.app', kind: 'live' },
      { label: 'Repository', href: 'https://github.com/farhankh8/hospital-360-healthcare-analytics', kind: 'repo' },
    ],
    wide: true,
  },
];

function iconMarkup(id, className = 'icon') {
  return `<svg class="${className}" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#${id}"/></svg>`;
}

function numberWord(value) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  return words[value] || String(value);
}

function syncProjectCounts() {
  const word = numberWord(PROJECTS.length);
  const capitalised = word.charAt(0).toUpperCase() + word.slice(1);

  document.querySelectorAll('[data-project-count]').forEach(element => {
    element.textContent = element.classList.contains('count-word--capitalised') ? capitalised : word;
  });

  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.content = `Portfolio of KH Mohammad Farhan: BCA graduate in AI and Cloud Computing. ${capitalised} shipped platforms in full-stack, BI and ERP. Roles in India and the GCC.`;
  }
  const twitter = document.querySelector('meta[name="twitter:description"]');
  if (twitter) {
    twitter.content = `${capitalised} shipped platforms in full-stack, BI and ERP: finance, airline BI, freelance operations, travel, ERP and healthcare analytics. Roles in India and the GCC.`;
  }
  const og = document.querySelector('meta[property="og:description"]');
  if (og) {
    og.content = `${capitalised} shipped platforms in full-stack, BI and ERP: finance, airline BI, freelance operations, travel, ERP and healthcare analytics. Roles in India and the GCC.`;
  }
}

function renderChart(chart) {
  const bars = chart.bars.map((height, index) => {
    const lead = index === chart.bars.length - 1 ? ' chart-col--lead' : '';
    return `<div class="chart-col${lead}"><div class="chart-bar" style="height:${height}%"></div></div>`;
  }).join('');
  const axis = chart.axis.map((label, index) => {
    const lead = index === chart.axis.length - 1 ? ' is-lead' : '';
    return `<span${lead}>${escapeHtml(label)}</span>`;
  }).join('');

  return `<div class="preview-block">
    <div class="preview-block-head"><span class="title-4">${escapeHtml(chart.title)}</span><span class="mono">${escapeHtml(chart.unit)}</span></div>
    <div class="chart" role="img" aria-label="${escapeHtml(chart.aria)}">${bars}</div>
    <div class="chart-axis" aria-hidden="true">${axis}</div>
  </div>`;
}

function renderPanel(panel, panelType, compact = false) {
  let body = '';

  if (panelType === 'ledger') {
    const kpis = panel.kpis.map(kpi => `<div class="preview-kpi">
      <div class="preview-kpi-label">${escapeHtml(kpi.label)}</div>
      <div class="preview-kpi-value${kpi.accent ? ' preview-kpi-value--accent' : ''}">${escapeHtml(kpi.value)}</div>
      <div class="preview-kpi-note">${escapeHtml(kpi.note)}</div>
    </div>`).join('');
    const head = panel.ledger.head.map(cell => `<th scope="col">${escapeHtml(cell)}</th>`).join('');
    const rows = panel.ledger.rows.map((row, index) => {
      const state = index === 2 ? ' class="state state--review"' : (index === 0 ? ' class="state"' : ' class="num"');
      return `<tr><td>${escapeHtml(row[0])}</td><td>${escapeHtml(row[1])}</td><td class="num">${escapeHtml(row[2])}</td><td${state}>${escapeHtml(row[3])}</td></tr>`;
    }).join('');

    // The featured card keeps one chart; the second chart's labels stay on
    // the page as a compact caption so no copy is lost.
    const secondary = panel.charts[1];
    const secondaryMarkup = secondary ? `<div class="throughput-line" role="img" aria-label="${escapeHtml(secondary.aria)}">
      <div class="preview-block-head"><span class="title-4">${escapeHtml(secondary.title)}</span><span class="mono">${escapeHtml(secondary.unit)}</span></div>
      <div class="chart-axis" aria-hidden="true">${secondary.axis.map(label => `<span>${escapeHtml(label)}</span>`).join('')}</div>
    </div>` : '';

    body = `<div class="preview-kpis">${kpis}</div>
      ${compact ? renderChart(panel.charts[0]) : panel.charts.map(renderChart).join('')}
      ${compact ? secondaryMarkup : ''}
      <div class="preview-block">
        <div class="preview-block-head"><span class="title-4">${escapeHtml(panel.ledger.title)}</span><span class="mono">${escapeHtml(panel.ledger.note)}</span></div>
        <table class="ledger"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>
      </div>`;
  }

  if (panelType === 'bars') {
    const bars = panel.bars.map(bar => `<div class="bar-row${bar.lead ? ' bar-row--lead' : ''}">
      <span>${escapeHtml(bar.name)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${bar.width}%"></span></span>
      <span class="bar-value">${escapeHtml(bar.value)}</span>
    </div>`).join('');
    body = `<div class="bars">${bars}</div>`;
  }

  if (panelType === 'invoice') {
    body = panel.rows.map(row => `<div class="invoice-row${row[2] === 'head' ? ' invoice-row--head' : ''}${row[2] === 'sum' ? ' invoice-row--sum' : ''}"><span>${escapeHtml(row[0])}</span><span>${escapeHtml(row[1])}</span></div>`).join('');
  }

  if (panelType === 'itinerary') {
    body = panel.days.map(day => `<div class="day-row"><span class="day">${escapeHtml(day.day)}</span><span>${escapeHtml(day.text)}</span></div>`).join('');
  }

  if (panelType === 'modules') {
    const modules = panel.modules.map(module => `<span>${escapeHtml(module)}</span>`).join('');
    body = `<div class="module-grid">${modules}<span class="is-wide">${escapeHtml(panel.wide)}</span></div>`;
  }

  if (panelType === 'pipeline') {
    const modules = panel.modules.map(module => `<span>${escapeHtml(module)}</span>`).join('');
    body = `<div class="module-grid module-grid--three">${modules}</div>`;
  }

  const foot = panel.foot.map(item => `<span>${escapeHtml(item)}</span>`).join('');
  return `<div class="case-window">
    <div class="case-window__bar"><span class="window-dots" aria-hidden="true"><span></span><span></span><span></span></span><span class="mono">${escapeHtml(panel.caption)}</span><span class="sample-badge mono">Sample data</span></div>
    <div class="case-window__body">
      <div class="preview-block-head"><span class="title-4">${escapeHtml(panel.title)}</span><span class="mono">${escapeHtml(panel.period)}</span></div>
      ${body}
      <div class="preview-foot case-window__foot">${foot}</div>
    </div>
  </div>`;
}

function renderLink(link) {
  const privateLink = link.kind === 'private';
  const icon = privateLink ? 'i-lock' : 'i-arrow-out';
  const extra = privateLink ? ' aria-label="Private repository, opens GitHub"' : '';
  return `<a class="case-link" href="${escapeHtml(link.href)}" target="_blank" rel="noopener noreferrer"${extra}>${iconMarkup(icon, 'icon case-link__icon')}<span>${escapeHtml(link.label)}</span></a>`;
}

function renderChips(chips) {
  const shown = chips.slice(0, 4).map(chip => `<li class="case-chip">${escapeHtml(chip)}</li>`);
  const hidden = chips.length - shown.length;
  const more = hidden > 0 ? `<li class="case-chip case-chip--more" aria-label="${hidden} more focus areas">+${hidden}</li>` : '';
  return `<ul class="case-chips">${shown.join('')}${more}</ul>`;
}

function renderCard(project, index) {
  const top = `<div class="case-card__top">
    <span class="case-index mono">${project.id}</span>
    <span class="status-pill status--${project.statusKind}"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(project.status)}</span>
    ${project.badge ? `<span class="case-badge">${escapeHtml(project.badge)}</span>` : ''}
  </div>`;
  const summary = `<div class="card-summary-wrap">
    <p class="case-summary">${escapeHtml(project.summary)}</p>
    <p class="case-more" hidden>${escapeHtml(project.more)}</p>
    <button class="read-more" type="button" aria-expanded="false">Read more</button>
  </div>`;
  const head = `${top}
    <h3 class="case-title">${escapeHtml(project.title)}</h3>
    <p class="case-stack mono">${escapeHtml(project.stack)}</p>
    ${summary}`;
  const chips = renderChips(project.chips);
  const metrics = `<div class="case-metrics">${project.metrics.map(metric => `<div class="case-metric"><div class="case-metric__value">${escapeHtml(metric.value)}</div><div class="case-metric__label">${escapeHtml(metric.label)}</div></div>`).join('')}</div>`;
  const links = `<div class="case-links">${project.links.map(renderLink).join('')}</div>`;
  const visual = `<div class="case-visual">${renderPanel(project.panel, project.panelType, project.featured || project.wide)}</div>`;
  const classes = `card case-card reveal${project.featured ? ' case-card--feature' : ''}${project.wide ? ' case-card--wide' : ''}`;
  const attributes = `style="--reveal-delay:${index * 80}ms" data-categories="${project.categories.join(' ')}"`;
  const pinned = `<div class="card-bottom card-bottom--pin">${chips}${metrics}</div>`;

  if (project.featured) {
    return `<article class="${classes}" ${attributes}><div class="card-content card-content--split"><div class="card-head">${head}</div>${pinned}</div>${visual}${links}</article>`;
  }
  if (project.wide) {
    return `<article class="${classes}" ${attributes}>${visual}<div class="card-content card-content--split"><div class="card-head">${head}</div>${pinned}</div>${links}</article>`;
  }
  return `<article class="${classes}" ${attributes}><div class="card-content"><div class="card-head">${head}</div><div class="card-bottom">${chips}${metrics}${visual}</div></div>${links}</article>`;
}

function updateFilterOrphans(cards) {
  const visible = cards.filter(card => !card.hidden);
  const regular = visible.filter(card => !card.classList.contains('case-card--feature') && !card.classList.contains('case-card--wide'));
  cards.forEach(card => card.classList.remove('card--orphan'));
  if (regular.length % 2 === 1 && regular.length) {
    regular[regular.length - 1].classList.add('card--orphan');
  }
}

function initFilters() {
  const buttons = Array.from(document.querySelectorAll('.filter-chip'));
  const cards = Array.from(document.querySelectorAll('.case-card'));
  const count = document.getElementById('filterCount');
  if (!buttons.length || !cards.length) return;
  updateFilterOrphans(cards);

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      buttons.forEach(other => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });

      const key = button.dataset.filter;
      let shown = 0;

      cards.forEach(card => {
        const match = key === 'all' || card.dataset.categories.split(' ').includes(key);
        card.hidden = !match;
        card.classList.remove('is-filtering');
        if (match) shown += 1;
      });

      updateFilterOrphans(cards);
      if (count) count.textContent = `${shown} project${shown === 1 ? '' : 's'}`;
    });
  });
}

function initReadMore() {
  document.addEventListener('click', event => {
    const button = event.target.closest('.read-more');
    if (!button) return;
    const card = button.closest('.case-card');
    const more = card && card.querySelector('.case-more');
    if (!more) return;

    const isOpen = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!isOpen));
    button.textContent = isOpen ? 'Read more' : 'Show less';
    more.hidden = isOpen;
  });
}

function initProjects() {
  const grid = document.getElementById('projectGrid');
  if (!grid) return;

  const renderAll = () => {
    if (grid.dataset.rendered === 'true') return;
    grid.dataset.rendered = 'true';

    PROJECTS.reduce(
      (chain, project, index) => chain.then(() => whenIdle(() => {
        grid.insertAdjacentHTML('beforeend', renderCard(project, index));
      })),
      Promise.resolve()
    ).then(() => whenIdle(() => {
      grid.classList.remove('is-loading');
      initFilters();
      initReadMore();
      initReveals();
    }));
  };

  // Work sits below the fold on phones. Rendering it only when approached
  // keeps the first paint and the LCP element free of card layout work.
  if (!('IntersectionObserver' in window)) {
    renderAll();
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        renderAll();
      }
    },
    { rootMargin: '2000px 0px' }
  );
  observer.observe(grid);
}

