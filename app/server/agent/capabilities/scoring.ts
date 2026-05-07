import {
  CONSISTENCY_CHECKS,
  COMPETITION_DIMENSIONS,
  DOCUMENT_BASIC_DIMENSIONS,
  type AskResult,
  GENERIC_DIMENSIONS,
  INVESTMENT_DIMENSIONS,
  MODE_LABEL,
  type AnalysisMode,
  type AnalysisResult,
  type FollowUpTurn,
  type Issue,
  type Layer1Result,
  type Layer2Result,
  type Layer3Result,
  type LayerDefinition,
  type LayerDimensionKey,
  type RedFlag,
  type RewriteSuggestion,
  type ScoredDimension,
  type Severity,
} from '../../../shared/analysis';
import { normalizeConsistency } from './consistency';

const DEFAULT_MISSING_ITEMS = [
  '目标用户与客户画像',
  '市场规模测算',
  '竞争对手对比',
  '商业模式闭环',
  '财务预测依据',
  '里程碑与阶段目标',
  '风险与应对策略',
];

function clampScore(value: unknown, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeString(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function normalizeStringArray(value: unknown, max: number) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, max)
    : [];
}

function normalizeSeverity(value: unknown): Severity {
  if (value === 'critical' || value === 'warning') return value;
  return 'suggestion';
}

function computeWeightedScore(mode: AnalysisMode, layer1Score: number, layer2Score: number, layer3Score: number) {
  const weighted =
    mode === 'competition'
      ? layer1Score * 0.3 + layer2Score * 0.45 + layer3Score * 0.25
      : layer1Score * 0.2 + layer2Score * 0.5 + layer3Score * 0.3;

  const hasLayer1Block = layer1Score < 60;
  if (hasLayer1Block) {
    return Math.min(69, Math.round(weighted));
  }
  return Math.round(weighted);
}

function normalizeDimensions(
  definitions: LayerDefinition[],
  rawDimensions: unknown,
  defaults: Partial<Record<string, number>>,
): ScoredDimension[] {
  const items = Array.isArray(rawDimensions) ? rawDimensions : [];

  return definitions.map((definition) => {
    const matched =
      items.find((item: any) => item?.key === definition.key) ||
      items.find((item: any) => item?.label === definition.label) ||
      {};

    return {
      key: definition.key,
      label: definition.label,
      score: clampScore(matched.score, defaults[definition.key] ?? 65),
      reason: normalizeString(matched.reason, '原文对该维度的信息仍不够充分，建议补足论证与证据。'),
      evidence: normalizeStringArray(matched.evidence, 3),
    };
  });
}

function normalizeLayer1(raw: any): Layer1Result {
  const dimensions = normalizeDimensions(DOCUMENT_BASIC_DIMENSIONS, raw?.dimensions, {
    completeness: 68,
    structure: 70,
    clarity: 66,
    consistency: 64,
  });

  const missingItems = Array.isArray(raw?.missingItems)
    ? raw.missingItems.slice(0, 8).map((item: any, index: number) => ({
        label: normalizeString(item?.label, DEFAULT_MISSING_ITEMS[index] || '关键要素'),
        present: Boolean(item?.present),
        detail: normalizeString(item?.detail, '原文中未能清晰定位到相关内容。'),
        evidence: normalizeStringArray(item?.evidence, 3),
      }))
    : DEFAULT_MISSING_ITEMS.slice(0, 6).map((label) => ({
        label,
        present: false,
        detail: '原文中未能清晰定位到相关内容。',
        evidence: [],
      }));

  const redFlags: RedFlag[] = Array.isArray(raw?.redFlags)
    ? raw.redFlags.slice(0, 6).map((item: any) => ({
        title: normalizeString(item?.title, '待补充红旗项'),
        severity: normalizeSeverity(item?.severity),
        detail: normalizeString(item?.detail, '建议回到原文核查相关论证是否充分。'),
        evidence: normalizeStringArray(item?.evidence, 3),
      }))
    : [];

  const score = clampScore(
    raw?.score,
    Math.round(dimensions.reduce((sum, item) => sum + item.score, 0) / dimensions.length),
  );

  const blockerNote =
    score < 60
      ? normalizeString(raw?.blockerNote, '文档基础层存在明显短板，会直接削弱整体说服力，应优先补足结构、表达和关键信息。')
      : normalizeString(raw?.blockerNote, '文档基础层基本可用，但仍需继续打磨关键表达与信息完整性。');

  return {
    score,
    summary: normalizeString(raw?.summary, '文档基础层已完成初步评估。'),
    dimensions,
    missingItems,
    redFlags,
    blockerNote,
  };
}

function normalizeLayer2(raw: any): Layer2Result {
  const dimensions = normalizeDimensions(GENERIC_DIMENSIONS, raw?.dimensions, {
    problem: 70,
    market: 66,
    solution: 72,
    traction: 63,
    businessModel: 64,
    team: 68,
  });

  return {
    score: clampScore(
      raw?.score,
      Math.round(dimensions.reduce((sum, item) => sum + item.score, 0) / dimensions.length),
    ),
    summary: normalizeString(raw?.summary, '通用商业层已完成初步评估。'),
    dimensions,
  };
}

function normalizeLayer3(raw: any, mode: AnalysisMode): Layer3Result {
  const definitions = mode === 'competition' ? COMPETITION_DIMENSIONS : INVESTMENT_DIMENSIONS;
  const dimensions = normalizeDimensions(definitions, raw?.dimensions, {
    socialValue: 72,
    compliance: 70,
    defenseReadiness: 66,
    growthPotential: 68,
    capitalEfficiency: 62,
    investorFit: 64,
  });

  return {
    mode,
    score: clampScore(
      raw?.score,
      Math.round(dimensions.reduce((sum, item) => sum + item.score, 0) / dimensions.length),
    ),
    summary: normalizeString(raw?.summary, `${MODE_LABEL[mode]}专项层已完成初步评估。`),
    dimensions,
  };
}

function normalizeTopIssues(raw: unknown, layer1: Layer1Result, mode: AnalysisMode): Issue[] {
  const items = Array.isArray(raw) ? raw : [];
  const issues: Issue[] = items.slice(0, 3).map((item: any) => ({
    title: normalizeString(item?.title, '建议补充更直接的业务论证与证据'),
    severity: normalizeSeverity(item?.severity),
    layer:
      item?.layer === 'layer1' || item?.layer === 'layer2' || item?.layer === 'layer3' ? item.layer : 'layer2',
    dimensionKey:
      typeof item?.dimensionKey === 'string' ? (item.dimensionKey as LayerDimensionKey) : undefined,
    suggestion: normalizeString(item?.suggestion, '回到原文对应页补足数据、对比或论证链路。'),
    evidence: normalizeStringArray(item?.evidence, 3),
  }));

  while (issues.length < 3) {
    issues.push({
      title: layer1.score < 60 ? '先修正文档基础层短板' : `补强${MODE_LABEL[mode]}下的关键论证`,
      severity: layer1.score < 60 ? 'critical' : 'suggestion',
      layer: layer1.score < 60 ? 'layer1' : 'layer3',
      suggestion:
        layer1.score < 60
          ? '优先补结构、补缺失项、统一关键数字，再继续优化商业表达。'
          : '围绕场景关键维度补证据，避免结论先行、论证不足。',
      evidence: [],
    });
  }

  return issues.slice(0, 3);
}

function normalizeRewriteSuggestions(raw: unknown): RewriteSuggestion[] {
  const items = Array.isArray(raw) ? raw : [];
  const suggestions = items.slice(0, 6).map((item: any) => ({
    title: normalizeString(item?.title, '重写优先项'),
    action: normalizeString(item?.action, '将原文对应部分改成更具体、可核验、面向场景的表达。'),
    evidence: normalizeStringArray(item?.evidence, 3),
  }));

  if (suggestions.length >= 3) return suggestions;

  const fallback: RewriteSuggestion[] = [
    { title: '摘要页重写', action: '用一句话讲清目标客户、核心价值和当前进展，去掉空泛口号。' },
    { title: '市场页重写', action: '补上市场规模测算口径、切入路径和优先客户群。' },
    { title: '商业模式页重写', action: '明确谁付费、为什么付费、收入如何增长以及单位经济是否成立。' },
  ];

  return [...suggestions, ...fallback].slice(0, 6);
}

function normalizeOverall(raw: any, layer1: Layer1Result, layer2: Layer2Result, layer3: Layer3Result): AnalysisResult['overall'] {
  const score = computeWeightedScore(layer3.mode, layer1.score, layer2.score, layer3.score);
  return {
    score,
    verdict: normalizeString(
      raw?.verdict,
      `当前 BP 已具备初步展示基础，但仍需围绕文档质量、商业论证与${MODE_LABEL[layer3.mode]}关注点继续补强。`,
    ),
    scenarioVerdict: normalizeString(
      raw?.scenarioVerdict,
      layer3.mode === 'competition'
        ? '从比赛视角看，项目需要进一步强化规范性、社会价值表达和评委追问准备。'
        : '从融资视角看，项目需要进一步强化增长逻辑、资本效率和投资人关心的可验证证据。',
    ),
    topIssues: normalizeTopIssues(raw?.topIssues, layer1, layer3.mode),
    rewriteSuggestions: normalizeRewriteSuggestions(raw?.rewriteSuggestions),
    followUpQuestions:
      normalizeStringArray(raw?.followUpQuestions, 5).length > 0
        ? normalizeStringArray(raw?.followUpQuestions, 5)
        : layer3.mode === 'competition'
          ? [
              '如果评委质疑市场需求真实性，你们会用哪三个证据回应？',
              '项目的社会价值如何量化，而不是停留在愿景层面？',
              '当前 BP 中最容易被追问的两页分别是什么？',
            ]
          : [
              '收入增长主要依赖哪些可重复扩张的机制？',
              '如果投资人追问单位经济，你们最先需要补哪组数据？',
              '当前方案的资本效率和扩张节奏如何证明可行？',
            ],
  };
}

export function normalizeAnalysis(raw: any, mode: AnalysisMode): AnalysisResult {
  const layer1 = normalizeLayer1(raw?.layer1);
  const layer2 = normalizeLayer2(raw?.layer2);
  const layer3 = normalizeLayer3(raw?.layer3, mode);
  const consistency = normalizeConsistency(raw?.consistency, {
    projectName: normalizeString(raw?.projectName, '未命名项目'),
    oneLineVerdict: normalizeString(raw?.oneLineVerdict, '具备展示基础，但仍需继续打磨。'),
    executiveSummary: normalizeString(raw?.executiveSummary, '已生成一版面向产品展示的结构化 BP 分析。'),
    layer1,
    layer2,
    layer3,
    consistency: {
      score: 0,
      summary: '',
      checks: CONSISTENCY_CHECKS.map((item) => ({
        key: item.key,
        label: item.label,
        score: 0,
        summary: '',
        isConsistent: true,
      })),
      conflicts: [],
    },
    overall: {
      score: 0,
      verdict: '',
      scenarioVerdict: '',
      topIssues: [],
      rewriteSuggestions: [],
      followUpQuestions: [],
    },
  });
  const overall = normalizeOverall(raw?.overall, layer1, layer2, layer3);

  return {
    projectName: normalizeString(raw?.projectName, '未命名项目'),
    oneLineVerdict: normalizeString(raw?.oneLineVerdict, '具备展示基础，但仍需继续打磨。'),
    executiveSummary: normalizeString(raw?.executiveSummary, '已生成一版面向产品展示的结构化 BP 分析。'),
    layer1,
    layer2,
    layer3,
    consistency,
    overall,
  };
}

export function normalizeFollowUpResult(raw: any) {
  return {
    answer: normalizeString(raw?.answer, '未生成追问回答。'),
    citedLayers: Array.isArray(raw?.citedLayers)
      ? raw.citedLayers.filter((item: unknown): item is 'layer1' | 'layer2' | 'layer3' =>
          item === 'layer1' || item === 'layer2' || item === 'layer3',
        )
      : [],
    citedDimensions: normalizeStringArray(raw?.citedDimensions, 6),
    suggestedNextActions: normalizeStringArray(raw?.suggestedNextActions, 4),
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
