import { referencedAnswers, type Condition } from '@aster/core';
import { END, QuestionnaireSchema, type Questionnaire, type QuestionNode } from './schema';

export interface ContentIssue { level: 'error' | 'warning'; code: string; message: string; nodeId?: string }

/**
 * Vérifie qu'un questionnaire est publiable sans risque (F10) :
 * structure, cibles, absence de boucle, références valides, règles de publication.
 */
export function validateQuestionnaire(input: unknown): { ok: boolean; issues: ContentIssue[]; questionnaire?: Questionnaire } {
  const parsed = QuestionnaireSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map(i => ({ level: 'error', code: 'SCHEMA', message: `${i.path.join('.') || '(racine)'} : ${i.message}` })) };
  }
  const q = parsed.data;
  const issues: ContentIssue[] = [];
  const err = (code: string, message: string, nodeId?: string) => issues.push({ level: 'error', code, message, nodeId });
  const byId = new Map<string, QuestionNode>();
  for (const n of q.nodes) {
    if (byId.has(n.id)) err('DUPLICATE_NODE', `Identifiant en double : « ${n.id} »`, n.id);
    byId.set(n.id, n);
    if (n.id === END) err('RESERVED_ID', `« ${END} » est réservé`, n.id);
    if ('options' in n) {
      const ids = n.options.map(o => o.id);
      if (new Set(ids).size !== ids.length) err('DUPLICATE_OPTION', 'Option en double', n.id);
      if (n.type === 'single' && n.options.some(o => o.exclusive)) err('EXCLUSIVE_ON_SINGLE', '« exclusive » n’a de sens que pour un choix multiple', n.id);
    }
    if (n.emitsOnUnknown && !n.allowUnknown) err('UNKNOWN_DISABLED', '« emitsOnUnknown » sans « allowUnknown »', n.id);
    // la dernière transition doit être inconditionnelle : le parcours ne peut jamais se bloquer
    const last = n.next[n.next.length - 1];
    if (last && last.when) err('NO_FALLBACK', 'La dernière transition doit être sans condition', n.id);
    for (const t of n.next) if (t.goto !== END && !byId.has(t.goto) && !q.nodes.some(m => m.id === t.goto)) err('UNKNOWN_TARGET', `Cible inconnue : « ${t.goto} »`, n.id);
  }
  if (!byId.has(q.start)) err('UNKNOWN_START', `Question de départ inconnue : « ${q.start} »`);

  // graphe : boucles et accessibilité
  const succ = (id: string) => (byId.get(id)?.next ?? []).map(t => t.goto).filter(g => g !== END && byId.has(g));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): void => {
    state.set(id, 1);
    for (const s of succ(id)) {
      if (state.get(s) === 1) err('CYCLE', `Boucle détectée : ${id} → ${s}`, id);
      else if (!state.has(s)) visit(s);
    }
    state.set(id, 2);
  };
  if (byId.has(q.start)) visit(q.start);
  for (const n of q.nodes) if (!state.has(n.id)) issues.push({ level: 'warning', code: 'UNREACHABLE', message: `Question jamais atteinte : « ${n.id} »`, nodeId: n.id });

  // une condition ne peut porter que sur la question elle-même ou une question posée avant
  const reach = new Map<string, Set<string>>();
  const reachable = (id: string): Set<string> => {
    const cached = reach.get(id); if (cached) return cached;
    const out = new Set<string>(); reach.set(id, out);
    for (const s of succ(id)) { out.add(s); for (const r of reachable(s)) out.add(r); }
    return out;
  };
  const checkRefs = (cond: Condition | undefined, owner: QuestionNode) => {
    if (!cond) return;
    for (const ref of referencedAnswers(cond)) {
      const target = byId.get(ref.nodeId);
      if (!target) { err('UNKNOWN_REF', `Condition sur une question inconnue : « ${ref.nodeId} »`, owner.id); continue; }
      if (ref.nodeId !== owner.id && !reachable(ref.nodeId).has(owner.id)) err('REF_NOT_BEFORE', `Condition sur « ${ref.nodeId} », qui n’est pas posée avant « ${owner.id} »`, owner.id);
      if (ref.value !== undefined) {
        const allowed = 'options' in target ? target.options.map(o => o.id) : target.type === 'yesno' ? ['yes', 'no', 'uncertain'] : [];
        if (!allowed.includes(ref.value)) err('UNKNOWN_VALUE', `Valeur « ${ref.value} » inconnue pour « ${ref.nodeId} »`, owner.id);
      }
    }
  };
  for (const n of q.nodes) for (const t of n.next) checkRefs(t.when, n);

  // règles de publication
  if (q.status === 'published' && q.demo) err('DEMO_PUBLISHED', 'Un contenu de démonstration ne peut pas être publié');
  if ((q.status === 'validated' || q.status === 'published') && !q.validation) err('NOT_VALIDATED', 'Validation vétérinaire requise avant validation ou publication');

  return { ok: !issues.some(i => i.level === 'error'), issues, questionnaire: q };
}
