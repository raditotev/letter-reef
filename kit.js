/* Shared by every Bloop game: language, speech, sound, title screen. Each repo holds its own copy. */
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[rnd(0, a.length - 1)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const K = (() => {
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const svg = (d, extra = '') => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d ? `<path d="${d}"/>` : ''}${extra}</svg>`;
  const ICON = {
    home: svg('M4 16L16 5l12 11M8 14v13h16V14'),
    ear: svg('M11 12a6 6 0 1 1 11 4c-2 3-4 4-4 7a4 4 0 0 1-7 2M14 13a3 3 0 0 1 5 1'),
    sound: svg('', '<path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/><path class="waves" d="M21 12q3 4 0 8M25 8q6 8 0 16" stroke-width="3"/>'),
    check: svg('M6 17l7 7L26 9'),
    play: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 5l27 15L8 35z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>',
    bin: svg('M6 9h20M12 9V5h8v4M9 9l1 18h12l1-18'),
    moon: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M21 3a13 13 0 1 0 8 19A12 12 0 0 1 21 3z" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 1l3.3 7 7.7 1-5.6 5.300L18.800 22 12 18.300 5.200 22l1.400-7.700L1 9l7.700-1z"/></svg>'
  };
  let lang = store.get('bloop-lang', null);
  if (lang !== 'bg' && lang !== 'en') {
    let sofia = false; try { sofia = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Sofia'; } catch (e) {}
    lang = sofia || (navigator.languages || []).some(l => /^bg/i.test(l)) ? 'bg' : 'en';
  }
  let muted = store.get('bloop-muted', false);
  const t = (bg, en) => lang === 'bg' ? bg : en;

  /* ---------- sound ---------- */
  let audio = null;
  function wake() {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); }
    if (audio && audio.state !== 'running') audio.resume().catch(() => {});
  }
  addEventListener('pointerdown', wake); addEventListener('click', wake);
  function note(freq, when = 0, len = .15, type = 'sine', slide = 1, vol = .16) {
    if (!audio || muted) return;
    const s = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, s); o.frequency.exponentialRampToValueAtTime(freq * slide, s + len);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + len);
    o.connect(g).connect(audio.destination); o.start(s); o.stop(s + len);
  }
  const sfx = {
    tap: () => note(330, 0, .12, 'triangle', 1.7), back: () => note(460, 0, .15, 'triangle', .45), no: () => note(190, 0, .2, 'sine', .75),
    hop: () => note(420, 0, .12, 'sine', 1.5), splash: () => note(700, 0, .4, 'sine', .15),
    star: () => [660, 880, 1320].forEach((f, i) => note(f, i * .08, .25)),
    party: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * .13, .35, 'triangle'))
  };

  /* ---------- speech ----------
     Lines are recorded in voice/, one file per piece. In a line, | marks where one recording ends and the next begins.
     A line with no recording is read by the device's own voice. New lines: see voices/ in the "games" repo. */
  try { navigator.audioSession.type = 'playback'; } catch (e) {} // speak on an iPad in silent mode too
  const clips = new Map();
  function clipName(text, l) { // cyrb53 hash
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const c of l + ':' + text) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function clip(text) {
    const n = clipName(text, lang);
    if (!clips.has(n)) clips.set(n, fetch(`voice/${n}.mp3?v=5`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(d => new Promise((ok, no) => audio.decodeAudioData(d, ok, no))).catch(() => { clips.delete(n); return null; }));
    return clips.get(n);
  }
  const synth = window.speechSynthesis;
  const GOOD = { bg: /daria|kalina|google|microsoft/i, en: /samantha|google uk english female|libby|sonia|jenny|aria|karen|moira|daniel|google us/i };
  const voicesFor = l => (synth ? synth.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith(l));
  const voice = l => { const a = voicesFor(l); return a.find(v => GOOD[l].test(v.name)) || a.find(v => v.default) || (l === 'bg' ? a[0] : null); };
  let speaking = null, playing = [];
  function hush() {
    if (speaking) speaking(false);
    playing.forEach(s => { s.onended = null; try { s.stop(); } catch (e) {} }); playing = [];
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
  }
  function device(text, end) {
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(text), v = voice(lang);
    u.lang = lang === 'bg' ? 'bg-BG' : 'en-GB'; if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
    u.rate = .9; u.pitch = 1.1; K.last = u;
    u.onend = u.onerror = () => end(true); synth.speak(u);
  }
  /* Speaks and shows the text. A ѝ inside a word only tells the voice where the stress is, so it is shown as и. Resolves true when it ends, false when something else cuts it off. */
  function say(line, caption) {
    const parts = line.split('|').map(s => s.trim()), text = parts.join(' ');
    const box = $('#caption'); if (box) box.textContent = (caption || text).replace(/(\S)ѝ/g, '$1и');
    hush();
    return new Promise(done => {
      let timer, live = true;
      const end = ok => { if (!live) return; live = false; clearTimeout(timer); if (speaking === end) speaking = null; done(ok); };
      speaking = end;
      if (muted) { timer = setTimeout(() => end(true), 500 + text.length * 35); return; }
      timer = setTimeout(() => end(true), 2500 + text.length * 130);
      (audio ? Promise.all(parts.map(clip)) : Promise.resolve([null])).then(found => {
        if (!live) return;
        if (found.some(b => !b)) return device(text, end);
        let at = audio.currentTime + .02;
        playing = found.map((b, i) => {
          const s = audio.createBufferSource(); s.buffer = b; s.connect(audio.destination); s.start(at);
          at += b.duration + (/[.!?]$/.test(parts[i]) ? .2 : .04); return s;
        });
        playing[playing.length - 1].onended = () => end(true);
      });
    });
  }

  /* ---------- numbers in words; g is m, f or n ---------- */
  const BG = ['нула', 'едно', 'две', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет', 'десет', 'единайсет', 'дванайсет', 'тринайсет', 'четиринайсет', 'петнайсет', 'шестнайсет', 'седемнайсет', 'осемнайсет', 'деветнайсет'];
  const EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  function num(n, g = 'n') {
    if (n >= 20) { const d = n / 10 | 0, r = n % 10; return t(['двайсет', 'трийсет', 'четирийсет', 'петдесет'][d - 2], ['twenty', 'thirty', 'forty', 'fifty'][d - 2]) + (r ? t(' и ', '-') + num(r, g) : ''); }
    if (lang === 'en') return EN[n];
    if (n === 1) return { m: 'един', f: 'една', n: 'едно' }[g];
    if (n === 2) return g === 'm' ? 'два' : 'две';
    return BG[n];
  }

  /* ---------- pictures ---------- */
  const bloop = (c = '#ffd23f', cls = '') => `<svg class="bloop ${cls}" viewBox="0 0 100 112" aria-hidden="true"><g stroke="${c}" stroke-width="6" stroke-linecap="round"><path d="M36 34L27 13"/><path d="M64 34L73 13"/></g><circle cx="26" cy="11" r="9" fill="#4b2456"/><circle cx="74" cy="11" r="9" fill="#4b2456"/><ellipse cx="29" cy="104" rx="15" ry="7" fill="${c}"/><ellipse cx="71" cy="104" rx="15" ry="7" fill="${c}"/><ellipse cx="50" cy="67" rx="45" ry="39" fill="${c}"/><ellipse cx="50" cy="80" rx="29" ry="24" fill="#fff8ee"/><circle cx="33" cy="52" r="12.500" fill="#fff"/><circle cx="67" cy="52" r="12.500" fill="#fff"/><circle cx="35" cy="53" r="7" fill="#4b2456"/><circle cx="65" cy="53" r="7" fill="#4b2456"/><circle cx="37.500" cy="50" r="2.300" fill="#fff"/><circle cx="67.500" cy="50" r="2.300" fill="#fff"/><ellipse cx="18" cy="66" rx="6" ry="4" fill="#ff8f9f"/><ellipse cx="82" cy="66" rx="6" ry="4" fill="#ff8f9f"/><path d="M42 68q8 8 16 0" fill="none" stroke="#4b2456" stroke-width="3.500" stroke-linecap="round"/></svg>`;
  const COLORS = ['#ffd23f', '#7be0c8', '#ff9ec4', '#8fa8ff', '#ff9d5c'];
  function burst(el, n = 22) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 };
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'); b.className = 'bit'; b.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${pick(['#ff6f7d', '#ffd23f', '#2fb7b0', '#a277c9', '#fff8ee'])}`;
      document.body.append(b);
      const x = rnd(-170, 170), y = rnd(-190, -30);
      b.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) rotate(200deg)`, offset: .45 }, { transform: `translate(${x * 1.3}px,${y + 260}px) rotate(500deg)`, opacity: 0 }], { duration: rnd(800, 1400), easing: 'ease-out' }).onfinish = () => b.remove();
    }
  }
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  function stars(n, of) { $('#stars').innerHTML = Array.from({ length: of }, (_, i) => ICON.star.replace('<svg', `<svg class="${i < n ? 'got' : ''}"`)).join(''); $('#stars').setAttribute('aria-label', `${n} / ${of}`); }

  /* Big finish. Resolves when the child taps play. */
  function party(text) {
    const p = document.createElement('div'); p.id = 'party';
    p.innerHTML = `<h2>${t('Браво!', 'Well done!')}</h2><div class="row">${COLORS.map(c => bloop(c)).join('')}</div><button class="play" aria-label="${t('Още', 'More')}">${ICON.play}</button>`;
    document.body.append(p); sfx.party(); say(text);
    const rain = setInterval(() => burst(null, 14), 700); burst();
    return new Promise(done => p.querySelector('button').onclick = () => { clearInterval(rain); p.remove(); sfx.tap(); done(); });
  }

  /* ---------- title screen and top bar ---------- */
  function game(o) {
    document.body.insertAdjacentHTML('afterbegin', `<div id="hud"><a class="round home" href="../games/">${ICON.home}</a><div id="stars" role="img"></div><button class="round" id="ear">${ICON.ear}</button><button class="round" id="lang"></button><button class="round" id="sound">${ICON.sound}</button></div>`);
    document.body.insertAdjacentHTML('beforeend', `<div id="caption" aria-live="polite"></div><div id="title"><a class="round home" href="../games/">${ICON.home}</a><h1></h1><div class="row">${o.art || COLORS.slice(0, 3).map(c => bloop(c)).join('')}</div><p></p><button class="play">${ICON.play}</button><div id="langs"><button data-l="bg">Български</button><button data-l="en">English</button></div></div>`);
    let on = false;
    const label = (s, bg, en) => document.querySelectorAll(s).forEach(e => e.setAttribute('aria-label', t(bg, en)));
    function paint() {
      document.documentElement.lang = lang; document.title = t(...o.name);
      document.body.classList.toggle('muted', muted);
      $('#lang').textContent = t('EN', 'БГ');
      label('.home', 'Всички игри', 'All games'); label('#ear', 'Чуй пак', 'Hear it again'); label('#lang', 'English', 'Български'); label('#sound', 'Звук', 'Sound'); label('#title .play', 'Играй', 'Play');
      if ($('#title')) {
        $('#title h1').textContent = t(...o.name); $('#title p').textContent = t(...o.about);
        document.querySelectorAll('#langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
      }
    }
    function setLang(l) { lang = l; store.set('bloop-lang', l); hush(); paint(); if (on) { o.render(); o.ask(); } else say(t(...o.name)); }
    document.querySelectorAll('#langs button').forEach(b => b.onclick = () => setLang(b.dataset.l));
    $('#lang').onclick = () => setLang(t('en', 'bg'));
    $('#sound').onclick = () => { muted = !muted; store.set('bloop-muted', muted); if (muted) hush(); paint(); if (!muted) sfx.tap(); };
    $('#ear').onclick = () => o.ask();
    $('#title .play').onclick = () => { wake(); sfx.tap(); $('#title').remove(); on = true; o.start(); };
    addEventListener('pagehide', hush);
    paint();
  }
  return { clipName, store, ICON, COLORS, t, num, say, hush, note, sfx, bloop, burst, shake, stars, party, game, get lang() { return lang; }, set lang(l) { lang = l; store.set('bloop-lang', l); }, get muted() { return muted; } };
})();
