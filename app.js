(function () {
  var N = window.NameLab, $ = function (id) { return document.getElementById(id); };
  var DEMO_NAMES = ['Lumora', 'Dewly', 'Glowmantra', 'Skinara', 'Kharabo', 'Phloria', 'Verisa', 'Dewleef', 'Strngth', 'Zenia', 'Skin Care Co', 'Sasta Glow'];
  var DEMO_RIVALS = ['Dewleaf', 'Glowmanti', 'Plumeria Labs', 'Veritas Skin', 'Skinwell'];
  var DEMO_SPELL = ['Lumora', 'Lumora', 'Loomora', 'Lumorah', 'Lumora', 'Lumura', 'Lumora', 'lumora', 'Loomora', 'Lumora', 'Lumora', 'Lumorra', 'Lumora', 'Lumora', 'Lumora', 'Lumora', 'Loomora', 'Lumora', 'Lumora', 'Lumora'];
  var rows = [];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  N.CATEGORIES.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o); });
  $('cat').value = 'skincare';
  Array.prototype.forEach.call(document.querySelectorAll('nav button'), function (b) {
    b.onclick = function () {
      Array.prototype.forEach.call(document.querySelectorAll('nav button,.tab'), function (e) { e.classList.remove('on'); });
      b.classList.add('on'); $(b.dataset.tab).classList.add('on');
    };
  });
  $('wt').innerHTML = '<tr><th>Factor</th><th>Weight</th></tr>' + Object.keys(N.WEIGHTS).map(function (k) { return '<tr><td>' + k + '</td><td>' + Math.round(N.WEIGHTS[k] * 100) + '%</td></tr>'; }).join('');
  function ctx() { return { category: $('cat').value, rivals: N.parseNames($('rivals').value) }; }
  function bar(v) { return '<div class="bar" title="' + v + '"><i style="width:' + v + '%"></i></div>'; }
  function render() {
    var c = ctx(), names = N.parseNames($('names').value), f = $('filter').value;
    if (!names.length) { $('out').innerHTML = '<p class="err">Add at least one name.</p>'; return; }
    rows = N.rank(names, c);
    var shown = rows.filter(function (r) { return f === 'all' || (f === 'Maybe' && r.verdict !== 'Drop') || (f === 'Shortlist' && r.verdict === 'Shortlist'); });
    var counts = { Shortlist: 0, Maybe: 0, Drop: 0 }; rows.forEach(function (r) { counts[r.verdict]++; });
    var h = '<p><b>' + rows.length + '</b> names: ' + counts.Shortlist + ' shortlist · ' + counts.Maybe + ' maybe · ' + counts.Drop + ' drop</p><div class="actions"><button id="csv">Download CSV</button><button id="md">Download Markdown</button></div>';
    h += '<table><tr><th>#</th><th>Name</th><th>Score</th><th>Verdict</th><th>Type</th><th>Why</th></tr>';
    shown.forEach(function (r, i) {
      h += '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.name) + '</b><br><span class="note">' + r.syllables + ' syl · @' + esc(r.handle) + '</span></td><td>' + r.score + bar(r.score) + '</td><td><span class="v ' + r.verdict + '">' + r.verdict + '</span></td><td>' + esc(r.type) + '</td><td>' + (r.reasons.length ? esc(r.reasons.slice(0, 4).join('; ')) : 'No issues found') + '</td></tr>';
    });
    $('out').innerHTML = h + '</table>';
    $('csv').onclick = function () { dl('names.csv', N.toCSV(rows), 'text/csv'); };
    $('md').onclick = function () { dl('names.md', N.toMarkdown(rows, c), 'text/markdown'); };
  }
  function dl(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; a.click(); }
  function demo() { $('names').value = DEMO_NAMES.join('\n'); $('rivals').value = DEMO_RIVALS.join('\n'); $('cat').value = 'skincare'; render(); }
  $('run').onclick = render; $('sample').onclick = demo; $('filter').onchange = function () { if (rows.length) render(); };
  var generated = [];
  $('gen-run').onclick = function () {
    var n = Math.min(40, Math.max(1, +$('gn').value || 12));
    generated = N.generate(n, +$('gs').value || 42, { minScore: +$('gm').value || 0, category: $('cat').value, rivals: N.parseNames($('rivals').value) });
    $('gen-out').innerHTML = generated.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('');
  };
  $('gen-add').onclick = function () { if (generated.length) { $('names').value = ($('names').value.trim() + '\n' + generated.join('\n')).trim(); render(); document.querySelector('[data-tab=screen]').click(); } };
  $('sb-demo').onclick = function () { $('sb-name').value = 'Lumora'; $('sb-resp').value = DEMO_SPELL.join('\n'); $('sb-run').click(); };
  $('sb-run').onclick = function () {
    var r = N.spellBack($('sb-name').value, $('sb-resp').value.split('\n'));
    if (!r.responses) { $('sb-out').innerHTML = '<p class="err">Paste at least one response.</p>'; return; }
    $('sb-out').innerHTML = '<h3>' + r.accuracy + '% typed it exactly (' + r.exact + '/' + r.responses + ', 95% range ' + r.ci[0] + '–' + r.ci[1] + '%)</h3><p>' + r.oneLetterOff + ' were one letter off.</p>' +
      (r.topMisspellings.length ? '<p>Common misspellings: ' + r.topMisspellings.map(function (m) { return esc(m.spelling) + ' ×' + m.count; }).join(', ') + '</p>' : '') +
      '<p class="note">' + (r.accuracy >= 70 ? 'Looks safe to say aloud.' : 'Risky: expect mistyped URLs and searches.') + (r.responses < 20 ? ' Small sample, treat as directional.' : '') + '</p>';
  };
  if (location.search.indexOf('demo') !== -1) demo();
})();
