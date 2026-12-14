import { StyleSheet } from 'react-native';

export const colors = {
  ink: '#14191A',
  teal: '#0D5C5B',
  deep: '#0D5C5B',
  mint: '#E6F1F0',
  muted: '#646D6C',
  line: 'rgba(20, 25, 26, 0.08)',
  lineStrong: 'rgba(20, 25, 26, 0.14)',
  canvas: '#F5F4F0',
  soft: '#EFEEE9',
  white: '#FFFFFF',
  coral: '#D64C3B',
  coralSoft: '#FCECE9',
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
  brandMark: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.deep, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontWeight: '700', fontSize: 17 },
  brandText: { color: colors.ink, fontWeight: '700', fontSize: 19, letterSpacing: -0.5 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.8 },
  heading: { color: colors.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  eyebrow: { color: colors.muted, fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 12,
    paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 14,
  },
  button: {
    minHeight: 48, borderRadius: 12, backgroundColor: colors.deep, paddingHorizontal: 18,
    justifyContent: 'center', alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: colors.soft },
  buttonCompact: { minHeight: 36, borderRadius: 10, paddingHorizontal: 14 },
  buttonDisabled: { opacity: 0.45 },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: colors.white, fontWeight: '600', fontSize: 14, letterSpacing: -0.1 },
  buttonTextSecondary: { color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16,
  },
  content: { paddingBottom: 32, gap: 16 },
  map: { height: 320, borderRadius: 16, overflow: 'hidden' },
  groupRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  member: { color: colors.ink, fontWeight: '600', fontSize: 14 },
});
