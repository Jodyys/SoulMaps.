import { StyleSheet } from 'react-native';

export const colors = {
  ink: '#152B2D',
  teal: '#087F7D',
  deep: '#123D40',
  mint: '#EAF4F1',
  muted: '#687A79',
  line: '#E5EBE9',
  lineStrong: '#CEDAD7',
  canvas: '#FFFFFF',
  white: '#FFFFFF',
  coral: '#DF5A47',
  coralSoft: '#FFF1EE',
};

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas },
  screenPadding: { paddingHorizontal: 20 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12,
    backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontWeight: '900', fontSize: 18 },
  brandText: { color: colors.ink, fontWeight: '900', fontSize: 20, letterSpacing: -0.6 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.9 },
  heading: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  eyebrow: { color: colors.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  input: {
    minHeight: 50, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 15,
    paddingHorizontal: 15, backgroundColor: colors.white, color: colors.ink, fontSize: 14,
  },
  button: {
    minHeight: 50, borderRadius: 15, backgroundColor: colors.deep, paddingHorizontal: 18,
    justifyContent: 'center', alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: colors.mint },
  buttonCompact: { minHeight: 38, borderRadius: 12, paddingHorizontal: 14 },
  buttonDisabled: { opacity: 0.45 },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: colors.white, fontWeight: '800', fontSize: 14, letterSpacing: -0.1 },
  buttonTextSecondary: { color: colors.deep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16,
  },
  content: { paddingBottom: 35, gap: 18 },
  map: { height: 320, borderRadius: 20, overflow: 'hidden' },
  groupRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  member: { color: colors.ink, fontWeight: '700', fontSize: 14 },
});
