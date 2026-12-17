import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FrQuiz } from '../../../components/FrQuiz';
import { Button } from '../../../components/ui';
import { shuffle } from '../../../lib/content';
import { useColors } from '../../../lib/colors';
import { allFrQuestions, questionByKey, setById, setQuestions } from '../../../lib/francais';
import type { FrQuestion } from '../../../lib/francais';
import { useFrProgress } from '../../../lib/frProgress';

const MIX_SIZE = 20;
const drawMix = () => shuffle(allFrQuestions()).slice(0, MIX_SIZE);

export default function Exercice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const router = useRouter();
  const { state, ready } = useFrProgress();

  // Liste figée à l'ouverture : une erreur corrigée reste dans la série en cours.
  const wrongNow = (): FrQuestion[] =>
    Object.keys(state.wrong)
      .map(questionByKey)
      .filter((q): q is FrQuestion => q != null);
  const [errs, setErrs] = useState(wrongNow);
  const [loadedOnce, setLoadedOnce] = useState(ready);
  if (id === 'erreurs' && ready && !loadedOnce) {
    setLoadedOnce(true);
    setErrs(wrongNow());
  }
  const [mix] = useState(drawMix);

  if (id === 'melange') {
    return (
      <>
        <Stack.Screen options={{ title: 'Test mélangé' }} />
        <FrQuiz title="Test mélangé" questions={mix} redraw={drawMix} />
      </>
    );
  }

  if (id === 'erreurs') {
    if (!errs.length) {
      return (
        <View style={styles.pad}>
          <Stack.Screen options={{ title: 'Mes erreurs' }} />
          <Text style={[styles.title, { color: c.ink }]}>Aucune erreur à revoir</Text>
          <Text style={[styles.text, { color: c.ink }]}>
            Bravo ! Les questions que vous ratez apparaîtront ici jusqu’à ce que vous les réussissiez.
          </Text>
          <Button
            label="Faire un test mélangé"
            style={{ alignSelf: 'flex-start' }}
            onPress={() => router.replace({ pathname: '/francais/exo/[id]', params: { id: 'melange' } })}
          />
        </View>
      );
    }
    return (
      <>
        <Stack.Screen options={{ title: 'Mes erreurs' }} />
        <FrQuiz title="Mes erreurs à revoir" questions={errs} />
      </>
    );
  }

  const s = setById(id);
  if (!s) {
    return (
      <View style={styles.pad}>
        <Text style={{ color: c.ink }}>Série introuvable.</Text>
      </View>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: `Leçon ${s.lesson} · exercice` }} />
      <FrQuiz title={s.title} questions={setQuestions(s)} setId={s.id} lesson={s.lesson} />
    </>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '800' },
  text: { fontSize: 16, lineHeight: 24 },
});
