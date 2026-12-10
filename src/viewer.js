import { SNACKS } from './data.js';

const PAGE_DIR = 'pages/'; // public/pages/a.webp … z.webp

// One slide per snack, A–Z.
const PAGES = [
  ...SNACKS.map((s) => ({
    file: s.letter.toLowerCase(),
    letter: s.letter,
    en: s.en,
    ja: s.ja,
    title: `${s.letter} · ${s.en}`,
    alt: `Lexicon page ${s.letter}: ${s.en} (${s.ja})`,
    note: s.qualities.join(' · '),
  })),
];
const LAST = PAGES.length - 1;

export function createViewer({ onClose, reducedMotion }) {
  const root = document.getElementById('viewer');
  const scroller = document.getElementById('scroller');
  const titleEn = root.querySelector('#viewer-title .en');
  const titleJa = root.querySelector('#viewer-title .ja');
  const closeBtn = document.getElementById('viewer-close');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const az = document.getElementById('az');

  let current = 0;
  let isOpen = false;
  let returnFocus = null;

  // ---- build slides + A–Z strip ----
  const slides = PAGES.map((s, index) => {
    const slide = document.createElement('div');
    slide.className = 'slide';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'page');
    slide.setAttribute('aria-label', `${s.title} ${s.ja}`.trim());
    slide.dataset.index = index;
    slide.innerHTML = `
      <div class="slide-inner">
        <div class="page">
          <div class="placeholder" aria-hidden="true">
            ${s.letter ? `<span class="big">${s.letter}</span>` : ''}
            <span class="name">${s.en}</span>
            <span class="ja" lang="ja">${s.ja}</span>
            <span class="note">${s.note}</span>
          </div>
        </div>
      </div>`;
    scroller.appendChild(slide);
    return slide;
  });

  const letters = SNACKS.map((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.letter;
    b.setAttribute('aria-label', `${s.letter}, ${s.en}`);
    b.addEventListener('click', () => go(s.index));
    az.appendChild(b);
    return b;
  });

  // ---- lazy-load: only fetch a page image when its slide is near view ----
  function loadImage(i) {
    const slide = slides[i];
    if (!slide || slide.dataset.loaded) return;
    slide.dataset.loaded = '1';
    const s = PAGES[i];
    const img = new Image();
    img.decoding = 'async';
    img.alt = s.alt;
    img.onload = () => {
      const page = slide.querySelector('.page');
      page.querySelector('.placeholder')?.remove();
      page.appendChild(img);
    };
    img.onerror = () => {}; // keep the placeholder until the real page exists
    img.src = `${PAGE_DIR}${s.file}.webp`;
  }

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) loadImage(Number(e.target.dataset.index));
    }, { root: scroller, rootMargin: '0px 100% 0px 100%' })
    : null;
  if (io) slides.forEach((s) => io.observe(s));

  // ---- current page ----
  function setCurrent(i) {
    current = Math.max(0, Math.min(LAST, i));
    const s = PAGES[current];
    // the middle dot is set in the UI font (Gemini has no visible ·)
    titleEn.replaceChildren(s.letter, Object.assign(document.createElement('span'), { className: 'dot', textContent: ' · ' }), s.en);
    titleJa.textContent = s.ja;
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === LAST;
    letters.forEach((b, k) => b.setAttribute('aria-current', k === current ? 'true' : 'false'));
    const lb = letters[current];
    if (lb && az.scrollWidth > az.clientWidth) {
      az.scrollLeft = lb.offsetLeft - az.clientWidth / 2 + lb.offsetWidth / 2;
    }
    loadImage(current);
    loadImage(current + 1);
    loadImage(current - 1);
  }

  function go(i, instant = false) {
    i = Math.max(0, Math.min(LAST, i));
    scroller.scrollTo({ left: i * scroller.clientWidth, behavior: instant || reducedMotion ? 'auto' : 'smooth' });
    setCurrent(i);
  }

  let scrollRaf = 0;
  scroller.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(() => {
      const i = Math.round(scroller.scrollLeft / scroller.clientWidth);
      if (i !== current) setCurrent(i);
    });
  }, { passive: true });

  // keep the same page in view when the window resizes / phone rotates
  window.addEventListener('resize', () => {
    if (isOpen) scroller.scrollLeft = current * scroller.clientWidth;
  });

  prevBtn.addEventListener('click', () => go(current - 1));
  nextBtn.addEventListener('click', () => go(current + 1));
  closeBtn.addEventListener('click', () => close());

  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') trapFocus(e);
  });

  function trapFocus(e) {
    const f = [...root.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // open(snackIndex) starts on that snack's page
  function open(i = 0) {
    returnFocus = document.activeElement;
    isOpen = true;
    root.hidden = false;
    setCurrent(i);
    // wait one frame so the scroller has a width, then jump straight to the page
    requestAnimationFrame(() => {
      scroller.scrollLeft = i * scroller.clientWidth;
      root.classList.add('open');
      root.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('open');
    const finish = () => {
      root.hidden = true;
      onClose?.();
      if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
    };
    if (reducedMotion) finish();
    else setTimeout(finish, 280);
  }

  return { open, close, get isOpen() { return isOpen; } };
}
