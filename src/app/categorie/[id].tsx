import { Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Carousel } from '../../components/Carousel';
import { HomeLink } from '../../components/HomeLink';
import { categoryById, useSections } from '../../lib/sections';
import { T } from '../../lib/theme';

/** Une catégorie (Finance, Culture générale, Grammaire, Langues) : le carrousel 3D de ses sections. */
export default function Categorie() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cat = categoryById(String(id));
  const items = useSections().filter((s) => s.cat === cat?.id);
  if (!cat) return <Redirect href="/" />;
  return (
    <Carousel
      items={items}
      head={
        <>
          <HomeLink />
          <Text style={[styles.kicker, { color: cat.color }]}>Catégorie</Text>
          <Text style={styles.h1}>{cat.title}</Text>
          <Text style={styles.lead}>
            {items.length > 1
              ? 'Fais glisser les cartes, puis touche un cours pour l’ouvrir.'
              : 'Touche la carte pour ouvrir le cours.'}
          </Text>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: 13, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
  h1: { color: T.ink, fontSize: 34, fontWeight: '900', letterSpacing: -0.8, marginTop: 2 },
  lead: { color: T.mute, fontSize: 15, lineHeight: 21, marginTop: 6 },
});
