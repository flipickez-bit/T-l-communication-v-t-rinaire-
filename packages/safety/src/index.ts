import { z } from 'zod';
import { ConditionSchema, ContentStatusSchema, SpeciesSchema, ValidationRecordSchema, evaluate, type EvalContext, type Fact } from '@aster/core';

export const LEVELS = ['none', 'vigilance', 'urgent', 'emergency'] as const;
export type SafetyLevel = (typeof LEVELS)[number];
const rank = (l: SafetyLevel) => LEVELS.indexOf(l);

export const SafetyRuleSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  level: z.enum(['vigilance', 'urgent', 'emergency']),
  /** interrupt : arrête le parcours et affiche les consignes ; flag : signale l'alerte dans la synthèse. */
  action: z.enum(['interrupt', 'flag']),
  title: z.string().min(1),
  instructions: z.array(z.string().min(1)),
  when: ConditionSchema,
  species: z.array(SpeciesSchema).optional()
}).strict();

export const RuleSetSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9_-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  status: ContentStatusSchema,
  demo: z.boolean(),
  rules: z.array(SafetyRuleSchema).min(1),
  validation: ValidationRecordSchema.optional()
}).strict();

export type SafetyRule = z.infer<typeof SafetyRuleSchema>;
export type RuleSet = z.infer<typeof RuleSetSchema>;

export interface TriggeredRule {
  ruleId: string; level: Exclude<SafetyLevel, 'none'>; action: SafetyRule['action'];
  title: string; instructions: string[];
  /** Faits à l'origine de l'alerte (traçabilité). */
  basedOn: Fact[];
  /**
   * Vrai si l'alerte ne repose que sur des faits déduits par l'IA :
   * le parcours n'est pas interrompu, une question de confirmation doit être posée au propriétaire.
   */
  needsConfirmation: boolean;
}

export interface SafetyResult { level: SafetyLevel; interrupt: boolean; triggered: TriggeredRule[]; ruleSet: string }

/**
 * Évalue toutes les règles sur le contexte. Déterministe, sans effet de bord.
 * Une interruption n'est déclenchée que par des faits issus du propriétaire ou du dossier, jamais par l'IA seule.
 */
export function evaluateSafety(rs: RuleSet, ctx: EvalContext): SafetyResult {
  const triggered: TriggeredRule[] = [];
  for (const r of rs.rules) {
    if (r.species && !r.species.includes(ctx.species)) continue;
    const t = evaluate(r.when, ctx);
    if (!t.result) continue;
    const needsConfirmation = t.matchedFacts.length > 0 && t.matchedFacts.every(f => f.source === 'ai');
    triggered.push({ ruleId: r.id, level: r.level, action: r.action, title: r.title, instructions: r.instructions, basedOn: t.matchedFacts, needsConfirmation });
  }
  triggered.sort((a, b) => rank(b.level) - rank(a.level));
  const confirmed = triggered.filter(t => !t.needsConfirmation);
  const level = confirmed.reduce<SafetyLevel>((m, t) => (rank(t.level) > rank(m) ? t.level : m), 'none');
  return { level, interrupt: confirmed.some(t => t.action === 'interrupt'), triggered, ruleSet: `${rs.id}@${rs.version}` };
}

export interface RuleIssue { level: 'error' | 'warning'; code: string; message: string; ruleId?: string }

export function validateRuleSet(input: unknown): { ok: boolean; issues: RuleIssue[]; ruleSet?: RuleSet } {
  const p = RuleSetSchema.safeParse(input);
  if (!p.success) return { ok: false, issues: p.error.issues.map(i => ({ level: 'error', code: 'SCHEMA', message: `${i.path.join('.') || '(racine)'} : ${i.message}` })) };
  const rs = p.data; const issues: RuleIssue[] = [];
  const seen = new Set<string>();
  for (const r of rs.rules) {
    if (seen.has(r.id)) issues.push({ level: 'error', code: 'DUPLICATE_RULE', message: `Règle en double : ${r.id}`, ruleId: r.id });
    seen.add(r.id);
    if (r.action === 'interrupt' && r.instructions.length === 0) issues.push({ level: 'error', code: 'NO_INSTRUCTIONS', message: 'Une règle qui interrompt doit donner des consignes', ruleId: r.id });
    if (r.level === 'emergency' && r.action !== 'interrupt') issues.push({ level: 'warning', code: 'EMERGENCY_NOT_INTERRUPTING', message: 'Règle d’urgence vitale qui n’interrompt pas le parcours', ruleId: r.id });
  }
  if (rs.status === 'published' && rs.demo) issues.push({ level: 'error', code: 'DEMO_PUBLISHED', message: 'Un jeu de règles de démonstration ne peut pas être publié' });
  if ((rs.status === 'validated' || rs.status === 'published') && !rs.validation) issues.push({ level: 'error', code: 'NOT_VALIDATED', message: 'Validation vétérinaire requise' });
  return { ok: !issues.some(i => i.level === 'error'), issues, ruleSet: rs };
}
