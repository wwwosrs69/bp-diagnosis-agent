import { serverConfig } from '../config';

export async function deepseekChat(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>) {
  if (!serverConfig.deepseekApiKey) {
    throw new Error('DEEPSEEK_API_KEY is missing');
  }

  const response = await fetch(`${serverConfig.deepseekBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${serverConfig.deepseekApiKey}`,
    },
    body: JSON.stringify({
      model: serverConfig.deepseekModelProd,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`DeepSeek API error: ${response.status} ${text}`);
  }

  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('DeepSeek returned empty content');
  }
  return content;
}
