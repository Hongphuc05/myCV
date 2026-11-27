// VI is written in the HTML; English lives next to it in data-en / data-en-alt / data-en-aria-label.
const root = document.documentElement;
const langButton = document.querySelector('.lang');
const toggle = document.querySelector('.motion-toggle');
const originals = new Map([...document.querySelectorAll('[data-en]')].map((el) => [el, el.innerHTML]));
const attrs = ['alt', 'aria-label'].flatMap((name) =>
  [...document.querySelectorAll(`[data-en-${name}]`)].map((el) => [el, name, el.getAttribute(name), el.getAttribute(`data-en-${name}`)]));
let lang = 'vi';

function motionLabel() {
  const paused = root.classList.contains('is-paused');
  toggle.textContent = lang === 'en'
    ? (paused ? 'Resume motion' : 'Pause motion')
    : (paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động');
}

function setLang(next) {
  lang = next;
  const en = lang === 'en';
  root.lang = lang;
  // Only our own static strings go through innerHTML.
  for (const [el, vi] of originals) el.innerHTML = en ? el.dataset.en : vi;
  for (const [el, name, vi, english] of attrs) el.setAttribute(name, en ? english : vi);
  langButton.textContent = en ? 'VI' : 'EN';
  langButton.setAttribute('aria-label', en ? 'Chuyển sang tiếng Việt' : 'Switch to English');
  motionLabel();
  for (const el of document.querySelectorAll('[data-count]')) el.textContent = Number(el.dataset.count).toLocaleString(en ? 'en-US' : 'vi-VN');
}

// Storage can throw (private mode, blocked cookies); the toggle must still work.
const store = {
  get() { try { return localStorage.getItem('lang'); } catch { return null; } },
  set(v) { try { localStorage.setItem('lang', v); } catch { /* not persisted */ } },
};

// ?lang=en makes an English link shareable with recruiters.
setLang((new URLSearchParams(location.search).get('lang') ?? store.get()) === 'en' ? 'en' : 'vi');
langButton.hidden = false;
langButton.addEventListener('click', () => {
  setLang(lang === 'en' ? 'vi' : 'en');
  store.set(lang);
});

// Pause control for the looping illustrations. WCAG 2.2.2.
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    root.classList.toggle('is-paused');
    motionLabel();
  });
}

// Reveal once, play loops only while on screen, count the metrics up, mark the current nav item.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const watch = (selector, options, handle) => {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => handle(e, io)), options);
  document.querySelectorAll(selector).forEach((el) => io.observe(el));
};
watch('.reveal', { rootMargin: '0px 0px -8% 0px' }, (e, io) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  io.unobserve(e.target);
});
watch('.live', {}, (e) => e.target.classList.toggle('playing', e.isIntersecting));
if (!calm) {
  watch('[data-count]', { threshold: 1 }, (e, io) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const end = Number(e.target.dataset.count);
    const start = performance.now();
    const tick = (now) => {
      const k = Math.max(0, Math.min(1, (now - start) / 1200));
      e.target.textContent = Math.round(end * (1 - (1 - k) ** 3)).toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
watch('section[id], footer[id]', { rootMargin: '-45% 0px -54% 0px' }, (e) => {
  if (!e.isIntersecting) return;
  document.querySelectorAll('.nav ul a').forEach((a) => {
    if (a.hash === `#${e.target.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
});
