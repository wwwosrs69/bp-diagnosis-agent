import { serverConfig } from '../config';

const DEEPSEEK_TIMEOUT_MS = 60000;
const DEEPSEEK_API_BASE_URL = 'https://api.deepseek.com';
const DEEPSEEK_MODEL = 'deepseek-v4-flash';

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function expectJsonObject(value: unknown, label: string): JsonObject {
  if (!isJsonObject(value)) {
    throw new Error(`${label} 格式错误`);
  }

  return value;
}

function expectNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} 缺失或为空`);
  }

  return value.trim();
}

function readDeepSeekContent(payload: unknown) {
  const record = expectJsonObject(payload, 'DeepSeek 响应体');
  if (!Array.isArray(record.choices) || record.choices.length === 0) {
    throw new Error('DeepSeek 响应缺少 choices');
  }

  const firstChoice = expectJsonObject(record.choices[0], 'DeepSeek choices[0]');
  const message = expectJsonObject(firstChoice.message, 'DeepSeek message');
  return expectNonEmptyString(message.content, 'DeepSeek message.content');
}

export async function deepseekChat(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEEPSEEK_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${DEEPSEEK_API_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serverConfig.deepseekApiKey}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('DeepSeek 响应超时，请稍后重试');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`DeepSeek API error: ${response.status} ${text}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`DeepSeek 返回了非 JSON 响应: ${contentType || 'unknown'}`);
  }

  return readDeepSeekContent(await response.json());
}
