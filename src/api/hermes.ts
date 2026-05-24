export type HermesSettings = {
  baseUrl: string;
  apiKey: string;
};

export type HermesHealth = {
  ok: boolean;
  status: number;
  body: string;
};

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const authHeaders = (apiKey: string): Record<string, string> => {
  if (!apiKey.trim()) {
    return {};
  }

  return {
    Authorization: `Bearer ${apiKey.trim()}`,
  };
};

export async function getHealth(settings: HermesSettings): Promise<HermesHealth> {
  const baseUrl = trimTrailingSlash(settings.baseUrl.trim());
  const response = await fetch(`${baseUrl}/health`, {
    method: 'GET',
    headers: authHeaders(settings.apiKey),
  });
  const body = await response.text();

  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

export async function sendChatCompletion(
  settings: HermesSettings,
  message: string,
): Promise<string> {
  const baseUrl = trimTrailingSlash(settings.baseUrl.trim());
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(settings.apiKey),
    },
    body: JSON.stringify({
      model: 'hermes-agent',
      stream: false,
      messages: [
        {
          role: 'user',
          content: message,
        },
      ],
    }),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Hermes API error ${response.status}: ${text}`);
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
