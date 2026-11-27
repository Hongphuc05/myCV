// VI is written in the HTML; English lives next to it in data-en / data-en-alt / data-en-aria-label.
const root = document.documentElement;
const langButton = document.querySelector('.lang');
const toggle = document.querySelector('.motion-toggle');
const originals = new Map([...document.querySelectorAll('[data-en]')].map((el) => [el, el.innerHTML]));
const attrs = ['alt', 'aria-label'].flatMap((name) =>
  [...document.querySelectorAll(`[data-en-${name}]`)].map((el) => [el, name, el.getAttribute(name), el.getAttribute(`data-en-${name}`)]));
let lang = 'vi';

// Split the statement into words so each can light up on scroll (CSS does the animation).
function splitWords() {
  for (const el of document.querySelectorAll('[data-words]')) {
    const words = el.textContent.trim().split(/\s+/).map((w) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      return s;
    });
    el.replaceChildren(...words.flatMap((s, i) => (i ? [' ', s] : [s])));
  }
}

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
  splitWords();
  motionLabel();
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

// Pause control for the auto-running motion (marquee, swaying badge). WCAG 2.2.2.
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    root.classList.toggle('is-paused');
    motionLabel();
  });
}
