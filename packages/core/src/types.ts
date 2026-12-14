/** Espèces prises en charge par le MVP. */
export type Species = 'dog' | 'cat';

/** Réponse donnée par le propriétaire à une question. */
export type AnswerValue =
  | { type: 'choice'; optionId: string }
  | { type: 'choices'; optionIds: string[] }
  | { type: 'text'; text: string }
  | { type: 'yesno'; value: 'yes' | 'no' | 'uncertain' }
  /** « Je ne sais pas » — toujours conservé tel quel, jamais interprété. */
  | { type: 'unknown' };

/** Origine d'un fait : réponse du propriétaire, déduction de l'IA (à confirmer) ou dossier de l'animal. */
export type FactSource = 'answer' | 'ai' | 'profile';

/** Fait observable normalisé, consommé par le moteur de règles de sécurité. */
export interface Fact {
  key: string;
  source: FactSource;
  certainty: 'confirmed' | 'uncertain';
  /** Question qui a produit le fait, pour la traçabilité. */
  nodeId?: string;
}

/** Contexte sur lequel les conditions sont évaluées. */
export interface EvalContext {
  species: Species;
  category?: string;
  answers: Readonly<Record<string, AnswerValue>>;
  facts: readonly Fact[];
}

/** Langage de conditions déclaratif (stocké en JSON, éditable sans toucher au code). */
export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { fact: string; certainty?: 'confirmed' | 'uncertain' | 'any'; source?: FactSource | 'any' }
  | { answer: string; is: 'answered' | 'unknown' }
  | { answer: string; equals: string }
  | { answer: string; includes: string }
  | { species: Species }
  | { category: string };
