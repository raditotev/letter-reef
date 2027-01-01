const WORDS = {
  bg: { 'лъв': '🦁', 'мед': '🍯', 'нос': '👃', 'сок': '🧃', 'кон': '🐴', 'рак': '🦀', 'зъб': '🦷', 'око': '👁️', 'ухо': '👂', 'дъга': '🌈', 'риба': '🐟', 'жаба': '🐸', 'коза': '🐐', 'пица': '🍕', 'луна': '🌙', 'роза': '🌹', 'куче': '🐶', 'слон': '🐘', 'влак': '🚂', 'кола': '🚗', 'гъба': '🍄', 'ключ': '🔑', 'яйце': '🥚', 'котка': '🐱', 'торта': '🎂', 'лодка': '⛵', 'крава': '🐄', 'банан': '🍌', 'круша': '🍐', 'цвете': '🌸', 'къща': '🏠', 'ябълка': '🍎', 'звезда': '⭐', 'морков': '🥕', 'ракета': '🚀', 'чадър': '☂️' },
  en: { cat: '🐱', dog: '🐶', sun: '☀️', pig: '🐷', bee: '🐝', key: '🔑', egg: '🥚', car: '🚗', cow: '🐄', fox: '🦊', ant: '🐜', bus: '🚌', fish: '🐟', frog: '🐸', moon: '🌙', star: '⭐', cake: '🎂', duck: '🦆', bear: '🐻', lion: '🦁', boat: '⛵', tree: '🌳', rose: '🌹', goat: '🐐', apple: '🍎', horse: '🐴', snail: '🐌', pizza: '🍕', house: '🏠', train: '🚂', banana: '🍌', carrot: '🥕', flower: '🌸', rocket: '🚀' }
};
const ABC = { bg: 'абвгдежзийклмнопрстуфхцчшщъюя', en: 'abcdefghijklmnopqrstuvwxyz' };
const NAMES = { a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'gee', h: 'aitch', i: 'eye', j: 'jay', k: 'kay', l: 'ell', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'are', s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zed' };
const LOT = 8;
/* Bulgarian letters are read by their sound; English ones by their name, which device voices say reliably. */
const sound = c => K.lang === 'en' ? NAMES[c] : 'аеиоуъюя'.includes(c) ? c : c === 'й' ? 'и кратко' : c + 'ъ';

let done = K.store.get('letter-reef', 0), word, lang, filled = 0, slips = 0, busy = false, last = [];
function newWord() {
  lang = K.lang; filled = slips = 0;
  const [lo, hi] = done < 4 ? [3, 3] : done < 10 ? [3, 4] : done < 18 ? [4, 5] : [4, 6];
  const all = Object.keys(WORDS[lang]).filter(w => w.length >= lo && w.length <= hi);
  word = pick(all.filter(w => !last.includes(w))); last = [word, ...last].slice(0, 6);
}
function paintWord() {
  $('#word').innerHTML = `<button id="pic" aria-label="${K.t('Чуй думата', 'Hear the word')}">${WORDS[lang][word]}</button>` + [...word].map((c, i) => `<span class="slot ${i < filled ? 'full' : i === filled ? 'next' : ''}">${i < filled ? c.toUpperCase() : ''}</span>`).join('');
  $('#pic').onclick = ask;
}
function render() {
  if (lang !== K.lang) newWord();
  K.stars(done % LOT, LOT); paintWord();
  const extra = shuffle([...ABC[lang]].filter(c => !word.includes(c))).slice(0, done < 4 ? 3 : 4), rest = [...word].slice(filled);
  const all = shuffle([...rest, ...extra]), r = $('#sea').getBoundingClientRect(), cols = Math.max(2, Math.min(all.length, Math.round(Math.sqrt(all.length * r.width / (r.height * .8))))), rows = Math.ceil(all.length / cols);
  const s = Math.min(120, r.width / cols * .78, r.height * .84 / rows * .8);
  $('#bubbles').innerHTML = all.map((c, i) => {
    const row = i / cols | 0, n = row === rows - 1 ? all.length - row * cols : cols;
    return `<button class="bubble" data-c="${c}" style="--s:${s}px;left:${(i % cols + .5) / n * 100}%;top:${(row + .5) / rows * 84 + 1}%;animation-delay:${-i * .7}s">${c.toUpperCase()}</button>`;
  }).join('');
  if (!$('#diver').innerHTML) $('#diver').innerHTML = K.bloop('#ff9d5c');
}
function ask() { if (!busy) return K.say(K.t(`Това е ${word}.|Намери буквата ${sound(word[filled])}.`, `This is: ${word}.|Find the letter ${sound(word[filled])}.`), K.t(`Това е ${word}. Намери буквата ${word[filled].toUpperCase()}.`, `This is: ${word}. Find the letter ${word[filled].toUpperCase()}.`)); }

$('#bubbles').addEventListener('click', async ev => {
  const b = ev.target.closest('.bubble'); if (!b || busy || b.classList.contains('pop')) return;
  const c = b.dataset.c;
  $('#diver').style.left = b.style.left; $('#diver').style.top = b.style.top;
  if (c !== word[filled]) {
    slips++; K.sfx.no(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400);
    K.say(K.t(`Това е ${sound(c)}.|Търсим ${sound(word[filled])}.`, `That is ${sound(c)}.|We need ${sound(word[filled])}.`), K.t(`Това е ${c.toUpperCase()}. Търсим ${word[filled].toUpperCase()}.`, `That is ${c.toUpperCase()}. We need ${word[filled].toUpperCase()}.`));
    if (slips >= 2) document.querySelectorAll('.bubble').forEach(e => e.classList.toggle('glow', e.dataset.c === word[filled] && !e.classList.contains('pop')));
    return;
  }
  slips = 0; filled++; K.sfx.tap(); b.classList.add('pop'); setTimeout(() => b.remove(), 260); document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow'));
  paintWord();
  if (filled < word.length) return K.say(sound(c), c.toUpperCase());
  busy = true; done++; K.store.set('letter-reef', done);
  await K.say(sound(c), c.toUpperCase());
  const slots = document.querySelectorAll('.slot');
  for (let i = 0; i < word.length; i++) { slots.forEach((e, j) => e.classList.toggle('say', j === i)); K.note(440 + i * 70, 0, .2, 'triangle'); await wait(260); }
  slots.forEach(e => e.classList.remove('say'));
  K.stars((done - 1) % LOT + 1, LOT); K.sfx.star(); K.burst($('#pic'));
  await K.say(word + '!', word.toUpperCase() + '!'); await wait(400);
  if (done % LOT === 0) await K.party(K.t('Написа осем думи!', 'You spelled eight words!'));
  busy = false; newWord(); $('#diver').style.cssText = 'left:50%;top:82%'; render(); ask();
});
let size; addEventListener('resize', () => { clearTimeout(size); size = setTimeout(() => { if (!$('#title') && !busy) render(); }, 200); });
newWord();
K.game({ name: ['Рифът на буквите', 'Letter Reef'], about: ['Гмурни се за букви и напиши думата.', 'Dive for letters and spell the word.'], start: () => { render(); ask(); }, render: () => { if (!busy) render(); }, ask });
