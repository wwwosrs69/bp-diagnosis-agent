import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createAnalysisSnapshot,
  getDefaultSidebarSections,
  getStatusLabel,
  getWorkbenchAvailability,
  isAnalysisSnapshotStale,
  shouldApplyAsyncResult,
} from '../src/features/workbench/state.ts';
import type { AnalysisResult } from '../shared/analysis.ts';
import { createRetryableLoader } from '../src/lib.ts';

test('analysis snapshot stays fresh only when file, mode, and text are unchanged', () => {
  const snapshot = createAnalysisSnapshot({
    fileName: 'demo.pdf',
    mode: 'competition',
    sourceText: 'original bp text',
  });

  assert.equal(
    isAnalysisSnapshotStale(snapshot, {
      fileName: 'demo.pdf',
      mode: 'competition',
      sourceText: 'original bp text',
    }),
    false,
  );

  assert.equal(
    isAnalysisSnapshotStale(snapshot, {
      fileName: 'demo.pdf',
      mode: 'competition',
      sourceText: 'edited bp text',
    }),
    true,
  );

  assert.equal(
    isAnalysisSnapshotStale(snapshot, {
      fileName: 'demo-v2.pdf',
      mode: 'competition',
      sourceText: 'original bp text',
    }),
    true,
  );

  assert.equal(
    isAnalysisSnapshotStale(snapshot, {
      fileName: 'demo.pdf',
      mode: 'investment',
      sourceText: 'original bp text',
    }),
    true,
  );
});

test('sidebar defaults surface risk and consistency sections when findings exist', () => {
  const analysis = {
    layer1: {
      missingItems: [
        { label: '财务预测', present: false, detail: '缺少三年预测' },
        { label: '团队介绍', present: true, detail: '已提供' },
      ],
      redFlags: [{ title: '数据矛盾', severity: 'critical', detail: '融资金额前后冲突' }],
      blockerNote: '存在影响判断的基础缺口',
    },
    consistency: {
      conflicts: [{ title: '市场与财务不一致', severity: 'warning', detail: '增速假设过强', relatedChecks: ['financialMarket'] }],
    },
  } as Pick<AnalysisResult, 'layer1' | 'consistency'>;

  assert.deepEqual(getDefaultSidebarSections(analysis), {
    showConcernColumns: true,
    showConsistency: true,
    showLayerDetails: false,
    showRisks: true,
  });
});

test('sidebar defaults keep secondary sections collapsed when no risks are detected', () => {
  const analysis = {
    layer1: {
      missingItems: [{ label: '团队介绍', present: true, detail: '已提供' }],
      redFlags: [],
      blockerNote: '',
    },
    consistency: {
      conflicts: [],
    },
  } as Pick<AnalysisResult, 'layer1' | 'consistency'>;

  assert.deepEqual(getDefaultSidebarSections(analysis), {
    showConcernColumns: true,
    showConsistency: false,
    showLayerDetails: false,
    showRisks: false,
  });
});

test('async results only apply when request and context both still match', () => {
  assert.equal(
    shouldApplyAsyncResult({
      requestId: 3,
      latestRequestId: 3,
      requestContextVersion: 7,
      latestContextVersion: 7,
    }),
    true,
  );

  assert.equal(
    shouldApplyAsyncResult({
      requestId: 2,
      latestRequestId: 3,
      requestContextVersion: 7,
      latestContextVersion: 7,
    }),
    false,
  );

  assert.equal(
    shouldApplyAsyncResult({
      requestId: 3,
      latestRequestId: 3,
      requestContextVersion: 6,
      latestContextVersion: 7,
    }),
    false,
  );
});

test('retryable loader retries after a rejected attempt', async () => {
  let attempts = 0;
  const loader = createRetryableLoader(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new Error('first load failed');
    }
    return 'ok';
  });

  await assert.rejects(() => loader(), /first load failed/);
  await assert.doesNotReject(() => loader());
  assert.equal(await loader(), 'ok');
  assert.equal(attempts, 2);
});

test('workbench availability keeps exposed actions aligned with state', () => {
  assert.deepEqual(
    getWorkbenchAvailability({
      status: 'idle',
      hasSourceText: true,
      hasAnalysis: true,
      staleAnalysis: false,
      hasQuestion: true,
    }),
    {
      isBusy: false,
      canUploadFile: true,
      canSwitchMode: true,
      canAnalyze: true,
      canDownload: true,
      canPrepareFollowUp: true,
      canAsk: true,
      canEditSource: true,
    },
  );

  assert.deepEqual(
    getWorkbenchAvailability({
      status: 'analyzing',
      hasSourceText: true,
      hasAnalysis: true,
      staleAnalysis: false,
      hasQuestion: true,
    }),
    {
      isBusy: true,
      canUploadFile: false,
      canSwitchMode: false,
      canAnalyze: false,
      canDownload: false,
      canPrepareFollowUp: false,
      canAsk: false,
      canEditSource: false,
    },
  );

  assert.deepEqual(
    getWorkbenchAvailability({
      status: 'idle',
      hasSourceText: true,
      hasAnalysis: true,
      staleAnalysis: true,
      hasQuestion: true,
    }),
    {
      isBusy: false,
      canUploadFile: true,
      canSwitchMode: true,
      canAnalyze: true,
      canDownload: false,
      canPrepareFollowUp: false,
      canAsk: false,
      canEditSource: true,
    },
  );

  assert.deepEqual(
    getWorkbenchAvailability({
      status: 'reading',
      hasSourceText: false,
      hasAnalysis: false,
      staleAnalysis: false,
      hasQuestion: false,
    }),
    {
      isBusy: true,
      canUploadFile: false,
      canSwitchMode: false,
      canAnalyze: false,
      canDownload: false,
      canPrepareFollowUp: false,
      canAsk: false,
      canEditSource: false,
    },
  );

  assert.deepEqual(
    getWorkbenchAvailability({
      status: 'idle',
      hasSourceText: true,
      hasAnalysis: true,
      staleAnalysis: false,
      hasQuestion: false,
    }),
    {
      isBusy: false,
      canUploadFile: true,
      canSwitchMode: true,
      canAnalyze: true,
      canDownload: true,
      canPrepareFollowUp: true,
      canAsk: false,
      canEditSource: true,
    },
  );
});

test('status labels match user-facing toolbar copy', () => {
  assert.equal(getStatusLabel('idle'), '待操作');
  assert.equal(getStatusLabel('reading'), '解析中');
  assert.equal(getStatusLabel('analyzing'), '分析中');
  assert.equal(getStatusLabel('asking'), '追问中');
  assert.equal(getStatusLabel('downloading'), '导出中');
});
