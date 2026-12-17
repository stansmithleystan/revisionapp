import { StyleSheet, Text } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useColors } from '../lib/colors';
import { AnimatedBar, PressScale } from './anim';
import { T } from '../lib/theme';

export function Button({
  label,
  onPress,
  ghost,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  ghost?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        { borderColor: T.teal, backgroundColor: ghost ? 'transparent' : T.teal },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Text style={[styles.btnText, { color: ghost ? T.teal : T.onAccent }]}>{label}</Text>
    </PressScale>
  );
}

export function ProgressBar({ pct, color }: { pct: number; color: string }) {
  const c = useColors();
  return <AnimatedBar pct={pct} color={color} track={c.line} />;
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 46,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontWeight: '700', fontSize: 16 },
});
