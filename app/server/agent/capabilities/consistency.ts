import {
  CONSISTENCY_CHECKS,
  type AnalysisResult,
  type ConsistencyCheck,
  type ConsistencyCheckKey,
  type ConsistencyConflict,
  type ScoredDimension,
  type Severity,
} from '../../../shared/analysis';

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function averageScore(dimensions: ScoredDimension[]) {
  if (!dimensions.length) return 0;
  return Math.round(dimensions.reduce((sum, item) => sum + item.score, 0) / dimensions.length);
}

function normalizeSummary(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function normalizeSeverity(value: unknown): Severity {
  if (value === 'critical' || value === 'warning') return value;
  return 'suggestion';
}

function normalizeStringArray(value: unknown, max: number) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, max)
    : [];
}

function defaultCheckScore(key: ConsistencyCheckKey, analysis: AnalysisResult) {
  switch (key) {
    case 'financialMarket':
      return clampScore(Math.round((analysis.layer2.dimensions.find((item) => item.key === 'market')?.score ?? 60) * 0.55 +
        (analysis.layer2.dimensions.find((item) => item.key === 'businessModel')?.score ?? 60) * 0.45));
    case 'teamProduct':
      return clampScore(Math.round((analysis.layer2.dimensions.find((item) => item.key === 'team')?.score ?? 60) * 0.5 +
        (analysis.layer2.dimensions.find((item) => item.key === 'solution')?.score ?? 60) * 0.5));
    case 'painSolution':
      return clampScore(Math.round((analysis.layer2.dimensions.find((item) => item.key === 'problem')?.score ?? 60) * 0.5 +
        (analysis.layer2.dimensions.find((item) => item.key === 'solution')?.score ?? 60) * 0.5));
    case 'tractionBusinessModel':
      return clampScore(Math.round((analysis.layer2.dimensions.find((item) => item.key === 'traction')?.score ?? 60) * 0.5 +
        (analysis.layer2.dimensions.find((item) => item.key === 'businessModel')?.score ?? 60) * 0.5));
    default:
      return clampScore(averageScore(analysis.layer2.dimensions));
  }
}

function fallbackCheckSummary(key: ConsistencyCheckKey, analysis: AnalysisResult) {
  switch (key) {
    case 'financialMarket':
      return '需要核对市场规模、收入预测和商业化节奏是否互相支撑，避免财务口径脱离市场现实。';
    case 'teamProduct':
      return '需要判断团队经历、技术能力和当前产品复杂度是否匹配，避免出现“讲得很大、团队支撑不足”。';
    case 'painSolution':
      return '需要确认痛点是否足够真实具体，以及方案是否真正对应前文提出的问题。';
    case 'tractionBusinessModel':
      return analysis.layer2.dimensions.find((item) => item.key === 'traction')?.score ?? 0 < 60
        ? '当前牵引力证据偏弱，商业模式论证容易停留在假设层，需要补量化验证。'
        : '需要确认已有牵引力是否能自然转化为可持续付费和增长闭环。';
    default:
      return '需要继续检查关键商业模块之间是否相互支撑。';
  }
}

export function normalizeConsistency(raw: any, analysis: AnalysisResult) {
  const rawChecks = Array.isArray(raw?.checks) ? raw.checks : [];
  const checks: ConsistencyCheck[] = CONSISTENCY_CHECKS.map(({ key, label }) => {
    const matched =
      rawChecks.find((item: any) => item?.key === key) ||
      rawChecks.find((item: any) => item?.label === label) ||
      {};
    const score = typeof matched?.score === 'number' ? clampScore(matched.score) : defaultCheckScore(key, analysis);

    return {
      key,
      label,
      score,
      summary: normalizeSummary(matched?.summary, fallbackCheckSummary(key, analysis)),
      isConsistent: typeof matched?.isConsistent === 'boolean' ? matched.isConsistent : score >= 65,
      evidence: normalizeStringArray(matched?.evidence, 3),
    };
  });

  const rawConflicts = Array.isArray(raw?.conflicts) ? raw.conflicts : [];
  const conflicts: ConsistencyConflict[] = rawConflicts.slice(0, 6).map((item: any) => ({
    title: normalizeSummary(item?.title, '待核对的一致性问题'),
    severity: normalizeSeverity(item?.severity),
    detail: normalizeSummary(item?.detail, '当前论证之间存在潜在张力，建议回到原文核查相关数据和假设。'),
    relatedChecks: Array.isArray(item?.relatedChecks)
      ? item.relatedChecks.filter((check: unknown): check is ConsistencyCheckKey =>
          CONSISTENCY_CHECKS.some((candidate) => candidate.key === check),
        )
      : [],
    evidence: normalizeStringArray(item?.evidence, 3),
  }));

  const score = typeof raw?.score === 'number' ? clampScore(raw.score) : averageScore(checks as unknown as ScoredDimension[]);
  const summary = normalizeSummary(
    raw?.summary,
    conflicts.length
      ? '跨模块一致性已发现需要优先核对的问题，建议先修正互相冲突的数字、逻辑和能力假设。'
      : '跨模块一致性整体可用，但仍建议对关键数字和论证链做逐页复核。',
  );

  return {
    score,
    summary,
    checks,
    conflicts,
  };
}

export function buildConsistencyFromAnalysis(analysis: AnalysisResult) {
  return normalizeConsistency(undefined, analysis);
}
