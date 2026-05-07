import type { AnalysisMode, AnalysisResult, SourceWindow } from '../../shared/analysis';
import { deepseekChat } from './deepseek';
import { buildAnalyzePrompt, buildFollowUpPrompt, SYSTEM_PROMPT } from './prompts';
import { buildFollowUpHistoryContext, normalizeAnalysis, normalizeFollowUpResult } from './capabilities/scoring';
import { buildReportMarkdown } from './capabilities/reporting';
import { appendFollowUpTurn, createSession, getSession } from './session-store';

const ANALYZE_CHAR_LIMIT = 24000;
const FOLLOW_UP_CHAR_LIMIT = 18000;

export function parseModelJson(content: string) {
  const trimmed = content.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }

    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }

    throw new Error('模型返回了无法解析的 JSON');
  }
}

export function buildSourceWindow(sourceText: string): SourceWindow {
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

export async function runAnalysis(input: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
}) {
  const sourceWindow = buildSourceWindow(input.sourceText);
  const content = await deepseekChat([
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildAnalyzePrompt({ ...input, sourceWindow }) },
  ]);

  const parsed = parseModelJson(content);
  const analysis = normalizeAnalysis(parsed, input.mode);
  const session = createSession({
    fileName: input.fileName,
    mode: input.mode,
    sourceText: input.sourceText,
    analysis,
    sourceWindow,
    followUpHistory: [],
  });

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
  const content = await deepseekChat([
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: buildFollowUpPrompt({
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
  fileName?: string;
}) {
  const session = getSession(input.sessionId);
  if (!session) {
    throw new Error('会话不存在或已失效');
  }

  return buildReportMarkdown({
    fileName: input.fileName || session.fileName,
    mode: session.mode,
    analysis: session.analysis,
    sourceText: session.sourceText,
  });
}
