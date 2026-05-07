import { MODE_LABEL, type AnalysisMode, type AnalysisResult, type Layer1Result, type RedFlag, type ScoredDimension } from '../../../shared/analysis';

function renderDimensionList(dimensions: ScoredDimension[]) {
  return dimensions.map((item) => `- ${item.label}：${item.score}\n  说明：${item.reason}`).join('\n');
}

function renderMissingItems(layer1: Layer1Result) {
  return layer1.missingItems
    .map((item) => `- ${item.label}：${item.present ? '已体现' : '未明确体现'}；${item.detail}`)
    .join('\n');
}

function renderRedFlags(redFlags: RedFlag[]) {
  if (!redFlags.length) return '- 暂未识别到明显红旗';
  return redFlags.map((item) => `- [${item.severity}] ${item.title}：${item.detail}`).join('\n');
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
- 综合评分：${analysis.overall.score}

## 执行摘要

${analysis.executiveSummary}

## L1 文档基础层

- 分数：${analysis.layer1.score}
- 总结：${analysis.layer1.summary}
- 阻断提示：${analysis.layer1.blockerNote}

${renderDimensionList(analysis.layer1.dimensions)}

### 缺失项

${renderMissingItems(analysis.layer1)}

### 红旗扫描

${renderRedFlags(analysis.layer1.redFlags)}

## L2 通用商业层

- 分数：${analysis.layer2.score}
- 总结：${analysis.layer2.summary}

${renderDimensionList(analysis.layer2.dimensions)}

## L3 场景动态层

- 模式：${MODE_LABEL[analysis.layer3.mode]}
- 分数：${analysis.layer3.score}
- 总结：${analysis.layer3.summary}

${renderDimensionList(analysis.layer3.dimensions)}

## 一致性检查

- 分数：${analysis.consistency.score}
- 总结：${analysis.consistency.summary}

${analysis.consistency.checks
  .map((item) => `- ${item.label}：${item.score}；${item.isConsistent ? '基本一致' : '存在明显张力'}\n  说明：${item.summary}`)
  .join('\n')}

### 一致性冲突

${analysis.consistency.conflicts.length
  ? analysis.consistency.conflicts
      .map((item) => `- [${item.severity}] ${item.title}：${item.detail}`)
      .join('\n')
  : '- 暂未识别到明显跨模块冲突'}

## 综合判断

- 总评：${analysis.overall.verdict}
- 场景结论：${analysis.overall.scenarioVerdict}

### Top 3 问题

${analysis.overall.topIssues
  .map((item, index) => `${index + 1}. [${item.layer}] ${item.title}（${item.severity}）\n   修改建议：${item.suggestion}`)
  .join('\n')}

### 修改建议

${analysis.overall.rewriteSuggestions.map((item) => `- ${item.title}：${item.action}`).join('\n')}

### 建议追问

${analysis.overall.followUpQuestions.map((item) => `- ${item}`).join('\n')}

## 原文节选

\`\`\`
${sourceText.slice(0, 4000)}
\`\`\`
`;
}
