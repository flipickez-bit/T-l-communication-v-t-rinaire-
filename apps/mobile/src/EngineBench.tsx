/**
 * Banc d'essai de l'étape 1 : fait tourner les vrais moteurs (questionnaire + sécurité)
 * avec les contenus FICTIFS de démonstration. Sera remplacé par l'interface Aster à l'étape 2.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AnswerValue } from '@aster/core';
import { demoQuestionnaire as q, demoRuleSet as rs } from '@aster/content';
import { currentQuestion, EngineError, prefillFor, progress } from '@aster/engine';
import { answer, back, skip, start, type StepResult } from '@aster/flow';

const C = { bg: '#0B0C14', s1: '#131522', s2: '#1B1E2E', line: 'rgba(255,255,255,0.08)', ink: '#F2F3F8', mut: '#9AA0BA', lav: '#A7B4FF', mint: '#B9F5D8', coral: '#FF9C8A' };
const nowIso = () => new Date().toISOString();
const begin = () => start(q, rs, { animalId: 'nuage', species: 'dog', category: 'peau_oreilles', now: nowIso() });

export default function EngineBench() {
  const [step, setStep] = useState<StepResult>(begin);
  const [multi, setMulti] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { session, safety } = step;
  const node = currentQuestion(q, session);
  const pr = progress(q, session);

  const run = (f: () => StepResult) => {
    try { const r = f(); setStep(r); setMulti([]); const pre = prefillFor(r.session); setText(pre?.type === 'text' ? pre.text : ''); setError(null); }
    catch (e) { setError(e instanceof EngineError ? e.message : 'Erreur inattendue'); }
  };
  const send = (v: AnswerValue) => node && run(() => answer(q, rs, session, node.id, v, nowIso()));

  if (session.status === 'interrupted') {
    const rule = safety.triggered.find(t => t.action === 'interrupt');
    return (
      <View style={[s.screen, { backgroundColor: '#2A1010' }]}>
        <Text style={s.kicker}>RÈGLE DE SÉCURITÉ · {rule?.ruleId}</Text>
        <Text style={s.title}>{rule?.title}</Text>
        {rule?.instructions.map(i => <Text key={i} style={s.body}>• {i}</Text>)}
        <Btn label="Je me suis trompé(e), revenir" onPress={() => run(() => back(q, rs, session, nowIso()))} />
      </View>
    );
  }

  if (session.status === 'completed') {
    return (
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 60 }}>
        <Text style={s.kicker}>PARCOURS TERMINÉ · {session.path.length} QUESTIONS</Text>
        <Text style={s.title}>Réponses enregistrées</Text>
        {safety.level !== 'none' && <Text style={[s.body, { color: C.coral }]}>Alerte : {safety.triggered.map(t => t.title).join(', ')}</Text>}
        {session.path.map(id => <Text key={id} style={s.body}><Text style={{ color: C.mut }}>{id} : </Text>{JSON.stringify(session.answers[id] ?? 'passée')}</Text>)}
        <Btn label="Recommencer" onPress={() => run(begin)} />
        <Btn label="Retour" ghost onPress={() => run(() => back(q, rs, session, nowIso()))} />
      </ScrollView>
    );
  }

  if (!node) return null;
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <View style={s.bar}><View style={[s.fill, { width: `${Math.round(pr.ratio * 100)}%` }]} /></View>
      <Text style={s.demo}>Démo · questionnaire fictif, non validé par un vétérinaire</Text>
      {node.reason && <Text style={s.reason}>{node.reason}</Text>}
      <Text style={s.title}>{node.prompt}</Text>
      {node.help && <Text style={s.help}>{node.help}</Text>}

      {node.type === 'single' && node.options.map(o => <Btn key={o.id} label={o.label} onPress={() => send({ type: 'choice', optionId: o.id })} />)}

      {node.type === 'multiple' && (<>
        {node.options.map(o => {
          const on = multi.includes(o.id);
          return <Btn key={o.id} label={(on ? '✓ ' : '') + o.label} selected={on}
            onPress={() => setMulti(m => o.exclusive ? (on ? [] : [o.id]) : on ? m.filter(x => x !== o.id) : [...m.filter(x => !node.options.find(n => n.id === x)?.exclusive), o.id])} />;
        })}
        <Btn label="Valider" primary disabled={!multi.length} onPress={() => send({ type: 'choices', optionIds: multi })} />
      </>)}

      {node.type === 'yesno' && (<>
        <Btn label="Oui" onPress={() => send({ type: 'yesno', value: 'yes' })} />
        <Btn label="Non" onPress={() => send({ type: 'yesno', value: 'no' })} />
        {node.allowUncertain && <Btn label="Je ne suis pas sûr(e)" onPress={() => send({ type: 'yesno', value: 'uncertain' })} />}
      </>)}

      {node.type === 'text' && (<>
        <TextInput style={s.input} value={text} onChangeText={setText} multiline placeholder="Votre réponse" placeholderTextColor={C.mut} maxLength={node.maxLength} />
        <Btn label="Valider" primary disabled={!text.trim()} onPress={() => send({ type: 'text', text })} />
        {!node.required && <Btn label="Passer" ghost onPress={() => run(() => skip(q, rs, session, node.id, nowIso()))} />}
      </>)}

      {node.allowUnknown && <Btn label="Je ne sais pas" ghost onPress={() => send({ type: 'unknown' })} />}
      {session.path.length > 0 && <Btn label="← Question précédente" ghost onPress={() => run(() => back(q, rs, session, nowIso()))} />}
      {safety.level === 'vigilance' && <Text style={[s.help, { color: C.coral }]}>Vigilance : {safety.triggered[0]?.title}</Text>}
      {error && <Text style={[s.help, { color: C.coral }]}>{error}</Text>}
    </ScrollView>
  );
}

function Btn({ label, onPress, primary, ghost, selected, disabled }: { label: string; onPress: () => void; primary?: boolean; ghost?: boolean; selected?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, primary && s.primary, ghost && s.ghost, selected && s.selected, (pressed || disabled) && { opacity: disabled ? 0.4 : 0.75 }]}>
      <Text style={[s.btnText, primary && { color: C.bg }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20, paddingTop: 70 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#242840', overflow: 'hidden' },
  fill: { height: 6, backgroundColor: C.lav },
  demo: { color: '#6F7591', fontSize: 12, textAlign: 'center', marginTop: 8 },
  kicker: { color: C.lav, fontSize: 13, fontWeight: '700', marginTop: 20 },
  reason: { color: '#C8CCE0', fontSize: 13, marginTop: 18, backgroundColor: C.s2, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, overflow: 'hidden' },
  title: { color: C.ink, fontSize: 26, fontWeight: '600', marginTop: 14, marginBottom: 8, lineHeight: 31 },
  help: { color: C.mut, fontSize: 15, marginBottom: 8 },
  body: { color: C.ink, fontSize: 15, marginTop: 8 },
  input: { minHeight: 120, borderRadius: 18, borderWidth: 1.5, borderColor: C.lav, color: C.ink, padding: 14, fontSize: 17, textAlignVertical: 'top', marginTop: 8 },
  btn: { minHeight: 56, borderRadius: 18, backgroundColor: C.s1, borderWidth: 1.5, borderColor: C.line, justifyContent: 'center', paddingHorizontal: 18, marginTop: 8 },
  primary: { backgroundColor: C.ink, borderColor: C.ink, alignItems: 'center' },
  ghost: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  selected: { borderColor: C.lav, backgroundColor: 'rgba(167,180,255,0.1)' },
  btnText: { color: C.ink, fontSize: 16, fontWeight: '600' }
});
