import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeIn } from '../anim';
import { review } from '../../lib/corrector';
import type { Mark } from '../../lib/corrector';
import { useCourse, useEnColors } from '../../lib/course';
import { useColors } from '../../lib/colors';
import { T } from '../../lib/theme';

/** Garde la majuscule du mot remplacé. */
const sameCase = (from: string, to: string) =>
  from[0] && from[0] !== from[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to;

const flagged = (m: Mark) => m.kind !== 'ok';

/**
 * Relecture d'un texte libre par le correcteur hors ligne : mots à vérifier surlignés (touche un mot
 * pour voir la suggestion et l'appliquer), nombre de phrases, mots de la semaine employés.
 */
export function ReviewPanel({
  text,
  week,
  instruction,
  onChange,
}: {
  text: string;
  week: number;
  instruction?: string;
  /** Si présent : les suggestions peuvent être appliquées au texte. */
  onChange?: (t: string) => void;
}) {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const r = useMemo(() => review(C, text, week, instruction), [C, text, week, instruction]);
  const [sel, setSel] = useState<number | null>(null);
  const color = (m: Mark) =>
    m.kind === 'typo' || m.kind === 'accent' ? T.amber : m.kind === 'french' ? T.violet : c.mute;

  if (!r.wordCount) return null;
  const toCheck = r.marks.filter((x) => flagged(x.m));
  const typos = toCheck.filter((x) => x.m.kind === 'typo' || x.m.kind === 'accent').length;
  const french = toCheck.filter((x) => x.m.kind === 'french').length;
  const unknown = toCheck.filter((x) => x.m.kind === 'unknown').length;
  const cur = sel != null ? r.marks[sel] : null;

  // Le texte, avec les mots à vérifier colorés et touchables.
  const pieces: React.ReactNode[] = [];
  let pos = 0;
  r.marks.forEach((x, i) => {
    if (x.at > pos) pieces.push(text.slice(pos, x.at));
    pieces.push(
      flagged(x.m) ? (
        <Text
          key={i}
          onPress={() => setSel(i === sel ? null : i)}
          accessibilityRole="button"
          style={{
            color: color(x.m),
            fontWeight: '700',
            textDecorationLine: 'underline',
            textDecorationStyle: x.m.kind === 'unknown' ? 'dotted' : 'solid',
            backgroundColor: i === sel ? e.soft : undefined,
          }}
        >
          {x.w}
        </Text>
      ) : (
        x.w
      ),
    );
    pos = x.at + x.w.length;
  });
  if (pos < text.length) pieces.push(text.slice(pos));

  const replace = (to: string) => {
    if (!cur || !onChange) return;
    onChange(text.slice(0, cur.at) + sameCase(cur.w, to) + text.slice(cur.at + cur.w.length));
    setSel(null);
  };

  return (
    <FadeIn style={[styles.box, { backgroundColor: c.bg, borderColor: c.line }]}>
      <Text style={[styles.title, { color: c.ink }]}>Relecture de l’assistant</Text>
      <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20 }}>
        {r.sentences} phrase{r.sentences > 1 ? 's' : ''}
        {r.wanted ? (r.sentences >= r.wanted ? ` sur ${r.wanted} demandées ✓` : ` sur ${r.wanted} demandées`) : ''} ·{' '}
        {r.wordCount} mots ·{' '}
        {toCheck.length ? `${toCheck.length} à vérifier` : 'tous les mots sont dans le cours ✓'}
      </Text>
      <Text style={[styles.text, { color: c.ink }]}>{pieces}</Text>

      {cur && (
        <View style={[styles.detail, { backgroundColor: e.soft }]}>
          <Text style={{ color: c.ink, fontWeight: '800' }}>{cur.w}</Text>
          <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20 }}>
            {cur.m.kind === 'accent'
              ? 'Dans le cours, ce mot s’écrit avec un accent ou une lettre spéciale :'
              : cur.m.kind === 'typo'
                ? 'Ce mot n’est pas dans le cours, mais il ressemble à :'
                : cur.m.kind === 'french'
                  ? cur.m.fix
                    ? `C’est un mot français. En ${C.lang}, le cours dit :`
                    : `C’est un mot français : il n’a pas d’équivalent direct dans le cours.`
                  : 'Ce mot n’est pas dans le cours. Il n’est pas forcément faux (nom propre, forme pas encore vue) : vérifie-le.'}
          </Text>
          <View style={styles.fixes}>
            {(cur.m.kind === 'typo' ? cur.m.fix : cur.m.kind === 'accent' || (cur.m.kind === 'french' && cur.m.fix) ? [cur.m.fix as string] : []).map(
              (f) => (
                <Pressable
                  key={f}
                  onPress={() => replace(f)}
                  disabled={!onChange}
                  accessibilityRole="button"
                  accessibilityLabel={onChange ? `Remplacer par ${f}` : f}
                  style={[styles.fix, { backgroundColor: e.blue }]}
                >
                  <Text style={{ color: c.bg, fontWeight: '700' }}>
                    {f}
                    {onChange ? '  ↩' : ''}
                  </Text>
                </Pressable>
              ),
            )}
          </View>
        </View>
      )}

      {toCheck.length > 0 && !cur && (
        <Text style={{ color: c.mute, fontSize: 13 }}>Touche un mot souligné pour voir la suggestion.</Text>
      )}
      <View style={{ gap: 2 }}>
        {typos > 0 && <Legend color={T.amber} label={`${typos} faute${typos > 1 ? 's' : ''} de frappe ou d’accent probable${typos > 1 ? 's' : ''}`} />}
        {french > 0 && <Legend color={T.violet} label={`${french} mot${french > 1 ? 's' : ''} français`} />}
        {unknown > 0 && <Legend color={c.mute} label={`${unknown} mot${unknown > 1 ? 's' : ''} absent${unknown > 1 ? 's' : ''} du cours (pas forcément faux)`} />}
      </View>
      {r.weekWords.length > 0 && (
        <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20 }}>
          <Text style={{ fontWeight: '700' }}>Mots de la semaine {week} employés : </Text>
          {r.weekWords.join(', ')}
        </Text>
      )}
      <Text style={{ color: c.mute, fontSize: 12, lineHeight: 17 }}>
        L’assistant vérifie les mots, pas encore la grammaire ni l’ordre des mots. Une relecture par quelqu’un qui parle
        la langue reste utile.
      </Text>
    </FadeIn>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ color, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8, marginTop: 10 },
  title: { fontWeight: '800', fontSize: 16 },
  text: { fontSize: 16, lineHeight: 25 },
  detail: { borderRadius: 12, padding: 12, gap: 6 },
  fixes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fix: { borderRadius: 10, paddingHorizontal: 12, minHeight: 38, justifyContent: 'center' },
});
