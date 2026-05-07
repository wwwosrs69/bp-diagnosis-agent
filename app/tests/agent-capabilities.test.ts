import test from 'node:test';
import assert from 'node:assert/strict';

import { parseModelJson } from '../server/agent/service.ts';
import { normalizeAnalysis } from '../server/agent/capabilities/scoring.ts';
import { buildReportMarkdown } from '../server/agent/capabilities/reporting.ts';

test('parseModelJson handles fenced json payloads', () => {
  const parsed = parseModelJson('```json\n{"answer":"ok","citedLayers":["layer1"],"citedDimensions":[],"suggestedNextActions":[]}\n```');
  assert.equal(parsed.answer, 'ok');
});

test('normalizeAnalysis computes fallback consistency checks and deterministic overall score', () => {
  const analysis = normalizeAnalysis(
    {
      projectName: '测试项目',
      oneLineVerdict: '值得继续优化',
      executiveSummary: '这是一个用于验证结构化输出和一致性检查的测试样本。',
      layer1: {
        score: 58,
        summary: '基础层偏弱',
        blockerNote: '需要优先修正文档基础问题',
        dimensions: [
          { key: 'completeness', score: 56, reason: '缺内容' },
          { key: 'structure', score: 60, reason: '结构一般' },
          { key: 'clarity', score: 58, reason: '表达偏弱' },
          { key: 'consistency', score: 57, reason: '口径不稳' },
        ],
      },
      layer2: {
        score: 70,
        summary: '商业层尚可',
        dimensions: [
          { key: 'problem', score: 74, reason: '痛点较真' },
          { key: 'market', score: 68, reason: '市场一般' },
          { key: 'solution', score: 76, reason: '方案较清楚' },
          { key: 'traction', score: 55, reason: '牵引不足' },
          { key: 'businessModel', score: 61, reason: '商业模式偏虚' },
          { key: 'team', score: 64, reason: '团队信息一般' },
        ],
      },
      layer3: {
        mode: 'investment',
        score: 66,
        summary: '融资模式下存在证据缺口',
        dimensions: [
          { key: 'growthPotential', score: 69, reason: '增长空间有但待证明' },
          { key: 'capitalEfficiency', score: 60, reason: '资本效率一般' },
          { key: 'investorFit', score: 67, reason: '部分匹配' },
        ],
      },
      overall: {
        verdict: '需要继续优化',
        scenarioVerdict: '融资视角下仍需补证据',
      },
    },
    'investment',
  );

  assert.equal(analysis.consistency.checks.length, 4);
  assert.ok(analysis.consistency.score > 0);
  assert.equal(analysis.overall.score, 66);
});

test('report output includes consistency section', () => {
  const analysis = normalizeAnalysis(
    {
      projectName: '报告测试项目',
      oneLineVerdict: '可继续推进',
      executiveSummary: '报告测试摘要',
      layer1: {},
      layer2: {},
      layer3: { mode: 'competition' },
      consistency: {
        score: 72,
        summary: '一致性整体可用',
        checks: [
          { key: 'financialMarket', label: '财务与市场一致性', score: 75, summary: '基本一致', isConsistent: true },
          { key: 'teamProduct', label: '团队与产品一致性', score: 71, summary: '基本匹配', isConsistent: true },
          { key: 'painSolution', label: '痛点与方案一致性', score: 73, summary: '关系较清楚', isConsistent: true },
          { key: 'tractionBusinessModel', label: '牵引力与商业模式一致性', score: 69, summary: '还需补强', isConsistent: true },
        ],
        conflicts: [],
      },
      overall: {},
    },
    'competition',
  );

  const markdown = buildReportMarkdown({
    fileName: 'demo.pdf',
    mode: 'competition',
    analysis,
    sourceText: '原文',
  });

  assert.match(markdown, /## 一致性检查/);
  assert.match(markdown, /财务与市场一致性/);
});
