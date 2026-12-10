// The 26 snacks from the lexicon in "Thoughts on Thesis".
export const SNACKS = [
  ['A', 'Apollo', 'アポロ', ['chocolate', 'fruit']],
  ['B', 'Botan Ame', 'ボンタンアメ', ['candy', 'fruit', 'chewy']],
  ['C', 'Choco Baby', 'チョコベビー', ['chocolate']],
  ['D', 'Dango', '団子', ['mochi', 'chewy']],
  ['E', 'Ebisen', 'えびせん', ['savory', 'crunchy']],
  ['F', 'Milky', 'ミルキー', ['candy', 'milk', 'chewy']],
  ['G', 'Gummy', 'グミ', ['candy', 'fruit', 'chewy']],
  ['H', 'Hi-Chew', 'ハイチュウ', ['candy', 'fruit', 'chewy']],
  ['I', 'Ichigo Milk', 'いちご牛乳', ['drink', 'fruit', 'milk']],
  ['J', 'Jagarico', 'じゃがりこ', ['savory', 'crunchy']],
  ['K', 'Konnyaku Jelly', 'こんにゃくゼリー', ['drink', 'fruit', 'chewy']],
  ['L', 'Lotte Crunky', 'クランキー', ['chocolate', 'crunchy']],
  ['M', 'Matcha', '抹茶', ['drink', 'green']],
  ['N', 'Nerunerunerune', 'ねるねるねるね', ['candy', 'fruit']],
  ['O', 'Onigiri Senbei', 'おにぎりせんべい', ['savory', 'crunchy', 'rice']],
  ['P', 'Purin', 'プリン', ['dessert', 'milk']],
  ['Q', 'Qoo', 'クー', ['drink', 'fruit']],
  ['R', 'Ramune', 'ラムネ', ['drink']],
  ['S', 'Sapporo Potato', 'サッポロポテト', ['savory', 'crunchy']],
  ['T', 'Takenoko no Sato', 'たけのこの里', ['chocolate', 'crunchy', 'dessert']],
  ['U', 'Umaibo', 'うまい棒', ['savory', 'crunchy']],
  ['V', 'Variche', 'バリッチェ', ['frozen', 'chocolate', 'dessert', 'milk']],
  ['W', 'Wagashi', '和菓子', ['mochi', 'rice', 'green', 'dessert']],
  ['X', 'Xylitol Gum', 'キシリトールガム', ['candy', 'chewy']],
  ['Y', 'Yakult', 'ヤクルト', ['drink', 'milk']],
  ['Z', 'Zaku zaku', 'ザクザク', ['crunchy']],
].map(([letter, en, ja, qualities], index) => ({ index, letter, en, ja, qualities }));

export const INK = '#1d2a2f';
export const PINK = '#e5709f';
export const SKY = '#cfe6ec';

// Sphere color = color of a snack's first quality.
export const QUALITY_COLORS = {
  chocolate: '#dcbfa8',
  candy: '#f7c6d9',
  savory: '#ffe3a1',
  drink: '#bde2ef',
  mochi: '#e4dcf5',
  dessert: '#ffd8c2',
  frozen: '#d4eeee',
  green: '#cfe8c2',
  fruit: '#ffc8bf',
};

export const CONFETTI_COLORS = ['#f7c6d9', '#ffe3a1', '#bde2ef', '#cfe8c2', '#e4dcf5'];

export const FONT_EN = '"Gemini", "Snell Roundhand", "Apple Chancery", "Segoe Script", cursive';
export const FONT_JA = '"Kaisei Decol", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';

export function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  let inter = 0;
  for (const q of A) if (B.has(q)) inter++;
  const union = A.size + B.size - inter;
  return union ? inter / union : 0;
}

// Threads: every pair with similarity >= 0.25.
export const THREADS = [];
for (let i = 0; i < SNACKS.length; i++) {
  for (let j = i + 1; j < SNACKS.length; j++) {
    const s = jaccard(SNACKS[i].qualities, SNACKS[j].qualities);
    if (s >= 0.25) THREADS.push({ a: i, b: j, s });
  }
}
