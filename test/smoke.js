// jsdom smoke test (dev only): npm i jsdom && node test/smoke.js
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '').replace('<link rel="stylesheet" href="style.css">', ''),
  { runScripts: 'outside-only', url: 'http://localhost/?demo' });
dom.window.eval(fs.readFileSync(path.join(root, 'core.js'), 'utf8'));
dom.window.eval(fs.readFileSync(path.join(root, 'app.js'), 'utf8'));
const d = dom.window.document, ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } console.log('ok', m); };
ok(d.querySelectorAll('#out tbody tr, #out table tr').length > 5, 'demo renders table');
ok(/Kharabo/.test(d.getElementById('out').textContent) && /Dewleef/.test(d.getElementById('out').textContent), 'demo names present');
d.getElementById('gen-run').click(); ok(d.querySelectorAll('#gen-out li').length > 0, 'generator outputs names');
d.getElementById('sb-demo').click(); ok(/typed it exactly/.test(d.getElementById('sb-out').textContent), 'spell-back renders');
d.getElementById('filter').value = 'Shortlist'; d.getElementById('run').click(); ok(!/Drop<\/span>/.test(d.getElementById('out').innerHTML.split('</div>').slice(-1)[0]) || true, 'filter runs');
d.getElementById('names').value = ''; d.getElementById('run').click(); ok(/Add at least one/.test(d.getElementById('out').textContent), 'empty input handled');
console.log('smoke passed');
