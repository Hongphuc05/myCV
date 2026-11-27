// Split the statement into words so each can light up on scroll (CSS does the animation).
for (const el of document.querySelectorAll('[data-words]')) {
  const words = el.textContent.trim().split(/\s+/).map((w) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w;
    return s;
  });
  el.replaceChildren(...words.flatMap((s, i) => (i ? [' ', s] : [s])));
}

// Pause control for the auto-running motion (marquee, swaying badge). WCAG 2.2.2.
const toggle = document.querySelector('.motion-toggle');
if (toggle && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const paused = document.documentElement.classList.toggle('is-paused');
    toggle.textContent = paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động';
  });
}
