import React from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, space, useTheme } from '@/lib/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Screen({
  children, scroll = true, refreshing, onRefresh, edges = ['top'], contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const inner = [styles.content, contentStyle];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={inner}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.bean} colors={[c.accent]} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Txt({
  children, variant = 'body', style, numberOfLines, selectable,
}: {
  children: React.ReactNode;
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'muted' | 'label' | 'num';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  selectable?: boolean;
}) {
  const c = useTheme();
  const v: Record<string, TextStyle> = {
    h1: { fontSize: 30, fontWeight: '800', color: c.fg, letterSpacing: -0.5 },
    h2: { fontSize: 22, fontWeight: '700', color: c.fg, letterSpacing: -0.3 },
    h3: { fontSize: 17, fontWeight: '700', color: c.fg },
    body: { fontSize: 16, color: c.fg2, lineHeight: 23 },
    small: { fontSize: 14, color: c.fg2, lineHeight: 20 },
    muted: { fontSize: 14, color: c.muted, lineHeight: 20 },
    label: { fontSize: 12, fontWeight: '700', color: c.muted, letterSpacing: 0.6, textTransform: 'uppercase' },
    num: { fontSize: 16, fontWeight: '700', color: c.fg, fontVariant: ['tabular-nums'] },
  };
  return (
    <Text style={[v[variant], style]} numberOfLines={numberOfLines} selectable={selectable}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const c = useTheme();
  const base: ViewStyle = { backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line, padding: space.lg, gap: space.sm };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
      {children}
    </Pressable>
  );
}

export function Button({
  title, onPress, variant = 'primary', icon, loading, disabled, style, small,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const c = useTheme();
  const bg = { primary: c.accent, secondary: c.surface2, ghost: 'transparent', danger: c.danger }[variant];
  const fg = { primary: c.onAccent, secondary: c.fg, ghost: c.accent, danger: '#FFFFFF' }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg, minHeight: small ? 40 : 52, borderRadius: radius.pill, paddingHorizontal: small ? 14 : 20,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 14 : 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 38, borderRadius: radius.pill,
        backgroundColor: selected ? c.fg : c.surface, borderWidth: 1, borderColor: selected ? c.fg : c.line,
      }}
    >
      {icon ? <Ionicons name={icon} size={15} color={selected ? c.bg : c.muted} /> : null}
      <Text style={{ color: selected ? c.bg : c.fg2, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, tone = 'accent', icon }: { label: string; tone?: 'accent' | 'warm' | 'muted'; icon?: IconName }) {
  const c = useTheme();
  const map = { accent: [c.accentSoft, c.accent], warm: [c.warmSoft, c.warmFg], muted: [c.surface2, c.muted] } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      {icon ? <Ionicons name={icon} size={12} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function Notice({ children, tone = 'warm', icon }: { children: React.ReactNode; tone?: 'warm' | 'accent' | 'danger'; icon?: IconName }) {
  const c = useTheme();
  const bg = { warm: c.warmSoft, accent: c.accentSoft, danger: c.warmSoft }[tone];
  const border = { warm: c.warmLine, accent: c.accentSoft, danger: c.danger }[tone];
  const fg = { warm: c.warmFg, accent: c.accent, danger: c.danger }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: radius.md, padding: space.md }}>
      {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginTop: 1 }} /> : null}
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Text style={{ color: fg, fontSize: 14, lineHeight: 20 }}>{children}</Text> : children}</View>
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 12 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={28} color={c.muted} />
      </View>
      <Txt variant="h3" style={{ textAlign: 'center' }}>{title}</Txt>
      {text ? <Txt variant="muted" style={{ textAlign: 'center', maxWidth: 320 }}>{text}</Txt> : null}
      {action}
    </View>
  );
}

export function Loading() {
  const c = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.accent} /></View>;
}

export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  const c = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label">{label}</Txt>
      <TextInput
        placeholderTextColor={c.muted}
        style={[{
          backgroundColor: c.surface, borderWidth: 1, borderColor: c.lineStrong, borderRadius: radius.md,
          paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: c.fg, minHeight: 50,
        }, props.multiline && { minHeight: 110, textAlignVertical: 'top' }, style]}
        {...props}
      />
      {hint ? <Txt variant="muted" style={{ fontSize: 13 }}>{hint}</Txt> : null}
    </View>
  );
}

export function Row({ children, style, gap = space.sm }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="h2">{title}</Txt>
        {right}
      </Row>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
});
