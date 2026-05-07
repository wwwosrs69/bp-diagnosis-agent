import type { AnalysisResult, AskResult, AnalysisMode, SourceWindow, FollowUpTurn } from '../../types';

export interface WorkbenchState {
  sessionId: string | null;
  mode: AnalysisMode;
  fileName: string;
  sourceText: string;
  analysis: AnalysisResult | null;
  followUp: AskResult | null;
  followUpHistory: FollowUpTurn[];
  sourceWindow: SourceWindow | null;
  question: string;
  status: 'idle' | 'reading' | 'analyzing' | 'asking' | 'downloading';
  error: string;
  activeLayer: 'layer1' | 'layer2' | 'layer3';
}
