import { AnswerValueSchema, type AnswerValue, type EvalContext, type Fact, type Species, isTrue } from '@aster/core';
import { END, type Questionnaire, type QuestionNode } from './schema';

export type SessionStatus = 'in_progress' | 'completed' | 'interrupted';

export interface SessionEvent { at: string; type: 'started' | 'answered' | 'skipped' | 'back' | 'completed' | 'interrupted' | 'resumed'; nodeId?: string; reason?: string }

/** État sérialisable d'un parcours (reprise après interruption, F10/contraintes). */
export interface Session {
  schemaVersion: 1;
  questionnaireId: string;
  questionnaireVersion: string;
  animalId: string;
  species: Species;
  category?: string;
  /** Réponses validées, uniquement pour les questions du chemin courant. */
  answers: Record<string, AnswerValue>;
  /** Réponses retirées par un retour arrière : proposées en pré-remplissage, jamais transmises. */
  previous: Record<string, AnswerValue>;
  /** Questions répondues, dans l'ordre. */
  path: string[];
  current: string | null;
  status: SessionStatus;
  interruption?: { reason: string; at: string };
  startedAt: string;
  updatedAt: string;
  events: SessionEvent[];
}

export type EngineErrorCode = 'SPECIES_NOT_SUPPORTED' | 'CATEGORY_NOT_SUPPORTED' | 'SESSION_CLOSED' | 'NOT_CURRENT' | 'INVALID_ANSWER' | 'NOT_SKIPPABLE' | 'VERSION_MISMATCH' | 'DEAD_END' | 'NOTHING_TO_UNDO';

export class EngineError extends Error {
  constructor(public code: EngineErrorCode, message: string) { super(message); this.name = 'EngineError'; }
}

const nodeOf = (q: Questionnaire, id: string): QuestionNode => {
  const n = q.nodes.find(x => x.id === id);
  if (!n) throw new EngineError('DEAD_END', `Question introuvable : ${id}`);
  return n;
};

export function createSession(q: Questionnaire, init: { animalId: string; species: Species; category?: string; now: string }): Session {
  if (!q.species.includes(init.species)) throw new EngineError('SPECIES_NOT_SUPPORTED', 'Ce questionnaire ne concerne pas cette espèce');
  if (init.category !== undefined && !q.categories.includes(init.category)) throw new EngineError('CATEGORY_NOT_SUPPORTED', 'Catégorie non prise en charge par ce questionnaire');
  return {
    schemaVersion: 1, questionnaireId: q.id, questionnaireVersion: q.version,
    animalId: init.animalId, species: init.species, ...(init.category !== undefined ? { category: init.category } : {}),
    answers: {}, previous: {}, path: [], current: q.start, status: 'in_progress',
    startedAt: init.now, updatedAt: init.now, events: [{ at: init.now, type: 'started' }]
  };
}

/** Empêche de reprendre une session avec une autre version du questionnaire (aucun mélange de données). */
export function assertCompatible(q: Questionnaire, s: Session): void {
  if (s.questionnaireId !== q.id || s.questionnaireVersion !== q.version) throw new EngineError('VERSION_MISMATCH', `Session créée avec ${s.questionnaireId}@${s.questionnaireVersion}, questionnaire chargé : ${q.id}@${q.version}`);
}

export function currentQuestion(q: Questionnaire, s: Session): QuestionNode | null {
  return s.current ? nodeOf(q, s.current) : null;
}

/** Vérifie qu'une réponse est cohérente avec la question. Renvoie un message d'erreur en français, ou null. */
export function checkAnswer(node: QuestionNode, value: AnswerValue): string | null {
  if (!AnswerValueSchema.safeParse(value).success) return 'Réponse mal formée';
  if (value.type === 'unknown') return node.allowUnknown ? null : '« Je ne sais pas » n’est pas proposé pour cette question';
  switch (node.type) {
    case 'single':
      if (value.type !== 'choice') return 'Un seul choix attendu';
      return node.options.some(o => o.id === value.optionId) ? null : 'Option inconnue';
    case 'multiple': {
      if (value.type !== 'choices') return 'Choix multiple attendu';
      if (new Set(value.optionIds).size !== value.optionIds.length) return 'Option répétée';
      const opts = value.optionIds.map(id => node.options.find(o => o.id === id));
      if (opts.some(o => !o)) return 'Option inconnue';
      if (opts.some(o => o!.exclusive) && opts.length > 1) return 'Cette option ne peut pas être combinée avec une autre';
      return null;
    }
    case 'text':
      if (value.type !== 'text') return 'Texte attendu';
      if (node.required && value.text.trim() === '') return 'Réponse vide';
      return value.text.length > node.maxLength ? `Texte trop long (${node.maxLength} caractères maximum)` : null;
    case 'yesno':
      if (value.type !== 'yesno') return 'Oui ou non attendu';
      return value.value === 'uncertain' && !node.allowUncertain ? 'Réponse incertaine non proposée' : null;
  }
}

/** Faits produits par les réponses du chemin courant (entrée du moteur de règles de sécurité). */
export function factsFromAnswers(q: Questionnaire, answers: Record<string, AnswerValue>): Fact[] {
  const facts: Fact[] = [];
  const push = (keys: string[] | undefined, nodeId: string, certainty: Fact['certainty']) => (keys ?? []).forEach(key => facts.push({ key, source: 'answer', certainty, nodeId }));
  for (const [nodeId, a] of Object.entries(answers)) {
    const n = q.nodes.find(x => x.id === nodeId); if (!n) continue;
    if (a.type === 'unknown') { push(n.emitsOnUnknown, nodeId, 'uncertain'); continue; }
    if ('options' in n) {
      const ids = a.type === 'choice' ? [a.optionId] : a.type === 'choices' ? a.optionIds : [];
      ids.forEach(id => push(n.options.find(o => o.id === id)?.emits, nodeId, 'confirmed'));
    } else if (n.type === 'yesno' && a.type === 'yesno') push(n.emits?.[a.value], nodeId, a.value === 'uncertain' ? 'uncertain' : 'confirmed');
  }
  return facts;
}

export function contextOf(q: Questionnaire, s: Session, extraFacts: Fact[] = []): EvalContext {
  return { species: s.species, ...(s.category !== undefined ? { category: s.category } : {}), answers: s.answers, facts: [...factsFromAnswers(q, s.answers), ...extraFacts] };
}

function advance(q: Questionnaire, s: Session, node: QuestionNode, now: string, extraFacts: Fact[]): Session {
  const ctx = contextOf(q, s, extraFacts);
  const t = node.next.find(tr => isTrue(tr.when, ctx));
  if (!t) throw new EngineError('DEAD_END', `Aucune transition possible depuis « ${node.id} »`);
  const done = t.goto === END;
  return { ...s, current: done ? null : t.goto, status: done ? 'completed' : 'in_progress', updatedAt: now,
    events: done ? [...s.events, { at: now, type: 'completed' }] : s.events };
}

function open(s: Session) { if (s.status !== 'in_progress') throw new EngineError('SESSION_CLOSED', 'Le parcours est terminé ou interrompu'); }

/** Enregistre la réponse à la question courante et passe à la suivante. Fonction pure : renvoie une nouvelle session. */
export function submitAnswer(q: Questionnaire, s: Session, nodeId: string, value: AnswerValue, now: string, extraFacts: Fact[] = []): Session {
  assertCompatible(q, s); open(s);
  if (s.current !== nodeId) throw new EngineError('NOT_CURRENT', `« ${nodeId} » n’est pas la question en cours`);
  const node = nodeOf(q, nodeId);
  const problem = checkAnswer(node, value);
  if (problem) throw new EngineError('INVALID_ANSWER', problem);
  const { [nodeId]: _dropped, ...previous } = s.previous;
  const next: Session = { ...s, answers: { ...s.answers, [nodeId]: value }, previous, path: [...s.path, nodeId],
    events: [...s.events, { at: now, type: 'answered', nodeId }] };
  return advance(q, next, node, now, extraFacts);
}

/** Passe une question facultative. */
export function skipQuestion(q: Questionnaire, s: Session, nodeId: string, now: string, extraFacts: Fact[] = []): Session {
  assertCompatible(q, s); open(s);
  if (s.current !== nodeId) throw new EngineError('NOT_CURRENT', `« ${nodeId} » n’est pas la question en cours`);
  const node = nodeOf(q, nodeId);
  if (node.required) throw new EngineError('NOT_SKIPPABLE', 'Cette question est obligatoire');
  const next: Session = { ...s, path: [...s.path, nodeId], events: [...s.events, { at: now, type: 'skipped', nodeId }] };
  return advance(q, next, node, now, extraFacts);
}

/** Revient à la question précédente. Sa réponse est retirée du dossier et proposée en pré-remplissage. */
export function goBack(q: Questionnaire, s: Session, now: string): Session {
  assertCompatible(q, s);
  if (s.status === 'interrupted') throw new EngineError('SESSION_CLOSED', 'Le parcours a été interrompu');
  const last = s.path[s.path.length - 1];
  if (!last) throw new EngineError('NOTHING_TO_UNDO', 'Aucune question précédente');
  const { [last]: removed, ...answers } = s.answers;
  return { ...s, answers, previous: removed ? { ...s.previous, [last]: removed } : s.previous, path: s.path.slice(0, -1), current: last,
    status: 'in_progress', updatedAt: now, events: [...s.events, { at: now, type: 'back', nodeId: last }] };
}

/** Réponse à proposer en pré-remplissage pour la question courante (après un retour arrière). */
export function prefillFor(s: Session): AnswerValue | undefined {
  return s.current ? s.previous[s.current] : undefined;
}

/** Interrompt le parcours (ex. : règle d'urgence). Les réponses sont conservées pour être montrées à la clinique. */
export function interrupt(s: Session, reason: string, now: string): Session {
  if (s.status !== 'in_progress') return s;
  return { ...s, status: 'interrupted', interruption: { reason, at: now }, updatedAt: now, events: [...s.events, { at: now, type: 'interrupted', reason }] };
}

/** Reprend un parcours interrompu par erreur (« Je me suis trompé(e) ») en annulant la dernière réponse. */
export function resumeAfterInterruption(q: Questionnaire, s: Session, now: string): Session {
  if (s.status !== 'interrupted') return s;
  const reopened: Session = { ...s, status: 'in_progress', events: [...s.events, { at: now, type: 'resumed' }] };
  delete reopened.interruption;
  return reopened.path.length ? goBack(q, reopened, now) : reopened;
}

/** Progression estimée : questions répondues / (répondues + plus court chemin restant). */
export function progress(q: Questionnaire, s: Session): { answered: number; remainingMin: number; ratio: number } {
  const answered = s.path.length;
  if (s.status === 'completed' || !s.current) return { answered, remainingMin: 0, ratio: 1 };
  const dist = new Map<string, number>([[s.current, 1]]);
  const queue = [s.current];
  let remainingMin = 1;
  while (queue.length) {
    const id = queue.shift()!; const d = dist.get(id)!;
    const n = q.nodes.find(x => x.id === id); if (!n) continue;
    if (n.next.some(t => t.goto === END)) { remainingMin = d; break; }
    for (const t of n.next) if (!dist.has(t.goto)) { dist.set(t.goto, d + 1); queue.push(t.goto); }
  }
  return { answered, remainingMin, ratio: answered / (answered + remainingMin) };
}
