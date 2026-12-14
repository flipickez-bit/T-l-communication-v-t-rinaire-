import { z } from 'zod';
import type { Condition } from './types';

export const SpeciesSchema = z.enum(['dog', 'cat']);
export const FactSourceSchema = z.enum(['answer', 'ai', 'profile']);

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.object({ all: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ any: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ not: ConditionSchema }).strict(),
    z.object({ fact: z.string().min(1), certainty: z.enum(['confirmed', 'uncertain', 'any']).optional(), source: z.enum(['answer', 'ai', 'profile', 'any']).optional() }).strict(),
    z.object({ answer: z.string().min(1), is: z.enum(['answered', 'unknown']) }).strict(),
    z.object({ answer: z.string().min(1), equals: z.string().min(1) }).strict(),
    z.object({ answer: z.string().min(1), includes: z.string().min(1) }).strict(),
    z.object({ species: SpeciesSchema }).strict(),
    z.object({ category: z.string().min(1) }).strict()
  ])
);

export const AnswerValueSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('choice'), optionId: z.string().min(1) }),
  z.object({ type: z.literal('choices'), optionIds: z.array(z.string().min(1)).min(1) }),
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('yesno'), value: z.enum(['yes', 'no', 'uncertain']) }),
  z.object({ type: z.literal('unknown') })
]);

/** Statut éditorial commun aux questionnaires et aux jeux de règles (F10). */
export const ContentStatusSchema = z.enum(['draft', 'in_review', 'validated', 'published', 'archived']);

/** Trace de la validation vétérinaire : obligatoire pour publier. */
export const ValidationRecordSchema = z.object({
  by: z.string().min(1),
  role: z.literal('veterinarian'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().optional()
}).strict();
