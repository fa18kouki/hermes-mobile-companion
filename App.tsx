import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getHealth, sendChatCompletion } from './src/api/hermes';
import { loadSettings, saveSettings } from './src/storage/settings';

export default function App() {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [status, setStatus] = useState('Not connected');
  const [busy, setBusy] = useState(false);

  const settings = useMemo(
    () => ({ baseUrl, apiKey }),
    [baseUrl, apiKey],
  );

  useEffect(() => {
    loadSettings()
      .then((loaded) => {
        setBaseUrl(loaded.baseUrl);
        setApiKey(loaded.apiKey);
      })
      .catch((error) => {
        setStatus(`Failed to load settings: ${String(error)}`);
      });
  }, []);

  const requireBaseUrl = () => {
    if (!baseUrl.trim()) {
      Alert.alert('Base URL required', 'Enter your Hermes API Server URL first.');
      return false;
    }
    return true;
  };

  const onSave = async () => {
    if (!requireBaseUrl()) return;
    setBusy(true);
    try {
      await saveSettings(settings);
      setStatus('Settings saved');
    } catch (error) {
      setStatus(`Save failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const onHealthCheck = async () => {
    if (!requireBaseUrl()) return;
    setBusy(true);
    try {
      const health = await getHealth(settings);
      setStatus(
        health.ok
          ? `Healthy (${health.status}) ${health.body}`
          : `Unhealthy (${health.status}) ${health.body}`,
      );
    } catch (error) {
      setStatus(`Health check failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const onSend = async () => {
    if (!requireBaseUrl()) return;
    if (!message.trim()) {
      Alert.alert('Message required', 'Enter a message for Hermes.');
      return;
    }

    setBusy(true);
    setResponse('');
    try {
      const reply = await sendChatCompletion(settings, message.trim());
      setResponse(reply);
      setStatus('Message completed');
    } catch (error) {
      setStatus(`Send failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.kicker}>Unofficial Hermes Agent client</Text>
          <Text style={styles.title}>Hermes Mobile Companion</Text>
          <Text style={styles.subtitle}>
            Connect to your own Hermes API Server and run agent tasks from mobile.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Hermes API Base URL</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://your-hermes.example.com"
            placeholderTextColor="#778299"
            value={baseUrl}
            onChangeText={setBaseUrl}
          />

          <Text style={styles.label}>API Key</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Bearer token"
            placeholderTextColor="#778299"
            secureTextEntry
            value={apiKey}
            onChangeText={setApiKey}
          />

          <View style={styles.row}>
            <ActionButton disabled={busy} label="Save" onPress={onSave} />
            <ActionButton disabled={busy} label="Health check" onPress={onHealthCheck} secondary />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Message</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            multiline
            placeholder="Ask Hermes to do something..."
            placeholderTextColor="#778299"
            value={message}
            onChangeText={setMessage}
          />
          <ActionButton disabled={busy} label="Send to Hermes" onPress={onSend} />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Status</Text>
          <Text style={styles.mono}>{status}</Text>
          {busy ? <ActivityIndicator color="#8FB3FF" style={styles.loader} /> : null}
        </View>

        {response ? (
          <View style={styles.card}>
            <Text style={styles.label}>Hermes response</Text>
            <Text style={styles.response}>{response}</Text>
          </View>
        ) : null}

        <Text style={styles.warning}>
          Security note: never expose an unauthenticated Hermes API Server to the internet.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
};

function ActionButton({ label, onPress, disabled, secondary }: ActionButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        secondary ? styles.secondaryButton : null,
        disabled ? styles.disabledButton : null,
        pressed && !disabled ? styles.pressedButton : null,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#09111F',
  },
  content: {
    padding: 20,
    paddingTop: 64,
    gap: 16,
  },
  header: {
    gap: 8,
    marginBottom: 8,
  },
  kicker: {
    color: '#8FB3FF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: '#F7FAFF',
    fontSize: 32,
    fontWeight: '800',
  },
  subtitle: {
    color: '#B7C2D6',
    fontSize: 16,
    lineHeight: 23,
  },
  card: {
    backgroundColor: '#111B2D',
    borderColor: '#263852',
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  label: {
    color: '#DDE7F7',
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#0A1324',
    borderColor: '#2D405F',
    borderRadius: 12,
    borderWidth: 1,
    color: '#F7FAFF',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  textarea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#3867FF',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  secondaryButton: {
    backgroundColor: '#243754',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressedButton: {
    opacity: 0.8,
    transform: [{ scale: 0.99 }],
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  mono: {
    color: '#B7C2D6',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 13,
    lineHeight: 19,
  },
  loader: {
    alignSelf: 'flex-start',
  },
  response: {
    color: '#F7FAFF',
    fontSize: 15,
    lineHeight: 22,
  },
  warning: {
    color: '#FFCF8F',
    fontSize: 13,
    lineHeight: 18,
    paddingBottom: 20,
  },
});
