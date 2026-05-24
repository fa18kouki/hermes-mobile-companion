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
import {
  getHealth,
  normalizeBaseUrl,
  sendChatCompletion,
  validateBaseUrl,
  type HermesChatMessage,
} from './src/api/hermes';
import { AGENT_PRESETS } from './src/presets/agentPresets';
import { clearSettings, loadSettings, saveSettings } from './src/storage/settings';

type ChatEntry = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
};

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const LOCAL_URL_HINT = Platform.select({
  ios: 'iOS simulator can use http://127.0.0.1:8642. Physical devices need an HTTPS tunnel or LAN URL.',
  android: 'Android emulator usually needs http://10.0.2.2:8642 for host localhost. Physical devices need an HTTPS tunnel or LAN URL.',
  default: 'Use a reachable HTTPS URL for physical devices.',
});

export default function App() {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<ChatEntry[]>([]);
  const [status, setStatus] = useState('Not connected');
  const [busy, setBusy] = useState(false);

  const settings = useMemo(
    () => ({ baseUrl: normalizeBaseUrl(baseUrl), apiKey }),
    [baseUrl, apiKey],
  );

  useEffect(() => {
    loadSettings()
      .then((loaded) => {
        setBaseUrl(loaded.baseUrl);
        setApiKey(loaded.apiKey);
        if (loaded.baseUrl) {
          setStatus('Settings loaded from secure storage');
        }
      })
      .catch((error) => {
        setStatus(`Failed to load settings: ${String(error)}`);
      });
  }, []);

  const requireValidBaseUrl = () => {
    const validationError = validateBaseUrl(baseUrl);
    if (validationError) {
      Alert.alert('Invalid Base URL', validationError);
      return false;
    }
    return true;
  };

  const onSave = async () => {
    if (!requireValidBaseUrl()) return;
    setBusy(true);
    try {
      await saveSettings(settings);
      setBaseUrl(settings.baseUrl);
      setStatus('Settings saved securely on this device');
    } catch (error) {
      setStatus(`Save failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const onClearSettings = async () => {
    setBusy(true);
    try {
      await clearSettings();
      setBaseUrl('');
      setApiKey('');
      setStatus('Saved settings cleared from this device');
    } catch (error) {
      setStatus(`Clear failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const onHealthCheck = async () => {
    if (!requireValidBaseUrl()) return;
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
    if (!requireValidBaseUrl()) return;
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      Alert.alert('Message required', 'Enter a message for Hermes.');
      return;
    }

    const userEntry: ChatEntry = {
      id: createId(),
      role: 'user',
      content: trimmedMessage,
    };
    const nextHistory = [...history, userEntry];
    setHistory(nextHistory);
    setMessage('');
    setBusy(true);

    try {
      const apiMessages: HermesChatMessage[] = nextHistory
        .filter((entry) => entry.role === 'user' || entry.role === 'assistant')
        .map((entry) => ({ role: entry.role, content: entry.content }));
      const reply = await sendChatCompletion(settings, apiMessages);
      setHistory((current) => [
        ...current,
        {
          id: createId(),
          role: 'assistant',
          content: reply,
        },
      ]);
      setStatus('Message completed');
    } catch (error) {
      const errorMessage = `Send failed: ${String(error)}`;
      setStatus(errorMessage);
      setHistory((current) => [
        ...current,
        {
          id: createId(),
          role: 'system',
          content: errorMessage,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const applyPreset = (prompt: string) => {
    setMessage(prompt);
    setStatus('Preset copied into message box. Review it before sending.');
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
            keyboardType="url"
            placeholder="https://your-hermes.example.com"
            placeholderTextColor="#778299"
            value={baseUrl}
            onChangeText={setBaseUrl}
          />
          <Text style={styles.hint}>{LOCAL_URL_HINT}</Text>

          <Text style={styles.label}>API Key</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="API_SERVER_KEY"
            placeholderTextColor="#778299"
            secureTextEntry
            value={apiKey}
            onChangeText={setApiKey}
          />

          <View style={styles.row}>
            <ActionButton disabled={busy} label="Save" onPress={onSave} />
            <ActionButton disabled={busy} label="Health" onPress={onHealthCheck} secondary />
          </View>
          <View style={styles.row}>
            <ActionButton disabled={busy} label="Clear saved settings" onPress={onClearSettings} danger />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Agent presets</Text>
          <Text style={styles.hint}>
            Presets only fill the prompt. Hermes still decides and asks for approvals according to your server settings.
          </Text>
          {AGENT_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              style={({ pressed }) => [styles.preset, pressed ? styles.pressedButton : null]}
              onPress={() => applyPreset(preset.prompt)}
              disabled={busy}
            >
              <Text style={styles.presetTitle}>{preset.title}</Text>
              <Text style={styles.presetSubtitle}>{preset.subtitle}</Text>
            </Pressable>
          ))}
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

        {history.length ? (
          <View style={styles.card}>
            <View style={styles.chatHeader}>
              <Text style={styles.label}>Session chat</Text>
              <Pressable disabled={busy} onPress={() => setHistory([])}>
                <Text style={styles.clearText}>Clear chat</Text>
              </Pressable>
            </View>
            {history.map((entry) => (
              <View
                key={entry.id}
                style={[
                  styles.bubble,
                  entry.role === 'user' ? styles.userBubble : null,
                  entry.role === 'system' ? styles.systemBubble : null,
                ]}
              >
                <Text style={styles.bubbleRole}>{entry.role}</Text>
                <Text style={styles.response}>{entry.content}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.warning}>
          Security note: use API_SERVER_KEY and HTTPS before exposing Hermes beyond loopback.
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
  danger?: boolean;
};

function ActionButton({ label, onPress, disabled, secondary, danger }: ActionButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        secondary ? styles.secondaryButton : null,
        danger ? styles.dangerButton : null,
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
  hint: {
    color: '#91A0BA',
    fontSize: 12,
    lineHeight: 17,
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
    minHeight: 150,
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
  dangerButton: {
    backgroundColor: '#5E2630',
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
  chatHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  clearText: {
    color: '#8FB3FF',
    fontSize: 13,
    fontWeight: '700',
  },
  bubble: {
    backgroundColor: '#17243A',
    borderRadius: 14,
    gap: 6,
    padding: 12,
  },
  userBubble: {
    backgroundColor: '#19345D',
  },
  systemBubble: {
    backgroundColor: '#3D2A16',
  },
  bubbleRole: {
    color: '#8FB3FF',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  response: {
    color: '#F7FAFF',
    fontSize: 15,
    lineHeight: 22,
  },
  preset: {
    backgroundColor: '#0A1324',
    borderColor: '#2D405F',
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  presetTitle: {
    color: '#F7FAFF',
    fontSize: 14,
    fontWeight: '800',
  },
  presetSubtitle: {
    color: '#91A0BA',
    fontSize: 12,
    lineHeight: 17,
  },
  warning: {
    color: '#FFCF8F',
    fontSize: 13,
    lineHeight: 18,
    paddingBottom: 20,
  },
});
