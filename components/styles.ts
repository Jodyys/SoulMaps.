import { StyleSheet } from 'react-native';

export const colors = {
  ink: '#173D42', teal: '#0F9D9C', deep: '#164C50', mint: '#E8F7F3',
  muted: '#809B97', line: '#E2ECE9', canvas: '#F5FAF8', white: '#FFFFFF', coral: '#E88E73',
};

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas },
  screenPadding: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12, backgroundColor: colors.white },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontWeight: '900', fontSize: 18 },
  brandText: { color: colors.ink, fontWeight: '800', fontSize: 21, letterSpacing: -0.7 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  heading: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  eyebrow: { color: colors.teal, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 15, backgroundColor: colors.white, color: colors.ink, fontSize: 14 },
  button: { minHeight: 50, borderRadius: 14, backgroundColor: colors.deep, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center' },
  buttonSecondary: { backgroundColor: colors.mint },
  buttonCompact: { minHeight: 38, borderRadius: 11, paddingHorizontal: 14 },
  buttonDisabled: { opacity: 0.5 }, buttonPressed: { opacity: 0.78 },
  buttonText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  buttonTextSecondary: { color: colors.deep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, flex: { flex: 1 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 22, padding: 16 },
  content: { paddingBottom: 35, gap: 18 },
  map: { height: 320, borderRadius: 20, overflow: 'hidden' },
  groupRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  member: { color: colors.ink, fontWeight: '700', fontSize: 14 },
});
