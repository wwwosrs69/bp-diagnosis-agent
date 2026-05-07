export type AnalysisMode = 'competition' | 'investment';

export type Severity = 'critical' | 'warning' | 'suggestion';

export type DocumentBasicDimensionKey =
  | 'completeness'
  | 'structure'
  | 'clarity'
  | 'consistency';

export type GenericDimensionKey =
  | 'problem'
  | 'market'
  | 'solution'
  | 'traction'
  | 'businessModel'
  | 'team';

export type CompetitionDimensionKey =
  | 'socialValue'
  | 'compliance'
  | 'defenseReadiness';

export type InvestmentDimensionKey =
  | 'growthPotential'
  | 'capitalEfficiency'
  | 'investorFit';

export type LayerDimensionKey =
  | DocumentBasicDimensionKey
  | GenericDimensionKey
  | CompetitionDimensionKey
  | InvestmentDimensionKey;

export interface ScoredDimension {
  key: LayerDimensionKey;
  label: string;
  score: number;
  reason: string;
  evidence?: string[];
}

export interface MissingItem {
  label: string;
  present: boolean;
  detail: string;
  evidence?: string[];
}

export interface RedFlag {
  title: string;
  severity: Severity;
  detail: string;
  evidence?: string[];
}

export interface Issue {
  title: string;
  severity: Severity;
  layer: 'layer1' | 'layer2' | 'layer3';
  dimensionKey?: LayerDimensionKey;
  suggestion: string;
  evidence?: string[];
}

export interface RewriteSuggestion {
  title: string;
  action: string;
  evidence?: string[];
}

export type ConsistencyCheckKey =
  | 'financialMarket'
  | 'teamProduct'
  | 'painSolution'
  | 'tractionBusinessModel';

export interface ConsistencyCheck {
  key: ConsistencyCheckKey;
  label: string;
  score: number;
  summary: string;
  isConsistent: boolean;
  evidence?: string[];
}

export interface ConsistencyConflict {
  title: string;
  severity: Severity;
  detail: string;
  relatedChecks: ConsistencyCheckKey[];
  evidence?: string[];
}

export interface LayerScoreBlock {
  score: number;
  summary: string;
}

export interface Layer1Result extends LayerScoreBlock {
  dimensions: ScoredDimension[];
  missingItems: MissingItem[];
  redFlags: RedFlag[];
  blockerNote: string;
}

export interface Layer2Result extends LayerScoreBlock {
  dimensions: ScoredDimension[];
}

export interface Layer3Result extends LayerScoreBlock {
  mode: AnalysisMode;
  dimensions: ScoredDimension[];
}

export interface OverallResult {
  score: number;
  verdict: string;
  scenarioVerdict: string;
  topIssues: Issue[];
  rewriteSuggestions: RewriteSuggestion[];
  followUpQuestions: string[];
}

export interface AnalysisResult {
  projectName: string;
  oneLineVerdict: string;
  executiveSummary: string;
  layer1: Layer1Result;
  layer2: Layer2Result;
  layer3: Layer3Result;
  consistency: {
    score: number;
    summary: string;
    checks: ConsistencyCheck[];
    conflicts: ConsistencyConflict[];
  };
  overall: OverallResult;
}

export interface AnalyzeResponse {
  sessionId: string;
  analysis: AnalysisResult;
  generatedAt: string;
  sourceWindow: SourceWindow;
}

export interface AskResult {
  answer: string;
  citedLayers: Array<'layer1' | 'layer2' | 'layer3'>;
  citedDimensions: string[];
  suggestedNextActions: string[];
}

export interface FollowUpTurn {
  question: string;
  result: AskResult;
  askedAt: string;
}

export interface SourceWindow {
  sourceLength: number;
  analyzedChars: number;
  followUpChars: number;
  truncatedForAnalysis: boolean;
  truncatedForFollowUp: boolean;
  warning?: string;
}

export interface LayerDefinition {
  key: LayerDimensionKey;
  label: string;
}

export const DOCUMENT_BASIC_DIMENSIONS: LayerDefinition[] = [
  { key: 'completeness', label: '完整性' },
  { key: 'structure', label: '结构清晰度' },
  { key: 'clarity', label: '表达质量' },
  { key: 'consistency', label: '数据一致性' },
];

export const GENERIC_DIMENSIONS: LayerDefinition[] = [
  { key: 'problem', label: '痛点与需求真实性' },
  { key: 'market', label: '市场体量与切入策略' },
  { key: 'solution', label: '解决方案与差异化/护城河' },
  { key: 'traction', label: '牵引力与验证信号' },
  { key: 'businessModel', label: '商业模式与单位经济' },
  { key: 'team', label: '团队匹配度' },
];

export const COMPETITION_DIMENSIONS: LayerDefinition[] = [
  { key: 'socialValue', label: '社会价值与项目意义' },
  { key: 'compliance', label: '规范性与论证完整度' },
  { key: 'defenseReadiness', label: '答辩准备度' },
];

export const INVESTMENT_DIMENSIONS: LayerDefinition[] = [
  { key: 'growthPotential', label: '增长天花板' },
  { key: 'capitalEfficiency', label: '资本效率' },
  { key: 'investorFit', label: '投资人关注点匹配度' },
];

export const MODE_LABEL: Record<AnalysisMode, string> = {
  competition: '比赛模式',
  investment: '融资模式',
};

export const CONSISTENCY_CHECKS: Array<{ key: ConsistencyCheckKey; label: string }> = [
  { key: 'financialMarket', label: '财务与市场一致性' },
  { key: 'teamProduct', label: '团队与产品一致性' },
  { key: 'painSolution', label: '痛点与方案一致性' },
  { key: 'tractionBusinessModel', label: '牵引力与商业模式一致性' },
];
