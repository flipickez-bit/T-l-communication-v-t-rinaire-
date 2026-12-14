import { QuestionnaireSchema, type Questionnaire } from '@aster/engine';
import { RuleSetSchema, type RuleSet } from '@aster/safety';
import generalJson from '../demo/questionnaire-general.json';
import rulesJson from '../demo/regles-securite.json';

/** Contenus FICTIFS de démonstration (non validés par un vétérinaire). */
export const demoQuestionnaire: Questionnaire = QuestionnaireSchema.parse(generalJson);
export const demoRuleSet: RuleSet = RuleSetSchema.parse(rulesJson);
