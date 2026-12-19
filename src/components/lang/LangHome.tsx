import { useIsFocused, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { depth, FadeIn, Prism3D, PressScale, stagger, Sway3D } from '../anim';
import { Character3D } from '../Character3D';
import { HomeLink } from '../HomeLink';
import { useCourse } from '../../lib/course';
import { useColors } from '../../lib/colors';
import { checksOf, currentWeek, toReview, useEnProgress, weekDone, weekPct } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

/** Accueil d'un cours de langue en 12 semaines (anglais ou lingala, selon useCourse). */
export function LangHome() {
  const bleed = useBleed(20);
  const c = useColors();
  const C = useCourse();
  const { PHASES, ROUTINE, verbs, weekByN, weeks } = C;
  const e = C.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { state, resetAll } = useEnProgress();

  const cur = weekByN(currentWeek(state))!;
  const started = checksOf(state, cur.n).some(Boolean);
  const rv = toReview(state, C);
  const doneWeeks = weeks.filter((w) => weekDone(state, w.n)).length;
  // Les kana du quiz (japonais) sont rangés avec les verbes, sous « kana:… » : on les compte à part.
  const verbsKnown = Object.entries(state.verbs).filter(([k, x]) => x === 1 && !k.startsWith('kana:')).length;
  const kanaKnown = Object.entries(state.verbs).filter(([k, x]) => x === 1 && k.startsWith('kana:')).length;
  const kanaTotal = C.kana?.filter((x) => x[0] !== '-').length ?? 0;

  return (
    <ScrollView contentContainerStyle={[{ paddingBottom: 32 }, column]}>
      {focused && <StatusBar style="dark" />}
      <View style={[styles.hero, { backgroundColor: e.deep, paddingTop: insets.top + 12 }, bleed]}>
        <HomeLink />
        <View style={styles.topRow}>
          <Text style={styles.brand}>{C.name} · 12 semaines</Text>
          <Text style={[styles.gp, { color: e.onDeep }]}>{doneWeeks} / 12 semaines</Text>
        </View>
        <View style={styles.gbar}>
          <View style={[styles.gbarIn, { width: `${(doneWeeks / 12) * 100}%` }]} />
        </View>
        {/* Cube 3D qui tourne, avec des mots de la langue sur ses faces. */}
        <View style={[styles.cubeRow, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
          <Prism3D
            size={92}
            height={64}
            faces={C.cube.slice(0, 6).map((w, i) => (
              <View
                key={w}
                style={[styles.face, { backgroundColor: [e.blue, e.red, T.mint, T.violet, T.teal, T.amber][i] }]}
              >
                <Text style={styles.faceText}>{w}</Text>
              </View>
            ))}
          />
          {/* Personnage 3D de la langue. */}
          <Character3D kind={C.id} style={styles.character} />
        </View>
        <Text style={[styles.kicker, { color: e.kicker }]}>{C.kicker}</Text>
        <Text style={styles.h1}>
          Semaine {cur.n} : {cur.title}
        </Text>
        <Text style={[styles.lead, { color: e.onDeep }]}>{cur.tag}</Text>
        <PressScale
          onPress={() => router.push(`${C.base}/semaine/${cur.n}` as Href)}
          style={[styles.cta, depth, { backgroundColor: e.red }]}
          accessibilityRole="button"
        >
          <Text style={styles.ctaText}>
            {started ? 'Continuer la semaine' : 'Commencer la semaine'} {cur.n}
          </Text>
        </PressScale>
        <Sway3D style={[styles.today, depth]}>
          <Text style={styles.todayTitle}>Ta séance du jour</Text>
          {ROUTINE.map((r) => (
            <View key={r[1]} style={styles.blk}>
              <Text style={[styles.blkTime, { backgroundColor: e.deep }]}>{r[0]}</Text>
              <Text style={styles.blkText}>{r[1]}</Text>
            </View>
          ))}
        </Sway3D>
      </View>

      <View style={styles.wrap}>
        {[1, 2, 3].map((p) => (
          <View key={p} style={styles.phase}>
            <Text style={[styles.h2, { color: c.ink }]}>
              Phase {p} : {PHASES[p][0]}
            </Text>
            <Text style={[styles.phaseSub, { color: c.mute }]}>{PHASES[p][1]}</Text>
            {weeks
              .filter((w) => w.phase === p)
              .map((w, k) => {
                const pc = weekPct(state, w.n);
                return (
                  <FadeIn key={w.n} delay={stagger(k, 70)}>
                    <PressScale
                      onPress={() => router.push(`${C.base}/semaine/${w.n}` as Href)}
                      accessibilityRole="button"
                      style={[
                        styles.wk,
                        depth,
                        { backgroundColor: e.soft, borderColor: pc === 100 ? e.ok : 'transparent' },
                      ]}
                    >
                      <Text style={[styles.wkNo, { color: e.red }]}>Semaine {w.n}</Text>
                      <Text style={[styles.wkTitle, { color: c.ink }]}>{w.title}</Text>
                      <Text style={[styles.wkTag, { color: c.mute }]}>
                        {w.tag.split('·')[0].replace('Grammaire : ', '')}
                      </Text>
                      <View style={[styles.pb, { backgroundColor: c.line }]}>
                        <View style={{ width: `${pc}%`, height: '100%', backgroundColor: e.ok }} />
                      </View>
                      <Text style={[styles.wkSt, { color: c.mute }]}>
                        {pc === 100 ? 'Terminée' : `${pc} % · ${w.cards.length} cartes`}
                      </Text>
                    </PressScale>
                  </FadeIn>
                );
              })}
          </View>
        ))}

        {C.kana && (
          <View style={[styles.band, depth, { backgroundColor: e.blue }]}>
            <Text style={styles.bandTitle}>Hiragana et katakana</Text>
            <Text style={styles.bandText}>
              Les {kanaTotal} kana en tableaux, avec un quiz de lecture.
              {kanaKnown ? ` ${kanaKnown} kana sus.` : ''}
            </Text>
            <Pressable
              onPress={() => router.push(`${C.base}/kana` as Href)}
              style={styles.bandBtn}
              accessibilityRole="button"
            >
              <Text style={[styles.bandBtnText, { color: e.blue }]}>Apprendre les kana</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.band, depth, { backgroundColor: e.deep, borderWidth: 2, borderColor: e.blue }]}>
          <Text style={[styles.bandTitle, { color: T.ink }]}>Assistant hors ligne</Text>
          <Text style={[styles.bandText, { color: e.onDeep }]}>
            Traduis un mot dans les deux sens et fais des séries d’exercices toujours nouvelles, sans connexion. Les
            mots ratés reviennent plus souvent.
          </Text>
          <Pressable
            onPress={() => router.push(`${C.base}/assistant` as Href)}
            style={styles.bandBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.bandBtnText, { color: e.blue }]}>Ouvrir l’assistant</Text>
          </Pressable>
        </View>

        <View style={[styles.band, depth, { backgroundColor: e.red }]}>
          <Text style={styles.bandTitle}>{C.verbsTitle}</Text>
          <Text style={styles.bandText}>
            {verbs.length} verbes : {C.verbsBand}
            {verbsKnown ? ` ${verbsKnown} verbes sus.` : ''}
          </Text>
          <Pressable
            onPress={() => router.push(`${C.base}/verbes` as Href)}
            style={styles.bandBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.bandBtnText, { color: T.rose }]}>Ouvrir la fiche</Text>
          </Pressable>
        </View>

        <View style={[styles.review, { backgroundColor: e.soft }]}>
          <Text style={[styles.reviewTitle, { color: c.ink }]}>Cartes à revoir</Text>
          <Text style={{ color: c.mute, fontSize: 14 }}>
            {rv.length
              ? `${rv.length} ${rv.length > 1 ? 'cartes marquées' : 'carte marquée'} « À revoir » dans les semaines commencées.`
              : 'Aucune carte à revoir pour le moment.'}
          </Text>
          {rv.length > 0 && (
            <Pressable
              onPress={() => router.push(`${C.base}/revision` as Href)}
              style={[styles.primary, { backgroundColor: e.blue }]}
              accessibilityRole="button"
            >
              <Text style={[styles.primaryText, { color: c.bg }]}>Réviser maintenant</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={() =>
            Alert.alert(
              'Tout remettre à zéro ?',
              'Séances cochées, cartes, verbes, exercices et carnet d’erreurs seront effacés.',
              [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Effacer', style: 'destructive', onPress: resetAll },
              ],
            )
          }
          style={styles.reset}
        >
          <Text style={{ color: c.mute, fontSize: 14, textDecorationLine: 'underline' }}>
            Remettre ma progression à zéro
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const SERIF = 'Georgia';
const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 32, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: T.ink, fontFamily: SERIF, fontSize: 20 },
  gp: { fontSize: 13, fontWeight: '600' },
  gbar: {
    height: 8,
    backgroundColor: T.veil,
    borderRadius: 9,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 22,
  },
  gbarIn: { height: '100%', backgroundColor: T.amber },
  kicker: { fontWeight: '700', fontSize: 14, marginBottom: 8 },
  h1: { color: T.ink, fontFamily: SERIF, fontSize: 34, lineHeight: 38 },
  lead: { fontSize: 15, lineHeight: 22, marginTop: 8 },
  cta: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 18,
    justifyContent: 'center',
    marginTop: 16,
  },
  ctaText: { color: T.onAccent, fontWeight: '800', fontSize: 16 },
  character: { width: 120, height: 156 },
  cubeRow: { alignItems: 'flex-start', marginBottom: 14, marginLeft: -10 },
  face: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.veilLine,
  },
  faceText: { color: T.onAccent, fontWeight: '900', fontSize: 15 },
  today: { backgroundColor: T.card, borderWidth: 1, borderColor: T.line, borderRadius: 18, padding: 18, marginTop: 22 },
  todayTitle: { color: T.ink, fontWeight: '800', fontSize: 15, marginBottom: 6 },
  blk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: T.line,
  },
  blkTime: {
    color: T.ink,
    width: 56,
    textAlign: 'center',
    borderRadius: 10,
    overflow: 'hidden',
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '700',
  },
  blkText: { color: T.ink, flex: 1, fontSize: 14 },
  wrap: { paddingHorizontal: 20 },
  phase: { paddingTop: 28 },
  h2: { fontFamily: SERIF, fontSize: 26, lineHeight: 30 },
  phaseSub: { fontSize: 15, lineHeight: 21, marginTop: 4, marginBottom: 12 },
  wk: { borderRadius: 16, padding: 16, borderWidth: 2, gap: 6, marginBottom: 12 },
  wkNo: { fontWeight: '800', fontSize: 13 },
  wkTitle: { fontWeight: '700', fontSize: 17, lineHeight: 22 },
  wkTag: { fontSize: 13, lineHeight: 18 },
  pb: { height: 6, borderRadius: 9, overflow: 'hidden', marginTop: 4 },
  wkSt: { fontSize: 12 },
  band: { borderRadius: 18, padding: 20, marginTop: 22, gap: 6 },
  bandTitle: { color: T.onAccent, fontFamily: SERIF, fontSize: 22 },
  bandText: { color: T.onAccent, fontSize: 14, lineHeight: 20 },
  bandBtn: {
    backgroundColor: T.bg,
    alignSelf: 'flex-start',
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    marginTop: 8,
  },
  bandBtnText: { fontWeight: '700' },
  review: { borderRadius: 18, padding: 20, marginTop: 16, gap: 6 },
  reviewTitle: { fontWeight: '800', fontSize: 20 },
  primary: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { fontWeight: '700' },
  reset: { alignSelf: 'center', marginTop: 24, padding: 8 },
});
