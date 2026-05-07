import type { AnalysisMode } from '../../types';

export const MODE_COPY: Record<
  AnalysisMode,
  {
    title: string;
    subtitle: string;
    focus: string;
  }
> = {
  competition: {
    title: '比赛模式',
    subtitle: '用于评委视角，强调规范性、社会价值与答辩准备。',
    focus: '更关注项目叙事完整度、社会意义与现场答辩承压能力。',
  },
  investment: {
    title: '融资模式',
    subtitle: '用于投资人视角，强调增长逻辑、资本效率与可扩张性。',
    focus: '更关注市场天花板、商业模式闭环与能否形成可验证增长。',
  },
};

export const LAYER_COPY = {
  layer1: {
    title: 'L1 文档基础层',
    detail: '先看 BP 是否完整、清楚、可信，避免在基础表达上失分。',
  },
  layer2: {
    title: 'L2 通用商业层',
    detail: '评估商业逻辑是否成立，是否能支撑“为什么值得做”。',
  },
  layer3: {
    title: 'L3 场景动态层',
    detail: '按比赛或融资场景，检查这份 BP 是否真正对准对象。 ',
  },
} as const;
