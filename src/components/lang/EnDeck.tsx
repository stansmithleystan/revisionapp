import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeIn, FlipCard, PressScale } from '../anim';
import { cardKey, shuffled } from '../../lib/anglais';
import type { EnCard } from '../../lib/anglais';
import { useCourse, useEnColors } from '../../lib/course';
import { useColors } from '../../lib/colors';
import { useEnProgress } from '../../lib/enProgress';
import { T } from '../../lib/theme';

type Item = [number, EnCard];

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const c = useColors();
  const e = useEnColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.toggle, { backgroundColor: on ? e.blue : e.soft }]}
    >
      <Text style={[styles.toggleText, { color: on ? c.bg : c.ink }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Cartes mémoire. En révision globale (global), une carte marquée « Je sais » sort du paquet.
 * Pour une semaine, « Seulement à revoir » masque les cartes sues.
 */
export function EnDeck({ initial, global }: { initial: Item[]; global?: boolean }) {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const { state, setKnown } = useEnProgress();
  const [deck, setDeck] = useState<Item[]>(initial);
  const [dir, setDir] = useState<'fr' | 'en'>('fr');
  const [only, setOnly] = useState(false);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);

  const isKnown = (x: Item) => state.known[cardKey(x[0], x[1])] === 1;
  const d = only && !global ? deck.filter((x) => !isKnown(x)) : deck;
  const known = deck.filter(isKnown).length;
  const idx = i >= d.length ? 0 : i;

  const tools = (
    <View style={styles.tools}>
      <Toggle label={`Français → ${C.lang}`} on={dir === 'fr'} onPress={() => (setDir('fr'), setFlip(false))} />
      <Toggle label={`${C.name} → français`} on={dir === 'en'} onPress={() => (setDir('en'), setFlip(false))} />
      {!global && (
        <Toggle label="Seulement à revoir" on={only} onPress={() => (setOnly(!only), setI(0), setFlip(false))} />
      )}
      <Toggle label="Mélanger" on={false} onPress={() => (setDeck(shuffled(deck)), setI(0), setFlip(false))} />
    </View>
  );

  if (!d.length) {
    return (
      <View>
        {tools}
        <View style={[styles.empty, { backgroundColor: e.soft }]}>
          <Text style={[styles.emptyTitle, { color: c.ink }]}>Bravo !</Text>
          <Text style={{ color: c.mute, textAlign: 'center' }}>Toutes les cartes de cette sélection sont sues.</Text>
          {!global && (
            <Pressable onPress={() => (setOnly(false), setI(0))} style={[styles.primary, { backgroundColor: e.blue }]}>
              <Text style={[styles.primaryText, { color: c.bg }]}>Revoir toutes les cartes</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const [n, card] = d[idx];
  const front = dir === 'fr' ? card[1] : card[0];
  const back = dir === 'fr' ? card[0] : card[1];

  /** Une face de la carte : recto (question) ou verso (réponse). Le bouton « Écouter » est sur la face dans la langue étudiée, si l'appareil a une voix pour elle. */
  const face = (isBack: boolean) => {
    const en = dir === 'fr' ? isBack : !isBack;
    return (
      <View
        style={[styles.card, { backgroundColor: isBack ? T.roseBg : e.deep, borderColor: isBack ? T.rose : e.blue }]}
      >
        <Text style={styles.lab}>
          {isBack ? 'Réponse' : 'Question'}
          {global ? ` · semaine ${n}` : ''}
        </Text>
        {en && C.speak && (
          <Pressable
            onPress={() => C.speak?.(C.say ? C.say(card[0]) : card[0])}
            style={styles.spk}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={styles.spkText}>▶ Écouter</Text>
          </Pressable>
        )}
        <Text style={styles.txt} adjustsFontSizeToFit numberOfLines={6}>
          {isBack ? back : front}
        </Text>
        {!isBack && <Text style={styles.hint}>Dis la réponse à voix haute, puis touche la carte</Text>}
      </View>
    );
  };

  const mark = (v: 0 | 1) => {
    setKnown(cardKey(n, card), v);
    setFlip(false);
    if (global && v === 1) {
      setDeck(deck.filter((x) => x !== d[idx]));
      setI(idx);
    } else if (only && v === 1) {
      setI(idx); // la carte disparaît de la sélection : la suivante prend sa place
    } else {
      setI(idx + 1 >= d.length ? 0 : idx + 1);
    }
  };

  return (
    <View>
      {tools}
      <FadeIn key={`${idx}-${card[0]}`} from={0} duration={260}>
        <PressScale
          onPress={() => setFlip(!flip)}
          accessibilityRole="button"
          accessibilityLabel={`${flip ? 'Réponse' : 'Question'} : ${flip ? back : front}. Toucher pour retourner la carte.`}
          scaleTo={0.98}
        >
          <FlipCard flipped={flip} front={face(false)} back={face(true)} />
        </PressScale>
      </FadeIn>
      <View style={styles.actions}>
        <PressScale
          onPress={() => mark(0)}
          style={[styles.act, { backgroundColor: e.soft, borderColor: e.red, borderWidth: 2 }]}
        >
          <Text style={[styles.actText, { color: e.red }]}>À revoir</Text>
        </PressScale>
        <PressScale onPress={() => mark(1)} style={[styles.act, { backgroundColor: e.ok }]}>
          <Text style={[styles.actText, { color: T.onAccent }]}>Je sais</Text>
        </PressScale>
      </View>
      <View style={styles.count}>
        <Text style={{ color: c.mute }}>
          Carte {idx + 1} / {d.length}
        </Text>
        <Text style={{ color: c.mute }}>
          {known} / {deck.length} sues
        </Text>
      </View>
      <Text style={[styles.note, { color: c.mute }]}>
        Astuce : dis toujours la réponse à voix haute avant de retourner la carte.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  toggle: { borderRadius: 12, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center' },
  toggleText: { fontWeight: '700', fontSize: 14 },
  card: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1.5,
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  lab: { position: 'absolute', top: 16, left: 20, color: T.ink, opacity: 0.8, fontWeight: '700', fontSize: 13 },
  spk: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: T.veil,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  spkText: { color: T.ink, fontWeight: '700', fontSize: 14 },
  txt: { color: T.ink, fontSize: 30, lineHeight: 36, textAlign: 'center', fontFamily: 'Georgia' },
  hint: { position: 'absolute', bottom: 14, color: T.ink, opacity: 0.75, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  act: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actText: { fontWeight: '800', fontSize: 16 },
  count: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12, marginHorizontal: 2 },
  note: { fontSize: 13 },
  empty: { borderRadius: 18, padding: 28, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 28, fontFamily: 'Georgia' },
  primary: { borderRadius: 12, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', marginTop: 8 },
  primaryText: { fontWeight: '700' },
});
