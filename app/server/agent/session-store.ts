import { createHash, randomUUID } from 'node:crypto';
import type {
  AnalysisMode,
  AnalysisResult,
  FollowUpTurn,
  SourceWindow,
  UnderstandingResult,
} from '../../shared/analysis';

interface AgentSession {
  id: string;
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
  analysis: AnalysisResult;
  sourceWindow: SourceWindow;
  followUpHistory: FollowUpTurn[];
}

const sessionStore = new Map<string, AgentSession>();
const analysisCache = new Map<string, AgentSession>();

export function buildAnalysisCacheKey(input: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
}) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        fileName: input.fileName,
        mode: input.mode,
        sourceText: input.sourceText,
        understanding: input.understanding,
      }),
    )
    .digest('hex');
}

export function createSession(input: Omit<AgentSession, 'id'>) {
  const session: AgentSession = {
    ...input,
    id: randomUUID(),
  };
  sessionStore.set(session.id, session);
  return session;
}

export function cacheAnalysisSession(session: AgentSession) {
  analysisCache.set(
    buildAnalysisCacheKey({
      fileName: session.fileName,
      mode: session.mode,
      sourceText: session.sourceText,
      understanding: session.understanding,
    }),
    session,
  );
}

export function getCachedAnalysisSession(input: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
}) {
  return analysisCache.get(buildAnalysisCacheKey(input)) ?? null;
}

export function getSession(sessionId: string) {
  return sessionStore.get(sessionId) ?? null;
}

export function appendFollowUpTurn(
  sessionId: string,
  turn: FollowUpTurn,
) {
  const session = getSession(sessionId);
  if (!session) {
    throw new Error('会话不存在或已失效');
  }

  const updatedSession: AgentSession = {
    ...session,
    followUpHistory: [...session.followUpHistory, turn],
  };
  sessionStore.set(updatedSession.id, updatedSession);
  return updatedSession;
}
