import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { depth, FadeIn, Prism3D, PressScale, stagger, Sway3D } from '../components/anim';
import { Character3D } from '../components/Character3D';
import { HomeLink } from '../components/HomeLink';
import { Button, ProgressBar } from '../components/ui';
import { useColors } from '../lib/colors';
import {
  allCards,
  cardsOf,
  cardState,
  chapters,
  isDue,
  isUnlocked,
  MASTERED_BOX,
  mastery,
  openChapters,
  useVeColors,
} from '../lib/ve';
import { useVeProgress } from '../lib/veProgress';
import { T } from '../lib/theme';
import { column, useBleed } from '../lib/screen';

const PRESIDENTS: [string, string][] = [
  ['1959', 'de Gaulle'],
  ['1969', 'Pompidou'],
  ['1974', 'Giscard d’Estaing'],
  ['1981', 'Mitterrand'],
  ['1995', 'Chirac'],
  ['2007', 'Sarkozy'],
  ['2012', 'Hollande'],
  ['2017', 'Macron'],
];
const TOTAL = allCards().length;

export default function VeRepublique() {
  const bleed = useBleed(0);
  const c = useColors();
  const v = useVeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { state, toggleAll, reset } = useVeProgress();

  const mastered = allCards().filter((x) => cardState(state, x.id).b >= MASTERED_BOX).length;
  const pct = Math.round((mastered / TOTAL) * 100);
  const due = openChapters(state)
    .flatMap(cardsOf)
    .filter((x) => isDue(state, x.id)).length;
  const nDue = Math.min(due, 20);
  const game = (g: string) => router.navigate({ pathname: '/ve/jeu/[g]', params: { g } });

  const confirmReset = () =>
    Alert.alert('Tout remettre à zéro ?', 'Cartes, scores et points seront effacés.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Effacer', style: 'destructive', onPress: reset },
    ]);

  return (
    <ScrollView contentContainerStyle={[{ paddingBottom: 32 }, column]}>
      {focused && <StatusBar style="dark" />}
      <View style={[styles.header, { backgroundColor: v.head, paddingTop: insets.top }, bleed]}>
        <View style={styles.tri}>
          <View style={{ flex: 1, backgroundColor: '#2a5bd7' }} />
          <View style={{ flex: 1, backgroundColor: '#fff' }} />
          <View style={{ flex: 1, backgroundColor: '#e1000f' }} />
        </View>
        <View style={styles.headIn}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <HomeLink />
              <Text style={[styles.kicker, { color: v.onHead }]}>Révisions d’histoire politique</Text>
              <View style={styles.prism}>
                <Prism3D
                  size={64}
                  height={54}
                  period={14000}
                  faces={PRESIDENTS.slice(0, 8).map(([y, n], k) => (
                    <View key={y} style={[faceStyle, { backgroundColor: k % 2 ? T.rose : T.card }]}>
                      <Text style={[styles.faceYear, k % 2 ? null : { color: T.rose }]}>{y}</Text>
                      <Text style={[styles.faceName, k % 2 ? null : { color: T.ink }]} numberOfLines={1}>
                        {n}
                      </Text>
                    </View>
                  ))}
                />
              </View>
            </View>
            {/* Personnage 3D : l'élu à l'écharpe tricolore. */}
            <Character3D kind="ve" style={{ width: 110, height: 156 }} />
          </View>
          <Text style={styles.title}>La Ve République</Text>
          <Text style={[styles.sub, { color: v.onHead }]}>
            De 1958 à aujourd’hui, en cours, cartes mémoire, quiz et jeux
          </Text>
          <View style={styles.pres}>
            {PRESIDENTS.map(([y, n]) => (
              <View key={y} style={styles.presChip}>
                <Text style={styles.presText}>
                  <Text style={{ color: v.red, fontWeight: '800' }}>{y} </Text>
                  {n}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.stats}>
            <Sway3D amp={10} period={5000} style={styles.ring}>
              <Text style={styles.ringValue}>{pct} %</Text>
              <Text style={[styles.ringLabel, { color: v.onHead }]}>maîtrisé</Text>
            </Sway3D>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.stat}>
                <Text style={styles.statB}>{mastered}</Text> cartes maîtrisées sur {TOTAL}
              </Text>
              <Text style={styles.stat}>
                <Text style={styles.statB}>{state.streak}</Text> jour{state.streak > 1 ? 's' : ''} de suite
              </Text>
              <Text style={styles.stat}>
                <Text style={styles.statB}>{state.xp}</Text> points
              </Text>
            </View>
          </View>
          <ProgressBar pct={pct} color={T.rose} />
        </View>
      </View>

      <View style={styles.wrap}>
        <View style={[styles.today, { backgroundColor: v.soft, borderColor: c.line }]}>
          <Text style={[styles.h2, { color: c.ink, marginTop: 0 }]}>
            {nDue ? 'Révision du jour' : 'Tout est à jour'}
          </Text>
          <Text style={{ color: c.mute, fontSize: 15, lineHeight: 21 }}>
            {nDue
              ? `${nDue} carte${nDue > 1 ? 's' : ''} à revoir, choisies selon ce que tu oublies le plus vite.`
              : 'Reviens demain, ou entraîne-toi avec les jeux.'}
          </Text>
          {nDue > 0 && (
            <Button
              label="Commencer"
              onPress={() => game('revision')}
              style={{ backgroundColor: v.blue, borderColor: v.blue }}
            />
          )}
        </View>

        <Text style={[styles.h2, { color: c.ink }]}>Le parcours</Text>
        <Text style={{ color: c.mute, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>
          Chaque chapitre se débloque quand tu as 70 % au quiz du précédent ou maîtrisé la moitié de ses cartes.
        </Text>
        <View>
          <View style={[styles.rail, { backgroundColor: c.line }]} />
          {chapters.map((ch, i) => {
            const open = isUnlocked(state, i);
            const m = Math.round(mastery(state, ch) * 100);
            const best = state.best[ch.id];
            const doneCh = m >= 80;
            return (
              <FadeIn key={ch.id} delay={stagger(i, 70)} style={styles.step}>
                <View
                  style={[
                    styles.dot,
                    {
                      borderColor: doneCh ? v.ok : open ? v.red : c.line,
                      backgroundColor: doneCh ? v.ok : c.bg,
                    },
                  ]}
                />
                <PressScale
                  disabled={!open}
                  onPress={() => router.navigate({ pathname: '/ve/chapitre/[i]', params: { i } })}
                  style={[
                    styles.stepCard,
                    depth,
                    { backgroundColor: c.card, borderColor: c.line, opacity: open ? 1 : 0.55 },
                  ]}
                >
                  <Text style={[styles.yr, { color: v.red }]}>{ch.t}</Text>
                  <Text style={[styles.stepTitle, { color: c.ink }]}>{ch.n}</Text>
                  <Text style={{ color: c.mute, fontSize: 14 }}>{ch.who}</Text>
                  <View style={{ marginTop: 10 }}>
                    <ProgressBar pct={m} color={v.blue} />
                  </View>
                  <View style={styles.ft}>
                    <Text style={{ color: c.mute, fontSize: 13, flex: 1 }}>
                      {m} % maîtrisé{best != null ? ` · meilleur quiz ${best} %` : ''}
                    </Text>
                    <Text style={{ color: open ? v.blue : c.mute, fontWeight: '800', fontSize: 14 }}>
                      {open ? (m ? 'Continuer →' : 'Commencer →') : '🔒 Verrouillé'}
                    </Text>
                  </View>
                </PressScale>
              </FadeIn>
            );
          })}
        </View>

        <Text style={[styles.h2, { color: c.ink }]}>Jeux</Text>
        <View style={styles.games}>
          {(
            [
              ['duel', 'Duel des dates', 'Retrouve l’année de 10 événements.'],
              ['frise', 'Grande frise', 'Remets dans l’ordre des événements de tous tes chapitres.'],
              ['mix', 'Quiz mélangé', '10 questions tirées de tous les chapitres ouverts.'],
            ] as const
          ).map(([g, t, s]) => (
            <Pressable
              key={g}
              onPress={() => game(g)}
              style={({ pressed }) => [
                styles.game,
                { backgroundColor: c.card, borderColor: pressed ? v.blue : c.line },
              ]}
            >
              <Text style={[styles.gameTitle, { color: c.ink }]}>{t}</Text>
              <Text style={{ color: c.mute, fontSize: 14, lineHeight: 19 }}>{s}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.foot}>
          <Button
            ghost
            label={state.all ? 'Revenir au parcours progressif' : 'Débloquer tous les chapitres'}
            onPress={toggleAll}
          />
          <Button ghost label="Remettre à zéro" onPress={confirmReset} />
        </View>
        <Text style={{ color: c.mute, fontSize: 13, marginTop: 12 }}>Ta progression est gardée sur ce téléphone.</Text>
      </View>
    </ScrollView>
  );
}

const faceStyle = {
  flex: 1,
  borderRadius: 12,
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: 2,
  borderColor: T.veilLine,
} as const;

const styles = StyleSheet.create({
  prism: { alignItems: 'flex-start', marginTop: 12, marginBottom: 4, marginLeft: -14 },
  faceYear: { color: T.onAccent, fontWeight: '900', fontSize: 16 },
  faceName: { color: T.onAccent, fontWeight: '700', fontSize: 11 },
  header: { paddingBottom: 26, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' },
  tri: { flexDirection: 'row', height: 6 },
  headIn: { paddingHorizontal: 16, paddingTop: 18 },
  kicker: { fontSize: 14 },
  title: { color: T.ink, fontSize: 38, lineHeight: 42, fontWeight: '800', marginTop: 4 },
  sub: { fontSize: 15, lineHeight: 21, marginTop: 6 },
  pres: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  presChip: { backgroundColor: T.veil, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  presText: { color: T.soft, fontSize: 13 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18, marginBottom: 12 },
  ring: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 6,
    borderColor: T.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: { color: T.ink, fontSize: 20, fontWeight: '800' },
  ringLabel: { fontSize: 11 },
  stat: { color: T.soft, fontSize: 14 },
  statB: { color: T.ink, fontWeight: '800', fontSize: 17 },
  wrap: { paddingHorizontal: 16 },
  today: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10, marginTop: 18 },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 26, marginBottom: 6 },
  rail: { position: 'absolute', left: 9, top: 30, bottom: 30, width: 4, borderRadius: 2 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 5 },
  stepCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 14 },
  yr: { fontSize: 14, fontWeight: '800' },
  stepTitle: { fontSize: 17, lineHeight: 22, fontWeight: '800', marginTop: 2 },
  ft: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  games: { gap: 10 },
  game: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 2 },
  gameTitle: { fontSize: 17, fontWeight: '800' },
  foot: { gap: 10, marginTop: 26 },
});
