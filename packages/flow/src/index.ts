import type { AnswerValue, Fact, Species } from '@aster/core';
import { contextOf, createSession, goBack, interrupt, resumeAfterInterruption, skipQuestion, submitAnswer, type Questionnaire, type Session } from '@aster/engine';
import { evaluateSafety, type RuleSet, type SafetyResult } from '@aster/safety';

export interface StepResult { session: Session; safety: SafetyResult }

/**
 * Faits externes au questionnaire : dossier de l'animal (source « profile ») et
 * éléments repérés par l'IA dans le texte libre (source « ai », jamais suffisants pour interrompre).
 */
export interface ExternalFacts { profile?: Fact[]; ai?: Fact[] }

const external = (x?: ExternalFacts): Fact[] => [...(x?.profile ?? []), ...(x?.ai ?? [])];

function check(q: Questionnaire, rs: RuleSet, s: Session, now: string, x?: ExternalFacts): StepResult {
  const safety = evaluateSafety(rs, contextOf(q, s, external(x)));
  const first = safety.triggered.find(t => t.action === 'interrupt' && !t.needsConfirmation);
  return { session: safety.interrupt && first ? interrupt(s, first.ruleId, now) : s, safety };
}

export function start(q: Questionnaire, rs: RuleSet, init: { animalId: string; species: Species; category?: string; now: string }, x?: ExternalFacts): StepResult {
  return check(q, rs, createSession(q, init), init.now, x);
}

/** Enregistre une réponse puis applique systématiquement les règles de sécurité. */
export function answer(q: Questionnaire, rs: RuleSet, s: Session, nodeId: string, value: AnswerValue, now: string, x?: ExternalFacts): StepResult {
  return check(q, rs, submitAnswer(q, s, nodeId, value, now, external(x)), now, x);
}

export function skip(q: Questionnaire, rs: RuleSet, s: Session, nodeId: string, now: string, x?: ExternalFacts): StepResult {
  return check(q, rs, skipQuestion(q, s, nodeId, now, external(x)), now, x);
}

export function back(q: Questionnaire, rs: RuleSet, s: Session, now: string, x?: ExternalFacts): StepResult {
  const b = s.status === 'interrupted' ? resumeAfterInterruption(q, s, now) : goBack(q, s, now);
  return check(q, rs, b, now, x);
}
