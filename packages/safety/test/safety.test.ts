import { describe, expect, it } from 'vitest';
import { evaluateSafety, validateRuleSet } from '@aster/safety';
import { demoRuleSet as rs } from '@aster/content';
import rulesJson from '../../content/demo/regles-securite.json';
import type { EvalContext, Fact } from '@aster/core';

const ctx = (facts: Fact[], species: EvalContext['species'] = 'dog'): EvalContext => ({ species, answers: {}, facts });
const f = (key: string, source: Fact['source'] = 'answer', certainty: Fact['certainty'] = 'confirmed'): Fact => ({ key, source, certainty });

describe('moteur de règles de sécurité', () => {
  it.each(['signe.respiration_difficile', 'signe.saignement_important', 'signe.ingestion_toxique', 'signe.convulsions', 'signe.ventre_gonfle', 'signe.traumatisme'])('%s interrompt le parcours', key => {
    const r = evaluateSafety(rs, ctx([f(key)]));
    expect(r.level).toBe('emergency');
    expect(r.interrupt).toBe(true);
    expect(r.triggered[0]?.basedOn.map(x => x.key)).toEqual([key]);
    expect(r.ruleSet).toBe('demo-securite@0.1.0');
  });
  it('aucun fait : aucune alerte', () => {
    expect(evaluateSafety(rs, ctx([]))).toMatchObject({ level: 'none', interrupt: false, triggered: [] });
  });
  it('doute : vigilance signalée, sans interruption', () => {
    const r = evaluateSafety(rs, ctx([f('signe.doute', 'answer', 'uncertain')]));
    expect(r).toMatchObject({ level: 'vigilance', interrupt: false });
  });
  it('un fait déduit par l’IA seule n’interrompt jamais : confirmation requise', () => {
    const r = evaluateSafety(rs, ctx([f('signe.convulsions', 'ai')]));
    expect(r.interrupt).toBe(false);
    expect(r.level).toBe('none');
    expect(r.triggered[0]?.needsConfirmation).toBe(true);
  });
  it('fait confirmé par le propriétaire + IA : interruption', () => {
    const r = evaluateSafety(rs, ctx([f('signe.convulsions', 'ai'), f('signe.convulsions')]));
    expect(r.interrupt).toBe(true);
  });
  it('filtre par espèce', () => {
    const only = { ...rs, rules: rs.rules.map(r => ({ ...r, species: ['cat' as const] })) };
    expect(evaluateSafety(only, ctx([f('signe.convulsions')], 'dog')).triggered).toEqual([]);
  });
  it('validation des jeux de règles', () => {
    expect(validateRuleSet(rulesJson).issues).toEqual([]);
    const pub = validateRuleSet({ ...rulesJson, status: 'published' });
    expect(pub.issues.map(i => i.code)).toEqual(expect.arrayContaining(['DEMO_PUBLISHED', 'NOT_VALIDATED']));
    const dup = JSON.parse(JSON.stringify(rulesJson)); dup.rules.push(dup.rules[0]);
    expect(validateRuleSet(dup).issues.map(i => i.code)).toContain('DUPLICATE_RULE');
    const silent = JSON.parse(JSON.stringify(rulesJson)); silent.rules[0].instructions = [];
    expect(validateRuleSet(silent).issues.map(i => i.code)).toContain('NO_INSTRUCTIONS');
  });
});
