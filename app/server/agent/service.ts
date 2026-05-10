import type { AnalysisMode, SourceWindow, UnderstandingResult } from '../../shared/analysis';
import { deepseekChat } from './deepseek';
import {
  buildDiagnoseL1Prompt,
  buildDiagnoseL2Prompt,
  buildDiagnoseL3Prompt,
  buildFollowUpPrompt,
  buildSynthesizePrompt,
  buildUnderstandPrompt,
  classifyFollowUpTask,
} from './prompts';
import {
  buildFollowUpHistoryContext,
  buildReportMarkdown,
  mergeAnalysis,
  normalizeFollowUpResult,
  normalizeUnderstandingResult,
} from './scoring';
import { appendFollowUpTurn, cacheAnalysisSession, createSession, getCachedAnalysisSession, getSession } from './session-store';

const ANALYZE_CHAR_LIMIT = 24000;
const FOLLOW_UP_CHAR_LIMIT = 18000;

function stripJsonCodeFence(content: string) {
  const match = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : content;
}

function removeTrailingCommas(content: string) {
  let result = '';
  let inString = false;
  let escaped = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];

    if (inString) {
      result += char;

      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }

      continue;
    }

    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }

    if (char === ',') {
      let lookahead = index + 1;
      while (lookahead < content.length && /\s/.test(content[lookahead] ?? '')) {
        lookahead += 1;
      }

      const nextChar = content[lookahead];
      if (nextChar === '}' || nextChar === ']') {
        continue;
      }
    }

    result += char;
  }

  return result;
}

function parseJsonObject(content: string) {
  const parsed = JSON.parse(content);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('模型返回格式无效，期望 JSON 对象');
  }
  return parsed;
}

export function parseModelJson(content: string) {
  const trimmed = content.trim();
  const normalized = stripJsonCodeFence(trimmed);
  const repaired = removeTrailingCommas(normalized);
  const candidates = [...new Set([trimmed, normalized, repaired])];

  let lastError: Error | undefined;
  for (const candidate of candidates) {
    try {
      return parseJsonObject(candidate);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('模型返回 JSON 解析失败');
    }
  }

  const snippet = trimmed.replace(/\s+/g, ' ').slice(0, 240);
  throw new Error(`${lastError?.message ?? '模型返回 JSON 解析失败'}；原始片段：${snippet}`);
}

function buildSourceWindow(sourceText: string): SourceWindow {
  return {
    sourceLength: sourceText.length,
    analyzedChars: Math.min(sourceText.length, ANALYZE_CHAR_LIMIT),
    followUpChars: Math.min(sourceText.length, FOLLOW_UP_CHAR_LIMIT),
    truncatedForAnalysis: sourceText.length > ANALYZE_CHAR_LIMIT,
    truncatedForFollowUp: sourceText.length > FOLLOW_UP_CHAR_LIMIT,
    warning:
      sourceText.length > ANALYZE_CHAR_LIMIT
        ? '原文较长，本轮只将前部内容送入模型，后置章节可能未被完整看到。'
        : undefined,
  };
}

export async function runUnderstanding(input: {
  sourceText: string;
}) {
  const sourceWindow = buildSourceWindow(input.sourceText);
  const content = await deepseekChat([
    { role: 'user', content: buildUnderstandPrompt({
      sourceText: input.sourceText,
      sourceWindow,
    }) },
  ]);
  const understanding = normalizeUnderstandingResult(parseModelJson(content));

  return {
    understanding,
    sourceWindow,
  };
}

export async function runAnalysis(input: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
}) {
  const sourceWindow = buildSourceWindow(input.sourceText);
  const cachedSession = getCachedAnalysisSession(input);
  if (cachedSession) {
    return {
      sessionId: cachedSession.id,
      analysis: cachedSession.analysis,
      sourceWindow: cachedSession.sourceWindow,
    };
  }

  const commonInput = {
    understanding: input.understanding,
    sourceText: input.sourceText,
    sourceWindow,
  };

  // L1 + L2 + L3 in parallel
  const [l1Content, l2Content, l3Content] = await Promise.all([
    deepseekChat([
      { role: 'user', content: buildDiagnoseL1Prompt(commonInput) },
    ]),
    deepseekChat([
      { role: 'user', content: buildDiagnoseL2Prompt(commonInput) },
    ]),
    deepseekChat([
      { role: 'user', content: buildDiagnoseL3Prompt({ ...commonInput, mode: input.mode }) },
    ]),
  ]);

  const l1Raw = parseModelJson(l1Content);
  const l2Raw = parseModelJson(l2Content);
  const l3Raw = parseModelJson(l3Content);

  // SYNTHESIZE — depends on all three layer results
  const synthesizeContent = await deepseekChat([
    { role: 'user', content: buildSynthesizePrompt({
      mode: input.mode,
      understanding: input.understanding,
      sourceText: input.sourceText,
      sourceWindow,
      l1Result: l1Raw,
      l2Result: l2Raw,
      l3Result: l3Raw,
    }) },
  ]);
  const synthesizeRaw = parseModelJson(synthesizeContent);
  const analysis = mergeAnalysis({ l1Raw, l2Raw, l3Raw, synthesizeRaw, mode: input.mode });

  const session = createSession({
    fileName: input.fileName,
    mode: input.mode,
    sourceText: input.sourceText,
    understanding: input.understanding,
    analysis,
    sourceWindow,
    followUpHistory: [],
  });
  cacheAnalysisSession(session);

  return {
    sessionId: session.id,
    analysis,
    sourceWindow,
  };
}

export async function runFollowUp(input: {
  sessionId: string;
  question: string;
}) {
  const session = getSession(input.sessionId);
  if (!session) {
    throw new Error('会话不存在或已失效');
  }

  const historyContext = buildFollowUpHistoryContext(session.followUpHistory);
  const taskType = classifyFollowUpTask(input.question);
  const content = await deepseekChat([
    {
      role: 'user',
      content: buildFollowUpPrompt({
        taskType,
        question: input.question,
        sourceText: session.sourceText,
        analysis: session.analysis,
        sourceWindow: session.sourceWindow,
        historyContext,
      }),
    },
  ]);

  const parsed = parseModelJson(content);
  const result = normalizeFollowUpResult(parsed);
  appendFollowUpTurn(session.id, {
    question: input.question,
    result,
    askedAt: new Date().toISOString(),
  });
  return result;
}

export function renderReport(input: {
  sessionId: string;
  fileName: string;
}) {
  const session = getSession(input.sessionId);
  if (!session) {
    throw new Error('会话不存在或已失效');
  }

  return buildReportMarkdown({
    fileName: input.fileName,
    mode: session.mode,
    analysis: session.analysis,
    sourceText: session.sourceText,
  });
}
