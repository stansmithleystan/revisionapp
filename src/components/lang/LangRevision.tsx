import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { EnDeck } from './EnDeck';
import { stopSpeech } from '../../lib/anglais';
import { useCourse, useEnColors } from '../../lib/course';
import { toReview, useEnProgress } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

/** Révision globale : les cartes « À revoir » de toutes les semaines commencées. */
export function LangRevision() {
  const bleed = useBleed(20);
  const e = useEnColors();
  const C = useCourse();
  const { state } = useEnProgress();
  // Le paquet est figé à l'ouverture ; les cartes sues en sortent au fur et à mesure.
  const [initial] = useState(() => toReview(state, C));
  useEffect(() => stopSpeech, []); // coupe la voix en quittant l'écran
  return (
    <ScrollView contentContainerStyle={[{ paddingBottom: 48 }, column]}>
      <View style={[styles.head, { backgroundColor: e.deep }, bleed]}>
        <Text style={styles.h1}>Révision globale</Text>
        <Text style={[styles.sub, { color: e.onDeep }]}>Les cartes à revoir de toutes les semaines commencées.</Text>
      </View>
      <View style={styles.wrap}>
        <EnDeck initial={initial} global />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  h1: { color: T.ink, fontFamily: 'Georgia', fontSize: 32 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  wrap: { paddingHorizontal: 20, paddingTop: 20 },
});
