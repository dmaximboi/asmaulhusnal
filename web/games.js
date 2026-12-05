/* Word Connect, Word Cross, Puzzle. Vocabulary from sourced dict.json. No Names as tokens. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SKEY = 'asma.v1';
  let pack = null, loading = false, kind = '', level = 1, paused = false, won = false;
  let path = [], found = [], bankPick = null, fills = {}, puzzlePath = [];
  let crossGesture = [], crossPointerId = null, connectPointerId = null;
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
    const seed = (n * 7919 + 104729) >>> 0;
    const targetCount = Math.min(50, 32 + Math.floor((n - 1) / 10) * 2);
    const chosen = shuffle(ws, seed).slice(0, Math.min(targetCount, ws.length)).sort((a,b) => Array.from(b.letters).length - Array.from(a.letters).length);
    const placed = [];
    chosen.forEach((word, wi) => {
      const chars = Array.from(word.letters);
      let done = false;
      for (let attempt = 0; attempt < 900 && !done; attempt++) {
        const order = shuffle(dirs, seed + wi * 131 + attempt);
        const dir = order[0];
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
        placed.push({ id: word.id, path });
        done = true;
      }
    });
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
      s += '<button type="button" class="game-ch' + (path.indexOf(i) >= 0 ? ' on' : '') + '" data-act="gameTap" data-i="' + i + '">' + esc(ch) + '</button>';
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

  function crossHtml() {
    const lv = levelOf('cross', level);
    const lang = readS().lang || 'en';
    const traceHint = lang === 'fr' ? 'Faites glisser votre doigt sur les lettres pour former chaque mot.' : lang === 'ar' ? 'اسحب إصبعك فوق الحروف لتكوين كل كلمة.' : 'Drag across the letters to trace each word.';
    const w = lv.w || 6, h = lv.h || 6;
    const map = {};
    if (lv.grid) {
      lv.grid.forEach((row, r) => row.forEach((letter, c) => { map[r + ',' + c] = letter; }));
    } else {
      (lv.words || []).forEach(p => {
        const wd = wordById(p.id);
        if (!wd) return;
        for (let k = 0; k < wd.letters.length; k++) {
          const r = p.dir === 'v' ? p.r + k : p.r;
          const c = p.dir === 'h' ? p.c + k : p.c;
          map[r + ',' + c] = wd.letters[k];
        }
      });
    }
    let s = barHtml();
    s += '<p class="note">' + esc(t('gameCrossPlay')) + ' · ' + esc(traceHint) + (lv.grid ? ' · ' + nA(found.length) + ' / ' + nA(lv.words.length) + ' words' : '') + '</p>';
    s += '<div class="game-grid game-trace-grid' + (lv.grid ? ' word-search' : '') + '" role="group" aria-label="Trace the Arabic words" style="grid-template-columns:repeat(' + w + ',minmax(0,1fr))">';
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const key = r + ',' + c;
        if (!map[key]) { s += '<i class="off" aria-hidden="true"></i>'; continue; }
        const used = (lv.words || []).some(p => found.indexOf(p.id) >= 0 && (
          p.path ? p.path.indexOf(key) >= 0 : (() => {
            const wd = wordById(p.id); if (!wd) return false;
            for (let k = 0; k < wd.letters.length; k++) {
              const rr = p.dir === 'v' ? p.r + k : p.r;
              const cc = p.dir === 'h' ? p.c + k : p.c;
              if (rr + ',' + cc === key) return true;
            }
            return false;
          })()
        ));
        s += '<button type="button" class="game-cell' + (used ? ' ok' : '') + '" data-trace-cell data-k="' + key + '" aria-label="Arabic letter ' + esc(map[key]) + '">' + esc(map[key]) + '</button>';
      }
    }
    s += '</div><div class="game-found">';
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
      s += '<button type="button" class="game-ch' + (puzzlePath.indexOf(i) >= 0 ? ' on' : '') + '" data-act="gamePuz" data-i="' + i + '">' + esc(ch) + '</button>';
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
    else if (kind === 'cross') el.innerHTML = crossHtml();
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

  function tryCrossTrace(keys) {
    const lv = levelOf('cross', level);
    const traced = keys.map(k => {
      const cell = document.querySelector('.game-trace-grid [data-k="' + k + '"]');
      return cell ? cell.textContent : '';
    }).join('');
    const hit = (lv.words || []).map(p => wordById(p.id)).find(w => {
      if (!w) return false;
      return w.letters === traced || w.letters === Array.from(traced).reverse().join('');
    });
    if (!hit || found.indexOf(hit.id) >= 0) return;
    found.push(hit.id);
    if (found.length >= (lv.words || []).length) markSolved();
    else paint();
  }

  function cellKeyFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest ? el.closest('.game-trace-grid [data-trace-cell]') : null;
    return cell && cell.dataset.k;
  }

  function updateCrossGesture(key) {
    if (!key || crossGesture.indexOf(key) >= 0) return;
    const append = (cellKey) => {
      if (crossGesture.indexOf(cellKey) < 0) crossGesture.push(cellKey);
    };
    if (crossGesture.length) {
      const [r0, c0] = crossGesture[crossGesture.length - 1].split(',').map(Number);
      const [r1, c1] = key.split(',').map(Number);
      // Pointer events can skip cells when a finger moves quickly. Fill the
      // straight path between sampled cells so tracing remains continuous.
      let x0 = c0, y0 = r0, x1 = c1, y1 = r1;
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let error = dx + dy;
      while (x0 !== x1 || y0 !== y1) {
        const twice = 2 * error;
        if (twice >= dy) { error += dy; x0 += sx; }
        if (twice <= dx) { error += dx; y0 += sy; }
        const next = y0 + ',' + x0;
        append(next);
      }
    } else append(key);
    document.querySelectorAll('.game-trace-grid [data-trace-cell]').forEach(cell => {
      cell.classList.toggle('trace', crossGesture.indexOf(cell.dataset.k) >= 0);
    });
  }

  function finishCrossGesture() {
    if (crossPointerId === null) return;
    const keys = crossGesture.slice();
    crossPointerId = null;
    crossGesture = [];
    document.querySelectorAll('.game-trace-grid .trace').forEach(cell => cell.classList.remove('trace'));
    if (keys.length > 1 && kind === 'cross' && !won) tryCrossTrace(keys);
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
      updateCrossGesture(cellKeyFromPoint(event.clientX, event.clientY));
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
