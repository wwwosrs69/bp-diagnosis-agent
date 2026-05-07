import type { AnalysisMode, AnalysisResult } from '../../types';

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
