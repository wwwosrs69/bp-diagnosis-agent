import {
  BUSINESS_MODEL_DIAGNOSIS_ITEMS,
  COMPETITION_DIMENSIONS,
  CONSISTENCY_CHECKS,
  DOCUMENT_BASIC_DIMENSIONS,
  GENERIC_DIMENSIONS,
  INVESTMENT_DIMENSIONS,
  MODE_LABEL,
  type AnalysisMode,
  type AnalysisResult,
  type BusinessModelDiagnosis,
  type BusinessModelDiagnosisItem,
  type ConsistencyCheck,
  type ConsistencyCheckKey,
  type ConsistencyConflict,
  type DimensionResult,
  type DimensionStatus,
  type EvidenceRef,
  type FollowUpTurn,
  type Issue,
  type Layer1Result,
  type Layer2Result,
  type Layer3Result,
  type LayerDefinition,
  type LayerDimensionKey,
  type MissingItem,
  type OverallResult,
  type RedFlag,
  type RewriteSuggestion,
  type Severity,
  type UnderstandingResult,
  type UnderstandingSection,
} from '../../shared/analysis';

type JsonRecord = Record<string, unknown>;

const LAYER_DIMENSION_KEYS: LayerDimensionKey[] = [
  ...DOCUMENT_BASIC_DIMENSIONS.map((item) => item.key),
  ...GENERIC_DIMENSIONS.map((item) => item.key),
  ...COMPETITION_DIMENSIONS.map((item) => item.key),
  ...INVESTMENT_DIMENSIONS.map((item) => item.key),
];

function expectRecord(value: unknown, label: string): JsonRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} 缺失或格式错误`);
  }
  return value as JsonRecord;
}

function expectNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} 缺失或为空`);
  }
  return value.trim();
}

function readOptionalNonEmptyString(value: unknown) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function readOptionalNonNegativeInteger(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return undefined;
  }

  return value;
}

function expectStringArray(value: unknown, label: string) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} 缺失或格式错误`);
  }
  return value.map((item, index) => expectNonEmptyString(item, `${label}[${index}]`));
}

function expectEvidence(value: unknown, label: string): EvidenceRef[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label} 缺失或格式错误`);
  }

  return value.map((item, index) => {
    const record = expectRecord(item, `${label}[${index}]`);
    const evidence: EvidenceRef = {
      quote: expectNonEmptyString(record.quote, `${label}[${index}].quote`),
    };

    const section = readOptionalNonEmptyString(record.section);
    if (section !== undefined) {
      evidence.section = section;
    }

    const pageIndex = readOptionalNonNegativeInteger(record.pageIndex);
    if (pageIndex !== undefined) {
      evidence.pageIndex = pageIndex;
    }

    const paragraphIndex = readOptionalNonNegativeInteger(record.paragraphIndex);
    if (paragraphIndex !== undefined) {
      evidence.paragraphIndex = paragraphIndex;
    }

    const charStart = readOptionalNonNegativeInteger(record.charStart);
    if (charStart !== undefined) {
      evidence.charStart = charStart;
    }

    const charEnd = readOptionalNonNegativeInteger(record.charEnd);
    if (charEnd !== undefined) {
      evidence.charEnd = charEnd;
    }

    return evidence;
  });
}

function expectEnum<T extends string>(value: unknown, label: string, candidates: readonly T[]): T {
  if (typeof value !== 'string' || !candidates.includes(value as T)) {
    throw new Error(`${label} 取值非法`);
  }
  return value as T;
}

function expectArrayLength<T>(items: T[], expected: number, label: string) {
  if (items.length !== expected) {
    throw new Error(`${label} 数量错误，期望 ${expected} 项，实际 ${items.length} 项`);
  }
}

function expectArrayRange<T>(items: T[], min: number, max: number, label: string) {
  if (items.length < min || items.length > max) {
    throw new Error(`${label} 数量错误，期望 ${min}-${max} 项，实际 ${items.length} 项`);
  }
}

function ensureUniqueKeys(keys: string[], label: string) {
  if (new Set(keys).size !== keys.length) {
    throw new Error(`${label} 存在重复 key`);
  }
}

function expectDimensionStatus(value: unknown, label: string): DimensionStatus {
  return expectEnum(value, label, ['solid', 'partial', 'weak', 'missing']);
}

function expectSeverity(value: unknown, label: string): Severity {
  return expectEnum(value, label, ['critical', 'warning', 'suggestion']);
}

function expectDiagnosisStatus(value: unknown, label: string): BusinessModelDiagnosisItem['status'] {
  return expectEnum(value, label, ['clear', 'partial', 'missing']);
}

function findByKey(items: JsonRecord[], key: string, label: string) {
  const matched = items.find((item) => item.key === key);
  if (!matched) {
    throw new Error(`${label} 缺少 ${key}`);
  }
  return matched;
}

function normalizeDimensions(definitions: LayerDefinition[], rawDimensions: unknown, label: string): DimensionResult[] {
  if (!Array.isArray(rawDimensions)) {
    throw new Error(`${label}.dimensions 缺失或格式错误`);
  }

  const records = rawDimensions.map((item, index) => expectRecord(item, `${label}.dimensions[${index}]`));
  const keys = records.map((item) => expectNonEmptyString(item.key, `${label}.dimensions.key`));
  ensureUniqueKeys(keys, `${label}.dimensions`);
  expectArrayLength(records, definitions.length, `${label}.dimensions`);

  return definitions.map((definition) => {
    const matched = findByKey(records, definition.key, `${label}.dimensions`);
    return {
      key: definition.key,
      label: expectNonEmptyString(matched.label, `${label}.${definition.key}.label`),
      status: expectDimensionStatus(matched.status, `${label}.${definition.key}.status`),
      diagnosis: expectNonEmptyString(matched.diagnosis, `${label}.${definition.key}.diagnosis`),
      suggestion: expectNonEmptyString(matched.suggestion, `${label}.${definition.key}.suggestion`),
      evidence: expectEvidence(matched.evidence, `${label}.${definition.key}.evidence`),
    };
  });
}

function normalizeBusinessModelDiagnosis(raw: unknown): BusinessModelDiagnosis {
  const record = expectRecord(raw, 'businessModelDiagnosis');
  const rawItems = record.items;
  if (!Array.isArray(rawItems)) {
    throw new Error('businessModelDiagnosis.items 缺失或格式错误');
  }

  const items = rawItems.map((item, index) => expectRecord(item, `businessModelDiagnosis.items[${index}]`));
  const keys = items.map((item) => expectNonEmptyString(item.key, 'businessModelDiagnosis.items.key'));
  ensureUniqueKeys(keys, 'businessModelDiagnosis.items');
  expectArrayLength(items, BUSINESS_MODEL_DIAGNOSIS_ITEMS.length, 'businessModelDiagnosis.items');

  return {
    summary: expectNonEmptyString(record.summary, 'businessModelDiagnosis.summary'),
    items: BUSINESS_MODEL_DIAGNOSIS_ITEMS.map((definition) => {
      const matched = findByKey(items, definition.key, 'businessModelDiagnosis.items');
      return {
        key: definition.key,
        label: expectNonEmptyString(matched.label, `businessModelDiagnosis.${definition.key}.label`),
        status: expectDiagnosisStatus(matched.status, `businessModelDiagnosis.${definition.key}.status`),
        summary: expectNonEmptyString(matched.summary, `businessModelDiagnosis.${definition.key}.summary`),
        evidence: expectEvidence(matched.evidence, `businessModelDiagnosis.${definition.key}.evidence`),
      };
    }),
    keyUnknowns: (() => {
      const items = expectStringArray(record.keyUnknowns, 'businessModelDiagnosis.keyUnknowns');
      expectArrayRange(items, 2, 5, 'businessModelDiagnosis.keyUnknowns');
      return items;
    })(),
  };
}

function normalizeUnderstandingSection(raw: unknown, label: string): UnderstandingSection {
  const record = expectRecord(raw, label);
  return {
    summary: expectNonEmptyString(record.summary, `${label}.summary`),
    evidence: expectEvidence(record.evidence, `${label}.evidence`),
  };
}

export function normalizeUnderstandingResult(raw: unknown): UnderstandingResult {
  const record = expectRecord(raw, 'understanding');
  return {
    projectName: expectNonEmptyString(record.projectName, 'understanding.projectName'),
    projectPositioning: normalizeUnderstandingSection(
      record.projectPositioning,
      'understanding.projectPositioning',
    ),
    targetCustomer: normalizeUnderstandingSection(
      record.targetCustomer,
      'understanding.targetCustomer',
    ),
    productProgress: normalizeUnderstandingSection(
      record.productProgress,
      'understanding.productProgress',
    ),
    financingProgress: normalizeUnderstandingSection(
      record.financingProgress,
      'understanding.financingProgress',
    ),
    businessModelDiagnosis: normalizeBusinessModelDiagnosis(record.businessModelDiagnosis),
  };
}

function normalizeMissingItems(raw: unknown): MissingItem[] {
  if (!Array.isArray(raw)) {
    throw new Error('layer1.missingItems 缺失或格式错误');
  }

  const items = raw.map((item, index) => {
    const record = expectRecord(item, `layer1.missingItems[${index}]`);
    if (typeof record.present !== 'boolean') {
      throw new Error(`layer1.missingItems[${index}].present 缺失或格式错误`);
    }
    return {
      label: expectNonEmptyString(record.label, `layer1.missingItems[${index}].label`),
      present: record.present,
      detail: expectNonEmptyString(record.detail, `layer1.missingItems[${index}].detail`),
      evidence: expectEvidence(record.evidence, `layer1.missingItems[${index}].evidence`),
    };
  });

  expectArrayRange(items, 5, 8, 'layer1.missingItems');
  return items;
}

function normalizeRedFlags(raw: unknown): RedFlag[] {
  if (!Array.isArray(raw)) {
    throw new Error('layer1.redFlags 缺失或格式错误');
  }

  const items = raw.map((item, index) => {
    const record = expectRecord(item, `layer1.redFlags[${index}]`);
    return {
      title: expectNonEmptyString(record.title, `layer1.redFlags[${index}].title`),
      severity: expectSeverity(record.severity, `layer1.redFlags[${index}].severity`),
      detail: expectNonEmptyString(record.detail, `layer1.redFlags[${index}].detail`),
      evidence: expectEvidence(record.evidence, `layer1.redFlags[${index}].evidence`),
    };
  });

  expectArrayRange(items, 0, 6, 'layer1.redFlags');
  return items;
}

function normalizeLayer1(raw: unknown): Layer1Result {
  const record = expectRecord(raw, 'layer1');
  return {
    summary: expectNonEmptyString(record.summary, 'layer1.summary'),
    dimensions: normalizeDimensions(DOCUMENT_BASIC_DIMENSIONS, record.dimensions, 'layer1'),
    missingItems: normalizeMissingItems(record.missingItems),
    redFlags: normalizeRedFlags(record.redFlags),
    blockerNote: expectNonEmptyString(record.blockerNote, 'layer1.blockerNote'),
  };
}

function normalizeLayer2(raw: unknown): Layer2Result {
  const record = expectRecord(raw, 'layer2');
  return {
    summary: expectNonEmptyString(record.summary, 'layer2.summary'),
    dimensions: normalizeDimensions(GENERIC_DIMENSIONS, record.dimensions, 'layer2'),
    businessModelDiagnosis: normalizeBusinessModelDiagnosis(record.businessModelDiagnosis),
  };
}

function normalizeLayer3(raw: unknown, mode: AnalysisMode): Layer3Result {
  const record = expectRecord(raw, 'layer3');
  const dimensions = mode === 'competition'
    ? normalizeDimensions(COMPETITION_DIMENSIONS, record.dimensions, 'layer3')
    : normalizeDimensions(INVESTMENT_DIMENSIONS, record.dimensions, 'layer3');

  return {
    mode: expectEnum(record.mode, 'layer3.mode', [mode]),
    summary: expectNonEmptyString(record.summary, 'layer3.summary'),
    dimensions,
  };
}

function normalizeChecks(raw: unknown): ConsistencyCheck[] {
  if (!Array.isArray(raw)) {
    throw new Error('consistency.checks 缺失或格式错误');
  }

  const items = raw.map((item, index) => expectRecord(item, `consistency.checks[${index}]`));
  const keys = items.map((item) => expectNonEmptyString(item.key, 'consistency.checks.key'));
  ensureUniqueKeys(keys, 'consistency.checks');
  expectArrayLength(items, CONSISTENCY_CHECKS.length, 'consistency.checks');

  return CONSISTENCY_CHECKS.map(({ key, label }) => {
    const matched = findByKey(items, key, 'consistency.checks');
    const matchedLabel = expectNonEmptyString(matched.label, `consistency.${key}.label`);
    if (matchedLabel !== label) {
      throw new Error(`consistency.${key}.label 与约定不一致`);
    }
    if (typeof matched.isConsistent !== 'boolean') {
      throw new Error(`consistency.${key}.isConsistent 缺失或格式错误`);
    }
    return {
      key,
      label: matchedLabel,
      summary: expectNonEmptyString(matched.summary, `consistency.${key}.summary`),
      isConsistent: matched.isConsistent,
      evidence: expectEvidence(matched.evidence, `consistency.${key}.evidence`),
    };
  });
}

function normalizeConflicts(raw: unknown): ConsistencyConflict[] {
  if (!Array.isArray(raw)) {
    throw new Error('consistency.conflicts 缺失或格式错误');
  }

  const items = raw.map((item, index) => {
    const record = expectRecord(item, `consistency.conflicts[${index}]`);
    const relatedChecks = expectStringArray(record.relatedChecks, `consistency.conflicts[${index}].relatedChecks`).map((item) =>
      expectEnum(item, `consistency.conflicts[${index}].relatedChecks`, ['financialMarket', 'teamProduct', 'painSolution', 'tractionBusinessModel'] as const),
    ) as ConsistencyCheckKey[];

    return {
      title: expectNonEmptyString(record.title, `consistency.conflicts[${index}].title`),
      severity: expectSeverity(record.severity, `consistency.conflicts[${index}].severity`),
      detail: expectNonEmptyString(record.detail, `consistency.conflicts[${index}].detail`),
      relatedChecks,
      evidence: expectEvidence(record.evidence, `consistency.conflicts[${index}].evidence`),
    };
  });

  expectArrayRange(items, 0, 4, 'consistency.conflicts');
  return items;
}

function normalizeTopIssues(raw: unknown): Issue[] {
  if (!Array.isArray(raw)) {
    throw new Error('overall.topIssues 缺失或格式错误');
  }

  const items = raw.map((item, index) => {
    const record = expectRecord(item, `overall.topIssues[${index}]`);
    const issue: Issue = {
      title: expectNonEmptyString(record.title, `overall.topIssues[${index}].title`),
      severity: expectSeverity(record.severity, `overall.topIssues[${index}].severity`),
      layer: expectEnum(record.layer, `overall.topIssues[${index}].layer`, ['layer1', 'layer2', 'layer3']),
      suggestion: expectNonEmptyString(record.suggestion, `overall.topIssues[${index}].suggestion`),
      evidence: expectEvidence(record.evidence, `overall.topIssues[${index}].evidence`),
    };

    if (record.dimensionKey !== undefined) {
      issue.dimensionKey = expectEnum(
        record.dimensionKey,
        `overall.topIssues[${index}].dimensionKey`,
        LAYER_DIMENSION_KEYS,
      );
    }

    return issue;
  });

  expectArrayLength(items, 3, 'overall.topIssues');
  return items;
}

function normalizeRewriteSuggestions(raw: unknown): RewriteSuggestion[] {
  if (!Array.isArray(raw)) {
    throw new Error('overall.rewriteSuggestions 缺失或格式错误');
  }

  const items = raw.map((item, index) => {
    const record = expectRecord(item, `overall.rewriteSuggestions[${index}]`);
    return {
      title: expectNonEmptyString(record.title, `overall.rewriteSuggestions[${index}].title`),
      action: expectNonEmptyString(record.action, `overall.rewriteSuggestions[${index}].action`),
      evidence: expectEvidence(record.evidence, `overall.rewriteSuggestions[${index}].evidence`),
    };
  });

  expectArrayRange(items, 3, 6, 'overall.rewriteSuggestions');
  return items;
}

function normalizeOverall(raw: unknown): OverallResult {
  const record = expectRecord(raw, 'overall');
  return {
    verdict: expectNonEmptyString(record.verdict, 'overall.verdict'),
    scenarioVerdict: expectNonEmptyString(record.scenarioVerdict, 'overall.scenarioVerdict'),
    topIssues: normalizeTopIssues(record.topIssues),
    rewriteSuggestions: normalizeRewriteSuggestions(record.rewriteSuggestions),
    followUpQuestions: (() => {
      const items = expectStringArray(record.followUpQuestions, 'overall.followUpQuestions');
      expectArrayRange(items, 3, 5, 'overall.followUpQuestions');
      return items;
    })(),
  };
}

export function mergeAnalysis(input: {
  l1Raw: unknown;
  l2Raw: unknown;
  l3Raw: unknown;
  synthesizeRaw: unknown;
  mode: AnalysisMode;
}): AnalysisResult {
  const synthesize = expectRecord(input.synthesizeRaw, 'synthesize');
  const layer1 = normalizeLayer1(input.l1Raw);
  const layer2 = normalizeLayer2(input.l2Raw);
  const layer3 = normalizeLayer3(input.l3Raw, input.mode);
  const consistency = (() => {
    const record = expectRecord(synthesize.consistency, 'consistency');
    return {
      summary: expectNonEmptyString(record.summary, 'consistency.summary'),
      checks: normalizeChecks(record.checks),
      conflicts: normalizeConflicts(record.conflicts),
    };
  })();
  const overall = normalizeOverall(synthesize.overall);

  return {
    projectName: expectNonEmptyString(
      expectRecord(input.l1Raw, 'layer1').projectName,
      'layer1.projectName',
    ),
    oneLineVerdict: expectNonEmptyString(synthesize.oneLineVerdict, 'oneLineVerdict'),
    executiveSummary: expectNonEmptyString(synthesize.executiveSummary, 'executiveSummary'),
    layer1,
    layer2,
    layer3,
    consistency,
    overall,
  };
}

export function normalizeFollowUpResult(raw: unknown) {
  const record = expectRecord(raw, 'followUp');
  const taskType = expectEnum(record.taskType, 'followUp.taskType', ['explain', 'rewrite', 're_evaluate']);
  const rewriteDraft = record.rewriteDraft === undefined
    ? undefined
    : expectNonEmptyString(record.rewriteDraft, 'followUp.rewriteDraft');

  if (taskType === 'rewrite') {
    expectNonEmptyString(rewriteDraft, 'followUp.rewriteDraft');
  }

  return {
    taskType,
    answer: expectNonEmptyString(record.answer, 'followUp.answer'),
    rewriteDraft,
    changedJudgments: (() => {
      const items = expectStringArray(record.changedJudgments, 'followUp.changedJudgments');
      expectArrayRange(items, 0, 4, 'followUp.changedJudgments');
      return items;
    })(),
    neededInfo: (() => {
      const items = expectStringArray(record.neededInfo, 'followUp.neededInfo');
      expectArrayRange(items, 0, 4, 'followUp.neededInfo');
      return items;
    })(),
    citedLayers: (() => {
      const items = expectStringArray(record.citedLayers, 'followUp.citedLayers').map((item, index) =>
        expectEnum(item, `followUp.citedLayers[${index}]`, ['layer1', 'layer2', 'layer3']),
      ) as Array<'layer1' | 'layer2' | 'layer3'>;
      expectArrayRange(items, 0, 3, 'followUp.citedLayers');
      return items;
    })(),
    citedDimensions: (() => {
      const items = expectStringArray(record.citedDimensions, 'followUp.citedDimensions');
      expectArrayRange(items, 0, 6, 'followUp.citedDimensions');
      return items;
    })(),
    suggestedNextActions: (() => {
      const items = expectStringArray(record.suggestedNextActions, 'followUp.suggestedNextActions');
      expectArrayRange(items, 2, 4, 'followUp.suggestedNextActions');
      return items;
    })(),
  };
}

export function buildFollowUpHistoryContext(history: FollowUpTurn[]) {
  if (!history.length) return '暂无历史追问。';

  return history
    .map(
      (turn, index) =>
        `第${index + 1}轮追问：\n问题：${turn.question}\n回答：${turn.result.answer}\n关联层级：${turn.result.citedLayers.join('、') || '无'}\n关联维度：${turn.result.citedDimensions.join('、') || '无'}`,
    )
    .join('\n\n');
}

const STATUS_LABEL: Record<string, string> = {
  solid: '扎实',
  partial: '需补强',
  weak: '不足',
  missing: '缺失',
};

function renderEvidence(evidence: EvidenceRef[]) {
  if (!evidence.length) return '';

  const lines = evidence.map((item) => {
    const location = [
      item.section ? `章节:${item.section}` : null,
      Number.isInteger(item.pageIndex) ? `页:${(item.pageIndex ?? 0) + 1}` : null,
      Number.isInteger(item.paragraphIndex) ? `段:${(item.paragraphIndex ?? 0) + 1}` : null,
    ]
      .filter(Boolean)
      .join(' / ');

    return location ? `    证据：${item.quote}（${location}）` : `    证据：${item.quote}`;
  });

  return `\n${lines.join('\n')}`;
}

function renderDimensionList(dimensions: DimensionResult[]) {
  return dimensions
    .map((item) => `- ${item.label}：【${STATUS_LABEL[item.status]}】\n  诊断：${item.diagnosis}\n  建议：${item.suggestion}${renderEvidence(item.evidence)}`)
    .join('\n');
}

function renderBusinessModelDiagnosisReport(analysis: AnalysisResult) {
  return analysis.layer2.businessModelDiagnosis.items
    .map(
      (item) =>
        `- ${item.label}：${item.status === 'clear' ? '已讲清' : item.status === 'partial' ? '部分讲到' : '未讲清'}\n  说明：${item.summary}${renderEvidence(item.evidence)}`,
    )
    .join('\n');
}

function renderMissingItemsReport(layer1: Layer1Result) {
  return layer1.missingItems
    .map((item) => `- ${item.label}：${item.present ? '已体现' : '未明确体现'}；${item.detail}${renderEvidence(item.evidence)}`)
    .join('\n');
}

function renderRedFlagsReport(redFlags: RedFlag[]) {
  if (!redFlags.length) return '- 暂未识别到明显红旗';
  return redFlags.map((item) => `- [${item.severity}] ${item.title}：${item.detail}${renderEvidence(item.evidence)}`).join('\n');
}

export function buildReportMarkdown(input: {
  fileName: string;
  mode: AnalysisMode;
  analysis: AnalysisResult;
  sourceText: string;
}) {
  const { fileName, mode, analysis, sourceText } = input;

  return `# BP 分析报告

- 文件名：${fileName}
- 分析模式：${MODE_LABEL[mode]}
- 项目名称：${analysis.projectName}
- 一句话判断：${analysis.oneLineVerdict}

## 执行摘要

${analysis.executiveSummary}

## L1 文档基础层

- 总结：${analysis.layer1.summary}
- 阻断提示：${analysis.layer1.blockerNote}

${renderDimensionList(analysis.layer1.dimensions)}

### 缺失项

${renderMissingItemsReport(analysis.layer1)}

### 红旗扫描

${renderRedFlagsReport(analysis.layer1.redFlags)}

## L2 通用商业层

- 总结：${analysis.layer2.summary}

${renderDimensionList(analysis.layer2.dimensions)}

### 商业模式诊断

- 总结：${analysis.layer2.businessModelDiagnosis.summary}

${renderBusinessModelDiagnosisReport(analysis)}

### 商业模式仍待补清的问题

${analysis.layer2.businessModelDiagnosis.keyUnknowns.map((item) => `- ${item}`).join('\n')}

## L3 场景动态层

- 模式：${MODE_LABEL[analysis.layer3.mode]}
- 总结：${analysis.layer3.summary}

${renderDimensionList(analysis.layer3.dimensions)}

## 一致性检查

- 总结：${analysis.consistency.summary}

${analysis.consistency.checks
  .map((item) => `- ${item.label}：${item.isConsistent ? '基本一致' : '存在明显张力'}\n  说明：${item.summary}${renderEvidence(item.evidence)}`)
  .join('\n')}

### 一致性冲突

${analysis.consistency.conflicts.length
  ? analysis.consistency.conflicts
      .map((item) => `- [${item.severity}] ${item.title}：${item.detail}${renderEvidence(item.evidence)}`)
      .join('\n')
  : '- 暂未识别到明显跨模块冲突'}

## 综合判断

- 总评：${analysis.overall.verdict}
- 场景结论：${analysis.overall.scenarioVerdict}

### Top 3 问题

${analysis.overall.topIssues
  .map((item, index) => `${index + 1}. [${item.layer}] ${item.title}（${item.severity}）\n   修改建议：${item.suggestion}${renderEvidence(item.evidence)}`)
  .join('\n')}

### 修改建议

${analysis.overall.rewriteSuggestions.map((item) => `- ${item.title}：${item.action}${renderEvidence(item.evidence)}`).join('\n')}

### 建议追问

${analysis.overall.followUpQuestions.map((item) => `- ${item}`).join('\n')}

## 原文节选

\`\`\`
${sourceText.slice(0, 4000)}
\`\`\`
`;
}
