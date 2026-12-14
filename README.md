# Aster — assistant de demande vétérinaire

Monorepo TypeScript : moteurs métier testés, application mobile Expo, maquettes de design.

## Organisation

| Dossier | Rôle |
|---|---|
| `packages/core` | Types partagés et **langage de conditions** déclaratif (JSON) |
| `packages/engine` | **Moteur de questionnaires** : questions conditionnelles, « Je ne sais pas », retour arrière, reprise, progression, validation des contenus |
| `packages/safety` | **Moteur de règles de sécurité**, indépendant de l'IA et du moteur de questionnaires |
| `packages/flow` | Orchestration : chaque réponse passe par le moteur, puis par les règles de sécurité |
| `packages/content` | Questionnaires et règles en JSON. `demo/` = **données fictives, non validées** |
| `apps/mobile` | Application Expo (SDK 58). Étape 1 : banc d'essai des moteurs |
| `concepts/`, `shared/`, `assets/` | Les 10 maquettes de direction artistique (HTML statique) |
| `tests/aster-e2e.js` | Test de bout en bout de la maquette Aster |

## Commandes

```bash
npm install                 # à la racine
npm test                    # tests des moteurs (Vitest)
npm run typecheck           # TypeScript strict
npm run validate:content    # valide questionnaires et règles avant publication
cd apps/mobile && npx expo start   # lancer l'app (Expo Go ou build de développement)
```

## Principes de sécurité (non négociables)

1. **Les règles d'urgence ne dépendent pas de l'IA.** Elles sont des données (`packages/content`), évaluées de façon déterministe par `@aster/safety`.
2. **L'IA ne peut jamais interrompre un parcours seule.** Un fait déduit par l'IA (source `ai`) déclenche au mieux une *demande de confirmation* au propriétaire.
3. **Aucun contenu clinique inventé.** Tout contenu de `demo/` porte `"demo": true` ; la validation refuse de publier un contenu de démonstration ou sans validation vétérinaire (`validation.by`, `role: veterinarian`, `date`).
4. **Réponses d'origine conservées.** La session garde les réponses brutes ; « Je ne sais pas » est stocké tel quel.
5. **Pas de mélange de données.** Une session est liée à un animal et à une version précise du questionnaire ; la reprise avec une autre version est refusée.

## Modèle de questionnaire (extrait)

```json
{ "id": "evolution", "type": "single", "allowUnknown": true, "summary": "evolution",
  "options": [{ "id": "mieux", "label": "Mieux" }, { "id": "pire", "label": "Pire" }],
  "next": [ { "when": { "category": "peau_oreilles" }, "goto": "oreilles_mouillees" }, { "goto": "complement" } ] }
```

Types de questions : `single`, `multiple` (option `exclusive`), `text`, `yesno` (option « incertain »), avec `allowUnknown` (« Je ne sais pas »), `required`, `reason` (pourquoi la question est posée). Les options produisent des **faits** (`emits`) consommés par les règles de sécurité : les règles ne dépendent donc pas de la structure des questionnaires.

Contrôles de `validateQuestionnaire` : schéma, identifiants uniques, cibles existantes, absence de boucle, dernière transition sans condition (jamais de blocage), conditions portant uniquement sur des questions déjà posées, valeurs d'options existantes, questions inaccessibles (avertissement), règles de publication.

## Avancement

- [x] Étape 0 — maquette Aster et prototype de l'assistant
- [x] Étape 1 — moteur de questionnaires + moteur de règles de sécurité (39 tests)
- [ ] Étape 2 — parcours de l'assistant dans l'app Expo (interface Aster)
- [ ] Étape 3 — générateur de synthèse et validation par le propriétaire
- [ ] Étape 4 — intégration IA (Claude), remplaçable par un simulateur
- [ ] Étape 5 — API, base de données, stockage des médias
- [ ] Étape 6 — interface vétérinaire
- [ ] Étape 7 — administration des questionnaires
- [ ] Étape 8 — tests complets et documentation
