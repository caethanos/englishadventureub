// Gera /version.json durante o build do Netlify. Só variáveis públicas de build; nenhum segredo.
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const sh = c => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return null; } };
const e = process.env;
const v = {
  commit: e.COMMIT_REF || sh('git rev-parse HEAD') || 'unknown',
  branch: e.BRANCH || sh('git rev-parse --abbrev-ref HEAD') || 'unknown',
  deploy_id: e.DEPLOY_ID || null,
  context: e.CONTEXT || null, // production | deploy-preview | branch-deploy
  built_at_utc: new Date().toISOString(),
};
v.short = String(v.commit).slice(0, 7);
writeFileSync('version.json', JSON.stringify(v, null, 2) + '\n');
console.log('version.json', JSON.stringify(v));
