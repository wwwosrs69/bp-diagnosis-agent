import type { AnalysisMode } from '../../types';

export const MODE_COPY: Record<
  AnalysisMode,
  {
    title: string;
    summaryLabel: string;
    concernGoodTitle: string;
    concernRiskTitle: string;
    concernQuestionTitle: string;
    rewriteTitle: string;
  }
> = {
  competition: {
    title: '比赛模式',
    summaryLabel: '比赛就绪度',
    concernGoodTitle: '评委关注点',
    concernRiskTitle: '评委质疑点',
    concernQuestionTitle: '评委可能提问',
    rewriteTitle: '答辩与改稿动作',
  },
  investment: {
    title: '融资模式',
    summaryLabel: '融资准备度',
    concernGoodTitle: '投资人关注点',
    concernRiskTitle: '投资人质疑点',
    concernQuestionTitle: '投资人可能提问',
    rewriteTitle: '融资改稿动作',
  },
};

export const LAYER_COPY = {
  layer1: {
    title: 'L1 文档基础层',
  },
  layer2: {
    title: 'L2 通用商业层',
  },
  layer3: {
    title: 'L3 场景动态层',
  },
} as const;
