import { usePathname, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { PressScale } from './anim';
import { categoryById, categoryOfPath } from '../lib/sections';
import { T } from '../lib/theme';

/**
 * Bouton de retour en haut des pages : d'une section vers sa catégorie (« ‹ Langues »),
 * d'une catégorie vers l'accueil (« ‹ Accueil »). Il n'y a pas d'onglets : c'est le seul moyen
 * de revenir aux carrousels pour changer de section.
 */
export function HomeLink({ color = T.ink as string }: { color?: string }) {
  const router = useRouter();
  const cat = categoryById(categoryOfPath(usePathname()) ?? '');
  const label = cat ? cat.title : 'Accueil';
  const target = (cat ? `/categorie/${cat.id}` : '/') as Href;
  return (
    <PressScale
      onPress={() => (router.canGoBack() ? router.back() : router.replace(target))}
      accessibilityRole="button"
      accessibilityLabel={cat ? `Revenir à la catégorie ${cat.title}` : 'Revenir à l’accueil'}
      hitSlop={10}
      style={styles.btn}
    >
      <View style={[styles.icon, { borderColor: color }]}>
        <Text style={[styles.arrow, { color }]}>‹</Text>
      </View>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: T.veil,
    borderRadius: 999,
    paddingLeft: 4,
    paddingRight: 14,
    paddingVertical: 4,
    marginBottom: 16,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 20, fontWeight: '700', lineHeight: 22, marginTop: -2 },
  text: { fontSize: 14, fontWeight: '800' },
});
