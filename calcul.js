'use strict';
// Onglet « Calcul mental » : addition, soustraction, multiplication, division.
// Récompenses : étoiles, médailles par niveau, série 🔥, éclairs ⚡, titres (jusqu'à Al-Khawarizmi)
// et un album de 20 vignettes (une toutes les 15 bonnes réponses).
// Utilise les fonctions générales d'app.js (S, save, addStars, go, header, shuffle, cheer, buzz, stopFlag…).

const CA_OPS = {
  add: { sym: '+', name: 'Additions', icon: '➕', cls: 'ca-add' },
  sub: { sym: '−', name: 'Soustractions', icon: '➖', cls: 'ca-sub' },
  mul: { sym: '×', name: 'Multiplications', icon: '✖️', cls: 'ca-mul' },
  div: { sym: '÷', name: 'Divisions', icon: '➗', cls: 'ca-div' },
};
const CA_LEVELS = {
  add: ['Deux nombres à 2 chiffres', 'Compléments à 100', 'Avec les centaines', 'Avec les milliers'],
  sub: ['Deux nombres à 2 chiffres', 'Compléments : 100 − …', 'Avec les centaines', 'Avec les milliers'],
  mul: ['Tables de 2 à 5', 'Tables de 6 à 9', '× 10, × 100 et les doubles', 'Un nombre à 2 chiffres × un chiffre'],
  div: ['Tables de 2, 3, 4, 5 et 10', 'Tables de 6, 7, 8 et 9', 'Moitié, tiers et quart', 'Divisions plus grandes, ÷ 10 et ÷ 100'],
};
const CA_ROUND = 10;
const CA_CHOICES = 5;   // nombre de réponses proposées en mode « choix »
const CA_PASS = 8;      // bonnes réponses sur 10 pour débloquer le niveau suivant
const caSeconds = (lvl) => 15 + 5 * (lvl - 1); // temps par question : 15 s (niveau 1) à 30 s (niveau 4)
const CA_FAST = 5000;   // ms : réponse « éclair » ⚡
const CA_EVERY = 15;    // une vignette toutes les 15 bonnes réponses

const CA_TITLES = [
  [0, '🌱', 'Apprenti'], [40, '🧮', 'Calculateur'], [120, '📜', 'Savant'],
  [300, '🌙', 'Sage'], [600, '👑', 'Al-Khawarizmi'],
];
const CA_STICKERS = [
  ['🐪', 'Le chameau'], ['🕌', 'La mosquée'], ['🌙', 'La lune'],
  ['⭐', 'L’étoile'], ['🏜️', 'Le désert'], ['🐎', 'Le cheval'],
  ['🦅', 'L’aigle'], ['🌴', 'Le palmier'], ['📜', 'Le parchemin'],
  ['🧭', 'La boussole'], ['🏺', 'La jarre'], ['🪔', 'La lampe'],
  ['🦁', 'Le lion'], ['🐘', 'L’éléphant'], ['🔭', 'Le télescope'],
  ['🏰', 'La forteresse'], ['🌍', 'La Terre'], ['🚀', 'La fusée'],
  ['💎', 'Le diamant'], ['👑', 'La couronne'],
];

const caRand = (a, b) => a + (Math.random() * (b - a + 1) | 0);
const caFmt = (n) => n.toLocaleString('fr-FR');

function caState() {
  const c = S.calc || (S.calc = {});
  c.unlocked = c.unlocked || { add: 1, sub: 1, mul: 1, div: 1 };
  c.best = c.best || {};      // 'add1' → meilleur score /10
  c.total = c.total || 0;     // bonnes réponses au total
  c.bestStreak = c.bestStreak || 0;
  c.fast = c.fast || 0;
  if (c.choices === undefined) c.choices = false; // false : on tape la réponse, true : on la choisit
  if (c.timer === undefined) c.timer = true; // minuterie activée par défaut       // réponses éclair au total
  return c;
}
const caTitle = (total) => CA_TITLES.filter((t) => total >= t[0]).pop();
const caMedal = (s) => s >= 10 ? '🥇' : s >= 8 ? '🥈' : s >= 6 ? '🥉' : '';

// ───────────── Génération des questions (programme de CM1) ─────────────
// q = { pre, post, ans, say, op, key } : on affiche  pre [réponse] post
function caQuestion(op, lvl) {
  const R = caRand, F = caFmt, pk = (a) => a[R(0, a.length - 1)];
  let pre, post = '', say, ans, a, b;
  const std = (sym, word) => { pre = `${F(a)} ${sym} ${F(b)} =`; say = `${a} ${word} ${b}`; };
  if (op === 'add') {
    if (lvl === 1) { a = R(11, 89); b = R(11, 99); ans = a + b; std('+', 'plus'); }
    else if (lvl === 2) { a = R(1, 99); ans = 100 - a; pre = `${a} +`; post = '= 100'; say = `${a} plus combien font cent`; }
    else if (lvl === 3) { a = R(100, 900); b = pk([R(11, 99), R(100, 99 + 1000 - a > 100 ? 1000 - a : 100)]); ans = a + b; std('+', 'plus'); }
    else { a = R(1, 9) * 1000 + R(0, 9) * 100 + (Math.random() < .5 ? 0 : R(1, 9) * 10); b = R(1, 8) * 100 + (Math.random() < .5 ? 0 : R(1, 9) * 10); ans = a + b; std('+', 'plus'); }
  } else if (op === 'sub') {
    if (lvl === 1) { a = R(30, 99); b = R(11, a - 1); ans = a - b; std('−', 'moins'); }
    else if (lvl === 2) { const base = pk([100, 100, 1000]); a = base; b = base === 100 ? R(1, 99) : R(1, 99) * 10; ans = a - b; std('−', 'moins'); }
    else if (lvl === 3) { a = R(200, 999); b = pk([R(11, 99), R(100, a - 1)]); ans = a - b; std('−', 'moins'); }
    else { a = R(2, 9) * 1000 + R(0, 9) * 100; b = R(1, 19) * 100 + (Math.random() < .5 ? 0 : R(1, 9) * 10); ans = a - b; std('−', 'moins'); }
  } else if (op === 'mul') {
    if (lvl === 1 || lvl === 2) { const T = lvl === 1 ? [2, 3, 4, 5] : [6, 7, 8, 9]; a = pk(T); b = R(2, 9); if (Math.random() < .5) [a, b] = [b, a]; ans = a * b; std('×', 'fois'); }
    else if (lvl === 3) {
      const t = R(0, 2);
      if (t === 0) { a = R(2, 99); b = pk([10, 100]); ans = a * b; std('×', 'fois'); }
      else if (t === 1) { a = R(6, 99); ans = a * 2; pre = `Double de ${F(a)} =`; say = `Double de ${a}`; }
      else { a = pk([25, 50]); b = pk([2, 4]); ans = a * b; std('×', 'fois'); }
    }
    else { a = R(12, 49); b = R(2, 9); ans = a * b; std('×', 'fois'); }
  } else {
    if (lvl === 1 || lvl === 2) { const T = lvl === 1 ? [2, 3, 4, 5, 10] : [6, 7, 8, 9]; b = pk(T); ans = R(2, 10); a = b * ans; std('÷', 'divisé par'); }
    else if (lvl === 3) {
      const t = pk([['Moitié', 2], ['Tiers', 3], ['Quart', 4]]);
      ans = R(3, 25); a = ans * t[1]; pre = `${t[0]} de ${F(a)} =`; say = `${t[0]} de ${a}`;
    }
    else if (Math.random() < .5) { b = R(2, 9); ans = R(11, 30); a = b * ans; std('÷', 'divisé par'); }
    else { b = pk([10, 100]); ans = R(2, 90); a = ans * b; std('÷', 'divisé par'); }
  }
  return { op, pre, post, ans, say, key: pre + post };
}
function caRound(ops, lvlOf) {
  const seen = new Set(), out = [];
  for (let n = 0; out.length < CA_ROUND && n < 400; n++) {
    const op = ops[out.length % ops.length];
    const q = caQuestion(op, lvlOf(op));
    if (!seen.has(q.key)) { seen.add(q.key); out.push(q); }
  }
  return out;
}

// Réponses proposées : la bonne + des erreurs proches (table voisine, ±1, ±2, ±10).
function caChoices(q) {
  const n = q.ans, near = [n - 1, n + 1, n - 2, n + 2, n - 10, n + 10];
  const m = /^(\d+) × (\d+) =$/.exec(q.pre.replace(/\s(?=\d{3})/g, ''));
  if (m) { const a = +m[1], b = +m[2]; near.push(a * (b - 1), a * (b + 1), (a - 1) * b, (a + 1) * b); }
  if (n >= 200) near.push(n - 100, n + 100);
  const out = new Set([n]);
  for (const x of shuffle([...new Set(near)])) {
    if (out.size >= CA_CHOICES) break;
    if (x >= 0) out.add(x);
  }
  for (let x = n + 3; out.size < CA_CHOICES; x++) out.add(x);
  return shuffle([...out]);
}

// ───────────── Menu ─────────────
function calcul() {
  const c = caState(), t = caTitle(c.total);
  const next = CA_TITLES.find((x) => x[0] > c.total);
  const got = Math.min(CA_STICKERS.length, Math.floor(c.total / CA_EVERY));
  const mixOpen = Object.values(c.unlocked).every((u) => u >= 1);
  app.innerHTML = header('Calcul mental CM1 🧮') + `
    <div class="card ca-title">
      <div class="ca-t-ico">${t[1]}</div>
      <div class="ca-t-txt"><b>${t[2]}</b>
        <small>${c.total} bonnes réponses${next ? ` · encore ${next[0] - c.total} pour devenir ${next[2]} ${next[1]}` : ' · tu as atteint le plus haut titre !'}</small></div>
      <button class="btn alt small" data-go="calcAlbum">🎒 Album ${got}/${CA_STICKERS.length}</button>
    </div>
    <div class="tiles ca-tiles">${Object.entries(CA_OPS).map(([k, o]) =>
      `<button class="tile ${o.cls}" data-go="calcLevels" data-arg="${k}"><span>${o.icon}</span>${o.name}
        <small>niveau ${c.unlocked[k]} débloqué</small></button>`).join('')}
      <button class="tile ca-mix" data-go="calcPlay" data-arg="mix" ${mixOpen ? '' : 'disabled'}><span>⚡</span>Défi éclair
        <small>les 4 opérations mélangées</small></button>
    </div>
    <div style="text-align:center;margin:8px 0"><button class="btn alt small" id="md">${c.choices ? `🔘 Réponse : ${CA_CHOICES} choix` : '⌨️ Réponse : clavier'}</button>
      <button class="btn alt small" id="tm">⏱️ Minuterie : ${c.timer ? 'oui' : 'non'}</button></div>
    <p class="muted" style="text-align:center">Réponds vite pour gagner des ⚡, enchaîne les bonnes réponses pour la 🔥 !</p>`;
  $('#md').onclick = () => { c.choices = !c.choices; save(); calcul(); };
  $('#tm').onclick = () => { c.timer = !c.timer; save(); calcul(); };
}

function calcLevels(op) {
  const c = caState(), o = CA_OPS[op];
  if (!o) return calcul();
  app.innerHTML = header(`${o.name} ${o.icon}`, 'calcul') + `
    <p class="muted">Réussis ${CA_PASS} questions sur ${CA_ROUND} pour débloquer le niveau suivant.
      🥉 6 · 🥈 8 · 🥇 10 sur 10</p>
    <div class="levels">${CA_LEVELS[op].map((label, i) => {
      const n = i + 1, open = n <= c.unlocked[op], best = c.best[op + n];
      return `<button class="card level ${open ? '' : 'locked'}" ${open ? `data-go="calcPlay" data-arg="${op}:${n}"` : 'disabled'}>
        <span class="lvl-n">${open ? n : '🔒'}</span>
        <span class="lvl-t">${label}</span>
        ${best != null ? `<span class="lvl-b">${caMedal(best)} ${best}/${CA_ROUND}</span>` : ''}
      </button>`;
    }).join('')}</div>`;
}

// ───────────── Jeu ─────────────
function calcPlay(arg) {
  const c = caState();
  const [what, lv] = String(arg || '').split(':');
  const isMix = what === 'mix';
  const op = CA_OPS[what] ? what : 'add';
  const level = Math.min(Math.max(+lv || 1, 1), 4);
  const ops = isMix ? ['add', 'sub', 'mul', 'div'] : [op];
  const lvlOf = isMix ? (o) => c.unlocked[o] : () => level;
  const round = caRound(isMix ? shuffle(ops) : ops, lvlOf);
  const back = isMix ? 'calcul' : 'calcLevels';
  const token = stopFlag;
  let i = 0, score = 0, streak = 0, topStreak = 0, fastN = 0, bonus = 0, t0 = 0, typed = '', locked = false, second = false, timer = 0, tick = 0, totalMs = 0, timeouts = 0;
  const lvlNow = (q) => isMix ? c.unlocked[q.op] : level;

  const onKey = (e) => {
    if (token !== stopFlag) return document.removeEventListener('keydown', onKey);
    if (c.choices) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Enter') press('ok');
  };
  document.addEventListener('keydown', onKey);

  const show = () => {
    if (token !== stopFlag) return;
    if (i >= round.length) return finish();
    const q = round[i];
    typed = ''; locked = false; second = false; t0 = Date.now();
    clearInterval(tick);
    const limit = c.timer ? caSeconds(lvlNow(q)) * 1000 : 0;
    app.innerHTML = `
      <header class="top"><button class="back" data-go="${back}" data-arg="${isMix ? '' : op}">←</button>
        <div class="progress"><div style="width:${i / round.length * 100}%"></div></div>
        <div class="stars">⭐ ${S.stars}</div></header>
      <div class="quiz ca-quiz">
        ${limit ? '<div class="ca-timer"><i id="tbar"></i><b id="tsec"></b></div>' : ''}
        <div class="ca-streak" id="streak">${streak >= 2 ? `🔥 ${streak}` : '&nbsp;'}</div>
        <div class="ca-q ${CA_OPS[q.op].cls}"><span dir="ltr">${q.pre}</span>
          <span class="ca-ans" id="ans" dir="ltr">?</span>${q.post ? `<span dir="ltr">${q.post}</span>` : ''}</div>
        <button class="btn alt small" id="say">🔊 Écouter</button>
        <div class="ca-fb" id="fb">&nbsp;</div>
        ${c.choices
          ? `<div class="ca-choices" dir="ltr">${caChoices(q).map((v) => `<button data-v="${v}">${caFmt(v)}</button>`).join('')}</div>`
          : `<div class="ca-pad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${d}</button>`).join('')}
          <button data-d="del" class="ca-del">⌫</button><button data-d="0">0</button><button data-d="ok" class="ca-ok">✓</button></div>`}
      </div>`;
    $$('.ca-pad button').forEach((b) => b.onclick = () => press(b.dataset.d));
    $$('.ca-choices button').forEach((b) => b.onclick = () => {
      if (token !== stopFlag || locked) return;
      typed = b.dataset.v; $('#ans').textContent = b.textContent;
      if (+typed !== q.ans) {
        if (!second) { // premier essai raté : on grise la réponse et on laisse une 2e chance
          second = true; typed = ''; $('#ans').textContent = '?';
          b.disabled = true; b.classList.add('once');
          $('#fb').textContent = '🤔 Pas encore… essaie une autre réponse !';
          return buzz();
        }
        b.classList.add('bad');
        $$('.ca-choices .once').forEach((x) => x.classList.replace('once', 'bad'));
      }
      check();
    });
    $('#say').onclick = () => caSay(q.say);
    if (limit) {
      tick = setInterval(() => {
        if (token !== stopFlag || locked) return clearInterval(tick);
        const left = limit - (Date.now() - t0), bar = $('#tbar');
        if (!bar) return clearInterval(tick);
        bar.style.width = Math.max(0, left / limit * 100) + '%';
        $('#tsec').textContent = Math.max(0, Math.ceil(left / 1000)) + ' s';
        bar.parentElement.classList.toggle('low', left <= 5000);
        if (left <= 0) { clearInterval(tick); typed = ''; check(true); }
      }, 100);
    }
  };

  const press = (d) => {
    if (token !== stopFlag || locked) return;
    if (d === 'del') typed = typed.slice(0, -1);
    else if (d === 'ok') { if (typed) return check(); }
    else if (typed.length < 5) typed += d;
    const el = $('#ans'); if (el) el.textContent = typed || '?';
  };

  const check = (timedOut) => {
    locked = true; clearInterval(tick);
    const q = round[i], ms = Date.now() - t0, ok = !timedOut && +typed === q.ans;
    totalMs += ms; if (timedOut) timeouts++;
    const right = $(`.ca-choices button[data-v="${q.ans}"]`); if (right) right.classList.add('good');
    const fb = $('#fb'), ans = $('#ans');
    if (ok) {
      score++; streak = second ? 0 : streak + 1; topStreak = Math.max(topStreak, streak);
      c.total++; const fast = !second && ms <= CA_FAST; if (fast) { fastN++; c.fast++; }
      const praise = streak === 10 ? '🔥🔥 Série de 10 ! Incroyable !' : streak === 5 ? '🔥 Série de 5 ! Tu es en feu !'
        : streak === 3 ? '🔥 3 de suite !' : second ? 'Bien rattrapé !' : pick(['Bravo !', 'Exact !', 'Super !', 'Bien joué !', 'Parfait !']);
      if (streak === 10) bonus++;
      ans.classList.add('good');
      fb.innerHTML = `${fast ? '⚡ ' : '✅ '}${praise}`;
      streak >= 3 ? tone([660, 880, 1100, 1320], 0.08) : cheer();
      if (c.total % CA_EVERY === 0 && c.total / CA_EVERY <= CA_STICKERS.length) {
        const s = CA_STICKERS[c.total / CA_EVERY - 1];
        fb.innerHTML += `<br>🎁 Nouvelle vignette : ${s[0]} ${s[1]} !`;
      }
      save();
      timer = setTimeout(() => { i++; show(); }, c.total % CA_EVERY === 0 ? 1900 : 1000);
    } else {
      streak = 0; ans.classList.add('bad');
      fb.innerHTML = `${timedOut ? '⏰ Temps écoulé ! ' : ''}La réponse est <b>${caFmt(q.ans)}</b>
        <br><button class="btn small" id="nx">Suivant →</button>`;
      buzz(); save();
      $('#nx').onclick = () => { i++; show(); };
    }
  };

  const finish = () => {
    document.removeEventListener('keydown', onKey); clearInterval(tick);
    const key = isMix ? 'mix' : op + level;
    const prev = c.best[key] || 0;
    if (score > prev) c.best[key] = score;
    c.bestStreak = Math.max(c.bestStreak, topStreak);
    let unlockMsg = '', again = `${isMix ? 'mix' : op + ':' + level}`, nextBtn = '';
    if (!isMix && score >= CA_PASS && level < 4 && c.unlocked[op] === level) {
      c.unlocked[op] = level + 1; unlockMsg = `<div class="ca-unlock">🔓 Niveau ${level + 1} débloqué !</div>`;
    }
    if (!isMix && c.unlocked[op] > level) nextBtn = `<button class="btn" data-go="calcPlay" data-arg="${op}:${level + 1}">Niveau suivant →</button>`;
    const n = starsFor(score, round.length) + (score === round.length && fastN >= 7 ? 1 : 0) + bonus;
    addStars(n); save();
    const t = caTitle(c.total), medal = caMedal(score);
    const msg = score === 10 ? 'Parfait, champion !' : score >= 8 ? 'Très bien !' : score >= 6 ? 'Pas mal, continue !' : 'Courage, on réessaie !';
    app.innerHTML = `
      <div class="end">
        <div class="big">${medal || '💪'}</div>
        <h2>${msg}</h2>
        <div>${score} bonnes réponses sur ${round.length}</div>
        <div class="earned">${'⭐'.repeat(n)}</div>
        <div class="ca-stats"><span>⚡ ${fastN} éclair</span><span>🔥 série max ${topStreak}</span>${c.timer ? `<span>⏱️ ${Math.round(totalMs / 1000)} s en tout</span>` : ''}<span>${t[1]} ${t[2]}</span></div>
        ${unlockMsg}
        <div class="btn-row">
          ${nextBtn}
          <button class="btn ${nextBtn ? 'alt' : ''}" data-go="calcPlay" data-arg="${again}">Rejouer</button>
          <button class="btn alt" data-go="${back}" data-arg="${isMix ? '' : op}">Menu</button>
        </div>
      </div>`;
    cheer();
    if (score >= 8) caConfetti();
  };

  show();
}

function caSay(t) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/−/g, 'moins'));
    u.lang = 'fr-FR'; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('fr'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { /* pas de voix, tant pis */ }
}

function caConfetti() {
  const box = document.createElement('div'); box.className = 'ca-confetti';
  const cols = ['#ff8a3d', '#22b3a2', '#7a5cff', '#ff5c8a', '#ffc83d'];
  for (let k = 0; k < 40; k++) {
    const s = document.createElement('i');
    s.style.cssText = `left:${Math.random() * 100}%;background:${cols[k % cols.length]};animation-delay:${Math.random() * 0.8}s;animation-duration:${2 + Math.random() * 1.5}s`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4200);
}

// ───────────── Album de vignettes ─────────────
function calcAlbum() {
  const c = caState();
  const got = Math.min(CA_STICKERS.length, Math.floor(c.total / CA_EVERY));
  const left = CA_EVERY - (c.total % CA_EVERY);
  app.innerHTML = header('Mon album 🎒', 'calcul') + `
    <p class="muted" style="text-align:center">${got < CA_STICKERS.length
      ? `Encore <b>${left}</b> bonne${left > 1 ? 's' : ''} réponse${left > 1 ? 's' : ''} pour la prochaine vignette !`
      : 'Bravo, ton album est complet ! 🏆'}</p>
    <div class="ca-album">${CA_STICKERS.map((s, k) => k < got
      ? `<div class="ca-st got"><span class="e">${s[0]}</span><b>${s[1]}</b></div>`
      : `<div class="ca-st"><span class="e">❓</span><small>à débloquer</small></div>`).join('')}</div>`;
}
