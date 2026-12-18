/* Word Connect, Word Cross, Puzzle. Vocabulary from sourced dict.json. No Names as tokens. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SKEY = 'asma.v1';
  let pack = null, loading = false, kind = '', level = 1, paused = false, won = false;
  let path = [], found = [], bankPick = null, fills = {}, puzzlePath = [];
  let crossGesture = [], crossPointerId = null, connectPointerId = null;
  let lastHitKeys = [];
  let hitPopT = 0;
  let onTickHook = null;

  function T() {
    const D = window.AsmaData && window.AsmaData.T;
    const lang = (readS().lang) || 'en';
    return (D && D[lang]) || (D && D.en) || {};
  }
  function t(k) { const o = T(); return o[k] || (window.AsmaData && window.AsmaData.T.en[k]) || k; }
  function nA(x) {
    const s = readS();
    if (s.arAll && window.AsmaCore) return window.AsmaCore.toAr(x);
    return String(x);
  }
  function readS() {
    try { return JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function patchS(obj) {
    const s = readS();
    s.games = Object.assign({ connect: 1, cross: 1, puzzle: 1, solved: {} }, s.games || {}, obj);
    try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }
  function games() {
    const g = readS().games || {};
    return { connect: g.connect || 1, cross: g.cross || 1, puzzle: g.puzzle || 1, solved: g.solved || {} };
  }
  function letterMark(ch) {
    const row = window.AsmaData && window.AsmaData.arLetter ? window.AsmaData.arLetter(ch) : { name: ch, tr: '', fr: '' };
    const lang = (readS().lang) || 'en';
    const latin = lang === 'ar' ? '' : (lang === 'fr' ? row.fr : row.tr);
    const name = row.name || ch;
    return { name: name, label: latin ? (name + ', ' + latin) : name };
  }
  function letterTile(ch, cls, attrs) {
    const m = letterMark(ch);
    return '<button type="button" class="' + cls + '" aria-label="' + esc(m.label) + '" title="' + esc(m.label) + '"' + attrs + '><b>' + esc(ch) + '</b><small>' + esc(m.name) + '</small></button>';
  }
  function wordById(id) {
    const list = (pack && pack.words) || [];
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function meaning(w) {
    if (!w) return '';
    const lang = readS().lang || 'en';
    return lang === 'fr' ? (w.fr || w.en) : (lang === 'ar' ? w.ar : w.en);
  }
  function shuffle(arr, seed) {
    const a = arr.slice();
    let s = seed >>> 0 || 1;
    for (let i = a.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function endlessConnect(n) {
    const ws = pack.words;
    const a = ws[(n * 7) % ws.length], b = ws[(n * 13 + 3) % ws.length];
    const letters = shuffle((a.letters + b.letters).split(''), n).join('').slice(0, 8);
    return { n: n, letters: letters, targets: [a.id, b.id] };
  }
  function endlessPuzzle(n) {
    const w = pack.words[(n * 11) % pack.words.length];
    const extra = pack.words[(n * 5 + 1) % pack.words.length].letters[0] || '';
    return { n: n, id: w.id, bank: shuffle((w.letters + extra).split(''), n).join('') };
  }
  function endlessCross(n) {
    const ws = (pack.words || []).filter(w => w && w.id != null && Array.from(w.letters || '').length >= 3 && Array.from(w.letters || '').length <= 8);
    const size = Math.min(22, 18 + Math.floor((n - 1) / 25)), grid = Array.from({ length: size }, () => Array(size).fill(''));
    const dirs = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
    const diagDirs = [[1,1],[1,-1],[-1,1],[-1,-1]];
    const seed = (n * 7919 + 104729) >>> 0;
    const targetCount = Math.min(50, 32 + Math.floor((n - 1) / 10) * 2);
    const chosen = shuffle(ws, seed).slice(0, Math.min(targetCount, ws.length)).sort((a,b) => Array.from(b.letters).length - Array.from(a.letters).length);
    const placed = [];
    const placedIds = {};
    const minDiag = Math.max(8, Math.ceil(targetCount * 0.3));
    function tryPlace(word, wi, dirList, salt) {
      if (placedIds[word.id]) return false;
      const chars = Array.from(word.letters);
      for (let attempt = 0; attempt < 900; attempt++) {
        const dir = shuffle(dirList, seed + wi * 131 + attempt + salt)[0];
        const r = (Math.imul(seed + wi * 97 + attempt * 17, 1664525) >>> 0) % size;
        const col = (Math.imul(seed + wi * 193 + attempt * 31, 1013904223) >>> 0) % size;
        const endR = r + dir[0] * (chars.length - 1), endC = col + dir[1] * (chars.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        let valid = true;
        for (let j = 0; j < chars.length; j++) {
          const rr = r + dir[0] * j, cc = col + dir[1] * j;
          if (grid[rr][cc] && grid[rr][cc] !== chars[j]) { valid = false; break; }
        }
        if (!valid) continue;
        const path = [];
        for (let j = 0; j < chars.length; j++) {
          const rr = r + dir[0] * j, cc = col + dir[1] * j;
          grid[rr][cc] = chars[j]; path.push(rr + ',' + cc);
        }
        const slant = dir[0] !== 0 && dir[1] !== 0;
        placed.push({ id: word.id, path, dir: slant ? 'd' : (dir[0] !== 0 ? 'v' : 'h') });
        placedIds[word.id] = true;
        return true;
      }
      return false;
    }
    let diagPlaced = 0;
    chosen.forEach((word, wi) => {
      if (diagPlaced >= minDiag) return;
      if (tryPlace(word, wi, diagDirs, 3)) diagPlaced++;
    });
    chosen.forEach((word, wi) => { tryPlace(word, wi, dirs, 0); });
    const alphabet = Array.from(ws.map(w => w.letters).join('')).filter(Boolean);
    const filler = shuffle(alphabet.length ? alphabet : ['ا','ل','م','ن','ر','ب'], seed + 17);
    let fi = 0;
    for (let r = 0; r < size; r++) for (let col = 0; col < size; col++) {
      if (!grid[r][col]) { grid[r][col] = filler[fi++ % filler.length]; }
    }
    return { n, w: size, h: size, words: placed, grid };
  }
  function levelOf(k, n) {
    const list = pack[k] || [];
    if (k === 'cross') return endlessCross(n);
    if (n <= list.length) return list[n - 1];
    if (k === 'connect') return endlessConnect(n);
    return endlessPuzzle(n);
  }
  function cap(k) { return k === 'cross' ? 9999 : ((pack && pack[k] && pack[k].length) || 100); }

  function loadPack(done) {
    if (pack) { done(); return; }
    if (loading) return;
    loading = true;
    const source = window.asmaDesktop && typeof window.asmaDesktop.readBundledData === 'function'
      ? window.asmaDesktop.readBundledData('content/games.json').then(raw => raw ? JSON.parse(raw) : null)
      : fetch('content/games.json').then(r => r.ok ? r.json() : null);
    source.then(j => {
      pack = j || { words: [], connect: [], cross: [], puzzle: [] };
      loading = false;
      done();
    }).catch(() => { pack = { words: [], connect: [], cross: [], puzzle: [] }; loading = false; done(); });
  }

  function startKind(k, n) {
    kind = k;
    level = Math.max(1, n || games()[k] || 1);
    won = false;
    path = [];
    found = [];
    lastHitKeys = [];
    bankPick = null;
    fills = {};
    puzzlePath = [];
    paint();
  }

  function markSolved() {
    const g = games();
    const key = kind + ':' + level;
    g.solved[key] = true;
    if (level >= (g[kind] || 1)) g[kind] = level + 1;
    patchS({ connect: g.connect, cross: g.cross, puzzle: g.puzzle, solved: g.solved });
    won = true;
    paint();
  }

  function hubHtml() {
    const g = games();
    const kinds = [
      { id: 'connect', title: t('gameConnect'), hint: t('gameConnectHint') },
      { id: 'cross', title: t('gameCross'), hint: t('gameCrossHint') },
      { id: 'puzzle', title: t('gamePuzzle'), hint: t('gamePuzzleHint') }
    ];
    let s = '<div class="pagehead"><h2>' + esc(t('gameTitle')) + '</h2><p>' + esc(t('gameHint')) + '</p></div>';
    s += '<p class="note">' + esc(t('gameTestNote')) + '</p>';
    s += '<p class="note">' + esc(t('gameSource')) + '</p>';
    kinds.forEach(k => {
      const at = g[k.id] || 1;
      s += '<button class="row" data-act="gameOpen" data-kind="' + k.id + '"><div><div class="rn">' + esc(k.title) + '</div><div class="rs">' + esc(k.hint) + '</div></div><span class="rt">' + nA(at) + '</span></button>';
    });
    return s;
  }

  function barHtml() {
    const max = cap(kind);
    const endless = level > max;
    return '<div class="game-bar">' +
      '<button class="btn sm" data-act="gameHub">' + esc(t('gameBack')) + '</button>' +
      '<span>' + esc(t('gameLevel')) + ' ' + nA(level) + (endless ? ' · ' + esc(t('gameEndless')) : '') + '</span>' +
      '<span class="btns" style="margin:0"><button class="btn sm" data-act="gamePrev"' + (level <= 1 ? ' disabled' : '') + '>' + esc(t('gamePrev')) + '</button>' +
      '<button class="btn sm" data-act="gameNext">' + esc(t('gameSkip')) + '</button></span></div>';
  }

  function revealHtml(ids) {
    let s = '<div class="game-win">';
    (ids || []).forEach(id => {
      const w = wordById(id);
      if (!w) return;
      s += '<div class="card dua"><div class="a">' + esc(w.ar) + '</div><div class="tl">' + esc(w.tr) + '</div><div class="tx">' + esc(meaning(w)) + '</div><div class="sr">' + esc(t('source')) + ': ' + esc(w.src) + '</div></div>';
    });
    s += '<div class="btns"><button class="btn pri" data-act="gameNext">' + esc(t('gameNext')) + '</button></div></div>';
    return s;
  }

  function connectHtml() {
    const lv = levelOf('connect', level);
    const letters = (lv.letters || '').split('');
    const targets = lv.targets || [];
    const cur = path.map(i => letters[i]).join('');
    let s = barHtml();
    s += '<p class="note">' + esc(t('gameConnectPlay')) + ' ' + nA(found.length) + ' / ' + nA(targets.length) + '</p>';
    s += '<div class="game-path">' + esc(cur || t('gameTapLetters')) + '</div>';
    s += '<div class="game-ring">';
    letters.forEach((ch, i) => {
      s += letterTile(ch, 'game-ch' + (path.indexOf(i) >= 0 ? ' on' : ''), ' data-act="gameTap" data-i="' + i + '"');
    });
    s += '</div>';
    s += '<div class="btns"><button class="btn sm" data-act="gameClear">' + esc(t('gameClear')) + '</button><button class="btn sm" data-act="gameEnter">' + esc(t('gameEnter')) + '</button></div>';
    s += '<div class="game-found">';
    targets.forEach(id => {
      const w = wordById(id);
      const ok = found.indexOf(id) >= 0;
      s += '<span class="' + (ok ? 'ok' : '') + '">' + (ok && w ? esc(w.ar) : '···') + '</span>';
    });
    s += '</div>';
    if (won) s += revealHtml(targets);
    return s;
  }

  function parseRC(key) {
    const p = String(key || '').split(',');
    if (p.length !== 2) return null;
    const r = +p[0], c = +p[1];
    if (!Number.isFinite(r) || !Number.isFinite(c)) return null;
    return { r: r, c: c };
  }
  function cellsOnSegment(fromKey, toKey) {
    const a = parseRC(fromKey), b = parseRC(toKey);
    if (!a || !b) return null;
    const dr = b.r - a.r, dc = b.c - a.c;
    const ar = Math.abs(dr), ac = Math.abs(dc);
    if (ar === 0 && ac === 0) return [fromKey];
    if (ar !== 0 && ac !== 0 && ar !== ac) return null;
    const n = Math.max(ar, ac);
    const sr = dr / n, sc = dc / n;
    const keys = [];
    for (let i = 0; i <= n; i++) {
      keys.push(Math.round(a.r + sr * i) + ',' + Math.round(a.c + sc * i));
    }
    return keys;
  }
  function sameKeys(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function wordPathKeys(p) {
    if (!p) return null;
    if (Array.isArray(p.path) && p.path.length) return p.path.slice();
    const wd = wordById(p.id);
    if (!wd || (p.dir !== 'h' && p.dir !== 'v' && p.dir !== 'd' && p.dir !== 'u')) return null;
    const keys = [];
    const letters = Array.from(wd.letters);
    for (let k = 0; k < letters.length; k++) {
      let r = p.r, c = p.c;
      if (p.dir === 'v') r = p.r + k;
      else if (p.dir === 'h') c = p.c + k;
      else if (p.dir === 'd') { r = p.r + k; c = p.c + k; }
      else if (p.dir === 'u') { r = p.r - k; c = p.c + k; }
      keys.push(r + ',' + c);
    }
    return keys;
  }
  function gridCellEl(key) {
    return document.querySelector('.game-trace-grid [data-k="' + key + '"]');
  }
  function cellCenter(key) {
    const wrap = document.querySelector('.game-trace-wrap');
    const cell = gridCellEl(key);
    if (!wrap || !cell) return null;
    const a = wrap.getBoundingClientRect();
    const b = cell.getBoundingClientRect();
    return { x: b.left + b.width / 2 - a.left, y: b.top + b.height / 2 - a.top };
  }
  function pathSvg(keys, cls) {
    const pts = (keys || []).map(cellCenter).filter(Boolean);
    if (pts.length < 2) return '';
    let d = 'M' + pts[0].x + ' ' + pts[0].y;
    for (let i = 1; i < pts.length; i++) d += ' L' + pts[i].x + ' ' + pts[i].y;
    return '<path class="' + cls + '" d="' + d + '"></path>';
  }
  function drawTraceLines(liveKeys) {
    const svg = document.querySelector('.game-trace-lines');
    if (!svg || kind !== 'cross') return;
    const lv = levelOf('cross', level);
    let html = '';
    (lv.words || []).forEach(p => {
      if (found.indexOf(p.id) < 0) return;
      html += pathSvg(wordPathKeys(p), 'found');
    });
    if (liveKeys && liveKeys.length > 1) html += pathSvg(liveKeys, 'live');
    svg.innerHTML = html;
  }
  function paintCrossTraceUi() {
    document.querySelectorAll('.game-trace-grid [data-trace-cell]').forEach(cell => {
      cell.classList.toggle('trace', crossGesture.indexOf(cell.dataset.k) >= 0);
    });
    drawTraceLines(crossGesture);
  }

  function crossHtml() {
    const lv = levelOf('cross', level);
    const w = lv.w || 6, h = lv.h || 6;
    const map = {};
    if (lv.grid) {
      lv.grid.forEach((row, r) => row.forEach((letter, c) => { map[r + ',' + c] = letter; }));
    } else {
      (lv.words || []).forEach(p => {
        const keys = wordPathKeys(p);
        const wd = wordById(p.id);
        if (!keys || !wd) return;
        keys.forEach((key, k) => { map[key] = Array.from(wd.letters)[k]; });
      });
    }
    let s = barHtml();
    s += '<p class="note">' + esc(t('gameCrossPlay')) + (lv.grid ? ' · ' + nA(found.length) + ' / ' + nA(lv.words.length) + ' words' : '') + '</p>';
    s += '<div class="game-trace-wrap"><div class="game-grid game-trace-grid' + (lv.grid ? ' word-search' : '') + '" role="group" aria-label="Trace the Arabic words" style="grid-template-columns:repeat(' + w + ',minmax(0,1fr))">';
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const key = r + ',' + c;
        if (!map[key]) { s += '<i class="off" aria-hidden="true"></i>'; continue; }
        const used = (lv.words || []).some(p => found.indexOf(p.id) >= 0 && (wordPathKeys(p) || []).indexOf(key) >= 0);
        const fresh = lastHitKeys.indexOf(key) >= 0;
        const mark = letterMark(map[key]);
        s += '<button type="button" class="game-cell' + (used ? ' ok' : '') + (fresh ? ' hit' : '') + '" data-trace-cell data-k="' + key + '" aria-label="' + esc(mark.label) + '" title="' + esc(mark.label) + '">' + esc(map[key]) + '</button>';
      }
    }
    s += '</div><svg class="game-trace-lines" aria-hidden="true"></svg></div><div class="game-found">';
    (lv.words || []).forEach(p => {
      const wd = wordById(p.id);
      const ok = found.indexOf(p.id) >= 0;
      s += '<span class="' + (ok ? 'ok' : '') + '">' + (ok && wd ? esc(wd.ar) : '···') + '</span>';
    });
    s += '</div>';
    if (won) s += revealHtml((lv.words || []).map(p => p.id));
    return s;
  }

  function puzzleHtml() {
    const lv = levelOf('puzzle', level);
    const w = wordById(lv.id);
    const bank = (lv.bank || (w && w.letters) || '').split('');
    const cur = puzzlePath.map(i => bank[i]).join('');
    let s = barHtml();
    s += '<p class="note">' + esc(t('gamePuzzlePlay')) + '</p>';
    if (w) s += '<p class="game-clue">' + esc(meaning(w)) + '</p>';
    s += '<div class="game-path">' + esc(cur || t('gameTapLetters')) + '</div>';
    s += '<div class="game-bank">';
    bank.forEach((ch, i) => {
      s += letterTile(ch, 'game-ch' + (puzzlePath.indexOf(i) >= 0 ? ' on' : ''), ' data-act="gamePuz" data-i="' + i + '"');
    });
    s += '</div>';
    s += '<div class="btns"><button class="btn sm" data-act="gameClear">' + esc(t('gameClear')) + '</button></div>';
    if (won && w) s += revealHtml([w.id]);
    return s;
  }

  function paint() {
    const el = document.getElementById('v-games');
    if (!el) return;
    if (!pack) {
      el.innerHTML = '<p class="note">' + esc(t('gameWait')) + '</p>';
      loadPack(paint);
      return;
    }
    if (paused) {
      el.innerHTML = '<div class="pagehead"><h2>' + esc(t('gamePaused')) + '</h2><p>' + esc(t('gamePausedHint')) + '</p></div>';
      return;
    }
    if (!kind) { el.innerHTML = hubHtml(); return; }
    if (kind === 'connect') el.innerHTML = connectHtml();
    else if (kind === 'cross') { el.innerHTML = crossHtml(); drawTraceLines(null); }
    else el.innerHTML = puzzleHtml();
  }

  function tryConnectEnter() {
    const lv = levelOf('connect', level);
    const letters = (lv.letters || '').split('');
    const cur = path.map(i => letters[i]).join('');
    path = [];
    const hit = (lv.targets || []).map(wordById).find(w => w && w.letters === cur);
    if (hit && found.indexOf(hit.id) < 0) {
      found.push(hit.id);
      if (found.length >= (lv.targets || []).length) markSolved();
      else paint();
      return;
    }
    paint();
  }

  function tryPuzzle() {
    const lv = levelOf('puzzle', level);
    const w = wordById(lv.id);
    const bank = (lv.bank || '').split('');
    const cur = puzzlePath.map(i => bank[i]).join('');
    if (w && cur === w.letters) markSolved();
  }

  function showHitPop(word, doneLevel) {
    document.querySelectorAll('.game-hit-layer').forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); });
    const layer = document.createElement('div');
    layer.className = 'game-hit-layer';
    layer.setAttribute('role', 'status');
    const box = document.createElement('div');
    box.className = 'game-hit' + (doneLevel ? ' win' : '');
    const title = document.createElement('strong');
    title.textContent = doneLevel ? t('gameLevelWin') : t('gameWordOk');
    box.appendChild(title);
    if (word && word.ar) {
      const ar = document.createElement('span');
      ar.className = 'game-hit-ar';
      ar.textContent = word.ar;
      box.appendChild(ar);
    }
    layer.appendChild(box);
    document.body.appendChild(layer);
    clearTimeout(hitPopT);
    hitPopT = setTimeout(() => {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, doneLevel ? 2400 : 1100);
  }

  function tryCrossTrace(keys) {
    const lv = levelOf('cross', level);
    if (!keys || keys.length < 2) return;
    const along = cellsOnSegment(keys[0], keys[keys.length - 1]);
    if (!along || !sameKeys(along, keys)) return;
    if (along.some(k => !gridCellEl(k))) return;
    const hit = (lv.words || []).find(p => {
      if (found.indexOf(p.id) >= 0) return false;
      const path = wordPathKeys(p);
      if (!path || path.length < 2) return false;
      return sameKeys(keys, path) || sameKeys(keys, path.slice().reverse());
    });
    if (!hit) return;
    found.push(hit.id);
    lastHitKeys = wordPathKeys(hit) || [];
    const word = wordById(hit.id);
    const done = found.length >= (lv.words || []).length;
    if (done) markSolved();
    else paint();
    showHitPop(word, done);
  }

  function cellKeyFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest ? el.closest('.game-trace-grid [data-trace-cell]') : null;
    return cell && cell.dataset.k;
  }

  function updateCrossGesture(key) {
    if (!key) return;
    if (!crossGesture.length) {
      crossGesture = [key];
      paintCrossTraceUi();
      return;
    }
    if (key === crossGesture[crossGesture.length - 1]) return;
    const at = crossGesture.indexOf(key);
    if (at >= 0) {
      crossGesture = crossGesture.slice(0, at + 1);
      paintCrossTraceUi();
      return;
    }
    const along = cellsOnSegment(crossGesture[0], key);
    if (!along || along.length < 2) return;
    if (along.some(k => !gridCellEl(k))) return;
    crossGesture = along;
    paintCrossTraceUi();
  }

  function finishCrossGesture() {
    if (crossPointerId === null) return;
    const keys = crossGesture.slice();
    crossPointerId = null;
    crossGesture = [];
    document.querySelectorAll('.game-trace-grid .trace').forEach(cell => cell.classList.remove('trace'));
    if (keys.length > 1 && kind === 'cross' && !won) tryCrossTrace(keys);
    if (kind === 'cross') drawTraceLines(null);
  }

  function connectIndexFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const btn = el && el.closest ? el.closest('.game-ring [data-act="gameTap"]') : null;
    return btn ? +btn.dataset.i : -1;
  }
  function finishConnectSlide() {
    if (connectPointerId === null) return;
    connectPointerId = null;
    if (kind === 'connect' && path.length) tryConnectEnter();
  }
  document.addEventListener('pointerdown', event => {
    if (won) return;
    if (kind === 'cross') {
      const cell = event.target && event.target.closest ? event.target.closest('.game-trace-grid [data-trace-cell]') : null;
      if (!cell) return;
      event.preventDefault();
      crossPointerId = event.pointerId;
      crossGesture = [];
      updateCrossGesture(cell.dataset.k);
      return;
    }
    if (kind === 'connect') {
      const btn = event.target && event.target.closest ? event.target.closest('.game-ring [data-act="gameTap"]') : null;
      if (!btn) return;
      event.preventDefault();
      connectPointerId = event.pointerId;
      path = [+btn.dataset.i];
      paint();
    }
  }, { passive: false });

  document.addEventListener('pointermove', event => {
    if (crossPointerId !== null && event.pointerId === crossPointerId) {
      event.preventDefault();
      const fromPoint = cellKeyFromPoint(event.clientX, event.clientY);
      const fromTarget = event.target && event.target.closest ? event.target.closest('.game-trace-grid [data-trace-cell]') : null;
      updateCrossGesture(fromPoint || (fromTarget && fromTarget.dataset.k));
      return;
    }
    if (connectPointerId !== null && event.pointerId === connectPointerId && kind === 'connect') {
      event.preventDefault();
      const i = connectIndexFromPoint(event.clientX, event.clientY);
      if (i >= 0 && path.indexOf(i) < 0) { path.push(i); paint(); }
    }
  }, { passive: false });

  document.addEventListener('pointerup', event => {
    if (crossPointerId !== null && event.pointerId === crossPointerId) finishCrossGesture();
    if (connectPointerId !== null && event.pointerId === connectPointerId) finishConnectSlide();
  });
  document.addEventListener('pointercancel', () => { finishCrossGesture(); finishConnectSlide(); });
  window.addEventListener('resize', () => {
    if (kind === 'cross') drawTraceLines(crossPointerId !== null ? crossGesture : null);
  });

  function onAct(a, el) {
    if (a === 'gameOpen') { startKind(el.dataset.kind, games()[el.dataset.kind]); return true; }
    if (a === 'gameHub') { kind = ''; paint(); return true; }
    if (a === 'gamePrev') { startKind(kind, level - 1); return true; }
    if (a === 'gameSkip') { startKind(kind, level + 1); return true; }
    if (a === 'gameNext') { startKind(kind, level + 1); return true; }
    if (a === 'gameClear') { path = []; puzzlePath = []; paint(); return true; }
    if (a === 'gameTap') {
      const i = +el.dataset.i;
      const at = path.indexOf(i);
      if (at >= 0) path = path.slice(0, at);
      else path.push(i);
      paint();
      return true;
    }
    if (a === 'gameEnter') { tryConnectEnter(); return true; }
    if (a === 'gamePuz') {
      const i = +el.dataset.i;
      if (puzzlePath.indexOf(i) >= 0) return true;
      puzzlePath.push(i);
      tryPuzzle();
      if (!won) paint();
      return true;
    }

    return false;
  }

  function onTick(now, nextAt) {
    if (!nextAt) return;
    const ms = nextAt - now;
    if (ms <= 0 && ms > -25000) {
      if (!paused && kind) { paused = true; paint(); }
    } else if (paused && ms > 40000) {
      paused = false;
      if (document.getElementById('v-games')) paint();
    }
  }

  window.AsmaGames = {
    isReady: function () { return !!(pack && Array.isArray(pack.words) && pack.words.length); },
    render: function () { paused = false; paint(); },
    onAct: onAct,
    onTick: onTick
  };
})();
