import { Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';
import { IntroDone, Screen3D } from '../components/anim';
import { Splash } from '../components/Splash';
import { StatusBar } from 'expo-status-bar';
import { useColors } from '../lib/colors';
import { Music } from '../lib/music';
import { CR, EN, ES, JA, KO, LN, LR, PL, SW } from '../lib/course';
import { LangProgressProvider } from '../lib/enProgress';
import { LastPage } from '../lib/lastPage';
import { FrProgressProvider } from '../lib/frProgress';
import { VeProgressProvider } from '../lib/veProgress';
import { ProgressProvider } from '../lib/progress';
import { WEB_MAX_WIDTH } from '../lib/screen';
import { T } from '../lib/theme';

const NAVY = T.headFr;

// L'accueil est toujours sous les autres écrans : une page ouverte directement par son adresse
// (lien, rafraîchissement du navigateur) garde ainsi son bouton « Retour ».
export const unstable_settings = { initialRouteName: 'index' };

const web = Platform.OS === 'web';
const webFrame = {
  flex: 1,
  width: '100%' as const,
  maxWidth: WEB_MAX_WIDTH,
  alignSelf: 'center' as const,
  overflow: 'hidden' as const,
  backgroundColor: T.bg,
  boxShadow: '0 0 40px rgba(27,29,36,0.12)',
};

export default function RootLayout() {
  const c = useColors();
  // Écran de chargement de 2 secondes, une seule fois à l'ouverture de l'app.
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  const navyHeader = {
    headerStyle: { backgroundColor: NAVY },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const enHeader = {
    headerStyle: { backgroundColor: T.headEn },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const esHeader = {
    headerStyle: { backgroundColor: T.headEs },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const jaHeader = {
    headerStyle: { backgroundColor: T.headJa },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const lnHeader = {
    headerStyle: { backgroundColor: T.headLn },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const plHeader = {
    headerStyle: { backgroundColor: T.headPl },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const swHeader = {
    headerStyle: { backgroundColor: T.headSw },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const lrHeader = {
    headerStyle: { backgroundColor: T.headLr },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const koHeader = {
    headerStyle: { backgroundColor: T.headKo },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const crHeader = {
    headerStyle: { backgroundColor: T.headCr },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  const veHeader = {
    headerStyle: { backgroundColor: T.headVe },
    headerTintColor: T.ink,
    headerShadowVisible: false,
  };
  return (
    <ProgressProvider>
      <FrProgressProvider>
        <VeProgressProvider>
          <LangProgressProvider course={EN}>
            <LangProgressProvider course={LN}>
              <LangProgressProvider course={ES}>
                <LangProgressProvider course={JA}>
                  <LangProgressProvider course={PL}>
                    <LangProgressProvider course={SW}>
                    <LangProgressProvider course={LR}>
                    <LangProgressProvider course={KO}>
                    <LangProgressProvider course={CR}>
                  <IntroDone.Provider value={!loading}>
                    {/* Sur le web, l'app prend la largeur de la fenêtre (plafonnée et centrée sur très grand écran) ; sur mobile, tout l'écran. */}
                    <View style={web ? webFrame : { flex: 1 }}>
                      <StatusBar style="dark" />
                      <Stack
                        // Chaque écran entre en 3D (voir Screen3D).
                        screenLayout={({ children, navigation }) => (
                          <Screen3D navigation={navigation}>{children}</Screen3D>
                        )}
                        screenOptions={{
                          headerStyle: { backgroundColor: c.bg },
                          headerTintColor: c.ink,
                          headerTitleStyle: { fontWeight: '800' },
                          headerBackTitle: 'Retour',
                          contentStyle: { backgroundColor: c.bg },
                        }}
                      >
                        <Stack.Screen name="index" options={{ headerShown: false, title: 'Catégories' }} />
                        <Stack.Screen name="categorie/[id]" options={{ headerShown: false, title: 'Catégorie' }} />
                        {/* Accueils des sections : on y entre et on en sort uniquement par l'accueil (pas d'onglets). */}
                        <Stack.Screen name="amf" options={{ headerShown: false, title: 'AMF' }} />
                        <Stack.Screen name="francais" options={{ headerShown: false, title: 'Français' }} />
                        <Stack.Screen name="politique" options={{ headerShown: false, title: 'Ve République' }} />
                        <Stack.Screen name="anglais" options={{ headerShown: false, title: 'Anglais' }} />
                        <Stack.Screen name="espagnol" options={{ headerShown: false, title: 'Espagnol' }} />
                        <Stack.Screen name="japonais" options={{ headerShown: false, title: 'Japonais' }} />
                        <Stack.Screen name="lingala" options={{ headerShown: false, title: 'Lingala' }} />
                        <Stack.Screen name="pulaar" options={{ headerShown: false, title: 'Pulaar' }} />
                        <Stack.Screen name="swahili" options={{ headerShown: false, title: 'Swahili' }} />
                        <Stack.Screen name="laari" options={{ headerShown: false, title: 'Laari' }} />
                        <Stack.Screen name="coreen" options={{ headerShown: false, title: 'Coréen' }} />
                        <Stack.Screen name="creole" options={{ headerShown: false, title: 'Créole' }} />
                        {/* Certification AMF */}
                        <Stack.Screen name="parcours" options={{ title: 'Parcours' }} />
                        <Stack.Screen name="examen" options={{ title: 'Examen blanc' }} />
                        <Stack.Screen name="erreurs" options={{ title: 'Mes erreurs' }} />
                        <Stack.Screen name="fiche" options={{ title: 'Chiffres clés' }} />
                        {/* Cours de français */}
                        <Stack.Screen name="francais/lecon/[id]" options={{ title: 'Leçon', ...navyHeader }} />
                        <Stack.Screen name="francais/exo/[id]" options={{ title: 'Exercice', ...navyHeader }} />
                        <Stack.Screen name="francais/dictee/[id]" options={{ title: 'Dictée', ...navyHeader }} />
                        <Stack.Screen name="francais/assistant" options={{ title: 'Assistant', ...navyHeader }} />
                        {/* Ve République */}
                        <Stack.Screen name="ve/chapitre/[i]" options={{ title: 'Chapitre', ...veHeader }} />
                        <Stack.Screen name="ve/jeu/[g]" options={{ title: 'Jeu', ...veHeader }} />
                        {/* Anglais en 12 semaines */}
                        <Stack.Screen name="anglais/semaine/[n]" options={{ title: 'Semaine', ...enHeader }} />
                        <Stack.Screen name="anglais/verbes" options={{ title: 'Verbes irréguliers', ...enHeader }} />
                        <Stack.Screen name="anglais/revision" options={{ title: 'Révision', ...enHeader }} />
                        <Stack.Screen name="anglais/assistant" options={{ title: 'Assistant', ...enHeader }} />
                        {/* Lingala en 12 semaines */}
                        <Stack.Screen name="lingala/semaine/[n]" options={{ title: 'Semaine', ...lnHeader }} />
                        <Stack.Screen name="lingala/verbes" options={{ title: 'Conjugaison', ...lnHeader }} />
                        <Stack.Screen name="lingala/revision" options={{ title: 'Révision', ...lnHeader }} />
                        <Stack.Screen name="lingala/assistant" options={{ title: 'Assistant', ...lnHeader }} />
                        {/* Espagnol en 12 semaines */}
                        <Stack.Screen name="espagnol/semaine/[n]" options={{ title: 'Semaine', ...esHeader }} />
                        <Stack.Screen name="espagnol/verbes" options={{ title: 'Verbes irréguliers', ...esHeader }} />
                        <Stack.Screen name="espagnol/revision" options={{ title: 'Révision', ...esHeader }} />
                        <Stack.Screen name="espagnol/assistant" options={{ title: 'Assistant', ...esHeader }} />
                        {/* Japonais en 12 semaines */}
                        <Stack.Screen name="japonais/semaine/[n]" options={{ title: 'Semaine', ...jaHeader }} />
                        <Stack.Screen name="japonais/verbes" options={{ title: 'Conjugaison', ...jaHeader }} />
                        <Stack.Screen name="japonais/revision" options={{ title: 'Révision', ...jaHeader }} />
                        <Stack.Screen name="japonais/assistant" options={{ title: 'Assistant', ...jaHeader }} />
                        <Stack.Screen name="japonais/kana" options={{ title: 'Kana', ...jaHeader }} />
                        {/* Pulaar en 12 semaines */}
                        <Stack.Screen name="pulaar/semaine/[n]" options={{ title: 'Semaine', ...plHeader }} />
                        <Stack.Screen name="pulaar/verbes" options={{ title: 'Conjugaison', ...plHeader }} />
                        <Stack.Screen name="pulaar/revision" options={{ title: 'Révision', ...plHeader }} />
                        <Stack.Screen name="pulaar/assistant" options={{ title: 'Assistant', ...plHeader }} />
                        {/* Swahili en 12 semaines */}
                        <Stack.Screen name="swahili/semaine/[n]" options={{ title: 'Semaine', ...swHeader }} />
                        <Stack.Screen name="swahili/verbes" options={{ title: 'Conjugaison', ...swHeader }} />
                        <Stack.Screen name="swahili/revision" options={{ title: 'Révision', ...swHeader }} />
                        <Stack.Screen name="swahili/assistant" options={{ title: 'Assistant', ...swHeader }} />
                        {/* Laari en 12 semaines */}
                        <Stack.Screen name="laari/semaine/[n]" options={{ title: 'Semaine', ...lrHeader }} />
                        <Stack.Screen name="laari/verbes" options={{ title: 'Conjugaison', ...lrHeader }} />
                        <Stack.Screen name="laari/revision" options={{ title: 'Révision', ...lrHeader }} />
                        <Stack.Screen name="laari/assistant" options={{ title: 'Assistant', ...lrHeader }} />
                        {/* Coréen en 12 semaines */}
                        <Stack.Screen name="coreen/semaine/[n]" options={{ title: 'Semaine', ...koHeader }} />
                        <Stack.Screen name="coreen/verbes" options={{ title: 'Conjugaison', ...koHeader }} />
                        <Stack.Screen name="coreen/revision" options={{ title: 'Révision', ...koHeader }} />
                        <Stack.Screen name="coreen/assistant" options={{ title: 'Assistant', ...koHeader }} />
                        {/* Créole en 12 semaines */}
                        <Stack.Screen name="creole/semaine/[n]" options={{ title: 'Semaine', ...crHeader }} />
                        <Stack.Screen name="creole/verbes" options={{ title: 'Conjugaison', ...crHeader }} />
                        <Stack.Screen name="creole/revision" options={{ title: 'Révision', ...crHeader }} />
                        <Stack.Screen name="creole/assistant" options={{ title: 'Assistant', ...crHeader }} />
                      </Stack>
                      {/* Bande son et bouton ♪ (masqués pendant l'écran de chargement). */}
                      {!loading && <Music />}
                      {/* Appli native : rouvre la dernière page si le téléphone a fermé l'app en arrière-plan. */}
                      <LastPage />
                      {loading && <Splash onDone={done} />}
                    </View>
                  </IntroDone.Provider>
                    </LangProgressProvider>
                    </LangProgressProvider>
                    </LangProgressProvider>
                    </LangProgressProvider>
                  </LangProgressProvider>
                </LangProgressProvider>
              </LangProgressProvider>
            </LangProgressProvider>
          </LangProgressProvider>
        </VeProgressProvider>
      </FrProgressProvider>
    </ProgressProvider>
  );
}
