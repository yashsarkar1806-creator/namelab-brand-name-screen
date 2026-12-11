/* NameLab core: heuristic brand-name screening. No network, no dependencies.
   Heuristics only: NOT legal advice and NOT a trademark search. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NameLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VOWELS = 'aeiouy';
  // Small illustrative lexicon per category: words that make a name descriptive (weaker as a brand).
  var CATEGORY_WORDS = {
    coffee: ['coffee', 'brew', 'bean', 'roast', 'cafe', 'espresso', 'latte', 'cup'],
    skincare: ['skin', 'glow', 'derm', 'serum', 'cream', 'care', 'beauty', 'face', 'botanic'],
    snacks: ['snack', 'crunch', 'munch', 'bite', 'chip', 'nut', 'treat', 'food'],
    saas: ['soft', 'cloud', 'data', 'flow', 'hub', 'stack', 'app', 'suite', 'ops', 'sync'],
    fintech: ['pay', 'cash', 'coin', 'bank', 'fund', 'credit', 'wallet', 'money', 'loan'],
    fitness: ['fit', 'gym', 'muscle', 'power', 'sport', 'lift', 'train', 'active']
  };
  // Tiny, illustrative list of negative or awkward meanings. Not exhaustive: always ask native speakers.
  var NEGATIVE = [
    { w: 'fail', lang: 'English', mean: 'fail' }, { w: 'dead', lang: 'English', mean: 'dead' },
    { w: 'cheap', lang: 'English', mean: 'cheap (hurts premium positioning)' }, { w: 'rot', lang: 'English', mean: 'rot' },
    { w: 'ill', lang: 'English', mean: 'sick' }, { w: 'bad', lang: 'English', mean: 'bad' },
    { w: 'kharab', lang: 'Hindi', mean: 'bad / spoiled' }, { w: 'dhoka', lang: 'Hindi', mean: 'cheat / betrayal' },
    { w: 'ganda', lang: 'Hindi', mean: 'dirty' }, { w: 'bakwas', lang: 'Hindi', mean: 'nonsense' },
    { w: 'sasta', lang: 'Hindi', mean: 'cheap (hurts premium positioning)' }, { w: 'bimar', lang: 'Hindi', mean: 'sick' },
    { w: 'mota', lang: 'Hindi', mean: 'fat' }
  ];
  var MARKETS = { IN: 'India', AU: 'Australia', US: 'United States' };
  var WEIGHTS = { pronounce: 0.2, spell: 0.2, length: 0.1, handle: 0.1, distinct: 0.2, rivals: 0.2 };

  function clean(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function syllables(name) {
    var s = clean(name).replace(/[0-9]/g, '');
    if (!s) return 0;
    var groups = s.match(/[aeiouy]+/g) || [];
    var n = groups.length;
    if (/[^aeiouy]e$/.test(s) && !/(le|ye)$/.test(s) && n > 1) n--;
    return Math.max(1, n);
  }

  function lev(a, b) {
    var m = a.length, n = b.length, prev = [], cur, i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }

  // Rough sound-alike key: collapses common spelling variants so "Kofi" and "Coffee" collide.
  function phoneticKey(name) {
    var s = clean(name).replace(/[0-9]/g, '');
    s = s.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/kn/g, 'n').replace(/wr/g, 'r')
      .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks')
      .replace(/z/g, 's').replace(/(.)\1+/g, '$1').replace(/(ee|ea|ie|y$)/g, 'i').replace(/h/g, '');
    return s.charAt(0) + s.slice(1).replace(/[aeiouy]/g, '');
  }

  function similarity(a, b) {
    var x = clean(a), y = clean(b);
    if (!x || !y) return 0;
    var spell = 1 - lev(x, y) / Math.max(x.length, y.length);
    var px = phoneticKey(x), py = phoneticKey(y);
    var sound = px === py ? 1 : 1 - lev(px, py) / Math.max(px.length, py.length, 1);
    var prefix = 0; while (prefix < Math.min(x.length, y.length) && x[prefix] === y[prefix]) prefix++;
    var pre = prefix >= 4 ? 0.1 : 0;
    return clamp(Math.max(spell, sound * 0.95) + pre, 0, 1);
  }

  function pronounceability(name) {
    var s = clean(name).replace(/[0-9]/g, ''), notes = [], score = 100;
    if (!s) return { score: 0, notes: ['empty'] };
    var vcount = (s.match(/[aeiouy]/g) || []).length, ratio = vcount / s.length;
    if (ratio < 0.28) { score -= 25; notes.push('very few vowels'); }
    var run = (s.match(/[^aeiouy]{4,}/g) || []);
    if (run.length) { score -= 20 * run.length; notes.push('hard consonant run "' + run[0] + '"'); }
    else if (/[^aeiouy]{3}/.test(s)) { score -= 8; notes.push('three consonants in a row'); }
    if (/[aeiou]{3,}/.test(s)) { score -= 12; notes.push('long vowel string'); }
    if (/(gh|ough|tch|ps|pn|mn)/.test(s)) { score -= 10; notes.push('tricky letter pair'); }
    if (syllables(s) > 4) { score -= 15; notes.push('more than four syllables'); }
    if (ratio > 0.3 && ratio < 0.6 && !notes.length) notes.push('balanced vowels and consonants');
    return { score: clamp(score, 0, 100), notes: notes };
  }

  function spellability(name) {
    var s = clean(name), notes = [], score = 100;
    var rules = [
      [/ph/, 12, 'ph can be spelled f'], [/ck/, 6, 'ck vs k'], [/(kn|wr|gn)/, 10, 'silent first letter'],
      [/c[eiy]/, 8, 'soft c can be heard as s'], [/(ee|ea|ie)/, 8, 'ee/ea/ie sound alike'],
      [/(ou|ow|au|aw)/, 6, 'vowel pair has many spellings'], [/(.)\1/, 8, 'double letter'],
      [/z|x|q/, 6, 'z/x/q often misspelt'], [/[0-9]/, 15, 'digits need spelling out'], [/[aeiou]y|y[aeiou]/, 4, 'y as vowel or consonant']
    ];
    rules.forEach(function (r) { if (r[0].test(s)) { score -= r[1]; notes.push(r[2]); } });
    return { score: clamp(score, 0, 100), notes: notes };
  }

  function lengthScore(name) {
    var n = clean(name).length;
    if (n >= 5 && n <= 8) return 100;
    if (n === 4 || n === 9) return 80;
    if (n === 3 || n === 10) return 60;
    if (n < 3) return 25;
    return clamp(60 - (n - 10) * 10, 10, 60);
  }

  function handleScore(raw) {
    var s = String(raw || '').trim(), notes = [], score = 100;
    if (/[^A-Za-z0-9]/.test(s)) { score -= 30; notes.push('contains spaces or symbols, so the handle drops them'); }
    if (/[0-9]/.test(s)) { score -= 25; notes.push('contains digits'); }
    if (clean(s).length > 12) { score -= 20; notes.push('long for a social handle'); }
    return { score: clamp(score, 0, 100), notes: notes };
  }

  function classify(name, category) {
    var s = clean(name), words = CATEGORY_WORDS[category] || [], hit = null;
    words.forEach(function (w) { if (!hit && s.indexOf(w) !== -1) hit = w; });
    if (hit) {
      var left = s;
      words.concat(['co', 'labs', 'lab', 'by', 'the', 'and', 'company', 'india', 'australia']).sort(function (a, b) { return b.length - a.length; })
        .forEach(function (w) { left = left.split(w).join(''); });
      return left.length <= 1 ? { type: 'Descriptive', score: 25, note: 'is mostly the word "' + hit + '"' }
        : { type: 'Suggestive', score: 60, note: 'hints at the category via "' + hit + '"' };
    }
    var vowelRatio = (s.match(/[aeiouy]/g) || []).length / Math.max(s.length, 1);
    var looksCoined = s.length >= 4 && !/^(the|my|our|best|top)/.test(s);
    return looksCoined ? { type: 'Coined or arbitrary', score: 90, note: 'no category words found (vowel ratio ' + vowelRatio.toFixed(2) + ')' }
      : { type: 'Generic', score: 40, note: 'short or generic opening' };
  }

  function culturalFlags(name) {
    var s = clean(name), flags = [];
    NEGATIVE.forEach(function (n) {
      if (s === n.w || s.indexOf(n.w) === 0 || s.slice(-n.w.length) === n.w && s.length > n.w.length)
        flags.push({ word: n.w, lang: n.lang, mean: n.mean });
    });
    return flags;
  }

  function rivalCheck(name, rivals) {
    var out = [];
    (rivals || []).forEach(function (r) {
      var sim = similarity(name, r);
      if (clean(name) === clean(r)) sim = 1;
      out.push({ rival: r, sim: sim });
    });
    out.sort(function (a, b) { return b.sim - a.sim; });
    var top = out[0] || { rival: null, sim: 0 };
    var score = clamp(Math.round(100 - Math.max(0, top.sim - 0.35) * 160), 0, 100);
    return { score: score, closest: top.rival, similarity: Math.round(top.sim * 100), all: out.slice(0, 3) };
  }

  function evaluate(name, opts) {
    opts = opts || {};
    var p = pronounceability(name), sp = spellability(name), len = lengthScore(name), h = handleScore(name);
    var cls = classify(name, opts.category), riv = rivalCheck(name, opts.rivals), flags = culturalFlags(name);
    var parts = { pronounce: p.score, spell: sp.score, length: len, handle: h.score, distinct: cls.score, rivals: riv.score };
    var total = 0; Object.keys(WEIGHTS).forEach(function (k) { total += parts[k] * WEIGHTS[k]; });
    total = Math.round(total - flags.length * 15);
    total = clamp(total, 0, 100);
    var verdict = total >= 75 && !flags.length && riv.similarity < 70 && p.score >= 70 && sp.score >= 60 && cls.type !== 'Descriptive' ? 'Shortlist' : total >= 55 && riv.similarity < 85 ? 'Maybe' : 'Drop';
    if (riv.similarity >= 85) verdict = 'Drop';
    var reasons = [];
    if (riv.similarity >= 60) reasons.push('Sounds or looks like "' + riv.closest + '" (' + riv.similarity + '% similar)');
    flags.forEach(function (f) { reasons.push('"' + f.word + '" means ' + f.mean + ' in ' + f.lang); });
    reasons = reasons.concat(p.notes, sp.notes, h.notes);
    if (cls.type === 'Descriptive') reasons.push('Descriptive names are hard to own or trademark');
    return {
      name: String(name).trim(), score: total, verdict: verdict, syllables: syllables(name), parts: parts,
      type: cls.type, typeNote: cls.note, closestRival: riv.closest, rivalSimilarity: riv.similarity, flags: flags, reasons: reasons,
      handle: clean(name), phonetic: phoneticKey(name)
    };
  }

  function parseNames(text) {
    var seen = {}, out = [];
    String(text || '').split(/[\n,;]+/).forEach(function (l) {
      var t = l.trim(); if (!t || seen[clean(t)]) return; if (!clean(t)) return; seen[clean(t)] = 1; out.push(t);
    });
    return out;
  }

  function rank(names, opts) {
    return names.map(function (n) { return evaluate(n, opts); }).sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); });
  }

  // Seeded RNG so generated lists are reproducible.
  function rng(seed) { var x = seed >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  var STARTS = ['lum', 'ver', 'kal', 'nor', 'sol', 'tal', 'mir', 'zen', 'arv', 'bel', 'cor', 'dov', 'eli', 'fen', 'gal', 'hav', 'ira', 'jov', 'kes', 'lyr', 'mav', 'nex', 'ori', 'pel', 'riv', 'sav', 'tev', 'uma', 'vol', 'wen'];
  var ENDS = ['a', 'o', 'ia', 'ora', 'ly', 'ar', 'is', 'eo', 'ino', 'ova', 'ex', 'ana', 'ito', 'ara'];
  function generate(count, seed, opts) {
    var r = rng(seed || 42), out = [], seen = {}, tries = 0;
    while (out.length < count && tries++ < 2000) {
      var n = STARTS[Math.floor(r() * STARTS.length)] + ENDS[Math.floor(r() * ENDS.length)];
      n = n.charAt(0).toUpperCase() + n.slice(1);
      if (seen[n]) continue; seen[n] = 1;
      if (opts && opts.minScore && evaluate(n, opts).score < opts.minScore) continue;
      out.push(n);
    }
    return out;
  }

  // Spell-back test: respondents hear the name read aloud and type it. Returns accuracy and common misspellings.
  function spellBack(name, responses) {
    var target = clean(name), total = 0, exact = 0, near = 0, wrong = {};
    (responses || []).forEach(function (r) {
      var t = clean(r); if (!t) return; total++;
      if (t === target) exact++;
      else { if (lev(t, target) === 1) near++; wrong[t] = (wrong[t] || 0) + 1; }
    });
    var top = Object.keys(wrong).sort(function (a, b) { return wrong[b] - wrong[a]; }).slice(0, 3).map(function (k) { return { spelling: k, count: wrong[k] }; });
    var p = total ? exact / total : 0;
    var z = 1.96, ph = p, n = total;
    var lo = n ? (ph + z * z / (2 * n) - z * Math.sqrt((ph * (1 - ph) + z * z / (4 * n)) / n)) / (1 + z * z / n) : 0;
    var hi = n ? (ph + z * z / (2 * n) + z * Math.sqrt((ph * (1 - ph) + z * z / (4 * n)) / n)) / (1 + z * z / n) : 0;
    return { name: name, responses: total, exact: exact, accuracy: Math.round(p * 100), ci: [Math.round(lo * 100), Math.round(hi * 100)], oneLetterOff: near, topMisspellings: top };
  }

  function toCSV(rows) {
    var head = ['name', 'score', 'verdict', 'type', 'syllables', 'closest_rival', 'rival_similarity_pct', 'issues'];
    function q(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [head.join(',')].concat(rows.map(function (r) {
      return [r.name, r.score, r.verdict, r.type, r.syllables, r.closestRival || '', r.rivalSimilarity, r.reasons.join(' | ')].map(q).join(',');
    })).join('\n');
  }

  function toMarkdown(rows, ctx) {
    ctx = ctx || {};
    var lines = ['# Brand name screen', '', 'Category: ' + (ctx.category || 'n/a') + ' · Rivals checked: ' + ((ctx.rivals || []).join(', ') || 'none'), '',
      '| Rank | Name | Score | Verdict | Type | Closest rival | Main issues |', '|---|---|---|---|---|---|---|'];
    rows.forEach(function (r, i) {
      lines.push('| ' + (i + 1) + ' | ' + r.name + ' | ' + r.score + ' | ' + r.verdict + ' | ' + r.type + ' | ' + (r.closestRival ? r.closestRival + ' (' + r.rivalSimilarity + '%)' : '-') + ' | ' + (r.reasons.slice(0, 3).join('; ') || '-') + ' |');
    });
    lines.push('', '_Heuristic screen only. Not legal advice or a trademark search: run an official register search and test with real people before committing._');
    return lines.join('\n');
  }

  return { clean: clean, syllables: syllables, lev: lev, phoneticKey: phoneticKey, similarity: similarity, pronounceability: pronounceability,
    spellability: spellability, lengthScore: lengthScore, handleScore: handleScore, classify: classify, culturalFlags: culturalFlags, rivalCheck: rivalCheck,
    evaluate: evaluate, parseNames: parseNames, rank: rank, generate: generate, spellBack: spellBack, toCSV: toCSV, toMarkdown: toMarkdown,
    CATEGORIES: Object.keys(CATEGORY_WORDS), WEIGHTS: WEIGHTS, MARKETS: MARKETS };
});
