import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { PressScale } from './anim';
import { T } from '../lib/theme';

/**
 * Bouton « Accueil » en haut des pages de section. Il n'y a pas d'onglets :
 * c'est le seul moyen de revenir au carrousel pour changer de section.
 */
export function HomeLink({ color = T.ink as string }: { color?: string }) {
  const router = useRouter();
  return (
    <PressScale
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="Revenir à l’accueil pour changer de section"
      hitSlop={10}
      style={styles.btn}
    >
      <View style={[styles.icon, { borderColor: color }]}>
        <Text style={[styles.arrow, { color }]}>‹</Text>
      </View>
      <Text style={[styles.text, { color }]}>Accueil</Text>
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
