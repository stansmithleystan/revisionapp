import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useContentWidth } from '../lib/screen';
import type { Block, FormulaPart, Run } from '../lib/content';
import { useColors } from '../lib/colors';
import type { Colors } from '../lib/colors';
import { T } from '../lib/theme';
import { depth, FadeIn } from './anim';

const LINK = T.teal;
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

/** Options d'affichage : police à empattements pour le texte courant, couleur d'accent des titres et tableaux. */
type Look = {
  serif?: boolean;
  accent?: string;
  strikeColor?: string;
  quoteBar?: string;
  /** Couleurs des encadrés « attention » et « modèle ». */
  warn?: string;
  model?: string;
  /** Si fourni, les encadrés « modèle » ont un bouton pour écouter leur texte en italique. */
  onSpeak?: (text: string) => void;
  /** Libellé du bouton de lecture des modèles. */
  speakLabel?: string;
  /** Passages des modèles à lire (par défaut, ceux en italique ; en japonais, ceux en kana). */
  speakRun?: (r: Run) => boolean;
  /** Tableaux de 3 colonnes ou moins affichés en grille compacte, même sur téléphone. */
  compactTables?: boolean;
};

/** Texte à lire d'une suite de blocs : par défaut le texte en italique (les phrases modèles), sinon les passages choisis par `only`. */
function italicText(blocks: Block[], only?: (r: Run) => boolean): string {
  const pick = only ?? ((r: Run) => !!r.i);
  const lines: string[] = [];
  const take = (runs: Run[]) => {
    const t = runs
      .filter(pick)
      .map((r) => r.s)
      .join(' ')
      .trim();
    if (t) lines.push(t);
  };
  blocks.forEach((b) => {
    if (b.t === 'p') take(b.r);
    else if (b.t === 'ul' || b.t === 'ol')
      b.items.forEach((it) => lines.push((only ? it.filter(only) : it).map((r) => r.s).join('')));
  });
  return lines
    .join('\n')
    .replace(/\((S|T|A|R)\)/g, '')
    .slice(0, 3000);
}

function Details({ title, blocks, look, c }: { title: Run[]; blocks: Block[]; look: Look; c: Colors }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.details, { backgroundColor: c.card }]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.summary}
      >
        <Text style={[styles.b, { color: c.ink, fontSize: 16 }]}>
          {open ? '▾ ' : '▸ '}
          {title.map((r) => r.s).join('')}
        </Text>
      </Pressable>
      {open && <Blocks blocks={blocks} {...look} />}
    </View>
  );
}

export function Runs({ runs, style, strikeColor }: { runs: Run[]; style?: object; strikeColor?: string }) {
  return (
    <Text style={style}>
      {runs.map((r, k) => (
        <Text
          key={k}
          style={[
            r.b ? styles.b : null,
            r.i ? styles.i : null,
            r.u ? styles.link : null,
            r.sub ? styles.sub : null,
            r.x ? [styles.strike, strikeColor ? { color: strikeColor } : null] : null,
          ]}
          onPress={r.u ? () => Linking.openURL(r.u!) : undefined}
          accessibilityRole={r.u ? 'link' : undefined}
        >
          {r.s}
        </Text>
      ))}
    </Text>
  );
}

function Formula({ parts, c }: { parts: FormulaPart[]; c: Colors }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.formula}>
      {parts.map((p, k) =>
        'r' in p ? (
          <Runs key={k} runs={p.r} style={[styles.fText, { color: c.ink }]} />
        ) : (
          <View key={k} style={styles.frac}>
            <Runs runs={p.n} style={[styles.fText, { color: c.ink }]} />
            <View style={[styles.fracLine, { backgroundColor: c.ink }]} />
            <Runs runs={p.d} style={[styles.fText, { color: c.ink }]} />
          </View>
        ),
      )}
    </ScrollView>
  );
}

const runsKey = (r: Run[]) => r.map((x) => x.s).join('');

/** En-têtes répétés (« Anglais | Français | Anglais | Français ») : renvoie la période (2), sinon 0. */
function headPeriod(head: Run[][]): number {
  const h = head.map(runsKey);
  for (let p = 1; p <= h.length / 2; p++) {
    if (h.length % p === 0 && h.every((x, i) => x === h[i % p])) return p;
  }
  return 0;
}

function Table({ head: head0, rows: rows0, c, look }: { head: Run[][]; rows: Run[][][]; c: Colors; look: Look }) {
  const width = useContentWidth();
  let head = head0;
  let rows = rows0;
  const period = look.compactTables ? headPeriod(head0) : 0;
  if (period) {
    // On replie le tableau : chaque ligne devient plusieurs lignes de « période » colonnes, colonne par colonne.
    const k = head0.length / period;
    head = head0.slice(0, period);
    rows = [];
    for (let g = 0; g < k; g++)
      rows0.forEach((r) => {
        const chunk = r.slice(g * period, (g + 1) * period);
        if (chunk.some((cell) => runsKey(cell).trim())) rows.push(chunk);
      });
  }
  const text = [styles.cell, { color: c.ink }];
  const cols = Math.max(head.length, ...rows.map((r) => r.length));
  if (look.compactTables && cols <= 4) {
    // Grille compacte : les colonnes se partagent la largeur, le texte passe à la ligne.
    return (
      <View style={[styles.block, styles.grid, { borderColor: c.line }]}>
        {[head, ...rows].map((row, k) => {
          const isHead = k === 0 && head.length > 0;
          return row.length ? (
            <View
              key={k}
              style={[
                styles.tr,
                { borderColor: c.line },
                isHead ? { backgroundColor: look.accent ?? c.card } : k % 2 === 0 ? { backgroundColor: c.card } : null,
              ]}
            >
              {row.map((cell, j) => (
                <View key={j} style={[styles.td, { flex: 1 }]}>
                  <Runs
                    runs={cell}
                    style={[
                      text,
                      isHead ? [styles.b, { color: look.accent ? T.onAccent : c.ink }] : j === 0 ? styles.b : null,
                    ]}
                    strikeColor={look.strikeColor}
                  />
                </View>
              ))}
            </View>
          ) : null;
        })}
      </View>
    );
  }
  if (width < 600 && head.length) {
    // Sur téléphone : chaque ligne devient une carte « libellé : valeur ».
    return (
      <View style={styles.block}>
        {rows.map((row, k) => (
          <View
            key={k}
            style={[
              styles.stackRow,
              { backgroundColor: c.card },
              look.accent ? { borderLeftWidth: 4, borderLeftColor: look.accent } : null,
            ]}
          >
            {row.map((cell, j) =>
              cell.length ? (
                <View key={j} style={styles.stackCell}>
                  <Runs runs={head[j] ?? []} style={[styles.stackLabel, { color: c.mute }]} />
                  <Runs runs={cell} style={[text, j === 0 && styles.b]} strikeColor={look.strikeColor} />
                </View>
              ) : null,
            )}
          </View>
        ))}
      </View>
    );
  }
  const colW = Math.max(140, Math.min(260, (width - 40) / Math.max(1, head.length || rows[0]?.length || 1)));
  const headBg = look.accent ?? c.card;
  const headInk = look.accent ? T.onAccent : c.ink;
  return (
    <ScrollView horizontal style={styles.block}>
      <View>
        {[head, ...rows].map((row, k) => {
          const isHead = k === 0 && head.length > 0;
          return row.length ? (
            <View key={k} style={[styles.tr, { borderColor: c.line }, isHead ? { backgroundColor: headBg } : null]}>
              {row.map((cell, j) => (
                <View key={j} style={[styles.td, { width: colW }]}>
                  <Runs
                    runs={cell}
                    style={[text, isHead ? [styles.b, { color: headInk }] : null]}
                    strikeColor={look.strikeColor}
                  />
                </View>
              ))}
            </View>
          ) : null;
        })}
      </View>
    </ScrollView>
  );
}

export function Blocks({ blocks, ...look }: { blocks: Block[] } & Look) {
  const c = useColors();
  const body = [styles.p, { color: c.ink }, look.serif ? styles.serif : null];
  return (
    <View>
      {blocks.map((b, k) => {
        switch (b.t) {
          case 'p':
            return <Runs key={k} runs={b.r} style={body} strikeColor={look.strikeColor} />;
          case 'H':
            return <Runs key={k} runs={b.r} style={[styles.H, { color: look.accent ?? c.ink }]} />;
          case 'h':
            return <Runs key={k} runs={b.r} style={[styles.h, { color: c.ink }]} />;
          case 'q': {
            const bar = b.v === 'warn' ? look.warn : b.v === 'model' ? look.model : undefined;
            // Les encadrés, détails, tableaux et formules entrent en basculant et ont du relief (3D).
            return (
              <FadeIn key={k} tilt={28} style={styles.pop}>
                <View
                  style={[
                    styles.quote,
                    depth,
                    { backgroundColor: c.card, borderLeftColor: bar ?? look.quoteBar ?? look.accent ?? c.line },
                  ]}
                >
                  {b.v === 'model' && look.onSpeak ? (
                    <Pressable
                      onPress={() => look.onSpeak!(italicText(b.blocks, look.speakRun))}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.say,
                        { backgroundColor: look.model ?? c.ink, opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      <Text style={styles.sayText}>{look.speakLabel ?? '▶ Écouter le modèle'}</Text>
                    </Pressable>
                  ) : null}
                  <Blocks blocks={b.blocks} {...look} />
                </View>
              </FadeIn>
            );
          }
          case 'd':
            return (
              <FadeIn key={k} tilt={28} style={styles.pop}>
                <Details title={b.title} blocks={b.blocks} look={look} c={c} />
              </FadeIn>
            );
          case 'ul':
          case 'ol':
            return (
              <View key={k} style={styles.block}>
                {b.items.map((it, j) => (
                  <View key={j} style={styles.li}>
                    <Text style={[...body, styles.bullet]}>{b.t === 'ol' ? `${j + 1}.` : '•'}</Text>
                    <Runs runs={it} style={[...body, styles.liText]} strikeColor={look.strikeColor} />
                  </View>
                ))}
              </View>
            );
          case 'table':
            return (
              <FadeIn key={k} tilt={22} style={styles.pop}>
                <Table head={b.head} rows={b.rows} c={c} look={look} />
              </FadeIn>
            );
          case 'f':
            return (
              <FadeIn key={k} tilt={40} axis="y" style={styles.pop}>
                <Formula parts={b.parts} c={c} />
              </FadeIn>
            );
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pop: {},
  b: { fontWeight: '700' },
  i: { fontStyle: 'italic' },
  link: { color: LINK, textDecorationLine: 'underline' },
  sub: { fontSize: 12 },
  strike: { textDecorationLine: 'line-through' },
  serif: { fontFamily: SERIF, fontSize: 17, lineHeight: 27 },
  p: { fontSize: 16.5, lineHeight: 26, marginBottom: 12 },
  H: { fontSize: 21, lineHeight: 26, fontWeight: '800', marginTop: 24, marginBottom: 8 },
  h: { fontSize: 18, lineHeight: 24, fontWeight: '800', marginTop: 18, marginBottom: 6 },
  quote: {
    borderLeftWidth: 4,
    borderRadius: 10,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 2,
    marginBottom: 14,
  },
  block: { marginBottom: 14 },
  details: { borderRadius: 12, paddingHorizontal: 14, marginBottom: 14 },
  summary: { minHeight: 44, justifyContent: 'center' },
  say: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  sayText: { color: T.onAccent, fontWeight: '700', fontSize: 14 },
  li: { flexDirection: 'row', gap: 8 },
  bullet: { width: 18, marginBottom: 4 },
  liText: { flex: 1, marginBottom: 4 },
  formula: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, marginBottom: 6 },
  frac: { alignItems: 'center' },
  fracLine: { height: 1.5, alignSelf: 'stretch', marginVertical: 3 },
  fText: { fontSize: 17, fontStyle: 'italic' },
  tr: { flexDirection: 'row', borderBottomWidth: 1 },
  grid: { borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  td: { padding: 8 },
  cell: { fontSize: 15, lineHeight: 21 },
  stackRow: { borderRadius: 10, padding: 12, marginBottom: 8, gap: 8 },
  stackCell: { gap: 1 },
  stackLabel: { fontSize: 13, fontWeight: '600' },
});
