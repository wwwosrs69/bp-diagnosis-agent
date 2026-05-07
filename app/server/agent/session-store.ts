import { randomUUID } from 'node:crypto';
import type { AnalysisMode, AnalysisResult, FollowUpTurn, SourceWindow } from '../../shared/analysis';

export interface AgentSession {
  id: string;
  createdAt: string;
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  analysis: AnalysisResult;
  sourceWindow: SourceWindow;
  followUpHistory: FollowUpTurn[];
}

const sessionStore = new Map<string, AgentSession>();

export function createSession(input: Omit<AgentSession, 'id' | 'createdAt'>) {
  const session: AgentSession = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  sessionStore.set(session.id, session);
  return session;
}

export function getSession(sessionId: string) {
  return sessionStore.get(sessionId) || null;
}

export function appendFollowUpTurn(
  sessionId: string,
  turn: FollowUpTurn,
) {
  const session = getSession(sessionId);
  if (!session) return null;

  session.followUpHistory = [...session.followUpHistory, turn];
  sessionStore.set(session.id, session);
  return session;
}
