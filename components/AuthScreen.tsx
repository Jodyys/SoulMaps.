import { useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from './AppIcon';

type Props = {
  name: string; email: string; password: string; busy: boolean;
  onEmailChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onAuthenticate: (signUp: boolean) => void;
};

const tosca = '#0D9488';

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
          <Text style={s.title}>{signUp ? 'Create Account' : 'SoulMaps'}</Text>
          <Text style={s.subtitle}>{signUp ? 'Start sharing your location privately.' : 'Sign in to see your circle.'}</Text>
        </View>

        <View style={s.fields}>
          {signUp && <View style={s.field}>
            <TextInput
              style={s.input}
              placeholder="Name"
              placeholderTextColor="#8E8E93"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={40}
              value={name}
              onChangeText={onNameChange}
              returnKeyType="next"
            />
          </View>}

          <View style={s.field}>
            <TextInput
              style={s.input}
              placeholder="Email"
              placeholderTextColor="#8E8E93"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              value={email}
              onChangeText={onEmailChange}
              returnKeyType="next"
            />
          </View>

          <View style={s.field}>
            <TextInput
              style={s.input}
              placeholder={signUp ? 'Password (min. 6 characters)' : 'Password'}
              placeholderTextColor="#8E8E93"
              secureTextEntry={!showPassword}
              autoComplete={signUp ? 'new-password' : 'current-password'}
              textContentType={signUp ? 'newPassword' : 'password'}
              value={password}
              onChangeText={onPasswordChange}
              returnKeyType="done"
              onSubmitEditing={() => onAuthenticate(signUp)}
            />
            <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword(current => !current)} hitSlop={10}>
              <AppIcon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#8E8E93" />
            </Pressable>
          </View>
        </View>

        <Pressable accessibilityRole="button" disabled={busy} onPress={() => onAuthenticate(signUp)} style={({ pressed }) => [s.submit, (pressed || busy) && { opacity: 0.72 }]}>
          <Text style={s.submitText}>{busy ? 'Please wait...' : signUp ? 'Create Account' : 'Sign In'}</Text>
        </Pressable>

        <View style={s.switchRow}>
          <Text style={s.switchText}>{signUp ? 'Already have an account?' : "Don't have an account?"}</Text>
          <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setSignUp(current => !current); }} hitSlop={8}>
            <Text style={s.switchLink}>{signUp ? 'Sign In' : 'Sign Up'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: 28 },
  header: { alignItems: 'center', marginBottom: 34 },
  logo: { width: 76, height: 76, borderRadius: 38, marginBottom: 16 },
  title: { color: '#000000', fontSize: 28, fontWeight: '700', letterSpacing: -0.7 },
  subtitle: { color: '#8E8E93', fontSize: 15, marginTop: 6, textAlign: 'center' },
  fields: { gap: 12 },
  field: { height: 52, borderRadius: 12, backgroundColor: '#F2F2F7', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 10 },
  input: { flex: 1, color: '#000000', fontSize: 16, paddingVertical: 8 },
  submit: { height: 52, borderRadius: 14, backgroundColor: tosca, marginTop: 20, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 },
  switchText: { color: '#8E8E93', fontSize: 14 },
  switchLink: { color: tosca, fontSize: 14, fontWeight: '600' },
});
