import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../theme';
import { USE_MOCK } from '../config';
import { AppButton, Card } from '../components/Common';

export function LoginScreen() {
  const { login } = useAuth();
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
      setBusy(false);
    }
  }

  const input = [s.input, { borderColor: t.border, color: t.text, backgroundColor: t.surface }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
          <Text style={s.logo}>🌡️</Text>
          <Text style={[s.title, { color: t.text }]}>IoT Monitor</Text>
          <Text style={{ color: t.muted, textAlign: 'center', marginBottom: 24 }}>Multi-site temperature &amp; humidity monitoring</Text>

          <Text style={[s.label, { color: t.text }]}>Email</Text>
          <TextInput
            style={input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            placeholder="you@company.com"
            placeholderTextColor={t.muted}
          />
          <Text style={[s.label, { color: t.text }]}>Password</Text>
          <TextInput
            style={input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="password"
            placeholder="••••••••"
            placeholderTextColor={t.muted}
            onSubmitEditing={submit}
          />

          {error ? <Text style={{ color: t.danger, marginVertical: 8 }}>{error}</Text> : null}
          <View style={{ marginTop: 12 }}>
            <AppButton title="Sign in" onPress={submit} loading={busy} />
          </View>

          {USE_MOCK && (
            <Card style={{ marginTop: 24 }}>
              <Text style={{ color: t.text, fontWeight: '700', marginBottom: 4 }}>Demo mode (mock API)</Text>
              <Text style={{ color: t.muted }}>admin@iotmonitor.local / Admin123!</Text>
              <Text style={{ color: t.muted }}>user@iotmonitor.local / User123!</Text>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
