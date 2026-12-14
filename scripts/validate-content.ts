/** Valide tous les questionnaires et jeux de règles de packages/content (à lancer avant toute publication). */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateQuestionnaire } from '@aster/engine';
import { validateRuleSet } from '@aster/safety';

const root = join(import.meta.dirname, '..', 'packages', 'content');
let errors = 0;
for (const dir of ['demo', 'published'].map(d => join(root, d))) {
  let files: string[] = [];
  try { files = readdirSync(dir).filter(f => f.endsWith('.json')); } catch { continue; }
  for (const f of files) {
    const data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const r = 'rules' in data ? validateRuleSet(data) : validateQuestionnaire(data);
    const tag = data.demo ? ' [DÉMO — non validé]' : '';
    console.log(`${r.ok ? '✓' : '✗'} ${f}${tag}`);
    for (const i of r.issues) { console.log(`   ${i.level === 'error' ? 'ERREUR' : 'avertissement'} ${i.code} : ${i.message}`); if (i.level === 'error') errors++; }
  }
}
process.exit(errors ? 1 : 0);
