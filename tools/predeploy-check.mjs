#!/usr/bin/env node
/* Porta de qualidade antes de publicar (roda no build da Netlify): se algo crítico falhar, o build falha e a versão NÃO vai ao ar.
   Só usa o Node. Verifica: JSON do conteúdo, JavaScript sem erro de sintaxe, IDs duplicados e referências quebradas no index.html,
   chave do Supabase com papel "anon"/publicável, e padrões de credenciais no código. */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
const bad = [], ok = n => console.log('ok  ', n);
const fail = (area, msg) => { bad.push(`${area}: ${msg}`); console.error('FALHA', area, '-', msg); };
const read = f => readFileSync(f, 'utf8');

// 1) conteúdo em JSON válido
for (const f of ['content/skills.json', 'content/tracks.json', 'audio/voz/manifest.json']) {
  try { JSON.parse(read(f)); ok(f); } catch (e) { fail('json', `${f}: ${e.message}`); }
}
// 2) JavaScript compila
for (const f of readdirSync('js').filter(x => x.endsWith('.js'))) {
  try { new vm.Script(read(join('js', f)), { filename: f }); } catch (e) { fail('js', `${f}: ${e.message}`); }
}
ok('js/*.js compilam');
// 3) index.html: IDs duplicados e arquivos referenciados
const html = read('index.html');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), seen = new Set();
for (const i of ids) { if (seen.has(i)) fail('html', `id duplicado: ${i}`); seen.add(i); }
for (const m of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
  const r = m[1]; if (/^(https?:|mailto:|data:|tel:)/.test(r)) continue;
  if (!existsSync(r.startsWith('/') ? r.slice(1) : r)) fail('html', `arquivo referenciado não existe: ${r}`);
}
if (!/<html[^>]*\slang=/.test(html)) fail('a11y', 'tag <html> sem lang');
if (!/<meta[^>]+name="viewport"/.test(html)) fail('html', 'sem meta viewport');
ok('index.html (ids, referências, lang, viewport)');
// 4) credenciais
const cfg = read('js/config.js'), key = (cfg.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1] || '';
if (!key) fail('config', 'SUPABASE_ANON_KEY ausente');
else if (key.startsWith('eyJ')) { try { const role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role; if (role !== 'anon') fail('segredo', `a chave no config.js tem role=${role}; só "anon" pode ir ao navegador`); } catch { fail('config', 'JWT ilegível'); } }
else if (!key.startsWith('sb_publishable_')) fail('segredo', 'a chave no config.js não é publicável (sb_publishable_…)');
const RX = [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsb_secret_[\w-]{16,}/, /\b(?:ghp|gho|ghu|ghs|github_pat)_\w{20,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bnfp_\w{20,}/, /\bsk[_-](?:live|proj|ant)[_-]\w{20,}/];
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? (['.git', 'node_modules', 'tests'].includes(n) ? [] : walk(p)) : [p]; });
for (const f of walk('.').filter(x => /\.(js|json|html|css|toml|mjs|py|md|sql)$/.test(x) && !x.endsWith('scan-secrets.py') && !x.endsWith('predeploy-check.mjs'))) {
  const t = read(f); for (const r of RX) if (r.test(t)) fail('segredo', `padrão de credencial em ${f}`);
}
ok('credenciais');
if (bad.length) { console.error(`\n${bad.length} problema(s) crítico(s). Publicação bloqueada.`); process.exit(1); }
console.log('\nPré-publicação aprovada.');
