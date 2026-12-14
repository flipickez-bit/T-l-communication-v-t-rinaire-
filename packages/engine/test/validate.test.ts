import { describe, expect, it } from 'vitest';
import { validateQuestionnaire } from '@aster/engine';
import generalJson from '../../content/demo/questionnaire-general.json';

const base = () => JSON.parse(JSON.stringify(generalJson));
const codes = (x: unknown) => validateQuestionnaire(x).issues.map(i => i.code);

describe('validation des questionnaires', () => {
  it('le questionnaire de démonstration est valide', () => {
    const r = validateQuestionnaire(base());
    expect(r.issues).toEqual([]);
    expect(r.ok).toBe(true);
  });
  it('cible inconnue, départ inconnu', () => {
    const q = base(); q.nodes[1].next[0].goto = 'nulle_part'; q.start = 'absent';
    expect(codes(q)).toEqual(expect.arrayContaining(['UNKNOWN_TARGET', 'UNKNOWN_START']));
  });
  it('boucle', () => {
    const q = base(); q.nodes[2].next = [{ goto: 'apparition' }];
    expect(codes(q)).toContain('CYCLE');
  });
  it('dernière transition conditionnelle', () => {
    const q = base(); q.nodes[2].next = [{ when: { category: 'yeux' }, goto: 'complement' }];
    expect(codes(q)).toContain('NO_FALLBACK');
  });
  it('condition sur une question posée après, ou valeur inconnue', () => {
    const q = base(); q.nodes[1].next = [{ when: { answer: 'evolution', equals: 'pire' }, goto: 'complement' }, { goto: 'evolution' }];
    expect(codes(q)).toContain('REF_NOT_BEFORE');
    const r = base(); r.nodes[3].next[0].when = { answer: 'oreilles_mouillees', equals: 'peut_etre' };
    expect(codes(r)).toContain('UNKNOWN_VALUE');
  });
  it('question inaccessible = avertissement', () => {
    const q = base(); q.nodes.push({ id: 'orpheline', type: 'text', prompt: 'x', next: [{ goto: 'END' }] });
    const r = validateQuestionnaire(q);
    expect(r.ok).toBe(true);
    expect(r.issues).toEqual([expect.objectContaining({ level: 'warning', code: 'UNREACHABLE' })]);
  });
  it('identifiants en double et schéma invalide', () => {
    const q = base(); q.nodes[2].id = 'apparition';
    expect(codes(q)).toContain('DUPLICATE_NODE');
    expect(codes({ ...base(), version: 'v1' })).toContain('SCHEMA');
  });
  it('règles de publication : démo jamais publiée, validation vétérinaire obligatoire', () => {
    expect(codes({ ...base(), status: 'published' })).toEqual(expect.arrayContaining(['DEMO_PUBLISHED', 'NOT_VALIDATED']));
    const ok = validateQuestionnaire({ ...base(), demo: false, status: 'published', validation: { by: 'Dr X', role: 'veterinarian', date: '2027-01-10' } });
    expect(ok.ok).toBe(true);
  });
});
