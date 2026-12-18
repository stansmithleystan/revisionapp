import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Chrono, Duel, Flash, VeQuiz } from '../../../components/VeGames';
import { useColors } from '../../../lib/colors';
import { cardsOf, isDue, openChapters, shuffle } from '../../../lib/ve';
import { useVeProgress } from '../../../lib/veProgress';
import { column } from '../../../lib/screen';

const TITLES: Record<string, string> = {
  revision: 'Révision du jour',
  duel: 'Duel des dates',
  frise: 'Grande frise',
  mix: 'Quiz mélangé',
};

export default function JeuVe() {
  const { g } = useLocalSearchParams<{ g: string }>();
  const c = useColors();
  const [round, setRound] = useState(0);
  return (
    <>
      <Stack.Screen options={{ title: TITLES[g] ?? 'Jeu' }} />
      <ScrollView contentContainerStyle={[styles.pad, column]}>
        <Text style={[styles.title, { color: c.ink }]}>{TITLES[g] ?? 'Jeu'}</Text>
        <Game key={round} g={g} restart={() => setRound((r) => r + 1)} />
      </ScrollView>
    </>
  );
}

function Game({ g, restart }: { g: string; restart: () => void }) {
  const router = useRouter();
  const { state } = useVeProgress();
  // Tirage figé à l'ouverture, sur les chapitres déjà ouverts.
  const open = useMemo(() => openChapters(state), [state]);
  const [revision] = useState(() => shuffle(open.flatMap(cardsOf).filter((x) => isDue(state, x.id))).slice(0, 20));
  const [mix] = useState(() => shuffle(open.flatMap(cardsOf)).slice(0, 10));
  const [frise] = useState(() => open.flatMap((ch) => ch.ev.map((e) => ({ k: e[0], lab: String(e[0]), t: e[1] }))));
  const [duel] = useState(() => open.flatMap((ch) => ch.ev.map((e) => ({ y: e[0], t: e[1] }))));

  switch (g) {
    case 'revision':
      return <Flash list={revision} finishLabel="Retour" onRestart={() => router.back()} />;
    case 'duel':
      return <Duel events={duel} onRestart={restart} />;
    case 'frise':
      return <Chrono evs={frise} n={6} onRestart={restart} />;
    case 'mix':
      return <VeQuiz list={mix} showChapter onRestart={restart} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 60 },
  title: { fontSize: 26, fontWeight: '800', marginBottom: 14 },
});
