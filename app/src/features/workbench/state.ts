import type { AnalysisMode, AnalysisResult } from '../../types';

export type WorkbenchStatus = 'idle' | 'reading' | 'analyzing' | 'asking' | 'downloading';

export interface AnalysisSnapshot {
  fileName: string;
  sourceText: string;
  mode: AnalysisMode;
}

export function createAnalysisSnapshot(input: AnalysisSnapshot): AnalysisSnapshot {
  return {
    fileName: input.fileName,
    sourceText: input.sourceText,
    mode: input.mode,
  };
}

export function isAnalysisSnapshotStale(snapshot: AnalysisSnapshot | null, current: AnalysisSnapshot) {
  if (!snapshot) return false;

  return (
    snapshot.fileName !== current.fileName ||
    snapshot.sourceText !== current.sourceText ||
    snapshot.mode !== current.mode
  );
}

export function shouldApplyAsyncResult(input: {
  requestId: number;
  latestRequestId: number;
  requestContextVersion: number;
  latestContextVersion: number;
}) {
  return (
    input.requestId === input.latestRequestId &&
    input.requestContextVersion === input.latestContextVersion
  );
}

export function getDefaultSidebarSections(analysis: Pick<AnalysisResult, 'layer1' | 'consistency'>) {
  const hasMissingItems = analysis.layer1.missingItems.some((item) => !item.present);
  const hasRedFlags = analysis.layer1.redFlags.length > 0;
  const hasBlocker = Boolean(analysis.layer1.blockerNote.trim());
  const hasConflicts = analysis.consistency.conflicts.length > 0;

  return {
    showConcernColumns: true,
    showConsistency: hasConflicts,
    showLayerDetails: false,
    showRisks: hasMissingItems || hasRedFlags || hasBlocker,
  };
}

export function getWorkbenchAvailability(input: {
  status: WorkbenchStatus;
  hasSourceText: boolean;
  hasAnalysis: boolean;
  staleAnalysis: boolean;
  hasQuestion: boolean;
}) {
  const isBusy = input.status !== 'idle';

  return {
    isBusy,
    canUploadFile: !isBusy,
    canSwitchMode: !isBusy,
    canAnalyze: !isBusy && input.hasSourceText,
    canDownload: !isBusy && input.hasAnalysis && !input.staleAnalysis,
    canPrepareFollowUp: !isBusy && input.hasAnalysis && !input.staleAnalysis,
    canAsk: !isBusy && input.hasAnalysis && !input.staleAnalysis && input.hasQuestion,
    canEditSource: !isBusy,
  };
}

export function getStatusLabel(status: WorkbenchStatus) {
  if (status === 'reading') return '解析中';
  if (status === 'analyzing') return '分析中';
  if (status === 'asking') return '追问中';
  if (status === 'downloading') return '导出中';
  return '待操作';
}
