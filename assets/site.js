/* curtisvenn.com — shared behaviour: nav, filters, lightbox, reveal */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* Nav border on scroll + mobile toggle */
  const nav = $('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const toggle = $('.nav-toggle', nav);
    const links = $('.nav-links', nav);
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
      });
      $$('a', links).forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
    }
  }

  /* Filters: <button class="filter" data-filter="product"> toggles [data-cat] items in its group */
  $$('[data-filter-group]').forEach(group => {
    const target = $(group.dataset.filterGroup);
    if (!target) return;
    const items = $$('[data-cat]', target);
    const buttons = $$('.filter', group);
    buttons.forEach(btn => {
      const f = btn.dataset.filter;
      const n = f === 'all' ? items.length : items.filter(i => i.dataset.cat === f).length;
      const badge = document.createElement('span');
      badge.className = 'n'; badge.textContent = n;
      btn.appendChild(badge);
      btn.addEventListener('click', () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', b === btn));
        items.forEach(i => i.classList.toggle('is-hidden', f !== 'all' && i.dataset.cat !== f));
      });
    });
  });

  /* Lightbox: any .ph (figure) with an <img data-full="..."> */
  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = '<img alt=""><button class="lb-close" aria-label="Close">✕</button>' +
    '<button class="lb-prev" aria-label="Previous">←</button><button class="lb-next" aria-label="Next">→</button>' +
    '<div class="lb-meta"></div>';
  document.body.appendChild(lb);
  const lbImg = $('img', lb), lbMeta = $('.lb-meta', lb);
  let list = [], idx = 0, lastFocus = null;

  const visibleTiles = () => $$('.ph').filter(p => p.offsetParent !== null && $('img', p));
  function show(i) {
    idx = (i + list.length) % list.length;
    const img = $('img', list[idx]);
    lbImg.src = img.dataset.full || img.currentSrc || img.src;
    lbImg.alt = img.alt;
    const cap = list[idx].querySelector('figcaption');
    lbMeta.textContent = (cap ? cap.textContent + '  ·  ' : '') + (idx + 1) + ' / ' + list.length;
  }
  function open(tile) {
    list = visibleTiles();
    lastFocus = document.activeElement;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    show(list.indexOf(tile));
    $('.lb-close', lb).focus();
  }
  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  $$('.ph').forEach(tile => {
    if (!$('img', tile)) return;
    tile.tabIndex = 0;
    tile.setAttribute('role', 'button');
    tile.addEventListener('click', () => open(tile));
    tile.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(tile); } });
  });
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
  $('.lb-next', lb).addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });

  /* Reveal on scroll */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }
})();

/* Click-to-reveal contact details.
   The address and number never appear in the HTML; they're assembled here only when asked for. */
(function () {
  const dec = a => a.map(c => String.fromCharCode(c - 3)).join('');
  const C = {
    email: () => dec([102,120,117,119,108,118,49,107,108,60,56]) + '@' + dec([106,112,100,108,111,49,102,114,112]),
    phone: () => dec([59,51,52]) + '-' + dec([59,52,56]) + '-' + dec([58,56,60,53]),
  };
  const mailto = subject => 'mailto:' + C.email() + (subject ? '?subject=' + encodeURIComponent(subject) : '');

  // Quote buttons: <a data-mail="Product shoot" href="#contact"> open the email app directly
  document.querySelectorAll('[data-mail]').forEach(a => {
    a.addEventListener('click', e => { e.preventDefault(); window.location.href = mailto(a.dataset.mail); });
  });

  // Reveal buttons: <button data-reveal="email|phone">
  document.querySelectorAll('[data-reveal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.reveal;
      const value = kind === 'email' ? C.email() : C.phone();
      const href = kind === 'email' ? mailto(btn.dataset.subject) : 'sms:' + value.replace(/-/g, '');
      const label = btn.querySelector('span').textContent;
      const row = document.createElement('div');
      row.className = 'contact-row';
      row.innerHTML = '<span></span><span class="revealed"><a></a><button type="button" class="copy">Copy</button></span>';
      row.firstChild.textContent = label;
      const link = row.querySelector('a');
      link.href = href; link.textContent = value;
      row.querySelector('.copy').addEventListener('click', e => {
        const done = () => { e.target.textContent = 'Copied'; };
        if (navigator.clipboard) navigator.clipboard.writeText(value).then(done, () => {}); else done();
      });
      btn.replaceWith(row);
      link.focus();
    });
  });
})();
