import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Quiz } from '../components/Quiz';
import { allQuestions, drawExam } from '../lib/content';
import type { Question } from '../lib/content';
import { useColors } from '../lib/colors';
import { column } from '../lib/screen';

const CHOICES = [
  { k: 30, title: 'Mini examen', sub: '30 questions, environ 30 minutes' },
  { k: 60, title: 'Demi-examen', sub: '60 questions, environ 1 heure' },
  { k: 0, title: 'Toutes les questions', sub: `${allQuestions().length} questions, toute la banque` },
];

export default function Exam() {
  const c = useColors();
  const [run, setRun] = useState<{ id: number; qs: Question[] } | null>(null);

  if (run) return <Quiz key={run.id} questions={run.qs} feedback={false} reshuffle />;

  return (
    <ScrollView contentContainerStyle={[styles.pad, column]}>
      <Text style={[styles.text, { color: c.ink }]}>
        Les questions sont tirées dans tous les thèmes, en proportion de leur poids à l’examen. La correction arrive
        seulement à la fin, avec ton score par thème. Le vrai examen compte 120 questions en 2 heures, soit 1 minute par
        question.
      </Text>
      {CHOICES.map((ch) => (
        <Pressable
          key={ch.k}
          accessibilityRole="button"
          onPress={() => setRun({ id: Date.now(), qs: drawExam(ch.k) })}
          style={({ pressed }) => [styles.choice, { backgroundColor: c.card, borderColor: pressed ? c.ink : c.line }]}
        >
          <Text style={[styles.choiceTitle, { color: c.ink }]}>{ch.title}</Text>
          <Text style={{ color: c.mute, fontSize: 15 }}>{ch.sub}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 12 },
  text: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  choice: { padding: 18, borderRadius: 14, borderWidth: 2 },
  choiceTitle: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
});
