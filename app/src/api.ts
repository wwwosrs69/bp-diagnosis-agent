import type { AnalysisMode, AnalyzeResponse, AnalysisResult, AskResult } from './types';

export async function analyzeDocument(payload: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
}) {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || '分析失败');
  }

  return (await response.json()) as AnalyzeResponse;
}

export async function askFollowUp(payload: {
  sessionId: string;
  question: string;
}) {
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || '追问失败');
  }

  return (await response.json()) as AskResult;
}

export async function downloadReport(payload: {
  fileName: string;
  sessionId: string;
}) {
  const response = await fetch('/api/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || '报告导出失败');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${payload.fileName.replace(/\.[^.]+$/, '')}-report.md`;
  anchor.click();
  URL.revokeObjectURL(url);
}
