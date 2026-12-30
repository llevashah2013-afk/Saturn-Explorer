// navigation.js — мобильное меню, активные разделы, индикатор прокрутки, кнопка «наверх».
export function initNavigation() {
  const toggle = document.querySelector('#menuToggle');
  const nav = document.querySelector('#mainNav');
  if (toggle && nav) {
    const close = () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Открыть меню');
    };
    const open = () => {
      nav.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Закрыть меню');
    };
    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      if (nav.classList.contains('open')) close();
      else open();
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('open') && !nav.contains(event.target) && event.target !== toggle) close();
    });
  }

  // Подсветка активного раздела.
  const links = Array.from((nav || document).querySelectorAll('a[href^="#"]'));
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const setActive = (id) => {
    links.forEach((a) => {
      const active = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach((section) => observer.observe(section));
  }

  // Индикатор прокрутки страницы.
  const bar = document.querySelector('#scrollProgress');
  const onScroll = () => {
    if (!bar) return;
    const root = document.documentElement;
    const max = root.scrollHeight - root.clientHeight;
    bar.style.width = `${max > 0 ? (root.scrollTop / max) * 100 : 0}%`;
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Кнопка возврата наверх.
  const top = document.querySelector('#backToTop');
  if (top) {
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    const check = () => top.classList.toggle('visible', window.scrollY > 600);
    document.addEventListener('scroll', check, { passive: true });
    check();
  }
}
