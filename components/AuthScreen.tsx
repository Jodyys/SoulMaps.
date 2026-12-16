import { useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from './AppIcon';
import { colors } from './styles';

type Props = {
  name: string; email: string; password: string; busy: boolean;
  onEmailChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onAuthenticate: (signUp: boolean) => void;
};

export function AuthScreen({ name, email, password, busy, onNameChange, onEmailChange, onPasswordChange, onAuthenticate }: Props) {
  const [signUp, setSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const insets = useSafeAreaInsets();

  return <SafeAreaView style={s.screen} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={s.fill}
        contentContainerStyle={[s.content, { paddingBottom: Math.max(36, insets.bottom + 24) }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header}>
          <View style={s.logoFrame}>
            <Image source={require('../assets/soulmaps-splash.png')} fadeDuration={0} style={s.logo} />
          </View>
          <Text style={s.title}>{signUp ? 'Buat Akun SoulMaps' : 'Masuk ke SoulMaps'}</Text>
          <Text style={s.subtitle}>{signUp ? 'Mulai berbagi lokasi secara privat bersama orang tersayang.' : 'Lihat lokasi dan kabar terbaru dari grupmu.'}</Text>
        </View>

        <View style={s.card}>
          {signUp && <View style={s.fieldGroup}>
            <Text style={s.label}>Nama Panggilan</Text>
            <View style={s.field}>
              <TextInput
                accessibilityLabel="Nama Panggilan"
                style={s.input}
                placeholder="Contoh: Jody"
                placeholderTextColor={colors.muted}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                maxLength={40}
                value={name}
                onChangeText={onNameChange}
                returnKeyType="next"
              />
            </View>
          </View>}

          <View style={s.fieldGroup}>
            <Text style={s.label}>Email</Text>
            <View style={s.field}>
              <TextInput
                accessibilityLabel="Email"
                style={s.input}
                placeholder="nama@email.com"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                value={email}
                onChangeText={onEmailChange}
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={s.fieldGroup}>
            <Text style={s.label}>Kata Sandi</Text>
            <View style={s.field}>
              <TextInput
                accessibilityLabel="Kata Sandi"
                style={s.input}
                placeholder={signUp ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                autoComplete={signUp ? 'new-password' : 'current-password'}
                textContentType={signUp ? 'newPassword' : 'password'}
                value={password}
                onChangeText={onPasswordChange}
                returnKeyType="done"
                onSubmitEditing={() => onAuthenticate(signUp)}
              />
              <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onPress={() => setShowPassword(current => !current)} hitSlop={10}>
                <AppIcon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          <Pressable accessibilityRole="button" disabled={busy} onPress={() => onAuthenticate(signUp)} style={({ pressed }) => [s.submit, (pressed || busy) && { opacity: 0.82, transform: [{ scale: 0.98 }] }]}>
            <Text style={s.submitText}>{busy ? 'Tunggu sebentar...' : signUp ? 'Daftar Akun' : 'Masuk'}</Text>
          </Pressable>
        </View>

        <View style={s.switchRow}>
          <Text style={s.switchText}>{signUp ? 'Sudah punya akun?' : 'Belum punya akun?'}</Text>
          <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setSignUp(current => !current); }} hitSlop={8}>
            <Text style={s.switchLink}>{signUp ? 'Masuk' : 'Daftar'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 24 },
  header: { alignItems: 'center', marginBottom: 26 },
  logoFrame: { width: 82, height: 82, borderRadius: 41, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logo: { width: 72, height: 72, borderRadius: 36 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.6, textAlign: 'center' },
  subtitle: { color: colors.muted, fontSize: 14.5, lineHeight: 20, marginTop: 6, textAlign: 'center', maxWidth: 290 },
  card: { backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 14 },
  fieldGroup: { gap: 6 },
  label: { color: colors.secondary, fontSize: 13, fontWeight: '600' },
  field: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, color: colors.ink, fontSize: 15.5, paddingVertical: 8 },
  submit: { height: 52, borderRadius: 12, backgroundColor: colors.teal, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: colors.pureWhite, fontSize: 15.5, fontWeight: '700', letterSpacing: -0.2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 },
  switchText: { color: colors.muted, fontSize: 14 },
  switchLink: { color: colors.teal, fontSize: 14, fontWeight: '700' },
});
