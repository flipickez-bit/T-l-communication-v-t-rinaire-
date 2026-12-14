import { z } from 'zod';
import { ConditionSchema, ContentStatusSchema, SpeciesSchema, ValidationRecordSchema } from '@aster/core';

/** Fin du questionnaire. */
export const END = 'END';

/** Rubrique de la synthèse alimentée par une question (F07). */
export const SummaryFieldSchema = z.enum(['signs', 'onset', 'evolution', 'symptoms', 'details']);

const OptionSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/, 'identifiant : minuscules, chiffres, _'),
  label: z.string().min(1),
  /** Faits produits quand l'option est choisie. */
  emits: z.array(z.string().min(1)).optional(),
  /** Option incompatible avec les autres (ex. « Aucun de ces signes »). */
  exclusive: z.boolean().optional()
}).strict();

const TransitionSchema = z.object({ when: ConditionSchema.optional(), goto: z.string().min(1) }).strict();

const BaseNode = {
  id: z.string().regex(/^[a-z0-9_]+$/, 'identifiant : minuscules, chiffres, _'),
  prompt: z.string().min(1),
  help: z.string().optional(),
  /** Explication affichée au propriétaire : pourquoi cette question est posée. */
  reason: z.string().optional(),
  /** Autoriser « Je ne sais pas ». */
  allowUnknown: z.boolean().default(false),
  /** Faits produits si le propriétaire répond « Je ne sais pas ». */
  emitsOnUnknown: z.array(z.string().min(1)).optional(),
  /** Si faux, la question peut être passée. */
  required: z.boolean().default(true),
  summary: SummaryFieldSchema.optional(),
  next: z.array(TransitionSchema).min(1)
};

export const QuestionNodeSchema = z.discriminatedUnion('type', [
  z.object({ ...BaseNode, type: z.literal('single'), options: z.array(OptionSchema).min(2) }).strict(),
  z.object({ ...BaseNode, type: z.literal('multiple'), options: z.array(OptionSchema).min(2) }).strict(),
  z.object({ ...BaseNode, type: z.literal('text'), maxLength: z.number().int().positive().default(1000) }).strict(),
  z.object({
    ...BaseNode,
    type: z.literal('yesno'),
    /** Autoriser « Je ne suis pas sûr(e) » (réponse incertaine, distincte de « Je ne sais pas »). */
    allowUncertain: z.boolean().default(false),
    emits: z.object({ yes: z.array(z.string()).optional(), no: z.array(z.string()).optional(), uncertain: z.array(z.string()).optional() }).strict().optional()
  }).strict()
]);

export const QuestionnaireSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9_-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version au format 1.0.0'),
  title: z.string().min(1),
  status: ContentStatusSchema,
  /** Contenu fictif de démonstration : ne peut jamais être publié. */
  demo: z.boolean(),
  species: z.array(SpeciesSchema).min(1),
  categories: z.array(z.string().min(1)).min(1),
  start: z.string().min(1),
  nodes: z.array(QuestionNodeSchema).min(1),
  validation: ValidationRecordSchema.optional()
}).strict();

export type Option = z.infer<typeof OptionSchema>;
export type QuestionNode = z.infer<typeof QuestionNodeSchema>;
export type Questionnaire = z.infer<typeof QuestionnaireSchema>;
export type SummaryField = z.infer<typeof SummaryFieldSchema>;
