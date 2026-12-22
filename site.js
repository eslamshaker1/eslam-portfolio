(() => {
  'use strict';
  const select = selector => document.querySelector(selector);
  const text = value => typeof value === 'string' ? value.trim() : '';
  const list = value => Array.isArray(value) ? value.filter(item => item != null) : [];
  const element = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value) el.textContent = value;
    return el;
  };
  const update = (selector, value) => { select(selector).textContent = text(value); };
  const replace = (selector, nodes) => select(selector).replaceChildren(...nodes);
  const optional = (tag, cls, value) => text(value) ? element(tag, cls, text(value)) : null;
  const append = (parent, ...nodes) => parent.append(...nodes.filter(Boolean));
  const slug = name => text(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';

  // CMS image paths live under assets/. Reject remote URLs and non-image targets.
  function asset(value) {
    const path = text(value).replace(/^\.?\//, '');
    if (!/^assets\/(?:[^/]+\/)*[^/]+\.(?:avif|gif|jpe?g|png|webp)$/i.test(path)) return '';
    const parts = path.split('/');
    if (parts.some(part => part === '.' || part === '..' || /[\\?#%\u0000-\u001f]/.test(part))) return '';
    return parts.map(encodeURIComponent).join('/');
  }
  function image(path, alt, onError) {
    const img = element('img');
    img.alt = alt;
    img.decoding = 'async';
    img.addEventListener('error', onError, { once: true });
    img.src = path;
    return img;
  }
  function contactLinks(values, emailLabel) {
    const candidates = [];
    const email = text(values?.email);
    if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email)) candidates.push(['mailto:' + email, emailLabel || 'Email me', email]);
    const phone = text(values?.phone);
    if (/^\+?[\d .()-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7) {
      candidates.push(['tel:' + phone.replace(/[^\d+]/g, ''), phone, phone]);
    }
    try {
      const linkedin = new URL(text(values?.linkedin));
      if (linkedin.protocol === 'https:' && ['linkedin.com', 'www.linkedin.com'].includes(linkedin.hostname) && !linkedin.username && !linkedin.password) {
        candidates.push([linkedin.href, 'LinkedIn', 'LinkedIn']);
      }
    } catch { /* No optional LinkedIn URL. */ }
    return candidates;
  }
  function link(href, label, cls, arrow = false) {
    const a = element('a', cls, label);
    a.href = href;
    if (arrow) {
      const mark = element('span', 'arrow', '↗');
      mark.setAttribute('aria-hidden', 'true');
      a.append(' ', mark);
    }
    return a;
  }
  function metrics(items, cls = '') {
    const rows = list(items).filter(item => text(item.label) && text(item.value));
    if (!rows.length) return null;
    const dl = element('dl', `metrics ${cls}`.trim());
    for (const row of rows) {
      const item = element('div');
      append(item, element('dt', '', text(row.label)), element('dd', '', text(row.value)));
      dl.append(item);
    }
    return dl;
  }
  function card(project, id) {
    const title = text(project.title);
    const large = project.featured === true;
    const section = element('article', `project${large ? ' featured' : project.wide === true ? ' wide' : ''}`);
    section.setAttribute('aria-labelledby', id);
    const body = element('div', 'project-body');
    const heading = element('h3', '', title);
    heading.id = id;
    append(body, optional('p', 'eyebrow', project.category), heading,
      optional('p', 'summary', project.summary), optional('p', '', project.body));
    const media = element('div', large ? 'astera-gallery' : 'project-media');
    media.id = 'screenshot-' + id.replace(/^project-/, '');
    media.dataset.screenshotSlot = id.replace(/^project-/, '');
    const heroPath = asset(project.image);
    if (heroPath) {
      if (large) {
        const shot = link(heroPath, '', 'lead-image');
        shot.setAttribute('aria-label', `Open ${title} screenshot at full size`);
        shot.append(image(heroPath, text(project.image_alt) || `${title} screenshot`, () => {
          shot.remove();
          if (!media.children.length) section.classList.add('no-media');
        }));
        media.append(shot);
      } else {
        const img = image(heroPath, text(project.image_alt) || `${title} screenshot`, () => img.remove());
        img.loading = 'lazy';
        media.append(img);
      }
    }
    const gallery = large ? element('ul', 'thumbnails') : null;
    if (gallery) {
      gallery.setAttribute('aria-label', `More ${title} screenshots`);
      for (const entry of list(project.gallery)) {
        const path = asset(entry.image);
        if (!path) continue;
        const row = element('li');
        const shot = link(path, '');
        append(shot, image(path, '', () => {
          row.remove();
          if (!gallery.children.length) gallery.remove();
        }), element('span', '', text(entry.label) || `${title} screenshot`));
        row.append(shot);
        gallery.append(row);
      }
    }
    const numbers = metrics(project.metrics, large ? 'astera-metrics' : '');
    const labels = list(project.labels).map(text).filter(Boolean);
    const strip = !numbers && labels.length ? element('div', 'text-strip') : null;
    if (strip) {
      append(strip, ...labels.map(label => element('span', '', label)));
      if (!large && project.wide !== true && !heroPath) section.classList.add('with-feature-footer');
    }
    append(large ? body : media, numbers, strip);
    if (large && !media.children.length) section.classList.add('no-media');
    append(section, body, media, gallery?.children.length ? gallery : null);
    return section;
  }
  function render(data) {
    if (!data || typeof data.settings !== 'object' || !text(data.settings?.name) || !Array.isArray(data.projects)) {
      throw new Error('The portfolio content is missing its settings or project list.');
    }
    const s = data.settings;
    const h = s.headings || {};
    const destinations = contactLinks(s.contact, text(h.email_button));
    const ids = new Map();
    const existing = new Set();
    const work = list(data.projects).filter(p => text(p.title)).map(p => {
      const base = 'project-' + slug(p.title);
      let id = base;
      for (let i = 2; existing.has(id); i++) id = base + '-' + i;
      existing.add(id);
      ids.set(text(p.title).toLowerCase(), id);
      return card(p, id);
    });
    const experience = list(s.experience).map(row => {
      const li = element('li');
      append(li, optional('p', 'role-date', row.period), optional('h3', '', row.role),
        optional('p', 'employer', row.employer), optional('p', '', row.description));
      return li;
    });
    const training = list(s.training).map(row => {
      const li = element('li');
      append(li, optional('span', '', row.title), optional('span', 'period', row.period));
      return li;
    });
    const skills = list(s.skills).map(row => {
      const item = element('div');
      append(item, element('dt', '', text(row.title)), element('dd', '', text(row.description)));
      return item;
    });
    const degrees = list(s.education).map(row => {
      const degree = element('div', 'degree');
      append(degree, optional('h3', '', row.title), optional('p', '', row.school),
        optional('p', 'role-date', row.period), optional('p', 'grade', row.grade));
      if (text(row.project)) {
        const note = element('p', 'degree-project', 'Graduation project:');
        const id = ids.get(text(row.project).toLowerCase());
        note.append(' ', id ? link('#' + id, text(row.project)) : text(row.project));
        degree.append(note);
      }
      return degree;
    });
    const portraitPath = asset(s.portrait);
    const portrait = select('#portrait');
    if (portraitPath) {
      portrait.hidden = false;
      const existingPortrait = portrait.querySelector('img');
      if (existingPortrait?.getAttribute('src') === portraitPath && existingPortrait.naturalWidth) {
        existingPortrait.alt = `Portrait of ${text(s.name)}`;
      } else {
        portrait.replaceChildren(image(portraitPath, `Portrait of ${text(s.name)}`, () => { portrait.hidden = true; }));
      }
    } else {
      portrait.hidden = true;
      portrait.replaceChildren();
    }
    document.title = `${text(s.name)} | ${text(s.positioning)}`;
    select('meta[name="description"]').content = text(s.meta_description) || text(s.positioning);
    update('.identity > span:last-child', h.site_label || 'Portfolio');
    update('.topline nav a[href="#work"]', h.navigation_work || 'Work');
    update('.topline nav a[href="#experience"]', h.navigation_experience || 'Experience');
    update('.topline nav a[href="#contact"]', h.navigation_contact || 'Contact');
    update('#work .section-head > .eyebrow', h.work_label || 'Portfolio');
    update('#experience .section-head > .eyebrow', h.experience_label || 'Career');
    update('#skills .section-head > .eyebrow', h.skills_label || 'Capabilities');
    update('#education .section-head > .eyebrow', h.education_label || 'Academic background');
    update('.hero h1', s.name);
    const names = text(s.name).split(/\s+/);
    update('.monogram', names[0][0] + (names[Math.max(1, names.length - 2)]?.[0] || ''));
    update('.positioning', s.positioning);
    const location = select('.hero-label');
    const rule = element('span');
    rule.setAttribute('aria-hidden', 'true');
    location.replaceChildren(rule, text(s.location));
    location.hidden = !text(s.location);
    replace('.contact-links', destinations.map(([href, label], index) => {
      const li = element('li');
      li.append(link(href, label, href.startsWith('mailto:') || index === 0 ? 'button button-primary' : 'button', !href.startsWith('tel:')));
      return li;
    }));
    update('.intro > p', s.about);
    update('#intro-title', h.about || 'About me');
    update('#work-title', h.work || 'Selected work');
    update('#work .section-head > p:not(.eyebrow)', h.work_intro);
    update('#experience-title', h.experience || 'Experience');
    update('.training h3', h.training || 'Training');
    update('#skills-title', h.skills || 'Skills');
    update('#education-title', h.education || 'Education');
    update('.footer .eyebrow', h.contact || 'Contact');
    update('#contact-title', s.name);
    update('.footer p:not(.eyebrow)', s.contact_line);
    replace('.project-grid', work);
    replace('.timeline', experience);
    replace('.training ul', training);
    select('.training').hidden = !training.length;
    replace('.skill-list', skills);
    replace('#education .degrees', degrees);
    replace('.footer address', destinations.map(([href, , label]) => link(href, label, '', href.startsWith('https:'))));
    document.documentElement.dataset.contentSource = 'json';
  }

  document.documentElement.dataset.contentSource = 'fallback';
  const portrait = select('#portrait');
  const fallbackPortrait = portrait.querySelector('img');
  const hideMissing = () => { portrait.hidden = true; };
  fallbackPortrait.addEventListener('error', hideMissing, { once: true });
  if (fallbackPortrait.complete && !fallbackPortrait.naturalWidth) hideMissing();
  // The existing HTML is a complete offline and no-JavaScript snapshot.
  if (location.protocol === 'file:') return;
  fetch('content/site.json', { cache: 'no-cache' })
    .then(response => {
      if (!response.ok) throw new Error('Portfolio content unavailable.');
      return response.json();
    })
    .then(render)
    .catch(() => { /* Leave the static snapshot in place. */ });
})();
