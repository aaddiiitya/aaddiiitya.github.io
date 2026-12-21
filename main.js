/* Small interactions. The page is fully readable without them. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- mobile menu ---------- */
  const nav = $('.nav');
  const burger = $('.burger');
  const menu = $('#menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'Close' : 'Menu';
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  // close on a tap outside the header, or when the window grows to desktop width
  addEventListener('click', e => { if (!nav.contains(e.target)) setMenu(false); });
  matchMedia('(min-width: 761px)').addEventListener('change', () => setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
  });

  /* ---------- header divider + current section ---------- */
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.links a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const link = navLinks.find(a => a.hash === `#${entry.target.id}`);
      if (link) link.setAttribute('aria-current', String(entry.isIntersecting));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  navLinks.forEach(a => { const s = $(a.hash); if (s) spy.observe(s); });

  /* ---------- projects: expand or collapse all ---------- */
  const projects = $$('details.project');
  const toggleAll = $('#toggle-projects');
  if (toggleAll) {
    const sync = () => {
      const all = projects.every(d => d.open);
      toggleAll.textContent = all ? 'Collapse all' : 'Expand all';
      toggleAll.setAttribute('aria-pressed', String(all));
    };
    toggleAll.addEventListener('click', () => { const open = !projects.every(d => d.open); projects.forEach(d => (d.open = open)); sync(); });
    projects.forEach(d => d.addEventListener('toggle', sync));
  }
  addEventListener('beforeprint', () => $$('details.project, details.case').forEach(d => (d.open = true)));

  /* ---------- Melbourne clock ---------- */
  const clock = $('#clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Melbourne' }).format(new Date()) + ' local';
  };
  tick();
  setInterval(tick, 30000);

  /* ---------- copy email ---------- */
  const copy = $('#copy');
  const copyStatus = $('#copy-status'); // read aloud by screen readers
  let resetTimer;
  copy.addEventListener('click', async () => {
    const label = $('span', copy);
    try {
      await navigator.clipboard.writeText(copy.dataset.email);
      label.textContent = 'Copied ✓';
      copyStatus.textContent = 'Email address copied.';
    } catch {
      label.textContent = 'Address selected';
      copyStatus.textContent = 'Could not copy automatically. The email address is selected so you can copy it.';
      getSelection().selectAllChildren($('.address'));
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      label.textContent = 'Copy email';
      copyStatus.textContent = '';
    }, 2200);
  });
})();
