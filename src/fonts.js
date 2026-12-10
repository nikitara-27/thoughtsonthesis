// Wait for both display fonts (or give up after a few seconds and use fallbacks).
export function loadFonts(timeout = 4000) {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const both = Promise.allSettled([
    document.fonts.load('48px "Gemini"', 'Okashi'),
    document.fonts.load('48px "Kaisei Decol"', 'お菓子'),
  ]);
  const timer = new Promise((r) => setTimeout(r, timeout));
  return Promise.race([both, timer]);
}
