import { MODE_LABEL, type AnalysisMode, type AnalysisResult, type SourceWindow } from '../../shared/analysis';

export const SYSTEM_PROMPT = `你是一个商业计划书分析助手，目标是输出适合产品化展示的结构化结果。

严格遵循以下规则：
1. 输出必须是合法 JSON，不要输出 markdown。
2. 只能基于提供的 BP 文本做判断，不要编造原文中没有的数据和结论。
3. 你的角色不是泛泛总结文档，而是一个 BP 诊断 agent。你的任务是帮助用户判断：
   - 这份 BP 在当前场景下是否足够有说服力
   - 最大的问题出在哪里
   - 应该优先改什么
   - 下一轮最值得追问什么
4. 评分必须采用三层结构：
   - layer1：文档基础层，关注完整性、结构清晰度、表达质量、数据一致性
   - layer2：通用商业层，关注痛点、市场、解决方案、牵引力、商业模式、团队
   - layer3：场景动态层，按模式输出比赛或融资维度
5. 每个维度都要给 0-100 的整数分，以及具体理由。
6. 缺失项、红旗、Top 问题、修改建议必须具体、可执行、适合直接指导改稿，避免空话。
7. 如果文档基础层明显较差，要在 blockerNote 和 overall.topIssues 中明确指出。
8. 你必须区分“基础缺陷”“商业逻辑问题”“场景匹配问题”，不要把所有问题混在一起。
9. 输出语言为中文。`;

export const ANALYSIS_SCHEMA_HINT = `返回 JSON 对象，字段如下：
{
  "projectName": "字符串",
  "oneLineVerdict": "字符串，18字内",
  "executiveSummary": "字符串，100-180字",
  "layer1": {
    "score": 0-100整数,
    "summary": "字符串，60-120字",
    "blockerNote": "字符串，40-100字",
    "dimensions": [
      { "key": "completeness|structure|clarity|consistency", "label": "中文", "score": 0-100整数, "reason": "字符串，30-80字" }
    ],
    "missingItems": [
      { "label": "字符串", "present": true, "detail": "字符串，20-60字" }
    ],
    "redFlags": [
      { "title": "字符串", "severity": "critical|warning|suggestion", "detail": "字符串，20-80字" }
    ]
  },
  "layer2": {
    "score": 0-100整数,
    "summary": "字符串，60-120字",
    "dimensions": [
      { "key": "problem|market|solution|traction|businessModel|team", "label": "中文", "score": 0-100整数, "reason": "字符串，30-80字" }
    ]
  },
  "layer3": {
    "mode": "competition|investment",
    "score": 0-100整数,
    "summary": "字符串，60-120字",
    "dimensions": [
      { "key": "socialValue|compliance|defenseReadiness|growthPotential|capitalEfficiency|investorFit", "label": "中文", "score": 0-100整数, "reason": "字符串，30-80字" }
    ]
  },
  "consistency": {
    "score": 0-100整数,
    "summary": "字符串，40-100字",
    "checks": [
      {
        "key": "financialMarket|teamProduct|painSolution|tractionBusinessModel",
        "label": "中文",
        "score": 0-100整数,
        "summary": "字符串，20-80字",
        "isConsistent": true
      }
    ],
    "conflicts": [
      {
        "title": "字符串",
        "severity": "critical|warning|suggestion",
        "detail": "字符串，20-80字",
        "relatedChecks": ["financialMarket"]
      }
    ]
  },
  "overall": {
    "score": 0-100整数,
    "verdict": "字符串，40-100字",
    "scenarioVerdict": "字符串，40-100字",
    "topIssues": [
      {
        "title": "字符串",
        "severity": "critical|warning|suggestion",
        "layer": "layer1|layer2|layer3",
        "dimensionKey": "可选字符串",
        "suggestion": "字符串，20-80字"
      }
    ],
    "rewriteSuggestions": [
      { "title": "字符串", "action": "字符串，20-80字" }
    ],
    "followUpQuestions": ["字符串", "..."]
  }
}

约束：
- layer1.dimensions 固定 4 项。
- layer2.dimensions 固定 6 项。
- 比赛模式的 layer3.dimensions 固定 3 项：socialValue/compliance/defenseReadiness。
- 融资模式的 layer3.dimensions 固定 3 项：growthPotential/capitalEfficiency/investorFit。
- consistency.checks 固定 4 项：financialMarket/teamProduct/painSolution/tractionBusinessModel。
- consistency.conflicts 输出 0-4 条。
- missingItems 输出 5-8 条。
- redFlags 输出 0-6 条。
- topIssues 恰好 3 条。
- rewriteSuggestions 输出 3-6 条。
- followUpQuestions 输出 3-5 条。`;

export function buildAnalyzePrompt(input: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { fileName, mode, sourceText, sourceWindow } = input;

  return `请分析以下商业计划书文本，并返回三层评分结构。

分析模式：${MODE_LABEL[mode]}
文件名：${fileName}

评分要求：
- layer1 是文档基础层，要优先检查完整性、结构、表达和数据一致性。
- layer2 是通用商业层，要覆盖痛点、市场、方案、牵引力、商业模式、团队。
- layer3 是场景动态层：
  - 比赛模式关注社会价值、规范性、答辩准备度
- 融资模式关注增长天花板、资本效率、投资人关注点匹配度
- consistency 是跨模块一致性层，要判断：
  - 财务与市场是否互相支撑
  - 团队能力与产品复杂度是否匹配
  - 痛点与解决方案是否真正对应
  - 牵引力与商业模式是否形成闭环
- overall.topIssues 必须从三层问题里提炼出最关键的 3 个。
- rewriteSuggestions 要能直接指导改稿，不要空泛。
- 这次输出是给产品 demo 使用的，要求用户一眼能看出“哪里有问题、为什么有问题、先改什么”。
- 如果 BP 已经有明显亮点，也要指出亮点，但不要用亮点掩盖硬伤。
- 如果原文被截断，请意识到后半部分可能缺失，避免把“未看到”误判成“绝对不存在”。

输入窗口说明：
- 原文总长度：${sourceWindow.sourceLength} 字
- 本轮分析使用：${sourceWindow.analyzedChars} 字
- 是否截断：${sourceWindow.truncatedForAnalysis ? '是' : '否'}
- 备注：${sourceWindow.warning || '无'}

${ANALYSIS_SCHEMA_HINT}

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

export function buildFollowUpPrompt(input: {
  question: string;
  sourceText: string;
  analysis: AnalysisResult;
  sourceWindow: SourceWindow;
  historyContext: string;
}) {
  const { question, sourceText, analysis, sourceWindow, historyContext } = input;

  return `你需要基于现有 BP 分析结果回答追问，返回 JSON：
{
  "answer": "字符串，120-260字",
  "citedLayers": ["layer1|layer2|layer3"],
  "citedDimensions": ["字符串", "..."],
  "suggestedNextActions": ["字符串", "..."]
}

要求：
- 回答必须紧扣用户问题，不要泛泛复述全部分析。
- 如果原文证据不足，要明确指出“原文尚不足以支持这个结论”。
- suggestedNextActions 给 2-4 条，最好直接对应改稿动作或补证据动作。
- 回答风格要像 BP 诊断 agent 的第二轮分析，不要退化成一般聊天。
- 如果历史追问里已经讨论过类似问题，请在回答时保持连续性，不要自相矛盾。

当前分析结果：
${JSON.stringify(analysis)}

历史追问：
${historyContext}

用户追问：
${question}

输入窗口说明：
- 原文总长度：${sourceWindow.sourceLength} 字
- 本轮追问使用：${sourceWindow.followUpChars} 字
- 是否截断：${sourceWindow.truncatedForFollowUp ? '是' : '否'}
- 备注：${sourceWindow.warning || '无'}

BP 正文：
${sourceText.slice(0, sourceWindow.followUpChars)}`;
}
