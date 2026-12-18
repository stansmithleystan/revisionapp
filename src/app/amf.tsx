import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { depth, FadeIn, PressScale, stagger, Sway3D } from '../components/anim';
import { Character3D } from '../components/Character3D';
import { HomeLink } from '../components/HomeLink';
import { Button, ProgressBar } from '../components/ui';
import { colorOf, getTheme, order, palette, priorityOf } from '../lib/content';
import { useColors } from '../lib/colors';
import { useProgress } from '../lib/progress';
import { T } from '../lib/theme';
import { column, useBleed } from '../lib/screen';

/** Seuil de réussite au QCM pour considérer une station comme acquise. */
const PASS = 80;

export default function Accueil() {
  const bleed = useBleed(20);
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state } = useProgress();
  const focused = useIsFocused();

  const stations = order.map((n) => {
    const t = getTheme(n)!;
    const read = t.sections.filter((_, i) => state.read[`${n}:${i}`]).length;
    const best = state.best[n];
    const done = read === t.sections.length && best != null && best >= PASS;
    return { n, t, read, best, done };
  });
  const readAll = stations.reduce((a, s) => a + s.read, 0);
  const secAll = stations.reduce((a, s) => a + s.t.sections.length, 0);
  const doneCount = stations.filter((s) => s.done).length;
  const nErr = Object.keys(state.err).length;
  const next = stations.find((s) => !s.done);
  const started = readAll > 0 || Object.keys(state.best).length > 0;

  // Où reprendre : le cours s'il n'est pas fini, sinon le QCM.
  const nextAction = next
    ? next.read < next.t.sections.length
      ? { label: started ? 'Continuer le cours' : 'Commencer par le cours', href: `/theme/${next.n}` as const }
      : { label: 'Faire le QCM', href: `/qcm/${next.n}` as const }
    : null;

  return (
    <ScrollView contentContainerStyle={[{ paddingBottom: 32 }, column]}>
      {/* Texte clair sur le bandeau, seulement quand l'accueil est affiché. */}
      {focused && <StatusBar style="dark" />}
      <View style={[styles.hero, { paddingTop: insets.top + 16 }, bleed]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <HomeLink />
            <View style={styles.logoRow}>
              <View style={styles.logoDot} />
              <Text style={styles.logoText}>Ligne AMF</Text>
            </View>
          </View>
          {/* Personnage 3D : la conseillère financière. */}
          <Character3D kind="amf" style={{ width: 130, height: 170, marginTop: -8 }} />
        </View>
        <Text style={styles.title}>Réussis ta certification AMF</Text>
        <Text style={styles.lead}>
          12 stations, de l’essentiel au secondaire : le cours complet, des QCM corrigés et des examens blancs pour
          viser 80 % en catégorie A et en catégorie C.
        </Text>

        {/* Mini-ligne : une pastille par station, pleine quand la station est acquise. */}
        <View style={styles.line} accessibilityLabel={`${doneCount} stations acquises sur 12`}>
          <View style={styles.lineRail} />
          {stations.map((s, k) => (
            <FadeIn key={s.n} delay={stagger(k, 55, 150)} from={0}>
              <View
                style={[
                  styles.lineDot,
                  s.done
                    ? { borderColor: T.ink, backgroundColor: colorOf(s.n) }
                    : {
                        borderColor: colorOf(s.n),
                        backgroundColor: T.headAmf,
                      },
                ]}
              />
            </FadeIn>
          ))}
        </View>
        <Text style={styles.lineLabel}>
          {doneCount} station{doneCount > 1 ? 's' : ''} acquise{doneCount > 1 ? 's' : ''} sur 12
        </Text>
      </View>

      <View style={styles.wrap}>
        <Sway3D amp={4} period={7000} style={[styles.card, depth, { backgroundColor: c.card }]}>
          {next && nextAction ? (
            <>
              <Text style={[styles.kicker, { color: colorOf(next.n) }]}>
                {started ? 'Prochaine station' : 'Première station'} · priorité {priorityOf(next.n)} sur 12
              </Text>
              <Text style={[styles.cardTitle, { color: c.ink }]}>
                Thème {next.n} · {next.t.title}
              </Text>
              <Text style={[styles.cardMeta, { color: c.mute }]}>
                Cours lu : {next.read}/{next.t.sections.length} · Meilleur QCM :{' '}
                {next.best != null ? `${next.best} %` : 'pas encore fait'}
              </Text>
              <View style={{ marginVertical: 12 }}>
                <ProgressBar pct={(next.read / next.t.sections.length) * 100} color={colorOf(next.n)} />
              </View>
              <Button label={nextAction.label} onPress={() => router.navigate(nextAction.href)} />
            </>
          ) : (
            <>
              <Text style={[styles.kicker, { color: palette.green }]}>Ligne terminée</Text>
              <Text style={[styles.cardTitle, { color: c.ink }]}>Toutes les stations sont acquises</Text>
              <Text style={[styles.cardMeta, { color: c.mute, marginBottom: 12 }]}>
                Entraîne-toi maintenant en conditions réelles.
              </Text>
              <Button label="Lancer un examen blanc" onPress={() => router.navigate('/examen')} />
            </>
          )}
        </Sway3D>

        <View style={styles.stats}>
          <Stat value={`${Math.round((readAll / secAll) * 100)} %`} label="du cours lu" c={c} />
          <Stat value={`${doneCount}/12`} label="stations acquises" c={c} />
          <Stat value={`${nErr}`} label={`erreur${nErr > 1 ? 's' : ''} à revoir`} c={c} />
        </View>

        <Text style={[styles.h2, { color: c.ink }]}>Réviser</Text>
        <View style={styles.grid}>
          <Tile
            title="Le parcours"
            sub="Les 12 thèmes par priorité"
            color={palette.blue}
            onPress={() => router.navigate('/parcours')}
          />
          <Tile
            title="Examen blanc"
            sub="30, 60 questions ou toute la banque"
            color={palette.amber}
            onPress={() => router.navigate('/examen')}
          />
          <Tile
            title="Mes erreurs"
            sub={nErr ? `${nErr} question${nErr > 1 ? 's' : ''} à refaire` : 'Aucune pour l’instant'}
            color={palette.red}
            onPress={() => router.navigate('/erreurs')}
          />
          <Tile
            title="Chiffres clés"
            sub="Formules et seuils à connaître"
            color={palette.green}
            onPress={() => router.navigate('/fiche')}
          />
        </View>

        <Text style={[styles.h2, { color: c.ink }]}>L’examen en bref</Text>
        <View style={[styles.facts, { borderColor: c.line }]}>
          <Fact value="120" label="questions en 2 heures" c={c} />
          <Fact value="33 A" label="27 bonnes réponses exigées" c={c} />
          <Fact value="87 C" label="70 bonnes réponses exigées" c={c} last />
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label, c }: { value: string; label: string; c: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.stat, { backgroundColor: c.card }]}>
      <Text style={[styles.statValue, { color: c.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.mute }]}>{label}</Text>
    </View>
  );
}

function Tile({ title, sub, color, onPress }: { title: string; sub: string; color: string; onPress: () => void }) {
  return (
    <PressScale onPress={onPress} accessibilityRole="button" style={[styles.tile, { backgroundColor: color }]}>
      <Text style={[styles.tileTitle, { color: T.onAccent }]}>{title}</Text>
      <Text style={[styles.tileSub, { color: T.onAccent }]}>{sub}</Text>
    </PressScale>
  );
}

function Fact({
  value,
  label,
  c,
  last,
}: {
  value: string;
  label: string;
  c: ReturnType<typeof useColors>;
  last?: boolean;
}) {
  return (
    <View style={[styles.fact, !last && { borderBottomWidth: 1, borderColor: c.line }]}>
      <Text style={[styles.factValue, { color: c.ink }]}>{value}</Text>
      <Text style={[styles.factLabel, { color: c.mute }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: T.headAmf,
    paddingHorizontal: 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 6,
    borderColor: T.rose,
    backgroundColor: T.ink,
  },
  logoText: { color: T.ink, fontSize: 18, fontWeight: '800' },
  title: { color: T.ink, fontSize: 38, lineHeight: 42, fontWeight: '800', marginTop: 4 },
  lead: { color: T.ink, opacity: 0.95, fontSize: 16.5, lineHeight: 25, marginTop: 12 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    height: 22,
  },
  lineRail: {
    position: 'absolute',
    left: 4,
    right: 4,
    height: 6,
    borderRadius: 3,
    backgroundColor: T.veilLine,
  },
  lineDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 5 },
  lineLabel: { color: T.ink, fontSize: 14, fontWeight: '600', marginTop: 10 },
  wrap: { paddingHorizontal: 20 },
  card: { borderRadius: 16, padding: 18, marginTop: -14 },
  kicker: { fontSize: 13, fontWeight: '700' },
  cardTitle: { fontSize: 21, lineHeight: 26, fontWeight: '800', marginTop: 4 },
  cardMeta: { fontSize: 14, marginTop: 6 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, borderRadius: 14, padding: 12 },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 13, lineHeight: 17, marginTop: 2 },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '45%', flexGrow: 1, minHeight: 112, borderRadius: 16, padding: 16, justifyContent: 'flex-end' },
  tileTitle: { fontSize: 18, fontWeight: '800' },
  tileSub: { fontSize: 13.5, lineHeight: 18, marginTop: 4, opacity: 0.95 },
  facts: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 16 },
  fact: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 12 },
  factValue: { fontSize: 20, fontWeight: '800', width: 70 },
  factLabel: { fontSize: 15, flex: 1 },
});
