import { describe, expect, it } from 'vitest';
import { answer, back, skip, start } from '@aster/flow';
import { demoQuestionnaire as q, demoRuleSet as rs } from '@aster/content';

const now = '2026-12-14T09:00:00.000Z';
const init = { animalId: 'nuage', species: 'dog' as const, category: 'peau_oreilles', now };

describe('orchestration questionnaire + sécurité', () => {
  it('un signe d’urgence interrompt immédiatement le parcours', () => {
    const r = answer(q, rs, start(q, rs, init).session, 'signes_urgence', { type: 'choices', optionIds: ['ventre'] }, now);
    expect(r.safety.interrupt).toBe(true);
    expect(r.session.status).toBe('interrupted');
    expect(r.session.interruption?.reason).toBe('signe_vital_declare');
    expect(r.session.answers.signes_urgence).toBeDefined();
  });
  it('« Je me suis trompé(e) » : retour à la question de sécurité', () => {
    const r = answer(q, rs, start(q, rs, init).session, 'signes_urgence', { type: 'choices', optionIds: ['accident'] }, now);
    const b = back(q, rs, r.session, now);
    expect(b.session.status).toBe('in_progress');
    expect(b.session.current).toBe('signes_urgence');
    expect(b.safety.interrupt).toBe(false);
  });
  it('« Je ne sais pas » : le parcours continue, vigilance conservée jusqu’à la fin', () => {
    let r = answer(q, rs, start(q, rs, init).session, 'signes_urgence', { type: 'unknown' }, now);
    expect(r.session.status).toBe('in_progress');
    expect(r.safety.level).toBe('vigilance');
    r = answer(q, rs, r.session, 'apparition', { type: 'choice', optionId: 'aujourdhui' }, now);
    r = answer(q, rs, r.session, 'evolution', { type: 'choice', optionId: 'pareil' }, now);
    r = answer(q, rs, r.session, 'oreilles_mouillees', { type: 'yesno', value: 'no' }, now);
    r = skip(q, rs, r.session, 'complement', now);
    expect(r.session.status).toBe('completed');
    expect(r.safety.level).toBe('vigilance');
  });
  it('un fait repéré par l’IA demande confirmation, sans interrompre', () => {
    const r = start(q, rs, init, { ai: [{ key: 'signe.ingestion_toxique', source: 'ai', certainty: 'confirmed' }] });
    expect(r.session.status).toBe('in_progress');
    expect(r.safety.triggered[0]?.needsConfirmation).toBe(true);
  });
});
