import { describe, expect, it } from 'vitest';
import { demoQuestionnaire as q } from '@aster/content';
import { createSession, submitAnswer, skipQuestion, goBack, prefillFor, progress, factsFromAnswers, interrupt, resumeAfterInterruption, currentQuestion, EngineError, assertCompatible, type Session } from '@aster/engine';

const now = '2026-12-14T09:00:00.000Z';
const start = (category = 'peau_oreilles') => createSession(q, { animalId: 'nuage', species: 'dog', category, now });
const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as EngineError).code; } return null; };
const noSigns = (s: Session) => submitAnswer(q, s, 'signes_urgence', { type: 'choices', optionIds: ['aucun'] }, now);

describe('moteur de questionnaires', () => {
  it('parcours complet « oreilles » avec question conditionnelle', () => {
    let s = start();
    expect(currentQuestion(q, s)?.id).toBe('signes_urgence');
    s = noSigns(s);
    s = submitAnswer(q, s, 'apparition', { type: 'choice', optionId: '2_3_jours' }, now);
    s = submitAnswer(q, s, 'evolution', { type: 'choice', optionId: 'pareil' }, now);
    expect(s.current).toBe('oreilles_mouillees');
    s = submitAnswer(q, s, 'oreilles_mouillees', { type: 'yesno', value: 'yes' }, now);
    expect(s.current).toBe('oreilles_mouillees_precision');
    s = submitAnswer(q, s, 'oreilles_mouillees_precision', { type: 'text', text: 'Baignade dimanche' }, now);
    s = skipQuestion(q, s, 'complement', now);
    expect(s.status).toBe('completed');
    expect(s.current).toBeNull();
    expect(s.path).toEqual(['signes_urgence', 'apparition', 'evolution', 'oreilles_mouillees', 'oreilles_mouillees_precision', 'complement']);
    expect(s.events.at(-1)?.type).toBe('completed');
  });

  it('la question sur les oreilles n’est pas posée pour une autre catégorie', () => {
    let s = noSigns(start('digestion'));
    s = submitAnswer(q, s, 'apparition', { type: 'unknown' }, now);
    s = submitAnswer(q, s, 'evolution', { type: 'choice', optionId: 'pire' }, now);
    expect(s.current).toBe('complement');
  });

  it('« non » évite la précision', () => {
    let s = noSigns(start());
    s = submitAnswer(q, s, 'apparition', { type: 'choice', optionId: 'aujourdhui' }, now);
    s = submitAnswer(q, s, 'evolution', { type: 'choice', optionId: 'mieux' }, now);
    s = submitAnswer(q, s, 'oreilles_mouillees', { type: 'yesno', value: 'no' }, now);
    expect(s.current).toBe('complement');
  });

  it('refuse les réponses invalides', () => {
    const s = start();
    expect(code(() => submitAnswer(q, s, 'apparition', { type: 'choice', optionId: 'aujourdhui' }, now))).toBe('NOT_CURRENT');
    expect(code(() => submitAnswer(q, s, 'signes_urgence', { type: 'choices', optionIds: ['aucun', 'respiration'] }, now))).toBe('INVALID_ANSWER');
    expect(code(() => submitAnswer(q, s, 'signes_urgence', { type: 'choices', optionIds: ['inconnue'] }, now))).toBe('INVALID_ANSWER');
    expect(code(() => submitAnswer(q, s, 'signes_urgence', { type: 'choice', optionId: 'aucun' }, now))).toBe('INVALID_ANSWER');
    expect(code(() => skipQuestion(q, s, 'signes_urgence', now))).toBe('NOT_SKIPPABLE');
    let t = noSigns(s); t = submitAnswer(q, t, 'apparition', { type: 'choice', optionId: 'plus' }, now); t = submitAnswer(q, t, 'evolution', { type: 'choice', optionId: 'pire' }, now);
    expect(code(() => submitAnswer(q, t, 'oreilles_mouillees', { type: 'yesno', value: 'uncertain' }, now))).toBe('INVALID_ANSWER');
  });

  it('refuse une espèce ou une catégorie non prévue', () => {
    expect(code(() => createSession({ ...q, species: ['cat'] }, { animalId: 'a', species: 'dog', now }))).toBe('SPECIES_NOT_SUPPORTED');
    expect(code(() => createSession(q, { animalId: 'a', species: 'dog', category: 'inconnue', now }))).toBe('CATEGORY_NOT_SUPPORTED');
  });

  it('retour arrière : réponse retirée du dossier, proposée en pré-remplissage, nouvelle branche', () => {
    let s = noSigns(start());
    s = submitAnswer(q, s, 'apparition', { type: 'choice', optionId: '2_3_jours' }, now);
    s = submitAnswer(q, s, 'evolution', { type: 'choice', optionId: 'pareil' }, now);
    s = submitAnswer(q, s, 'oreilles_mouillees', { type: 'yesno', value: 'yes' }, now);
    s = goBack(q, s, now);
    expect(s.current).toBe('oreilles_mouillees');
    expect(s.answers.oreilles_mouillees).toBeUndefined();
    expect(prefillFor(s)).toEqual({ type: 'yesno', value: 'yes' });
    s = submitAnswer(q, s, 'oreilles_mouillees', { type: 'yesno', value: 'no' }, now);
    expect(s.current).toBe('complement');
    expect(s.previous.oreilles_mouillees).toBeUndefined();
    expect(Object.keys(s.answers)).not.toContain('oreilles_mouillees_precision');
    expect(code(() => goBack(q, start(), now))).toBe('NOTHING_TO_UNDO');
  });

  it('faits produits par les réponses', () => {
    let s = start();
    s = submitAnswer(q, s, 'signes_urgence', { type: 'choices', optionIds: ['respiration', 'saignement'] }, now);
    expect(factsFromAnswers(q, s.answers).map(f => f.key)).toEqual(['signe.respiration_difficile', 'signe.saignement_important']);
    const u = submitAnswer(q, start(), 'signes_urgence', { type: 'unknown' }, now);
    expect(factsFromAnswers(q, u.answers)).toEqual([{ key: 'signe.doute', source: 'answer', certainty: 'uncertain', nodeId: 'signes_urgence' }]);
  });

  it('progression croissante jusqu’à 1', () => {
    let s = start();
    const r: number[] = [progress(q, s).ratio];
    s = noSigns(s); r.push(progress(q, s).ratio);
    s = submitAnswer(q, s, 'apparition', { type: 'choice', optionId: 'semaine' }, now); r.push(progress(q, s).ratio);
    s = submitAnswer(q, s, 'evolution', { type: 'choice', optionId: 'pareil' }, now); r.push(progress(q, s).ratio);
    s = submitAnswer(q, s, 'oreilles_mouillees', { type: 'unknown' }, now); r.push(progress(q, s).ratio);
    s = skipQuestion(q, s, 'complement', now); r.push(progress(q, s).ratio);
    for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThan(r[i - 1]!);
    expect(r.at(-1)).toBe(1);
  });

  it('interruption, reprise et sérialisation', () => {
    let s = submitAnswer(q, start(), 'signes_urgence', { type: 'choices', optionIds: ['toxique'] }, now);
    s = interrupt(s, 'signe_vital_declare', now);
    expect(s.status).toBe('interrupted');
    expect(code(() => submitAnswer(q, s, 'apparition', { type: 'choice', optionId: 'plus' }, now))).toBe('SESSION_CLOSED');
    const json = JSON.parse(JSON.stringify(s)) as Session;
    expect(json).toEqual(s);
    const r = resumeAfterInterruption(q, json, now);
    expect(r.status).toBe('in_progress');
    expect(r.current).toBe('signes_urgence');
    expect(r.interruption).toBeUndefined();
  });

  it('refuse de reprendre une session avec une autre version', () => {
    const s = start();
    expect(code(() => assertCompatible({ ...q, version: '0.2.0' }, s))).toBe('VERSION_MISMATCH');
  });

  it('fonctions pures : la session d’origine n’est pas modifiée', () => {
    const s = start(); const copy = JSON.stringify(s);
    noSigns(s);
    expect(JSON.stringify(s)).toBe(copy);
  });
});
