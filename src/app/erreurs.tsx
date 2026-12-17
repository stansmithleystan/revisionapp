import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Quiz } from '../components/Quiz';
import { Button } from '../components/ui';
import { allQuestions, order } from '../lib/content';
import { useColors } from '../lib/colors';
import { useProgress } from '../lib/progress';

export default function Errors() {
  const c = useColors();
  const router = useRouter();
  const { state, ready } = useProgress();
  // Liste figée à l'ouverture : une erreur corrigée reste dans la série en cours.
  const [qs, setQs] = useState(() => pickErrors(state.err));
  const [loadedOnce, setLoadedOnce] = useState(ready);
  if (ready && !loadedOnce) {
    setLoadedOnce(true);
    setQs(pickErrors(state.err));
  }

  if (!qs.length) {
    return (
      <View style={styles.pad}>
        <Text style={[styles.title, { color: c.ink }]}>Aucune erreur à revoir</Text>
        <Text style={[styles.text, { color: c.ink }]}>
          Chaque question ratée dans un QCM ou un examen blanc arrive ici. Quand tu y réponds juste, elle disparaît de
          la liste.
        </Text>
        <Button
          label="Lancer un examen blanc"
          onPress={() => router.replace('/examen')}
          style={{ alignSelf: 'flex-start' }}
        />
      </View>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: `${qs.length} erreur${qs.length > 1 ? 's' : ''} à revoir` }} />
      <Quiz questions={qs} feedback />
    </>
  );
}

/** Erreurs classées du thème le plus important au moins important. */
function pickErrors(err: Record<string, 1>) {
  const qs = allQuestions().filter((q) => err[q.id]);
  return order.flatMap((n) => qs.filter((q) => q.n === n));
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 12 },
  title: { fontSize: 26, fontWeight: '800' },
  text: { fontSize: 16, lineHeight: 24 },
});
