const test = require('node:test'); const assert = require('node:assert');
const N = require('../core.js');

test('syllables', () => { assert.equal(N.syllables('coffee'), 2); assert.equal(N.syllables('Lumora'), 3); assert.equal(N.syllables('make'), 1); assert.equal(N.syllables(''), 0); });
test('lev', () => { assert.equal(N.lev('kitten', 'sitting'), 3); assert.equal(N.lev('', 'abc'), 3); assert.equal(N.lev('same', 'same'), 0); });
test('phonetic key collides on spelling variants', () => { assert.equal(N.phoneticKey('Kofi'), N.phoneticKey('Cophy')); assert.notEqual(N.phoneticKey('Lumora'), N.phoneticKey('Zenith')); });
test('similarity high for lookalikes, low for unrelated', () => {
  assert.ok(N.similarity('Starbucks', 'Starbuks') > 0.85); assert.ok(N.similarity('Lumora', 'Garuda') < 0.5); assert.equal(N.similarity('a', ''), 0);
});
test('pronounceability penalises consonant runs', () => { assert.ok(N.pronounceability('Strngth').score < N.pronounceability('Lumora').score); assert.equal(N.pronounceability('').score, 0); });
test('spellability penalises ph, digits', () => { assert.ok(N.spellability('Phoenyx2').score < N.spellability('Lumora').score); });
test('length score peaks 5-8', () => { assert.equal(N.lengthScore('Lumora'), 100); assert.ok(N.lengthScore('Ab') < 30); assert.ok(N.lengthScore('Averylongbrandnameindeed') <= 30); });
test('handle score penalises symbols and digits', () => { assert.equal(N.handleScore('Lumora').score, 100); assert.ok(N.handleScore('Lu-mora 9').score < 60); });
test('classify with category lexicon', () => {
  assert.equal(N.classify('Coffee', 'coffee').type, 'Descriptive'); assert.equal(N.classify('Brewly', 'coffee').type, 'Suggestive');
  assert.equal(N.classify('Lumora', 'coffee').type, 'Coined or arbitrary');
});
test('cultural flags', () => {
  assert.equal(N.culturalFlags('Kharabo').length, 1); assert.equal(N.culturalFlags('Lumora').length, 0); assert.equal(N.culturalFlags('Sastaly')[0].lang, 'Hindi');
});
test('rivalCheck finds closest', () => {
  const r = N.rivalCheck('Blue Tokai', ['Blue Tokay', 'Sleepy Owl']); assert.equal(r.closest, 'Blue Tokay'); assert.ok(r.score < 40);
  assert.equal(N.rivalCheck('Lumora', []).score, 100);
});
test('exact clash is dropped', () => { const e = N.evaluate('Sleepy Owl', { rivals: ['sleepy owl'] }); assert.equal(e.verdict, 'Drop'); assert.equal(e.rivalSimilarity, 100); });
test('good coined name is shortlisted', () => { const e = N.evaluate('Lumora', { category: 'skincare', rivals: ['Minimalist', 'Plum'] }); assert.equal(e.verdict, 'Shortlist'); assert.ok(e.score >= 75); });
test('negative meaning blocks shortlist', () => { const e = N.evaluate('Kharabo', { rivals: [] }); assert.notEqual(e.verdict, 'Shortlist'); assert.ok(e.reasons.some(r => /bad/.test(r))); });
test('parseNames dedupes and trims', () => { assert.deepEqual(N.parseNames('Lumora\n lumora ,Zenia;;  \n!!!'), ['Lumora', 'Zenia']); });
test('rank sorts descending', () => { const r = N.rank(['Strngth', 'Lumora', 'Coffee'], { category: 'coffee' }); for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].score >= r[i].score); assert.equal(r[0].name, 'Lumora'); });
test('generate is reproducible and unique', () => { const a = N.generate(10, 7), b = N.generate(10, 7); assert.deepEqual(a, b); assert.equal(new Set(a).size, 10); assert.notDeepEqual(a, N.generate(10, 8)); });
test('generate respects minScore', () => { N.generate(8, 3, { minScore: 70 }).forEach(n => assert.ok(N.evaluate(n, {}).score >= 70)); });
test('spellBack accuracy', () => {
  const r = N.spellBack('Lumora', ['Lumora', 'lumora', 'Lumorah', 'Loomora', 'Lumora', '']);
  assert.equal(r.responses, 5); assert.equal(r.exact, 3); assert.equal(r.accuracy, 60); assert.equal(r.oneLetterOff, 1); assert.ok(r.ci[0] < 60 && r.ci[1] > 60);
  assert.equal(N.spellBack('x', []).accuracy, 0);
});
test('exports', () => {
  const rows = N.rank(['Lumora', 'Zen, "x"'], { rivals: [] }); const csv = N.toCSV(rows); assert.equal(csv.split('\n').length, 3); assert.ok(csv.startsWith('name,score'));
  const md = N.toMarkdown(rows, { category: 'skincare', rivals: [] }); assert.ok(md.includes('| 1 |')); assert.ok(md.includes('not legal advice') || md.includes('Not legal advice'));
});
test('unpronounceable or descriptive names are not shortlisted', () => {
  assert.notEqual(N.evaluate('Strngth', {}).verdict, 'Shortlist');
  const e = N.evaluate('Skin Care Co', { category: 'skincare' }); assert.equal(e.type, 'Descriptive'); assert.notEqual(e.verdict, 'Shortlist');
});
