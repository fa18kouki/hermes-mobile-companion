export type HermesSettings = {
  baseUrl: string;
  apiKey: string;
};

export type HermesHealth = {
  ok: boolean;
  status: number;
  body: string;
};

export type HermesChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type HermesApiError = Error & {
  status?: number;
  body?: string;
};

const DEFAULT_TIMEOUT_MS = 90_000;

export function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function validateBaseUrl(value: string): string | null {
  const trimmed = normalizeBaseUrl(value);
  if (!trimmed) {
    return 'Hermes API Base URL is required.';
  }

  try {
    const url = new URL(trimmed);
    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'Base URL must start with http:// or https://.';
    }
    return null;
  } catch {
    return 'Base URL is not a valid URL.';
  }
}

const authHeaders = (apiKey: string): Record<string, string> => {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return {};
  }

  return {
    Authorization: trimmed.toLowerCase().startsWith('bearer ')
      ? trimmed
      : `Bearer ${trimmed}`,
  };
};

async function requestWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function readResponseText(response: Response): Promise<string> {
  const text = await response.text();
  return text.trim();
}

function makeApiError(status: number, body: string): HermesApiError {
  const safeBody = body ? `: ${body.slice(0, 500)}` : '';
  const error = new Error(`Hermes API error ${status}${safeBody}`) as HermesApiError;
  error.status = status;
  error.body = body;
  return error;
}

export async function getHealth(settings: HermesSettings): Promise<HermesHealth> {
  const baseUrl = normalizeBaseUrl(settings.baseUrl);
  const validationError = validateBaseUrl(baseUrl);
  if (validationError) {
    throw new Error(validationError);
  }

  const response = await requestWithTimeout(`${baseUrl}/health`, {
    method: 'GET',
    headers: authHeaders(settings.apiKey),
  }, 20_000);
  const body = await readResponseText(response);

  return {
    ok: response.ok,
    status: response.status,
    body: body || response.statusText,
  };
}

export async function sendChatCompletion(
  settings: HermesSettings,
  messages: HermesChatMessage[],
): Promise<string> {
  const baseUrl = normalizeBaseUrl(settings.baseUrl);
  const validationError = validateBaseUrl(baseUrl);
  if (validationError) {
    throw new Error(validationError);
  }

  const response = await requestWithTimeout(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(settings.apiKey),
    },
    body: JSON.stringify({
      model: 'hermes-agent',
      stream: false,
      messages,
    }),
  });

  const text = await readResponseText(response);
  if (!response.ok) {
    throw makeApiError(response.status, text);
  }

  if (!text) {
    return '(Hermes returned an empty response.)';
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return text;
  }

  const content = (data as any)?.choices?.[0]?.message?.content;
  if (typeof content === 'string') {
    return content;
  }

  return JSON.stringify(data, null, 2);
}
