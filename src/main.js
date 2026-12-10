import './style.css';
import { SNACKS } from './data.js';
import { loadFonts } from './fonts.js';
import { createViewer } from './viewer.js';
import { createWeb, hasWebGL } from './web.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage');

// phones/tablets: say "pinch" instead of "scroll"
if (window.matchMedia('(pointer: coarse)').matches) {
  document.getElementById('hint').textContent = 'drag to orbit · pinch to zoom · tap a snack to open its page';
}

let web = null;

const viewer = createViewer({
  reducedMotion,
  onClose: () => web?.start(), // resume 3D when the lexicon closes
});

function openPage(i) {
  web?.stop(); // pause 3D rendering while the viewer is open
  viewer.open(i);
}

// Keyboard / screen-reader access to every snack
const list = document.getElementById('sr-list');
for (const s of SNACKS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = s.letter;
  b.setAttribute('aria-label', `Open ${s.letter}, ${s.en} (${s.ja})`);
  b.addEventListener('click', () => openPage(s.index));
  list.appendChild(b);
}

if (hasWebGL()) {
  try {
    web = createWeb(stage, { onOpen: openPage, reducedMotion });
    web.start();
    loadFonts().then(() => web.addLabels()); // labels only once both fonts are ready
  } catch (err) {
    console.error(err);
    web = null;
    showFallback();
  }
} else {
  showFallback();
}

function showFallback() {
  stage.innerHTML = '';
  document.getElementById('hint').hidden = true;
  const fb = document.getElementById('fallback');
  fb.hidden = false;
  document.getElementById('open-lexicon').addEventListener('click', () => openPage(0));
}
