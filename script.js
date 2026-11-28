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

// Theme: follow the system until the visitor picks the other scheme.
const themeButton = document.querySelector('.theme');
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const current = schemeMeta.content === 'light dark' ? (systemDark.matches ? 'dark' : 'light') : schemeMeta.content;
  const target = current === 'dark' ? 'light' : 'dark';
  const matchesSystem = (target === 'dark') === systemDark.matches;
  const apply = () => {
    schemeMeta.content = matchesSystem ? 'light dark' : target;
    try {
      if (matchesSystem) localStorage.removeItem('color-scheme');
      else localStorage.setItem('color-scheme', target);
    } catch { /* not persisted */ }
  };
  if (!document.startViewTransition || calm) return apply();
  const r = themeButton.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }));
});

// Name: one span per letter so they can drop in and react to the pointer.
let n = 0;
const heading = document.querySelector('h1');
heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
for (const line of heading.querySelectorAll('.line > span')) {
  line.setAttribute('aria-hidden', 'true');
  line.replaceChildren(...[...line.textContent.normalize('NFC')].map((ch) => {
    const el = document.createElement('span');
    el.className = 'ch';
    el.style.setProperty('--n', n++);
    el.textContent = ch === ' ' ? '\u00a0' : ch;
    return el;
  }));
}

// Products slide sideways while the page scrolls down (large screens with motion allowed).
const gallery = document.querySelector('.hscroll');
const track = gallery.querySelector('.track');
const panels = [...track.children];
const wide = matchMedia('(min-width: 64.01rem) and (min-height: 47rem) and (prefers-reduced-motion: no-preference)');
let travel = 0;
const headerHeight = () => document.querySelector('.site-header').offsetHeight;
function slide() {
  if (!travel) return;
  const x = Math.min(travel, Math.max(0, headerHeight() - gallery.getBoundingClientRect().top));
  track.style.translate = `${-x}px 0`;
  const k = x / travel;
  gallery.querySelector('.meter i').style.scale = `${k} 1`;
  gallery.querySelector('.counter b').textContent = `0${Math.round(k * (panels.length - 1)) + 1}`;
}
function layoutGallery() {
  gallery.classList.toggle('on', wide.matches);
  gallery.style.height = '';
  track.style.translate = '';
  travel = 0;
  if (!wide.matches) return;
  travel = Math.max(0, track.scrollWidth - root.clientWidth);
  gallery.style.height = `${gallery.querySelector('.pin').offsetHeight + travel}px`;
  slide();
}
layoutGallery();
addEventListener('scroll', slide, { passive: true });
addEventListener('resize', layoutGallery);
document.fonts.ready.then(layoutGallery);
// Keyboard users: bring the focused panel into view.
track.addEventListener('focusin', (e) => {
  if (!travel) return;
  const panel = e.target.closest('.product');
  const top = gallery.getBoundingClientRect().top + scrollY - headerHeight();
  scrollTo({ top: top + Math.min(travel, panel.offsetLeft - panels[0].offsetLeft), behavior: 'instant' });
});

// Hero: drifting feature points that link to each other and to the pointer.
const canvas = document.querySelector('.net');
const ctx = canvas.getContext('2d');
const points = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .0006, vy: (Math.random() - .5) * .0006 }));
const mouse = { x: -999, y: -999 };
let heroVisible = true;
function drawNet() {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (canvas.width !== Math.round(w) || canvas.height !== Math.round(h)) { canvas.width = w; canvas.height = h; }
  ctx.clearRect(0, 0, w, h);
  const color = getComputedStyle(canvas).color;
  ctx.fillStyle = ctx.strokeStyle = color;
  for (const p of points) {
    if (!calm) { p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1; }
    ctx.globalAlpha = .35;
    ctx.fillRect(p.x * w - 2, p.y * h - 2, 4, 4);
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot((a.x - points[j].x) * w, (a.y - points[j].y) * h);
      if (d < 130) { ctx.globalAlpha = .16 * (1 - d / 130); ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(points[j].x * w, points[j].y * h); ctx.stroke(); }
    }
    const m = Math.hypot(a.x * w - mouse.x, a.y * h - mouse.y);
    if (m < 190) { ctx.globalAlpha = 1 - m / 190; ctx.strokeStyle = '#2F8AF0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 1; }
  }
}
function netLoop() {
  if (heroVisible && !root.classList.contains('is-paused')) drawNet();
  requestAnimationFrame(netLoop);
}
if (calm) { drawNet(); new MutationObserver(drawNet).observe(schemeMeta, { attributes: true }); }
else netLoop();
new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(canvas);
canvas.parentElement.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = e.clientX - r.left;
  mouse.y = e.clientY - r.top;
});
canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });

// Desktop pointer: a target box that locks onto whatever can be clicked, and cards that tilt.
if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const reticle = document.querySelector('.reticle');
  let px = -99;
  let py = -99;
  const aim = () => {
    const target = document.elementFromPoint(px, py)?.closest('a, button, .viewport');
    const r = target?.getBoundingClientRect();
    reticle.style.width = r ? `${r.width + 12}px` : '';
    reticle.style.height = r ? `${r.height + 12}px` : '';
    reticle.style.translate = r ? `${r.left - 6}px ${r.top - 6}px` : `${px - 14}px ${py - 14}px`;
  };
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; reticle.classList.add('on'); aim(); });
  addEventListener('scroll', aim, { passive: true });
  root.addEventListener('pointerleave', () => reticle.classList.remove('on'));
  for (const card of document.querySelectorAll('.study:not(.study-wide)')) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 7}deg`);
      card.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 7}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  }
}
