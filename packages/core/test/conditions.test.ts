import { describe, expect, it } from 'vitest';
import { evaluate, referencedAnswers, ConditionSchema, type EvalContext } from '@aster/core';

const ctx: EvalContext = {
  species: 'dog', category: 'peau_oreilles',
  answers: { a: { type: 'choice', optionId: 'x' }, b: { type: 'choices', optionIds: ['p', 'q'] }, c: { type: 'yesno', value: 'yes' }, d: { type: 'unknown' } },
  facts: [{ key: 'f.ok', source: 'answer', certainty: 'confirmed' }, { key: 'f.ai', source: 'ai', certainty: 'confirmed' }, { key: 'f.doute', source: 'answer', certainty: 'uncertain' }]
};
const ev = (c: Parameters<typeof evaluate>[0]) => evaluate(c, ctx).result;

describe('conditions', () => {
  it('réponses', () => {
    expect(ev({ answer: 'a', equals: 'x' })).toBe(true);
    expect(ev({ answer: 'a', equals: 'y' })).toBe(false);
    expect(ev({ answer: 'c', equals: 'yes' })).toBe(true);
    expect(ev({ answer: 'b', includes: 'q' })).toBe(true);
    expect(ev({ answer: 'b', includes: 'z' })).toBe(false);
    expect(ev({ answer: 'd', is: 'unknown' })).toBe(true);
    expect(ev({ answer: 'a', is: 'unknown' })).toBe(false);
    expect(ev({ answer: 'zz', is: 'answered' })).toBe(false);
  });
  it('espèce, catégorie, logique', () => {
    expect(ev({ species: 'cat' })).toBe(false);
    expect(ev({ category: 'peau_oreilles' })).toBe(true);
    expect(ev({ all: [{ species: 'dog' }, { not: { category: 'yeux' } }] })).toBe(true);
    expect(ev({ any: [{ species: 'cat' }, { answer: 'a', equals: 'y' }] })).toBe(false);
  });
  it('faits : certitude et source, avec traçabilité', () => {
    expect(ev({ fact: 'f.doute', certainty: 'confirmed' })).toBe(false);
    expect(ev({ fact: 'f.doute' })).toBe(true);
    expect(ev({ fact: 'f.ai', source: 'answer' })).toBe(false);
    const t = evaluate({ any: [{ fact: 'f.ok' }, { fact: 'absent' }] }, ctx);
    expect(t.matchedFacts.map(f => f.key)).toEqual(['f.ok']);
  });
  it('schéma et références', () => {
    expect(ConditionSchema.safeParse({ all: [{ answer: 'a', equals: 'x' }] }).success).toBe(true);
    expect(ConditionSchema.safeParse({ answer: 'a', equals: 'x', extra: 1 }).success).toBe(false);
    expect(referencedAnswers({ all: [{ answer: 'a', equals: 'x' }, { not: { answer: 'b', is: 'answered' } }] })).toEqual([{ nodeId: 'a', value: 'x' }, { nodeId: 'b' }]);
  });
});
