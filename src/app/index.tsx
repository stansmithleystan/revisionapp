import { Linking, StyleSheet, Text, View } from 'react-native';
import { Carousel } from '../components/Carousel';
import { CATEGORIES, useSections } from '../lib/sections';
import type { CarouselItem } from '../lib/sections';
import { T } from '../lib/theme';

/**
 * Accueil : un carrousel 3D des quatre catégories (Finance, Culture générale, Grammaire, Langues).
 * Toucher une catégorie ouvre son propre carrousel de sections.
 */
export default function Accueil() {
  const sections = useSections();
  const items: CarouselItem[] = CATEGORIES.map((c) => {
    const list = sections.filter((s) => s.cat === c.id);
    const pct = list.reduce((a, s) => a + s.pct, 0) / list.length;
    return {
      href: `/categorie/${c.id}`,
      badge: c.badge,
      color: c.color,
      deep: c.deep,
      title: c.title,
      desc: c.desc,
      pct,
      info: list.length > 1 ? `${list.length} cours · ${Math.round(pct * 100)} % fait` : list[0].info,
      kind: c.kind,
    };
  });
  return (
    <Carousel
      items={items}
      head={
        <>
          <View style={styles.logoRow}>
            <View style={styles.logoDot} />
            <Text style={styles.logo}>Ligne AMF</Text>
          </View>
          <Text style={styles.h1}>Que veux-tu réviser ?</Text>
          <Text style={styles.lead}>Fais glisser les cartes, puis touche une catégorie pour l’ouvrir.</Text>
          {/* Crédits de la bande son (licence CC BY 4.0 : l'auteur doit être cité). */}
          <Text style={styles.credit}>
            Musiques :{' '}
            <Text
              style={styles.link}
              accessibilityRole="link"
              onPress={() => Linking.openURL('https://freemusicarchive.org/music/geoff-harvey-purple-planet-music/')}
            >
              Geoff Harvey (Purple Planet Music)
            </Text>
            , licence{' '}
            <Text
              style={styles.link}
              accessibilityRole="link"
              onPress={() => Linking.openURL('https://creativecommons.org/licenses/by/4.0/deed.fr')}
            >
              CC BY 4.0
            </Text>
            .
          </Text>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  logoDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: T.teal },
  logo: { color: T.ink, fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  h1: { color: T.ink, fontSize: 34, fontWeight: '900', letterSpacing: -0.8 },
  lead: { color: T.mute, fontSize: 15, lineHeight: 21, marginTop: 6 },
  credit: { color: T.mute, fontSize: 12, lineHeight: 17, marginTop: 6 },
  link: { textDecorationLine: 'underline' },
});
