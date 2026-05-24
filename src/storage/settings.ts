import * as SecureStore from 'expo-secure-store';
import { normalizeBaseUrl, type HermesSettings } from '../api/hermes';

const BASE_URL_KEY = 'hermes.baseUrl';
const API_KEY_KEY = 'hermes.apiKey';

export async function loadSettings(): Promise<HermesSettings> {
  const [baseUrl, apiKey] = await Promise.all([
    SecureStore.getItemAsync(BASE_URL_KEY),
    SecureStore.getItemAsync(API_KEY_KEY),
  ]);

  return {
    baseUrl: baseUrl ?? '',
    apiKey: apiKey ?? '',
  };
}

export async function saveSettings(settings: HermesSettings): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(BASE_URL_KEY, normalizeBaseUrl(settings.baseUrl)),
    SecureStore.setItemAsync(API_KEY_KEY, settings.apiKey.trim()),
  ]);
}

export async function clearSettings(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(BASE_URL_KEY),
    SecureStore.deleteItemAsync(API_KEY_KEY),
  ]);
}
