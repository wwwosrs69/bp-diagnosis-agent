export type AnalysisMode = 'competition' | 'investment';

export type Severity = 'critical' | 'warning' | 'suggestion';

type DocumentBasicDimensionKey =
  | 'completeness'
  | 'structure'
  | 'clarity'
  | 'consistency';

type GenericDimensionKey =
  | 'problem'
  | 'market'
  | 'solution'
  | 'traction'
  | 'businessModel'
  | 'team';

type BusinessModelDiagnosisKey =
  | 'payer'
  | 'paymentDriver'
  | 'revenuePath'
  | 'deliveryModel'
  | 'unitEconomics'
  | 'expansionPath';

type DiagnosisStatus = 'clear' | 'partial' | 'missing';

type CompetitionDimensionKey =
  | 'socialValue'
  | 'compliance'
  | 'defenseReadiness';

type InvestmentDimensionKey =
  | 'growthPotential'
  | 'capitalEfficiency'
  | 'investorFit';

export type LayerDimensionKey =
  | DocumentBasicDimensionKey
  | GenericDimensionKey
  | CompetitionDimensionKey
  | InvestmentDimensionKey;

export interface EvidenceRef {
  quote: string;
  section?: string;
  pageIndex?: number;
  paragraphIndex?: number;
  charStart?: number;
  charEnd?: number;
}

export type DimensionStatus = 'solid' | 'partial' | 'weak' | 'missing';

export interface DimensionResult {
  key: LayerDimensionKey;
  label: string;
  status: DimensionStatus;
  diagnosis: string;
  suggestion: string;
  evidence: EvidenceRef[];
}

export interface BusinessModelDiagnosisItem {
  key: BusinessModelDiagnosisKey;
  label: string;
  status: DiagnosisStatus;
  summary: string;
  evidence: EvidenceRef[];
}

export interface BusinessModelDiagnosis {
  summary: string;
  items: BusinessModelDiagnosisItem[];
  keyUnknowns: string[];
}

// ---------------------------------------------------------------------------
// Business model deep analysis — four-step structure (Layer 2 only)
// ---------------------------------------------------------------------------

export type StakeholderCategory =
  | 'endUser'
  | 'supplier'
  | 'channelPlatform'
  | 'capital'
  | 'partner'
  | 'regulator';

export interface StakeholderNode {
  category: StakeholderCategory;
  name: string;
  isExplicit: boolean;
  note: string;
}

export interface StakeholderMissingNode {
  category: StakeholderCategory;
  description: string;
}

export interface StakeholderMap {
  identified: StakeholderNode[];
  missingNodes: StakeholderMissingNode[];
}

export type TransactionElementStatus = 'clear' | 'partial' | 'undefined';
export type EdgeStatus = 'defined' | 'partial' | 'undefined';

export interface TransactionElement {
  status: TransactionElementStatus;
  content: string;
}

export interface TransactionEdge {
  counterparty: string;
  edgeStatus: EdgeStatus;
  subject: TransactionElement;
  content: TransactionElement;
  modeAndPricing: TransactionElement;
  valueDistribution: TransactionElement;
  note: string;
}

export type SixElementKey =
  | 'positioning'
  | 'businessSystem'
  | 'keyResources'
  | 'profitModel'
  | 'cashFlow'
  | 'enterpriseValue';

export type SixElementStatus = 'aligned' | 'partial' | 'rupture';

export interface SixElementCheck {
  key: SixElementKey;
  label: string;
  summary: string;
  status: SixElementStatus;
}

export interface SixElementRupture {
  description: string;
  involvedElements: SixElementKey[];
}

export interface SixElementConsistency {
  elements: SixElementCheck[];
  ruptures: SixElementRupture[];
  overallStatus: 'coherent' | 'fragmented' | 'broken';
}

export type ResilienceItemKey =
  | 'structuralDifferentiation'
  | 'riskSharing'
  | 'transactionCostReduction'
  | 'resourceLeverage'
  | 'ecosystemEvolvability';

export type ResilienceRating = 'strong' | 'moderate' | 'weak' | 'absent';

export interface ResilienceItem {
  key: ResilienceItemKey;
  label: string;
  rating: ResilienceRating;
  conclusion: string;
}

export interface ResilienceDiagnosis {
  items: ResilienceItem[];
}

export interface BusinessModelDiagnosisDeep extends BusinessModelDiagnosis {
  stakeholderMap: StakeholderMap;
  transactionEdges: TransactionEdge[];
  sixElementConsistency: SixElementConsistency;
  resilienceDiagnosis: ResilienceDiagnosis;
}

export const STAKEHOLDER_CATEGORY_LABEL: Record<StakeholderCategory, string> = {
  endUser: '终端用户',
  supplier: '供应商/资源方',
  channelPlatform: '渠道与平台',
  capital: '资金方',
  partner: '协作伙伴',
  regulator: '监管/制度方',
};

export const SIX_ELEMENT_DEFINITIONS: Array<{ key: SixElementKey; label: string }> = [
  { key: 'positioning', label: '定位' },
  { key: 'businessSystem', label: '业务系统' },
  { key: 'keyResources', label: '关键资源能力' },
  { key: 'profitModel', label: '盈利模式' },
  { key: 'cashFlow', label: '现金流结构' },
  { key: 'enterpriseValue', label: '企业价值' },
];

export const RESILIENCE_ITEM_DEFINITIONS: Array<{ key: ResilienceItemKey; label: string }> = [
  { key: 'structuralDifferentiation', label: 'D1 结构差异化' },
  { key: 'riskSharing', label: 'D2 风险共担' },
  { key: 'transactionCostReduction', label: 'D3 交易成本压缩' },
  { key: 'resourceLeverage', label: 'D4 资源能力杠杆' },
  { key: 'ecosystemEvolvability', label: 'D5 生态可演化性' },
];

export interface UnderstandingSection {
  summary: string;
  evidence: EvidenceRef[];
}

export interface UnderstandingResult {
  projectName: string;
  projectPositioning: UnderstandingSection;
  targetCustomer: UnderstandingSection;
  productProgress: UnderstandingSection;
  financingProgress: UnderstandingSection;
  businessModelDiagnosis: BusinessModelDiagnosis;
}

export interface MissingItem {
  label: string;
  present: boolean;
  detail: string;
  evidence: EvidenceRef[];
}

export interface RedFlag {
  title: string;
  severity: Severity;
  detail: string;
  evidence: EvidenceRef[];
}

export interface Issue {
  title: string;
  severity: Severity;
  layer: 'layer1' | 'layer2' | 'layer3';
  dimensionKey?: LayerDimensionKey;
  suggestion: string;
  evidence: EvidenceRef[];
}

export interface RewriteSuggestion {
  title: string;
  action: string;
  evidence: EvidenceRef[];
}

export type ConsistencyCheckKey =
  | 'financialMarket'
  | 'teamProduct'
  | 'painSolution'
  | 'tractionBusinessModel';

export interface ConsistencyCheck {
  key: ConsistencyCheckKey;
  label: string;
  summary: string;
  isConsistent: boolean;
  evidence: EvidenceRef[];
}

export interface ConsistencyConflict {
  title: string;
  severity: Severity;
  detail: string;
  relatedChecks: ConsistencyCheckKey[];
  evidence: EvidenceRef[];
}

export interface Layer1Result {
  summary: string;
  dimensions: DimensionResult[];
  missingItems: MissingItem[];
  redFlags: RedFlag[];
  blockerNote: string;
}

export interface Layer2Result {
  summary: string;
  dimensions: DimensionResult[];
  businessModelDiagnosis: BusinessModelDiagnosisDeep;
}

export interface Layer3Result {
  mode: AnalysisMode;
  summary: string;
  dimensions: DimensionResult[];
}

export interface OverallResult {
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

export interface UnderstandResponse {
  understanding: UnderstandingResult;
  generatedAt: string;
  sourceWindow: SourceWindow;
}

type FollowUpTaskType = 'explain' | 'rewrite' | 're_evaluate';

export interface AskResult {
  taskType: FollowUpTaskType;
  answer: string;
  rewriteDraft?: string;
  changedJudgments: string[];
  neededInfo: string[];
  citedLayers: Array<'layer1' | 'layer2' | 'layer3'>;
  citedDimensions: string[];
  suggestedNextActions: string[];
}

export interface FollowUpTurn {
  displayQuestion?: string;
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

export const BUSINESS_MODEL_DIAGNOSIS_ITEMS: Array<{
  key: BusinessModelDiagnosisKey;
  label: string;
}> = [
  { key: 'payer', label: '谁付费' },
  { key: 'paymentDriver', label: '为什么持续付费' },
  { key: 'revenuePath', label: '收入如何形成并增长' },
  { key: 'deliveryModel', label: '项目制还是产品化' },
  { key: 'unitEconomics', label: '单位经济是否站得住' },
  { key: 'expansionPath', label: '扩张路径是否可重复' },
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
