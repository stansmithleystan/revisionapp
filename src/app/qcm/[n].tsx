import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Quiz } from '../../components/Quiz';
import { colorOf, getTheme, onColorOf, shuffle } from '../../lib/content';
import { useColors } from '../../lib/colors';

export default function ThemeQuiz() {
  const { n: raw } = useLocalSearchParams<{ n: string }>();
  const n = Number(raw);
  const t = getTheme(n);
  const c = useColors();
  const questions = useMemo(() => (t ? shuffle(t.qcm) : []), [t]);

  if (!t) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={{ color: c.ink }}>Thème introuvable.</Text>
      </View>
    );
  }
  return (
    <>
      <Stack.Screen
        options={{
          title: `QCM · thème ${n}`,
          headerStyle: { backgroundColor: colorOf(n) },
          headerTintColor: onColorOf(n),
          headerShadowVisible: false,
        }}
      />
      <Quiz questions={questions} feedback n={n} reshuffle />
    </>
  );
}
