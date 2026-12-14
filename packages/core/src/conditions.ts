import type { Condition, EvalContext, Fact } from './types';

export interface ConditionTrace {
  result: boolean;
  /** Faits ayant contribué à un résultat vrai (utile pour expliquer une alerte). */
  matchedFacts: Fact[];
}

function factMatches(f: Fact, c: Extract<Condition, { fact: string }>): boolean {
  if (f.key !== c.fact) return false;
  const cert = c.certainty ?? 'any';
  if (cert !== 'any' && f.certainty !== cert) return false;
  const src = c.source ?? 'any';
  if (src !== 'any' && f.source !== src) return false;
  return true;
}

/** Évalue une condition et renvoie les faits qui l'ont rendue vraie. Fonction pure. */
export function evaluate(cond: Condition, ctx: EvalContext): ConditionTrace {
  if ('all' in cond) {
    const parts = cond.all.map(c => evaluate(c, ctx));
    const ok = parts.every(p => p.result);
    return { result: ok, matchedFacts: ok ? parts.flatMap(p => p.matchedFacts) : [] };
  }
  if ('any' in cond) {
    const parts = cond.any.map(c => evaluate(c, ctx)).filter(p => p.result);
    return { result: parts.length > 0, matchedFacts: parts.flatMap(p => p.matchedFacts) };
  }
  if ('not' in cond) return { result: !evaluate(cond.not, ctx).result, matchedFacts: [] };
  if ('fact' in cond) {
    const m = ctx.facts.filter(f => factMatches(f, cond));
    return { result: m.length > 0, matchedFacts: m };
  }
  if ('species' in cond) return { result: ctx.species === cond.species, matchedFacts: [] };
  if ('category' in cond) return { result: ctx.category === cond.category, matchedFacts: [] };
  const a = ctx.answers[cond.answer];
  if ('is' in cond) {
    if (!a) return { result: false, matchedFacts: [] };
    return { result: cond.is === 'unknown' ? a.type === 'unknown' : true, matchedFacts: [] };
  }
  if ('equals' in cond) {
    const ok = !!a && ((a.type === 'choice' && a.optionId === cond.equals) || (a.type === 'yesno' && a.value === cond.equals));
    return { result: ok, matchedFacts: [] };
  }
  const ok = !!a && a.type === 'choices' && a.optionIds.includes(cond.includes);
  return { result: ok, matchedFacts: [] };
}

export const isTrue = (cond: Condition | undefined, ctx: EvalContext): boolean => (cond ? evaluate(cond, ctx).result : true);

/** Liste les identifiants de questions référencés par une condition (pour la validation des contenus). */
export function referencedAnswers(cond: Condition): { nodeId: string; value?: string }[] {
  if ('all' in cond) return cond.all.flatMap(referencedAnswers);
  if ('any' in cond) return cond.any.flatMap(referencedAnswers);
  if ('not' in cond) return referencedAnswers(cond.not);
  if ('answer' in cond) {
    if ('equals' in cond) return [{ nodeId: cond.answer, value: cond.equals }];
    if ('includes' in cond) return [{ nodeId: cond.answer, value: cond.includes }];
    return [{ nodeId: cond.answer }];
  }
  return [];
}
