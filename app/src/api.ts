import {
  BUSINESS_MODEL_DIAGNOSIS_ITEMS,
  COMPETITION_DIMENSIONS,
  CONSISTENCY_CHECKS,
  DOCUMENT_BASIC_DIMENSIONS,
  GENERIC_DIMENSIONS,
  INVESTMENT_DIMENSIONS,
  RESILIENCE_ITEM_DEFINITIONS,
  SIX_ELEMENT_DEFINITIONS,
  type AnalysisMode,
  type AnalysisResult,
  type AnalyzeResponse,
  type AskResult,
  type BusinessModelDiagnosis,
  type BusinessModelDiagnosisDeep,
  type ConsistencyCheckKey,
  type EdgeStatus,
  type EvidenceRef,
  type LayerDefinition,
  type LayerDimensionKey,
  type ResilienceItem,
  type ResilienceRating,
  type SixElementConsistency,
  type SixElementKey,
  type SixElementStatus,
  type SourceWindow,
  type StakeholderCategory,
  type StakeholderMap,
  type TransactionEdge,
  type TransactionElement,
  type TransactionElementStatus,
  type UnderstandResponse,
  type UnderstandingResult,
} from '../shared/analysis';

type JsonObject = Record<string, unknown>;

const LAYER_KEYS = ['layer1', 'layer2', 'layer3'] as const;
const DIMENSION_STATUS = ['solid', 'partial', 'weak', 'missing'] as const;
const SEVERITY = ['critical', 'warning', 'suggestion'] as const;
const DIAGNOSIS_STATUS = ['clear', 'partial', 'missing'] as const;
const CONSISTENCY_KEYS: ConsistencyCheckKey[] = CONSISTENCY_CHECKS.map((item) => item.key);
const LAYER_DIMENSION_KEYS: LayerDimensionKey[] = [
  ...DOCUMENT_BASIC_DIMENSIONS.map((item) => item.key),
  ...GENERIC_DIMENSIONS.map((item) => item.key),
  ...COMPETITION_DIMENSIONS.map((item) => item.key),
  ...INVESTMENT_DIMENSIONS.map((item) => item.key),
];

function isJsonObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function expectJsonObject(value: unknown, label: string): JsonObject {
  if (!isJsonObject(value)) {
    throw new Error(`${label}格式无效`);
  }

  return value;
}

function expectNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string') {
    throw new Error(`${label}格式无效`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label}不能为空`);
  }

  return trimmed;
}

function expectBoolean(value: unknown, label: string) {
  if (typeof value !== 'boolean') {
    throw new Error(`${label}格式无效`);
  }

  return value;
}

function expectNonNegativeInteger(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${label}格式无效`);
  }

  return value;
}

function expectStringArray(value: unknown, label: string) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`${label}格式无效`);
  }

  return value as string[];
}

function expectEnum<T extends string>(value: unknown, label: string, candidates: readonly T[]): T {
  if (typeof value !== 'string' || !candidates.includes(value as T)) {
    throw new Error(`${label}格式无效`);
  }

  return value as T;
}

function expectEvidence(value: unknown, label: string): EvidenceRef[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label}格式无效`);
  }

  return value.map((item, index) => {
    const record = expectJsonObject(item, `${label}[${index}]`);
    const evidence: EvidenceRef = {
      quote: expectNonEmptyString(record.quote, `${label}[${index}].quote`),
    };

    if (record.section !== undefined) {
      evidence.section = expectNonEmptyString(record.section, `${label}[${index}].section`);
    }
    if (record.pageIndex !== undefined) {
      evidence.pageIndex = expectNonNegativeInteger(
        record.pageIndex,
        `${label}[${index}].pageIndex`,
      );
    }
    if (record.paragraphIndex !== undefined) {
      evidence.paragraphIndex = expectNonNegativeInteger(
        record.paragraphIndex,
        `${label}[${index}].paragraphIndex`,
      );
    }
    if (record.charStart !== undefined) {
      evidence.charStart = expectNonNegativeInteger(
        record.charStart,
        `${label}[${index}].charStart`,
      );
    }
    if (record.charEnd !== undefined) {
      evidence.charEnd = expectNonNegativeInteger(
        record.charEnd,
        `${label}[${index}].charEnd`,
      );
    }

    return evidence;
  });
}

function expectArrayLength(items: unknown[], expected: number, label: string) {
  if (items.length !== expected) {
    throw new Error(`${label}数量无效`);
  }
}

function expectArrayRange(items: unknown[], min: number, max: number, label: string) {
  if (items.length < min || items.length > max) {
    throw new Error(`${label}数量无效`);
  }
}

function ensureUniqueKeys(keys: string[], label: string) {
  if (new Set(keys).size !== keys.length) {
    throw new Error(`${label}存在重复 key`);
  }
}

function findByKey(items: JsonObject[], key: string, label: string) {
  const matched = items.find((item) => item.key === key);
  if (!matched) {
    throw new Error(`${label}缺少 ${key}`);
  }

  return matched;
}

function expectMode(value: unknown) {
  if (value !== 'competition' && value !== 'investment') {
    throw new Error('分析模式无效');
  }

  return value as AnalysisMode;
}

function expectCitedLayers(value: unknown) {
  if (
    !Array.isArray(value) ||
    value.some((item) => item !== 'layer1' && item !== 'layer2' && item !== 'layer3')
  ) {
    throw new Error('引用层级格式无效');
  }

  return value as AskResult['citedLayers'];
}

function parseDimensions(
  definitions: LayerDefinition[],
  raw: unknown,
  label: string,
): AnalysisResult['layer1']['dimensions'] {
  if (!Array.isArray(raw)) {
    throw new Error(`${label}.dimensions格式无效`);
  }

  const items = raw.map((item, index) => expectJsonObject(item, `${label}.dimensions[${index}]`));
  const keys = items.map((item) => expectNonEmptyString(item.key, `${label}.dimensions.key`));
  ensureUniqueKeys(keys, `${label}.dimensions`);
  expectArrayLength(items, definitions.length, `${label}.dimensions`);

  return definitions.map((definition) => {
    const matched = findByKey(items, definition.key, `${label}.dimensions`);
    return {
      key: definition.key,
      label: definition.label,
      status: expectEnum(
        matched.status,
        `${label}.${definition.key}.status`,
        DIMENSION_STATUS,
      ),
      diagnosis: expectNonEmptyString(
        matched.diagnosis,
        `${label}.${definition.key}.diagnosis`,
      ),
      suggestion: expectNonEmptyString(
        matched.suggestion,
        `${label}.${definition.key}.suggestion`,
      ),
      evidence: expectEvidence(matched.evidence, `${label}.${definition.key}.evidence`),
    };
  });
}

function parseBusinessModelDiagnosis(
  raw: unknown,
  label = 'businessModelDiagnosis',
): BusinessModelDiagnosis {
  const record = expectJsonObject(raw, label);
  if (!Array.isArray(record.items)) {
    throw new Error(`${label}.items格式无效`);
  }

  const items = record.items.map((item, index) =>
    expectJsonObject(item, `${label}.items[${index}]`),
  );
  const keys = items.map((item) =>
    expectNonEmptyString(item.key, `${label}.items.key`),
  );
  ensureUniqueKeys(keys, `${label}.items`);
  expectArrayLength(items, BUSINESS_MODEL_DIAGNOSIS_ITEMS.length, `${label}.items`);

  const keyUnknowns = expectStringArray(
    record.keyUnknowns,
    `${label}.keyUnknowns`,
  );
  expectArrayRange(keyUnknowns, 2, 5, `${label}.keyUnknowns`);

  return {
    summary: expectNonEmptyString(record.summary, `${label}.summary`),
    items: BUSINESS_MODEL_DIAGNOSIS_ITEMS.map((definition) => {
      const matched = findByKey(items, definition.key, `${label}.items`);
      return {
        key: definition.key,
        label: definition.label,
        status: expectEnum(
          matched.status,
          `${label}.${definition.key}.status`,
          DIAGNOSIS_STATUS,
        ),
        summary: expectNonEmptyString(
          matched.summary,
          `${label}.${definition.key}.summary`,
        ),
        evidence: expectEvidence(
          matched.evidence,
          `${label}.${definition.key}.evidence`,
        ),
      };
    }),
    keyUnknowns,
  };
}

const VALID_STAKEHOLDER_CATEGORIES: StakeholderCategory[] = [
  'endUser', 'supplier', 'channelPlatform', 'capital', 'partner', 'regulator',
];
const TRANSACTION_ELEMENT_STATUSES: TransactionElementStatus[] = ['clear', 'partial', 'undefined'];
const EDGE_STATUSES: EdgeStatus[] = ['defined', 'partial', 'undefined'];
const SIX_ELEMENT_KEYS = SIX_ELEMENT_DEFINITIONS.map((d) => d.key) as SixElementKey[];
const SIX_ELEMENT_STATUSES: SixElementStatus[] = ['aligned', 'partial', 'rupture'];
const RESILIENCE_RATINGS: ResilienceRating[] = ['strong', 'moderate', 'weak', 'absent'];

function parseStakeholderMap(raw: unknown): StakeholderMap {
  const record = expectJsonObject(raw, 'stakeholderMap');

  if (!Array.isArray(record.identified)) {
    throw new Error('stakeholderMap.identified格式无效');
  }
  const identified = record.identified.map((item: unknown, i: number) => {
    const r = expectJsonObject(item, `stakeholderMap.identified[${i}]`);
    return {
      category: expectEnum(r.category, `stakeholderMap.identified[${i}].category`, VALID_STAKEHOLDER_CATEGORIES),
      name: expectNonEmptyString(r.name, `stakeholderMap.identified[${i}].name`),
      isExplicit: expectBoolean(r.isExplicit, `stakeholderMap.identified[${i}].isExplicit`),
      note: expectNonEmptyString(r.note, `stakeholderMap.identified[${i}].note`),
    };
  });

  if (!Array.isArray(record.missingNodes)) {
    throw new Error('stakeholderMap.missingNodes格式无效');
  }
  const missingNodes = record.missingNodes.map((item: unknown, i: number) => {
    const r = expectJsonObject(item, `stakeholderMap.missingNodes[${i}]`);
    return {
      category: expectEnum(r.category, `stakeholderMap.missingNodes[${i}].category`, VALID_STAKEHOLDER_CATEGORIES),
      description: expectNonEmptyString(r.description, `stakeholderMap.missingNodes[${i}].description`),
    };
  });

  return { identified, missingNodes };
}

function parseTransactionElement(raw: unknown, label: string): TransactionElement {
  const r = expectJsonObject(raw, label);
  return {
    status: expectEnum(r.status, `${label}.status`, TRANSACTION_ELEMENT_STATUSES),
    content: expectNonEmptyString(r.content, `${label}.content`),
  };
}

function parseTransactionEdges(raw: unknown): TransactionEdge[] {
  if (!Array.isArray(raw)) {
    throw new Error('transactionEdges格式无效');
  }
  return raw.map((item: unknown, i: number) => {
    const r = expectJsonObject(item, `transactionEdges[${i}]`);
    const subject = parseTransactionElement(r.subject, `transactionEdges[${i}].subject`);
    const content = parseTransactionElement(r.content, `transactionEdges[${i}].content`);
    const modeAndPricing = parseTransactionElement(r.modeAndPricing, `transactionEdges[${i}].modeAndPricing`);
    const valueDistribution = parseTransactionElement(r.valueDistribution, `transactionEdges[${i}].valueDistribution`);
    return {
      counterparty: expectNonEmptyString(r.counterparty, `transactionEdges[${i}].counterparty`),
      edgeStatus: expectEnum(r.edgeStatus, `transactionEdges[${i}].edgeStatus`, EDGE_STATUSES),
      subject,
      content,
      modeAndPricing,
      valueDistribution,
      note: typeof r.note === 'string' ? r.note.trim() : '',
    };
  });
}

function parseSixElementConsistency(raw: unknown): SixElementConsistency {
  const record = expectJsonObject(raw, 'sixElementConsistency');
  if (!Array.isArray(record.elements)) {
    throw new Error('sixElementConsistency.elements格式无效');
  }
  const elemRecords = record.elements.map((item: unknown, i: number) =>
    expectJsonObject(item, `sixElementConsistency.elements[${i}]`),
  );
  const elemKeys = elemRecords.map((r) => expectNonEmptyString(r.key, 'sixElementConsistency.elements.key'));
  ensureUniqueKeys(elemKeys, 'sixElementConsistency.elements');
  expectArrayLength(elemRecords, SIX_ELEMENT_DEFINITIONS.length, 'sixElementConsistency.elements');

  const elements = SIX_ELEMENT_DEFINITIONS.map((def) => {
    const matched = findByKey(elemRecords, def.key, 'sixElementConsistency.elements');
    return {
      key: def.key,
      label: def.label,
      summary: expectNonEmptyString(matched.summary, `sixElementConsistency.${def.key}.summary`),
      status: expectEnum(matched.status, `sixElementConsistency.${def.key}.status`, SIX_ELEMENT_STATUSES),
    };
  });

  if (!Array.isArray(record.ruptures)) {
    throw new Error('sixElementConsistency.ruptures格式无效');
  }
  const ruptures = record.ruptures.map((item: unknown, i: number) => {
    const r = expectJsonObject(item, `sixElementConsistency.ruptures[${i}]`);
    const involvedElements = expectStringArray(r.involvedElements, `sixElementConsistency.ruptures[${i}].involvedElements`)
      .map((k) => expectEnum(k, `sixElementConsistency.ruptures[${i}].involvedElements`, SIX_ELEMENT_KEYS)) as SixElementKey[];
    return {
      description: expectNonEmptyString(r.description, `sixElementConsistency.ruptures[${i}].description`),
      involvedElements,
    };
  });

  return {
    elements,
    ruptures,
    overallStatus: expectEnum(record.overallStatus, 'sixElementConsistency.overallStatus', ['coherent', 'fragmented', 'broken'] as const),
  };
}

function parseResilienceDiagnosis(raw: unknown): BusinessModelDiagnosisDeep['resilienceDiagnosis'] {
  const record = expectJsonObject(raw, 'resilienceDiagnosis');
  if (!Array.isArray(record.items)) {
    throw new Error('resilienceDiagnosis.items格式无效');
  }
  const rawItems = record.items.map((item: unknown, i: number) =>
    expectJsonObject(item, `resilienceDiagnosis.items[${i}]`),
  );
  const rawKeys = rawItems.map((r) => expectNonEmptyString(r.key, 'resilienceDiagnosis.items.key'));
  ensureUniqueKeys(rawKeys, 'resilienceDiagnosis.items');
  expectArrayLength(rawItems, RESILIENCE_ITEM_DEFINITIONS.length, 'resilienceDiagnosis.items');

  const items: ResilienceItem[] = RESILIENCE_ITEM_DEFINITIONS.map((def) => {
    const matched = findByKey(rawItems, def.key, 'resilienceDiagnosis.items');
    return {
      key: def.key,
      label: def.label,
      rating: expectEnum(matched.rating, `resilienceDiagnosis.${def.key}.rating`, RESILIENCE_RATINGS),
      conclusion: expectNonEmptyString(matched.conclusion, `resilienceDiagnosis.${def.key}.conclusion`),
    };
  });

  return { items };
}

const CLIENT_FALLBACK_STAKEHOLDER_MAP: StakeholderMap = { identified: [], missingNodes: [] };

const CLIENT_FALLBACK_SIX_ELEMENT: SixElementConsistency = {
  elements: SIX_ELEMENT_DEFINITIONS.map((d) => ({
    key: d.key,
    label: d.label,
    summary: '数据缺失',
    status: 'partial' as SixElementStatus,
  })),
  ruptures: [],
  overallStatus: 'fragmented' as const,
};

const CLIENT_FALLBACK_RESILIENCE = {
  items: RESILIENCE_ITEM_DEFINITIONS.map((d) => ({
    key: d.key,
    label: d.label,
    rating: 'absent' as ResilienceRating,
    conclusion: '数据缺失',
  })),
};

function tryParse<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}

function parseBusinessModelDiagnosisDeep(
  raw: unknown,
  label = 'businessModelDiagnosis',
): BusinessModelDiagnosisDeep {
  const base = parseBusinessModelDiagnosis(raw, label);
  const record = expectJsonObject(raw, label);
  return {
    ...base,
    stakeholderMap: tryParse(() => parseStakeholderMap(record.stakeholderMap), CLIENT_FALLBACK_STAKEHOLDER_MAP),
    transactionEdges: tryParse(() => parseTransactionEdges(record.transactionEdges), []),
    sixElementConsistency: tryParse(() => parseSixElementConsistency(record.sixElementConsistency), CLIENT_FALLBACK_SIX_ELEMENT),
    resilienceDiagnosis: tryParse(() => parseResilienceDiagnosis(record.resilienceDiagnosis), CLIENT_FALLBACK_RESILIENCE),
  };
}

function parseUnderstandingSection(
  raw: unknown,
  label: string,
): UnderstandingResult['projectPositioning'] {
  const record = expectJsonObject(raw, label);

  return {
    summary: expectNonEmptyString(record.summary, `${label}.summary`),
    evidence: expectEvidence(record.evidence, `${label}.evidence`),
  };
}

function parseUnderstandingResult(raw: unknown): UnderstandingResult {
  const record = expectJsonObject(raw, 'understanding');

  return {
    projectName: expectNonEmptyString(record.projectName, 'understanding.projectName'),
    projectPositioning: parseUnderstandingSection(
      record.projectPositioning,
      'understanding.projectPositioning',
    ),
    targetCustomer: parseUnderstandingSection(
      record.targetCustomer,
      'understanding.targetCustomer',
    ),
    productProgress: parseUnderstandingSection(
      record.productProgress,
      'understanding.productProgress',
    ),
    financingProgress: parseUnderstandingSection(
      record.financingProgress,
      'understanding.financingProgress',
    ),
    businessModelDiagnosis: parseBusinessModelDiagnosis(
      record.businessModelDiagnosis,
      'understanding.businessModelDiagnosis',
    ),
  };
}

function parseMissingItems(raw: unknown): AnalysisResult['layer1']['missingItems'] {
  if (!Array.isArray(raw)) {
    throw new Error('layer1.missingItems格式无效');
  }

  const items = raw.map((item, index) => {
    const record = expectJsonObject(item, `layer1.missingItems[${index}]`);
    return {
      label: expectNonEmptyString(record.label, `layer1.missingItems[${index}].label`),
      present: expectBoolean(record.present, `layer1.missingItems[${index}].present`),
      detail: expectNonEmptyString(record.detail, `layer1.missingItems[${index}].detail`),
      evidence: expectEvidence(record.evidence, `layer1.missingItems[${index}].evidence`),
    };
  });

  expectArrayRange(items, 5, 8, 'layer1.missingItems');
  return items;
}

function parseRedFlags(raw: unknown): AnalysisResult['layer1']['redFlags'] {
  if (!Array.isArray(raw)) {
    throw new Error('layer1.redFlags格式无效');
  }

  const items = raw.map((item, index) => {
    const record = expectJsonObject(item, `layer1.redFlags[${index}]`);
    return {
      title: expectNonEmptyString(record.title, `layer1.redFlags[${index}].title`),
      severity: expectEnum(
        record.severity,
        `layer1.redFlags[${index}].severity`,
        SEVERITY,
      ),
      detail: expectNonEmptyString(record.detail, `layer1.redFlags[${index}].detail`),
      evidence: expectEvidence(record.evidence, `layer1.redFlags[${index}].evidence`),
    };
  });

  expectArrayRange(items, 0, 6, 'layer1.redFlags');
  return items;
}

function parseConsistencyChecks(raw: unknown): AnalysisResult['consistency']['checks'] {
  if (!Array.isArray(raw)) {
    throw new Error('consistency.checks格式无效');
  }

  const items = raw.map((item, index) =>
    expectJsonObject(item, `consistency.checks[${index}]`),
  );
  const keys = items.map((item) => expectNonEmptyString(item.key, 'consistency.checks.key'));
  ensureUniqueKeys(keys, 'consistency.checks');
  expectArrayLength(items, CONSISTENCY_CHECKS.length, 'consistency.checks');

  return CONSISTENCY_CHECKS.map(({ key, label }) => {
    const matched = findByKey(items, key, 'consistency.checks');

    return {
      key,
      label,
      summary: expectNonEmptyString(matched.summary, `consistency.${key}.summary`),
      isConsistent: expectBoolean(
        matched.isConsistent,
        `consistency.${key}.isConsistent`,
      ),
      evidence: expectEvidence(matched.evidence, `consistency.${key}.evidence`),
    };
  });
}

function parseConsistencyConflicts(raw: unknown): AnalysisResult['consistency']['conflicts'] {
  if (!Array.isArray(raw)) {
    throw new Error('consistency.conflicts格式无效');
  }

  const items = raw.map((item, index) => {
    const record = expectJsonObject(item, `consistency.conflicts[${index}]`);
    const relatedChecks = expectStringArray(
      record.relatedChecks,
      `consistency.conflicts[${index}].relatedChecks`,
    ).map((item, relatedIndex) =>
      expectEnum(
        item,
        `consistency.conflicts[${index}].relatedChecks[${relatedIndex}]`,
        CONSISTENCY_KEYS,
      ),
    );

    return {
      title: expectNonEmptyString(
        record.title,
        `consistency.conflicts[${index}].title`,
      ),
      severity: expectEnum(
        record.severity,
        `consistency.conflicts[${index}].severity`,
        SEVERITY,
      ),
      detail: expectNonEmptyString(
        record.detail,
        `consistency.conflicts[${index}].detail`,
      ),
      relatedChecks,
      evidence: expectEvidence(
        record.evidence,
        `consistency.conflicts[${index}].evidence`,
      ),
    };
  });

  expectArrayRange(items, 0, 4, 'consistency.conflicts');
  return items;
}

function parseTopIssues(raw: unknown): AnalysisResult['overall']['topIssues'] {
  if (!Array.isArray(raw)) {
    throw new Error('overall.topIssues格式无效');
  }

  const items = raw.map((item, index) => {
    const record = expectJsonObject(item, `overall.topIssues[${index}]`);
    const issue: AnalysisResult['overall']['topIssues'][number] = {
      title: expectNonEmptyString(record.title, `overall.topIssues[${index}].title`),
      severity: expectEnum(
        record.severity,
        `overall.topIssues[${index}].severity`,
        SEVERITY,
      ),
      layer: expectEnum(record.layer, `overall.topIssues[${index}].layer`, LAYER_KEYS),
      suggestion: expectNonEmptyString(
        record.suggestion,
        `overall.topIssues[${index}].suggestion`,
      ),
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

function parseRewriteSuggestions(raw: unknown): AnalysisResult['overall']['rewriteSuggestions'] {
  if (!Array.isArray(raw)) {
    throw new Error('overall.rewriteSuggestions格式无效');
  }

  const items = raw.map((item, index) => {
    const record = expectJsonObject(item, `overall.rewriteSuggestions[${index}]`);
    return {
      title: expectNonEmptyString(
        record.title,
        `overall.rewriteSuggestions[${index}].title`,
      ),
      action: expectNonEmptyString(
        record.action,
        `overall.rewriteSuggestions[${index}].action`,
      ),
      evidence: expectEvidence(
        record.evidence,
        `overall.rewriteSuggestions[${index}].evidence`,
      ),
    };
  });

  expectArrayRange(items, 3, 6, 'overall.rewriteSuggestions');
  return items;
}

function parseLayer3(
  raw: unknown,
  mode: AnalysisMode,
): AnalysisResult['layer3'] {
  const record = expectJsonObject(raw, 'layer3');
  const definitions = mode === 'competition' ? COMPETITION_DIMENSIONS : INVESTMENT_DIMENSIONS;

  return {
    mode: expectEnum(record.mode, 'layer3.mode', [mode]),
    summary: expectNonEmptyString(record.summary, 'layer3.summary'),
    dimensions: parseDimensions(definitions, record.dimensions, 'layer3'),
  };
}

function parseAnalysisResult(raw: unknown): AnalyzeResponse['analysis'] {
  const record = expectJsonObject(raw, 'analysis');
  const layer3 = expectJsonObject(record.layer3, 'layer3');
  const mode = expectMode(layer3.mode);
  const consistency = expectJsonObject(record.consistency, 'consistency');
  const overall = expectJsonObject(record.overall, 'overall');
  const followUpQuestions = expectStringArray(
    overall.followUpQuestions,
    'overall.followUpQuestions',
  );
  expectArrayRange(followUpQuestions, 3, 5, 'overall.followUpQuestions');

  return {
    projectName: expectNonEmptyString(record.projectName, 'analysis.projectName'),
    oneLineVerdict: expectNonEmptyString(record.oneLineVerdict, 'analysis.oneLineVerdict'),
    executiveSummary: expectNonEmptyString(
      record.executiveSummary,
      'analysis.executiveSummary',
    ),
    layer1: {
      summary: expectNonEmptyString(
        expectJsonObject(record.layer1, 'layer1').summary,
        'layer1.summary',
      ),
      dimensions: parseDimensions(
        DOCUMENT_BASIC_DIMENSIONS,
        expectJsonObject(record.layer1, 'layer1').dimensions,
        'layer1',
      ),
      missingItems: parseMissingItems(expectJsonObject(record.layer1, 'layer1').missingItems),
      redFlags: parseRedFlags(expectJsonObject(record.layer1, 'layer1').redFlags),
      blockerNote: expectNonEmptyString(
        expectJsonObject(record.layer1, 'layer1').blockerNote,
        'layer1.blockerNote',
      ),
    },
    layer2: {
      summary: expectNonEmptyString(
        expectJsonObject(record.layer2, 'layer2').summary,
        'layer2.summary',
      ),
      dimensions: parseDimensions(
        GENERIC_DIMENSIONS,
        expectJsonObject(record.layer2, 'layer2').dimensions,
        'layer2',
      ),
      businessModelDiagnosis: parseBusinessModelDiagnosisDeep(
        expectJsonObject(record.layer2, 'layer2').businessModelDiagnosis,
      ),
    },
    layer3: parseLayer3(layer3, mode),
    consistency: {
      summary: expectNonEmptyString(consistency.summary, 'consistency.summary'),
      checks: parseConsistencyChecks(consistency.checks),
      conflicts: parseConsistencyConflicts(consistency.conflicts),
    },
    overall: {
      verdict: expectNonEmptyString(overall.verdict, 'overall.verdict'),
      scenarioVerdict: expectNonEmptyString(
        overall.scenarioVerdict,
        'overall.scenarioVerdict',
      ),
      topIssues: parseTopIssues(overall.topIssues),
      rewriteSuggestions: parseRewriteSuggestions(overall.rewriteSuggestions),
      followUpQuestions,
    },
  };
}

function expectSourceWindow(value: unknown): SourceWindow {
  const record = expectJsonObject(value, 'sourceWindow');

  if (record.warning !== undefined && typeof record.warning !== 'string') {
    throw new Error('sourceWindow.warning格式无效');
  }

  return {
    sourceLength: expectNonNegativeInteger(record.sourceLength, 'sourceWindow.sourceLength'),
    analyzedChars: expectNonNegativeInteger(
      record.analyzedChars,
      'sourceWindow.analyzedChars',
    ),
    followUpChars: expectNonNegativeInteger(
      record.followUpChars,
      'sourceWindow.followUpChars',
    ),
    truncatedForAnalysis: expectBoolean(
      record.truncatedForAnalysis,
      'sourceWindow.truncatedForAnalysis',
    ),
    truncatedForFollowUp: expectBoolean(
      record.truncatedForFollowUp,
      'sourceWindow.truncatedForFollowUp',
    ),
    warning: record.warning,
  };
}

async function readJsonObject(response: Response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('服务端返回的不是 JSON');
  }

  const data: unknown = await response.json();
  if (!isJsonObject(data)) {
    throw new Error('服务端返回的 JSON 不是对象');
  }

  return data;
}

async function throwApiError(response: Response): Promise<never> {
  const data = await readJsonObject(response);
  throw new Error(expectNonEmptyString(data.error, 'error'));
}

function buildUnderstandPayload(payload: {
  sourceText: string;
}) {
  return {
    sourceText: expectNonEmptyString(payload.sourceText, 'sourceText'),
  };
}

function buildAnalyzePayload(payload: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
}) {
  return {
    fileName: expectNonEmptyString(payload.fileName, 'fileName'),
    mode: expectMode(payload.mode),
    sourceText: expectNonEmptyString(payload.sourceText, 'sourceText'),
    understanding: parseUnderstandingResult(payload.understanding),
  };
}

function parseUnderstandResponse(data: JsonObject): UnderstandResponse {
  return {
    understanding: parseUnderstandingResult(data.understanding),
    generatedAt: expectNonEmptyString(data.generatedAt, 'generatedAt'),
    sourceWindow: expectSourceWindow(data.sourceWindow),
  };
}

function parseAnalyzeResponse(data: JsonObject): AnalyzeResponse {
  return {
    sessionId: expectNonEmptyString(data.sessionId, 'sessionId'),
    analysis: parseAnalysisResult(data.analysis),
    generatedAt: expectNonEmptyString(data.generatedAt, 'generatedAt'),
    sourceWindow: expectSourceWindow(data.sourceWindow),
  };
}

function buildAskPayload(payload: { sessionId: string; question: string }) {
  return {
    sessionId: expectNonEmptyString(payload.sessionId, 'sessionId'),
    question: expectNonEmptyString(payload.question, 'question'),
  };
}

function parseAskResponse(data: JsonObject): AskResult {
  const taskType = expectEnum(data.taskType, 'taskType', ['explain', 'rewrite', 're_evaluate']);
  let rewriteDraft: string | undefined;
  if (data.rewriteDraft !== undefined) {
    if (typeof data.rewriteDraft !== 'string') {
      throw new Error('rewriteDraft格式无效');
    }
    const trimmed = data.rewriteDraft.trim();
    rewriteDraft = trimmed ? trimmed : undefined;
  }

  if (taskType === 'rewrite' && !rewriteDraft) {
    throw new Error('rewriteDraft不能为空');
  }

  return {
    taskType,
    answer: expectNonEmptyString(data.answer, 'answer'),
    rewriteDraft,
    changedJudgments: expectStringArray(data.changedJudgments, 'changedJudgments'),
    neededInfo: expectStringArray(data.neededInfo, 'neededInfo'),
    citedLayers: expectCitedLayers(data.citedLayers),
    citedDimensions: expectStringArray(data.citedDimensions, 'citedDimensions'),
    suggestedNextActions: expectStringArray(data.suggestedNextActions, 'suggestedNextActions'),
  };
}

function buildReportPayload(payload: { fileName: string; sessionId: string }) {
  return {
    fileName: expectNonEmptyString(payload.fileName, 'fileName'),
    sessionId: expectNonEmptyString(payload.sessionId, 'sessionId'),
  };
}

function buildReportFileName(fileName: string) {
  return `${fileName.replace(/\.[^.]+$/, '')}-report.md`;
}

export async function understandDocument(payload: {
  sourceText: string;
}) {
  const requestBody = buildUnderstandPayload(payload);
  const response = await fetch('/api/understand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    await throwApiError(response);
  }

  return parseUnderstandResponse(await readJsonObject(response));
}

export async function analyzeDocument(payload: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  understanding: UnderstandingResult;
}) {
  const requestBody = buildAnalyzePayload(payload);
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    await throwApiError(response);
  }

  return parseAnalyzeResponse(await readJsonObject(response));
}

export async function askFollowUp(payload: {
  sessionId: string;
  question: string;
}) {
  const requestBody = buildAskPayload(payload);
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    await throwApiError(response);
  }

  return parseAskResponse(await readJsonObject(response));
}

export async function downloadReport(payload: {
  fileName: string;
  sessionId: string;
}) {
  const requestBody = buildReportPayload(payload);
  const response = await fetch('/api/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    await throwApiError(response);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/markdown')) {
    throw new Error('报告响应格式无效');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = buildReportFileName(requestBody.fileName);
  anchor.click();
  URL.revokeObjectURL(url);
}
