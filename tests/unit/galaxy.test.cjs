const { test } = require('node:test');
const assert = require('node:assert/strict');
const { model, after } = require('../../js/galaxy.js');

test('a constelação mantém posições estáveis ao concluir e trocar de atividade', () => {
  const a = model([false, false, false], 0);
  const b = model([true, false, true], 1);
  assert.deepEqual(a.stars.map(({x,y}) => [x,y]), b.stars.map(({x,y}) => [x,y]));
  assert.equal(b.done, 2);
  assert.equal(b.stars[1].active, true);
  assert.deepEqual(b.stars.map(x => x.state), ['done', 'pending', 'done']);
});

test('trilhas longas agrupam posições preservando contagem exata e estado parcial', () => {
  const entries = Array.from({ length: 101 }, (_, i) => i % 2 === 0);
  const m = model(entries, 100);
  assert.equal(m.total, 101);
  assert.equal(m.done, 51);
  assert.equal(m.stars.length, 24);
  assert.equal(m.stars.reduce((a,s) => a + s.completed,0), 51);
  assert.equal(m.stars.reduce((a,s) => a + s.size,0), 101);
  assert.ok(m.stars.every(s => s.state === 'partial'));
  assert.equal(m.stars.filter(s => s.active).length, 1);
  assert.equal(m.stars.at(-1).active, true);
});

test('sem atividades ou seleção a camada é segura', () => {
  assert.deepEqual(model([], 0), { total: 0, done: 0, stars: [] });
  assert.equal(model([true], -1).stars[0].active, false);
  assert.doesNotThrow(() => after(null, [true], {}));
});

test('reprovar tentativa posterior não modifica resultados já concluídos fornecidos pela plataforma', () => {
  const prior = [true, false];
  const snapshot = prior.slice();
  model(prior, 0);
  assert.deepEqual(prior, snapshot);
});
