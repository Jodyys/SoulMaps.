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
          <Image source={require('../assets/soulmaps-splash.png')} fadeDuration={0} style={s.logo} />
          <Text style={s.title}>{signUp ? 'Buat akun.' : 'Masuk dulu.'}</Text>
          <Text style={s.subtitle}>{signUp ? 'Mulai berbagi lokasi secara privat.' : 'Lihat lokasi pasanganmu di peta.'}</Text>
        </View>

        <View style={s.fields}>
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
        </View>

        <Pressable accessibilityRole="button" disabled={busy} onPress={() => onAuthenticate(signUp)} style={({ pressed }) => [s.submit, (pressed || busy) && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}>
          <Text style={s.submitText}>{busy ? 'Tunggu sebentar...' : signUp ? 'Daftar Akun' : 'Masuk'}</Text>
        </Pressable>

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
  screen: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: 24 },
  header: { marginBottom: 30 },
  logo: { width: 56, height: 56, borderRadius: 28, marginBottom: 18 },
  title: { color: colors.ink, fontSize: 36, fontWeight: '800', letterSpacing: -1.2 },
  subtitle: { color: colors.secondary, fontSize: 15.5, lineHeight: 22, marginTop: 6 },
  fields: { gap: 16 },
  fieldGroup: { gap: 6 },
  label: { color: colors.ink, fontSize: 13.5, fontWeight: '700' },
  field: { height: 52, borderRadius: 14, backgroundColor: colors.soft, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  input: { flex: 1, color: colors.ink, fontSize: 15.5, paddingVertical: 8 },
  submit: { height: 54, borderRadius: 99, backgroundColor: colors.ink, marginTop: 24, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: colors.pureWhite, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 },
  switchText: { color: colors.muted, fontSize: 14.5 },
  switchLink: { color: colors.teal, fontSize: 14.5, fontWeight: '800' },
});
