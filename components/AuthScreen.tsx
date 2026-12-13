import { useEffect, useState } from 'react';
import { Image, ImageBackground, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type IconName } from './AppIcon';

type Props = {
  name: string; email: string; password: string; busy: boolean;
  onEmailChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onAuthenticate: (signUp: boolean) => void;
};

const teal = '#0E9B94';
const deep = '#0B4B4C';
const ink = '#0D2426';

function Benefit({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <View style={s.benefit}>
    <AppIcon name={icon} size={20} color={teal} />
    <Text style={s.benefitTitle}>{title}</Text>
    <Text style={s.benefitDetail}>{detail}</Text>
  </View>;
}

export function AuthScreen({ name, email, password, busy, onNameChange, onEmailChange, onPasswordChange, onAuthenticate }: Props) {
  const [signUp, setSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const compact = height < 740;
  const tiny = height < 690;
  const heroHeight = signUp
    ? (tiny ? 136 : Math.min(compact ? 165 : 210, Math.max(150, height * 0.24)))
    : (tiny ? 160 : Math.min(compact ? 198 : 260, Math.max(188, height * 0.30)));

  return <SafeAreaView style={s.screen} edges={['top']}>
    <StatusBar barStyle="light-content" />
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.fill} contentContainerStyle={s.content} scrollEnabled={keyboardVisible} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
        <ImageBackground source={require('../assets/auth-map.jpg')} resizeMode="cover" imageStyle={{ opacity: 0.92 }} style={[s.hero, { height: heroHeight }]}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8, 42, 43, 0.32)' }]} />
          <View style={s.brand}><Image source={require('../assets/soulmaps-splash.png')} fadeDuration={0} style={s.brandMark} /><Text style={s.brandText}>SoulMaps</Text></View>
          <Text style={[s.heroTitle, compact && { fontSize: 27, lineHeight: 30 }]}>{signUp ? 'Start sharing\nmoments.' : 'Stay close,\nanywhere.'}</Text>
        </ImageBackground>

        <View style={[s.panel, compact && s.panelCompact, signUp && { paddingTop: 18 }, tiny && { paddingTop: 14 }, { paddingBottom: Math.max(40, insets.bottom + 28) }]}>
          <Text style={s.eyebrow}>{signUp ? 'CREATE ACCOUNT' : 'SIGN IN'}</Text>
          <Text style={[s.title, compact && { fontSize: 24 }]}>{signUp ? "Let's get started" : 'Welcome back'}</Text>
          {!compact && <Text style={s.subtitle}>{signUp ? 'Create an account to connect with your person.' : 'Sign in to see where your circle is.'}</Text>}

          <View style={[s.fields, compact && { marginTop: 16, gap: 11 }, signUp && { marginTop: compact ? 12 : 18, gap: compact ? 9 : 13 }]}>
            {signUp && <View><Text style={s.label}>Name</Text><View style={s.field}><AppIcon name="person-outline" size={18} color="#6E8884" /><TextInput style={s.input} placeholder="Enter your name" placeholderTextColor="#8AA09D" autoCapitalize="words" autoComplete="name" textContentType="name" maxLength={40} value={name} onChangeText={onNameChange} returnKeyType="next" /></View></View>}
            <View><Text style={s.label}>Email</Text><View style={s.field}><AppIcon name="mail-outline" size={18} color="#6E8884" /><TextInput style={s.input} placeholder="you@email.com" placeholderTextColor="#8AA09D" autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" value={email} onChangeText={onEmailChange} returnKeyType="next" /></View></View>
            <View><Text style={s.label}>Password</Text><View style={s.field}><AppIcon name="lock-closed-outline" size={18} color="#6E8884" /><TextInput style={s.input} placeholder={signUp ? 'At least 6 characters' : 'Enter your password'} placeholderTextColor="#8AA09D" secureTextEntry={!showPassword} autoComplete={signUp ? 'new-password' : 'current-password'} textContentType={signUp ? 'newPassword' : 'password'} value={password} onChangeText={onPasswordChange} returnKeyType="done" onSubmitEditing={() => onAuthenticate(signUp)} /><Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword(current => !current)} hitSlop={8}><AppIcon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6E8884" /></Pressable></View></View>
          </View>

          <Pressable accessibilityRole="button" disabled={busy} onPress={() => onAuthenticate(signUp)} style={({ pressed }) => [s.submit, signUp && { marginTop: compact ? 14 : 19 }, (pressed || busy) && { opacity: 0.78 }]}>
            <Text style={s.submitText}>{busy ? 'Please wait...' : signUp ? 'Create account' : 'Sign in'}</Text>
          </Pressable>
          <View style={s.switchRow}><Text style={s.switchText}>{signUp ? 'Already have an account?' : "Don't have an account?"}</Text><Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setSignUp(current => !current); }} hitSlop={8}><Text style={s.switchLink}>{signUp ? 'Sign in' : 'Sign up'}</Text></Pressable></View>

          {!keyboardVisible && !compact && <View style={s.benefits}><Benefit icon="lock-closed-outline" title="Private" detail="Just your people" /><Benefit icon="location-outline" title="Location" detail="Only when allowed" /><Benefit icon="notifications-outline" title="Alerts" detail="Arrivals & departures" /></View>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B4B4C' },
  fill: { flex: 1 },
  content: { flexGrow: 1, backgroundColor: '#FFFFFF' },
  hero: { backgroundColor: '#0B4B4C', paddingHorizontal: 24, paddingTop: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
  brandText: { color: '#FFFFFF', fontWeight: '900', fontSize: 21, letterSpacing: -0.6 },
  heroTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 31, lineHeight: 35, letterSpacing: -1, marginTop: 26, maxWidth: '70%' },
  panel: { flexGrow: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -24, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20 },
  panelCompact: { paddingTop: 18, paddingBottom: 12 },
  eyebrow: { color: teal, fontSize: 10.5, fontWeight: '900', letterSpacing: 1.6 },
  title: { color: ink, fontSize: 26, lineHeight: 31, fontWeight: '900', letterSpacing: -0.9, marginTop: 6 },
  subtitle: { color: '#667E7B', fontSize: 13, lineHeight: 19, marginTop: 5 },
  fields: { marginTop: 22, gap: 15 },
  label: { color: ink, fontWeight: '800', fontSize: 12, marginBottom: 6 },
  field: { height: 52, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(13,36,38,0.12)', backgroundColor: '#F7FAF9', flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14 },
  input: { flex: 1, color: ink, fontSize: 14, paddingVertical: 8 },
  submit: { height: 54, borderRadius: 16, backgroundColor: deep, marginTop: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#0A292B', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, marginBottom: 16 },
  switchText: { color: '#6E8884', fontSize: 13 },
  switchLink: { color: teal, fontSize: 13, fontWeight: '900' },
  benefits: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E8F1EF', marginTop: 'auto', paddingTop: 18, paddingBottom: 5 },
  benefit: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  benefitTitle: { color: ink, fontWeight: '800', fontSize: 12, marginTop: 5 },
  benefitDetail: { color: '#7E9693', fontSize: 10, textAlign: 'center', marginTop: 3 },
});
