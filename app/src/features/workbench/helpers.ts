import type {
  AnalysisMode,
  AnalysisResult,
  UnderstandingResult,
} from '../../../shared/analysis';

// ---------------------------------------------------------------------------
// Mode & layer display copy
// ---------------------------------------------------------------------------

export const MODE_COPY: Record<
  AnalysisMode,
  {
    title: string;
    subtitle: string;
    focus: string;
    summaryLabel: string;
    lensDescription: string;
    badgeTone: string;
    concernGoodTitle: string;
    concernRiskTitle: string;
    concernQuestionTitle: string;
    rewriteTitle: string;
    layer3Title: string;
    analyzeActionLabel: string;
    pendingSections: string[];
  }
> = {
  competition: {
    title: '比赛模式',
    subtitle: '强调论证规范性、完整性、社会价值与评委追问准备。',
    focus: '评委视角 + 答辩教练',
    summaryLabel: '比赛就绪度',
    lensDescription: '评委更在意论证是否规范、项目意义是否讲透、答辩时会不会被追问击穿。',
    badgeTone: 'bg-emerald-50 text-emerald-700',
    concernGoodTitle: '评委关注点',
    concernRiskTitle: '评委质疑点',
    concernQuestionTitle: '评委可能提问',
    rewriteTitle: '答辩与改稿动作',
    layer3Title: '比赛专项判断',
    analyzeActionLabel: '开始比赛分析',
    pendingSections: ['理解确认', '比赛就绪度', '商业维度概览', '批注与建议', '答辩与改稿动作', '红旗与缺失项', '一致性检查', '评委关注点与提问'],
  },
  investment: {
    title: '融资模式',
    subtitle: '强调商业模式、增长性、资本效率与投资人核心顾虑。',
    focus: '投资人视角 + 投资经理',
    summaryLabel: '融资准备度',
    lensDescription: '投资人更在意市场空间、增长逻辑、单位经济和资本效率是否站得住。',
    badgeTone: 'bg-sky-50 text-sky-700',
    concernGoodTitle: '投资人关注点',
    concernRiskTitle: '投资人质疑点',
    concernQuestionTitle: '投资人可能提问',
    rewriteTitle: '融资改稿动作',
    layer3Title: '融资专项判断',
    analyzeActionLabel: '开始融资分析',
    pendingSections: ['理解确认', '融资准备度', '商业维度概览', '批注与建议', '融资改稿动作', '红旗与缺失项', '一致性检查', '投资人关注点与提问'],
  },
};

export const LAYER_COPY = {
  layer1: {
    title: 'L1 文档基础层',
    detail: '完整性、结构清晰度、表达质量、数据一致性',
  },
  layer2: {
    title: 'L2 通用商业层',
    detail: '痛点、市场、解决方案、牵引力、商业模式、团队',
  },
  layer3: {
    title: 'L3 场景动态层',
    detail: '比赛 → 社会价值/规范性/答辩；融资 → 增长/资本效率/投资人匹配',
  },
} as const;

// ---------------------------------------------------------------------------
// State helpers
// ---------------------------------------------------------------------------

export type WorkbenchStatus =
  | 'idle'
  | 'reading'
  | 'understanding'
  | 'analyzing'
  | 'asking'
  | 'downloading';

export type UnderstandingConfirmationState = 'missing' | 'pending' | 'confirmed';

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
  hasUnderstandingDraft: boolean;
  canConfirmUnderstandingDraft: boolean;
  hasConfirmedUnderstanding: boolean;
  hasAnalysis: boolean;
  hasQuestion: boolean;
}) {
  const isBusy = input.status !== 'idle';

  return {
    isBusy,
    canUploadFile: !isBusy,
    canSwitchMode: !isBusy,
    canUnderstand: !isBusy && input.hasSourceText,
    canConfirmUnderstanding:
      !isBusy &&
      input.hasSourceText &&
      input.hasUnderstandingDraft &&
      input.canConfirmUnderstandingDraft &&
      !input.hasConfirmedUnderstanding,
    canAnalyze:
      !isBusy && input.hasSourceText && input.hasConfirmedUnderstanding,
    canDownload: !isBusy && input.hasAnalysis,
    canPrepareFollowUp: !isBusy && input.hasAnalysis,
    canAsk: !isBusy && input.hasAnalysis && input.hasQuestion,
    canEditSource: !isBusy,
  };
}

export function getUnderstandingConfirmationState(input: {
  hasUnderstandingDraft: boolean;
  hasConfirmedUnderstanding: boolean;
}): UnderstandingConfirmationState {
  if (!input.hasUnderstandingDraft) return 'missing';
  if (input.hasConfirmedUnderstanding) return 'confirmed';
  return 'pending';
}

function hasNonEmptyText(value: string) {
  return Boolean(value.trim());
}

export function canConfirmUnderstandingDraft(
  understanding: UnderstandingResult | null,
) {
  if (!understanding) return false;
  if (!hasNonEmptyText(understanding.projectName)) return false;
  if (!hasNonEmptyText(understanding.projectPositioning.summary)) return false;
  if (!hasNonEmptyText(understanding.targetCustomer.summary)) return false;
  if (!hasNonEmptyText(understanding.productProgress.summary)) return false;
  if (!hasNonEmptyText(understanding.financingProgress.summary)) return false;
  if (!hasNonEmptyText(understanding.businessModelDiagnosis.summary)) return false;
  if (understanding.businessModelDiagnosis.items.length !== 6) return false;
  if (understanding.businessModelDiagnosis.items.some((item) => !hasNonEmptyText(item.summary))) {
    return false;
  }
  if (
    understanding.businessModelDiagnosis.keyUnknowns.length < 2 ||
    understanding.businessModelDiagnosis.keyUnknowns.length > 5
  ) {
    return false;
  }
  if (
    understanding.businessModelDiagnosis.keyUnknowns.some((item) => !hasNonEmptyText(item))
  ) {
    return false;
  }

  return true;
}

export function cloneUnderstandingResult(
  understanding: UnderstandingResult,
): UnderstandingResult {
  return {
    projectName: understanding.projectName,
    projectPositioning: {
      summary: understanding.projectPositioning.summary,
      evidence: understanding.projectPositioning.evidence.map((item) => ({ ...item })),
    },
    targetCustomer: {
      summary: understanding.targetCustomer.summary,
      evidence: understanding.targetCustomer.evidence.map((item) => ({ ...item })),
    },
    productProgress: {
      summary: understanding.productProgress.summary,
      evidence: understanding.productProgress.evidence.map((item) => ({ ...item })),
    },
    financingProgress: {
      summary: understanding.financingProgress.summary,
      evidence: understanding.financingProgress.evidence.map((item) => ({ ...item })),
    },
    businessModelDiagnosis: {
      summary: understanding.businessModelDiagnosis.summary,
      items: understanding.businessModelDiagnosis.items.map((item) => ({
        key: item.key,
        label: item.label,
        status: item.status,
        summary: item.summary,
        evidence: item.evidence.map((evidence) => ({ ...evidence })),
      })),
      keyUnknowns: [...understanding.businessModelDiagnosis.keyUnknowns],
    },
  };
}

export function getStatusLabel(status: WorkbenchStatus) {
  if (status === 'reading') return '解析中';
  if (status === 'understanding') return '理解确认中';
  if (status === 'analyzing') return '分析中';
  if (status === 'asking') return '追问中';
  if (status === 'downloading') return '导出中';
  return '待操作';
}
