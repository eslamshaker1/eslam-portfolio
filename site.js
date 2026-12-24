(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const text = value => (typeof value === 'string' ? value.trim() : '');
  const list = value => (Array.isArray(value) ? value.filter(item => item != null) : []);

  const el = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  };

  const append = (parent, ...nodes) => {
    if (parent) parent.append(...nodes.filter(Boolean));
    return parent;
  };

  const slug = name =>
    text(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

  // CMS image paths live under assets/. Reject remote URLs and traversal.
  function asset(value) {
    const path = text(value).replace(/^\.?\//, '');
    if (!/^assets\/(?:[^/]+\/)*[^/]+\.(?:avif|gif|jpe?g|png|webp)$/i.test(path)) return '';
    const parts = path.split('/');
    if (parts.some(part => part === '.' || part === '..' || /[\\?#%\u0000-\u001f]/.test(part))) return '';
    return parts.map(encodeURIComponent).join('/');
  }

  function setText(selector, value) {
    const node = $(selector);
    if (node && text(value)) node.textContent = text(value);
  }

  function metrics(items) {
    const rows = list(items).filter(item => text(item.label) && text(item.value));
    if (!rows.length) return null;
    const dl = el('dl', 'metrics');
    rows.forEach(row => {
      const wrap = el('div');
      append(wrap, el('dt', '', text(row.label)), el('dd', '', text(row.value)));
      dl.append(wrap);
    });
    return dl;
  }

  function labels(items) {
    const rows = list(items).map(text).filter(Boolean);
    if (!rows.length) return null;
    const ul = el('ul', 'labels');
    rows.forEach(item => ul.append(el('li', '', item)));
    return ul;
  }

  function shot(path, alt, className) {
    const src = asset(path);
    if (!src) return null;
    const link = el('a', className || 'shot');
    link.href = src;
    link.setAttribute('aria-label', text(alt) || 'Open the screenshot at full size');
    const img = el('img');
    img.src = src;
    img.alt = text(alt);
    img.loading = 'lazy';
    img.decoding = 'async';
    link.append(img);
    return link;
  }

  function projectCard(project, index) {
    const title = text(project.title);
    const id = `project-${slug(title) || index}`;
    const featured = project.featured === true;
    const article = el('article', `project${featured ? ' featured' : ''}${project.wide === true ? ' wide' : ''}`);
    article.setAttribute('aria-labelledby', id);

    const heading = el('h3', '', title);
    heading.id = id;

    const copy = el('div', 'project-copy');
    append(
      copy,
      text(project.category) ? el('p', 'eyebrow', text(project.category)) : null,
      heading,
      text(project.summary) ? el('p', 'summary', text(project.summary)) : null,
      text(project.body) ? el('p', 'body', text(project.body)) : null,
      metrics(project.metrics),
      labels(project.labels)
    );

    if (!featured) {
      append(article, copy, shot(project.image, project.image_alt));
      return article;
    }

    const top = el('div', 'project-top');
    const media = el('div', 'project-media');
    const lead = shot(project.image, project.image_alt, 'shot lead');
    append(media, lead);

    const gallery = list(project.gallery).filter(item => asset(item.image));
    if (gallery.length) {
      const thumbs = el('ul', 'thumbs');
      gallery.forEach(item => {
        const src = asset(item.image);
        const li = el('li');
        const link = el('a');
        link.href = src;
        const img = el('img');
        img.src = src;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        append(link, img, el('span', '', text(item.label)));
        li.append(link);
        thumbs.append(li);
      });
      media.append(thumbs);
    }

    append(top, copy, media);
    article.append(top);
    return article;
  }

  function entryRow(item, current) {
    const wrap = el('article', `entry${current ? ' entry--current' : ''}`);
    append(
      wrap,
      el('h3', '', text(item.role) || text(item.title)),
      text(item.employer) || text(item.provider) ? el('p', 'meta', text(item.employer) || text(item.provider)) : null,
      text(item.description) ? el('p', 'desc', text(item.description)) : null,
      text(item.period) ? el('p', 'when', text(item.period)) : null
    );
    return wrap;
  }

  function eduCard(item) {
    const card = el('article', 'edu');
    const row = el('div', 'row');
    if (text(item.period)) row.append(el('span', 'pill', text(item.period)));
    if (text(item.grade)) row.append(el('span', 'pill pill--grade', text(item.grade)));
    if (text(item.project)) row.append(el('span', 'pill', `Project: ${text(item.project)}`));
    append(
      card,
      el('h3', '', text(item.title)),
      text(item.school) ? el('p', 'school', text(item.school)) : null,
      row.childElementCount ? row : null,
      text(item.note) ? el('p', 'desc', text(item.note)) : null
    );
    return card;
  }

  function contactLinks(values, emailLabel) {
    const wrap = el('div', 'contact-links');
    const email = text(values.email);
    if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email)) {
      const link = el('a', 'cta', emailLabel || 'Email me');
      link.href = `mailto:${email}`;
      const arrow = el('span', 'arrow', '\u2197');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(' ', arrow);
      wrap.append(link);
    }
    const phone = text(values.phone);
    if (/^\+?[\d .()-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7) {
      const link = el('a', 'ghost', phone);
      link.href = `tel:${phone.replace(/[^\d+]/g, '')}`;
      wrap.append(link);
    }
    try {
      const url = new URL(text(values.linkedin));
      if (url.protocol === 'https:' && ['linkedin.com', 'www.linkedin.com'].includes(url.hostname) && !url.username && !url.password) {
        const link = el('a', 'ghost', 'LinkedIn \u2197');
        link.href = url.href;
        link.rel = 'noopener';
        wrap.append(link);
      }
    } catch {
      /* No optional LinkedIn URL. */
    }
    return wrap;
  }

  /* ---------- hero ---------- */

  function clock() {
    const node = $('#clock');
    if (!node) return;
    const render = () => {
      const time = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
      node.textContent = `Cairo ${time}`;
    };
    render();
    setInterval(render, 30000);
  }

  function placeholderSlot() {
    const figure = $('#portrait');
    if (!figure) return;
    figure.replaceChildren();
    const slot = el('div', 'portrait-slot');
    append(
      slot,
      el('strong', '', 'Portrait slot'),
      el('span', '', 'assets/portrait.png'),
      el('span', '', '1200 \u00d7 1600 px \u00b7 transparent PNG')
    );
    slot.setAttribute('role', 'img');
    slot.setAttribute('aria-label', 'Portrait placeholder: add assets/portrait.png at 1200 by 1600 pixels with a transparent background.');
    figure.append(slot);
  }

  function portrait(settings) {
    const figure = $('#portrait');
    if (!figure) return;
    const img = figure.querySelector('img');
    const candidates = [asset(settings.portrait), asset('assets/portrait.png'), asset(settings.portrait_fallback)].filter(Boolean);
    const unique = [...new Set(candidates)];
    if (!unique.length || !img) {
      placeholderSlot();
      return;
    }
    let index = 0;
    const tryNext = () => {
      index += 1;
      if (index >= unique.length) {
        placeholderSlot();
        return;
      }
      img.src = unique[index];
    };
    img.addEventListener('error', tryNext);
    img.src = unique[0];
  }

  function hero(settings) {
    const caps = $('#hero-caps');
    if (caps) {
      const rows = list(settings.hero_caps).map(text).filter(Boolean);
      if (rows.length) caps.replaceChildren(...rows.map(row => el('span', '', row)));
    }
    const counter = settings.hero_counter || {};
    setText('#counter-value', counter.value);
    setText('#counter-label', counter.label);
    setText('#hero-intro', settings.hero_intro);
    setText('#hero-word', settings.hero_word);
    setText('#hero-name', settings.name);
    setText('#hero-role', settings.positioning);
    setText('#availability', settings.availability);
    setText('#brand-label', settings.headings && settings.headings.site_label);
    setText('#cta-label', settings.hero_cta_label);
    setText('#cta-secondary', settings.hero_secondary_label);
    if (text(settings.location)) {
      const label = $('#hero-location');
      if (label) label.textContent = `${text(settings.location)} \u2014 available for work`;
    }
    const note = $('#hero-note');
    if (note && text(settings.hero_note)) {
      note.replaceChildren(el('strong', '', text(settings.hero_note)));
      if (text(settings.hero_note_body)) note.append(text(settings.hero_note_body));
    }
    const secondary = $('#cta-secondary');
    const email = settings.contact && text(settings.contact.email);
    if (secondary && email) secondary.href = `mailto:${email}`;
    portrait(settings);
  }

  /* ---------- render ---------- */

  function render(data) {
    const settings = data.settings || {};
    const headings = settings.headings || {};

    hero(settings);

    setText('#about-text', settings.about);
    setText('#contact-line', settings.contact_line);
    if (text(headings.work)) setText('#work-title', headings.work);
    if (text(headings.work_intro)) setText('.section-head .lede', headings.work_intro);
    if (text(headings.about)) {
      const label = $('#about .eyebrow');
      if (label) label.textContent = `01 \u2014 ${text(headings.about)}`;
    }
    if (text(settings.meta_description)) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', text(settings.meta_description));
    }

    const projects = $('#projects');
    if (projects) projects.replaceChildren(...list(data.projects).map(projectCard));

    const employment = $('#employment');
    if (employment) {
      employment.replaceChildren(...list(settings.employment).map((item, i) => entryRow(item, i === 0)));
    }
    const placements = $('#placements');
    if (placements) placements.replaceChildren(...list(settings.placements).map(item => entryRow(item, false)));
    setText('#employment-note', settings.employment_note);

    const chips = $('#chips');
    if (chips) chips.replaceChildren(...list(settings.skill_chips).map(text).filter(Boolean).map(item => el('li', '', item)));

    const skillGrid = $('#skill-grid');
    if (skillGrid) {
      skillGrid.replaceChildren(
        ...list(settings.skills).map(item => {
          const block = el('div', 'skill');
          append(block, el('h3', '', text(item.title)), text(item.description) ? el('p', '', text(item.description)) : null);
          return block;
        })
      );
    }

    const eduGrid = $('#edu-grid');
    if (eduGrid) eduGrid.replaceChildren(...list(settings.education).map(eduCard));

    const certs = $('#certs');
    if (certs) {
      certs.replaceChildren(
        ...list(settings.certifications).map(item => {
          const row = el('li');
          const left = el('span');
          append(left, el('span', 'name', text(item.title) || text(item.provider)));
          if (text(item.title) && text(item.provider)) {
            left.append(' ', el('span', 'provider', `\u00b7 ${text(item.provider)}`));
          }
          append(row, left, el('span', 'when', text(item.period)));
          return row;
        })
      );
    }

    const links = $('#contact-links');
    if (links && settings.contact) {
      links.replaceChildren(...contactLinks(settings.contact, headings.email_button).childNodes);
    }

    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function topbarState() {
    const bar = $('.topbar');
    if (!bar) return;
    const update = () => bar.classList.toggle('is-stuck', window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  clock();
  topbarState();

  const source = window.__PORTFOLIO_DATA__
    ? Promise.resolve(window.__PORTFOLIO_DATA__)
    : fetch('content/site.json', { cache: 'no-cache' }).then(response =>
        response.ok ? response.json() : Promise.reject(new Error('no content'))
      );

  source
    .then(render)
    .catch(() => {
      /* The static snapshot in index.html is the fallback. */
    });
})();
