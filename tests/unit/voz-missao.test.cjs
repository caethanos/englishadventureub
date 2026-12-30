/* A lista de textos da voz gravada precisa acompanhar o que a trilha da missão fala. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.join(__dirname, '..', '..');

test('todo texto falado na missão está na lista da voz', () => {
  const src = fs.readFileSync(path.join(root, 'missao/missao.js'), 'utf8');
  const code = src.slice(src.indexOf('const com='), src.indexOf('const $=i=>')).split('\n').filter(l => !l.startsWith('document.')).join('\n');
  const weeks = vm.runInNewContext('(nome=>{' + code + ';return W})')('NOME');
  const list = JSON.parse(fs.readFileSync(path.join(root, 'tools/textos_missao.json'), 'utf8'));
  const clean = l => l.replace(/ \/.*/, '').replace(/…/g, '').trim();
  const spoken = weeks.flatMap(w => [...w.text, ...w.say, ...w.days.flatMap(d => d.x.flatMap(x => x[2]))]).map(clean).filter(x => x && !x.includes('NOME'));
  assert.deepEqual([...new Set(spoken)].filter(x => !list.textos.includes(x)), []);
  assert.deepEqual([...new Set(weeks.flatMap(w => w.pairs.flat()))].filter(x => !list.pares.includes(x)), []);
});
