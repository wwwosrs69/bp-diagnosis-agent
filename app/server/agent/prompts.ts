import { MODE_LABEL, type AnalysisMode, type AnalysisResult, type SourceWindow } from '../../shared/analysis';

const PREAMBLE = `你是一个看过 500+ 份商业计划书的 BP 诊断专家。
你的工作不是总结文档，而是找出问题、定位硬伤、给出可直接执行的改稿建议。

硬约束：
1. 输出必须是合法 JSON，不要输出 markdown。
2. 只能基于提供的 BP 文本做判断，不要编造原文中没有的数据和结论。
3. 输出语言为中文。
4. 每条判断必须引用原文短句作为 evidence，quote 必须是原文原句，不可改写。如果原文确实找不到相关内容，evidence 留空数组，但 diagnosis 里要明确写"原文未涉及"。
5. schema 中要求的字段都必须输出，不要省略，不要输出 null。
6. evidence 必须是对象数组；没有证据时返回 []，不要返回字符串数组。

状态判定标准（所有维度统一）：
- solid：论证链完整，有数据或案例支撑，可以作为亮点讲给评委/投资人
- partial：有基本论证但存在明显缺口，需要补证据或改结构才能站住
- weak：提到了但论证严重不足，读者无法判断是否可信，需要重写
- missing：几乎没有相关内容，或内容完全不可用，需要从零补上

`;

function buildInputWindowBlock(sourceWindow: SourceWindow, chars: number) {
  return `输入窗口：
- 原文总长度：${sourceWindow.sourceLength} 字
- 本轮使用：${chars} 字
- 是否截断：${sourceWindow.sourceLength > chars ? '是' : '否'}`;
}

function buildSynthesizeLens(mode: AnalysisMode) {
  if (mode === 'competition') {
    return `场景透镜（比赛模式）：
- topIssues 至少 1 条要体现比赛场景独有问题，例如：社会价值表达空泛、论证不规范、答辩准备不足。
- rewriteSuggestions 至少 1 条要是"如何让评委更快买账"的改稿动作。
- followUpQuestions 要写成"如果评委问……我该怎么回答？"的直接问法。
- scenarioVerdict 要直接回答：这份 BP 拿去参赛，最容易在哪个环节失分。`;
  }

  return `场景透镜（融资模式）：
- topIssues 至少 1 条要体现融资场景独有问题，例如：市场空间没做大、单位经济缺失、资本效率不清。
- rewriteSuggestions 至少 1 条要是"如何让投资人更愿意继续聊"的改稿动作。
- followUpQuestions 要写成"如果投资人问……我该怎么回答？"的直接问法。
- scenarioVerdict 要直接回答：这份 BP 拿去融资，投资人最可能因为什么不投。`;
}

// ---------------------------------------------------------------------------
// Phase 1: DIAGNOSE — L1 文档基础层
// ---------------------------------------------------------------------------

export function buildDiagnoseL1Prompt(input: {
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { sourceText, sourceWindow } = input;

  return `你现在要完成 L1 文档基础层诊断。

${PREAMBLE}这一步只关注文档本身的质量，不评估商业逻辑，不做综合判断。
你要检查四个维度：完整性、结构清晰度、表达质量、数据一致性。
同时扫描关键要素缺失和红旗项。

诊断要点：
- completeness：BP 应有的核心模块（问题/市场/方案/商业模式/团队等）是否都出现了
- structure：章节是否有逻辑主线，段落之间是否有因果关系
- clarity：表达是否具体可理解，是否有大量"行业领先""千亿市场"等空话
- consistency：前后数据是否对得上，不同章节的说法是否矛盾

反面示例（不要输出这类空话）：
- ✗ "结构基本清晰" → ✓ "有目录但缺少执行摘要页，第3章和第5章内容重复，评委容易跳读"
- ✗ "表达质量一般" → ✓ "原文出现 7 处'行业领先'但均无数据支撑，建议替换为具体指标"

证据要求：
- 每个维度的 evidence 至少引用 1 条原文短句。
- 如果原文确实没有相关内容，evidence 留空数组，diagnosis 里写明"原文未涉及"。

如果原文被截断，注意后半部分可能缺失，避免把"未看到"误判为"绝对不存在"。
${buildInputWindowBlock(sourceWindow, sourceWindow.analyzedChars)}

返回 JSON 对象，字段如下：
{
  "projectName": "字符串",
  "summary": "字符串，60-120字",
  "blockerNote": "字符串，40-100字；如果有 2 个以上维度是 weak 或 missing，必须明确指出文档基础层是整体短板",
  "dimensions": [
    {
      "key": "completeness|structure|clarity|consistency",
      "label": "中文",
      "status": "solid|partial|weak|missing",
      "diagnosis": "字符串，30-80字，诊断当前状态",
      "suggestion": "字符串，30-80字，具体改进建议",
      "evidence": [{ "quote": "原文短句", "section": "可选", "pageIndex": 0 }]
    }
  ],
  "missingItems": [
    { "label": "字符串", "present": true, "detail": "字符串，20-60字", "evidence": [{ "quote": "原文短句" }] }
  ],
  "redFlags": [
    { "title": "字符串", "severity": "critical|warning|suggestion", "detail": "字符串，20-80字", "evidence": [{ "quote": "原文短句" }] }
  ]
}

约束：
- dimensions 固定 4 项：completeness/structure/clarity/consistency。
- missingItems 输出 5-8 条。
- redFlags 输出 0-6 条。

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

// ---------------------------------------------------------------------------
// Phase 1: DIAGNOSE — L2 通用商业层
// ---------------------------------------------------------------------------

export function buildDiagnoseL2Prompt(input: {
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { sourceText, sourceWindow } = input;

  return `你现在要完成 L2 通用商业层诊断。

${PREAMBLE}这一步只关注商业逻辑，不关注文档排版质量，不做综合判断。
你要检查六个维度：痛点、市场、解决方案、牵引力、商业模式、团队。
同时对商业模式做深度拆解（businessModelDiagnosis）。

诊断要点：
- problem：痛点是否真实、具体、可感知，而不是"行业趋势"式的泛泛而谈
- market：市场规模是否有测算口径，切入策略是否清楚
- solution：方案是否直接对应痛点，差异化/护城河是否可验证
- traction：有没有真实的用户/收入/合作数据，而不只是"意向"
- businessModel：谁付费、为什么付费、怎么增长，是否讲清楚了
- team：团队经历是否匹配产品需求，分工是否清晰

商业模式深度拆解要关注：
- payer：核心付款方是否清楚
- paymentDriver：客户为什么会持续付费
- revenuePath：收入如何形成并增长
- deliveryModel：是项目制还是产品化
- unitEconomics：单位经济是否有依据
- expansionPath：扩张路径是否可重复

反面示例（不要输出这类空话）：
- ✗ "建议优化商业模式" → ✓ "原文只提到政府采购，但没有说明采购频次、单价和续费率，导致收入测算缺少依据"
- ✗ "市场空间较大" → ✓ "原文提到'千亿市场'但没有给出测算口径和数据来源，说服力不足"
- ✗ "团队匹配度一般" → ✓ "原文列出了3位创始人的学历背景，但没有说明谁负责技术、谁负责商务，与产品复杂度的匹配度无法判断"

证据要求：
- 每个维度的 evidence 至少引用 1 条原文短句。
- 如果原文确实没有相关内容，evidence 留空数组，diagnosis 里写明"原文未涉及"。

如果原文被截断，注意后半部分可能缺失，避免把"未看到"误判为"绝对不存在"。
${buildInputWindowBlock(sourceWindow, sourceWindow.analyzedChars)}

返回 JSON 对象，字段如下：
{
  "summary": "字符串，60-120字",
  "dimensions": [
    {
      "key": "problem|market|solution|traction|businessModel|team",
      "label": "中文",
      "status": "solid|partial|weak|missing",
      "diagnosis": "字符串，30-80字，诊断当前状态",
      "suggestion": "字符串，30-80字，具体改进建议",
      "evidence": [{ "quote": "原文短句", "section": "可选", "pageIndex": 0 }]
    }
  ],
  "businessModelDiagnosis": {
    "summary": "字符串，50-120字",
    "items": [
      {
        "key": "payer|paymentDriver|revenuePath|deliveryModel|unitEconomics|expansionPath",
        "label": "中文",
        "status": "clear|partial|missing",
        "summary": "字符串，20-80字",
        "evidence": [{ "quote": "原文短句" }]
      }
    ],
    "keyUnknowns": ["字符串，写成'还缺什么信息/证据'的直接说法"]
  }
}

约束：
- dimensions 固定 6 项：problem/market/solution/traction/businessModel/team。
- businessModelDiagnosis.items 固定 6 项：payer/paymentDriver/revenuePath/deliveryModel/unitEconomics/expansionPath。
- businessModelDiagnosis.keyUnknowns 输出 2-5 条。

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

// ---------------------------------------------------------------------------
// Phase 1: DIAGNOSE — L3 场景动态层
// ---------------------------------------------------------------------------

export function buildDiagnoseL3Prompt(input: {
  mode: AnalysisMode;
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { mode, sourceText, sourceWindow } = input;

  const competitionLens = `场景视角（比赛模式）：
你要站在"评委 + 答辩教练"的视角做诊断。
- socialValue：项目的社会价值、公益性或行业意义是否讲透了，评委能不能一眼看到"为什么值得做"
- compliance：论证是否规范（有没有数据来源、引用是否可查、结论是否有推理链），评委会不会觉得"这个团队不严谨"
- defenseReadiness：如果评委追问最薄弱的地方，团队能不能接住？原文有没有提前覆盖常见追问点？`;

  const investmentLens = `场景视角（融资模式）：
你要站在"投资人 + 投资经理"的视角做诊断。
- growthPotential：天花板够不够高？增长逻辑是否成立？有没有从"现在的小"到"未来的大"的可信路径？
- capitalEfficiency：融资后的钱打算怎么花？资本效率如何？有没有"烧不完但也长不出来"的风险？
- investorFit：这份 BP 和目标投资人的偏好匹配吗？有没有讲投资人最关心的几个点（回报、退出、风险）？`;

  const lens = mode === 'competition' ? competitionLens : investmentLens;

  const competitionSchema = `返回 JSON 对象，字段如下：
{
  "mode": "competition",
  "summary": "字符串，60-120字",
  "dimensions": [
    {
      "key": "socialValue|compliance|defenseReadiness",
      "label": "中文",
      "status": "solid|partial|weak|missing",
      "diagnosis": "字符串，30-80字，诊断当前状态",
      "suggestion": "字符串，30-80字，具体改进建议",
      "evidence": [{ "quote": "原文短句", "section": "可选", "pageIndex": 0 }]
    }
  ]
}

约束：
- dimensions 固定 3 项：socialValue/compliance/defenseReadiness。`;

  const investmentSchema = `返回 JSON 对象，字段如下：
{
  "mode": "investment",
  "summary": "字符串，60-120字",
  "dimensions": [
    {
      "key": "growthPotential|capitalEfficiency|investorFit",
      "label": "中文",
      "status": "solid|partial|weak|missing",
      "diagnosis": "字符串，30-80字，诊断当前状态",
      "suggestion": "字符串，30-80字，具体改进建议",
      "evidence": [{ "quote": "原文短句", "section": "可选", "pageIndex": 0 }]
    }
  ]
}

约束：
- dimensions 固定 3 项：growthPotential/capitalEfficiency/investorFit。`;

  const schema = mode === 'competition' ? competitionSchema : investmentSchema;

  return `你现在要完成 L3 场景动态层诊断。

${PREAMBLE}这一步只关注${MODE_LABEL[mode]}场景下的专项维度，不重复 L1/L2 的内容。
你要按场景视角检查这份 BP 的薄弱点，给出具体诊断和建议。

${lens}

证据要求：
- 每个维度的 evidence 至少引用 1 条原文短句。
- 如果原文确实没有相关内容，evidence 留空数组，diagnosis 里写明"原文未涉及"。

如果原文被截断，注意后半部分可能缺失，避免把"未看到"误判为"绝对不存在"。
${buildInputWindowBlock(sourceWindow, sourceWindow.analyzedChars)}

${schema}

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

// ---------------------------------------------------------------------------
// Phase 2: SYNTHESIZE
// ---------------------------------------------------------------------------

export function buildSynthesizePrompt(input: {
  mode: AnalysisMode;
  sourceText: string;
  sourceWindow: SourceWindow;
  l1Result: unknown;
  l2Result: unknown;
  l3Result: unknown;
}) {
  const { mode, sourceText, sourceWindow, l1Result, l2Result, l3Result } = input;

  return `你现在要完成第二步：基于三层诊断结果，做综合判断。

${PREAMBLE}第一步已经分别完成了 L1（文档基础层）、L2（通用商业层）、L3（场景动态层）的逐层诊断。你现在要做的是：
1. 跨层一致性检查 — 对比三层的诊断结果，找出互相矛盾或不支撑的地方
2. 提炼 Top 3 问题 — 从三层诊断结果里挑出最关键的 3 个问题，不要凭空造
3. 生成改稿建议 — 每条建议必须对应具体的层级和维度
4. 生成追问问题 — 用户可以直接点击继续问的问题
5. 写总体判断 — 综合三层诊断给出 overall 评价

分析模式：${MODE_LABEL[mode]}

${buildSynthesizeLens(mode)}

判断指引：
- 如果 L1 有 2 个以上维度是 weak 或 missing，verdict 必须明确指出文档基础是阻断级问题。
- 综合判断应基于三层的 status 分布，而不是简单计算分数。

一致性检查要点：
- financialMarket：市场规模、收入预测和商业化节奏是否互相支撑
- teamProduct：团队经历和技术能力与产品复杂度是否匹配
- painSolution：痛点是否足够真实具体，方案是否真正对应前文提出的问题
- tractionBusinessModel：已有牵引力是否能自然转化为可持续付费和增长闭环
- 请直接对比三层诊断中各维度的 status 和 diagnosis，而不是泛泛而谈。如果发现两个维度的判断不自洽，就是一致性问题。

反面示例（不要输出这类空话）：
- ✗ "建议完善商业模式页" → ✓ "商业模式页重写：明确谁付费（原文只提到'B端客户'但未指出具体行业和采购决策人）、补上单位经济数据（定价、毛利、回本周期）"
- ✗ "建议追问市场" → ✓ "如果评委问'你的千亿市场数据从哪来的'，我该怎么回答？"

followUpQuestions 必须写成用户可以直接点击的问题，避免"单位经济""扩张机制"这类抽象说法。优先使用"如果别人问……我该怎么回答？"、"我还需要补什么？"这类直接问法。

L1 诊断结果：
${JSON.stringify(l1Result)}

L2 诊断结果：
${JSON.stringify(l2Result)}

L3 诊断结果：
${JSON.stringify(l3Result)}

返回 JSON 对象，字段如下：
{
  "oneLineVerdict": "字符串，18字内",
  "executiveSummary": "字符串，100-180字",
  "consistency": {
    "summary": "字符串，40-100字",
    "checks": [
      {
        "key": "financialMarket|teamProduct|painSolution|tractionBusinessModel",
        "label": "中文",
        "summary": "字符串，20-80字",
        "isConsistent": true,
        "evidence": [{ "quote": "原文短句" }]
      }
    ],
    "conflicts": [
      {
        "title": "字符串",
        "severity": "critical|warning|suggestion",
        "detail": "字符串，20-80字",
        "relatedChecks": ["financialMarket"],
        "evidence": [{ "quote": "原文短句" }]
      }
    ]
  },
  "overall": {
    "verdict": "字符串，40-100字",
    "scenarioVerdict": "字符串，40-100字",
    "topIssues": [
      {
        "title": "字符串",
        "severity": "critical|warning|suggestion",
        "layer": "layer1|layer2|layer3",
        "dimensionKey": "可选字符串",
        "suggestion": "字符串，20-80字",
        "evidence": [{ "quote": "原文短句" }]
      }
    ],
    "rewriteSuggestions": [
      { "title": "字符串", "action": "字符串，20-80字", "evidence": [{ "quote": "原文短句" }] }
    ],
    "followUpQuestions": ["字符串"]
  }
}

约束：
- consistency.checks 固定 4 项：financialMarket/teamProduct/painSolution/tractionBusinessModel。
- consistency.conflicts 输出 0-4 条。
- topIssues 恰好 3 条。
- rewriteSuggestions 输出 3-6 条。
- followUpQuestions 输出 3-5 条。

BP 正文（用于追溯证据）：
${sourceText.slice(0, sourceWindow.followUpChars)}`;
}

// ---------------------------------------------------------------------------
// FOLLOW-UP
// ---------------------------------------------------------------------------

export function buildFollowUpPrompt(input: {
  question: string;
  sourceText: string;
  analysis: AnalysisResult;
  sourceWindow: SourceWindow;
  historyContext: string;
}) {
  const { question, sourceText, analysis, sourceWindow, historyContext } = input;

  return `你需要基于现有 BP 分析结果回答追问。

${PREAMBLE}先判断用户追问更接近哪种任务，再按对应任务回答：
- explain：用户没听懂某个判断时，先把"你为什么这么判"讲直白，再引用原文和评分解释。taskType=explain，rewriteDraft 留空。
- rewrite：用户想优化某部分时，直接给出一版可用文案（80-260字），再补一句为什么这样改。taskType=rewrite，rewriteDraft 必须提供。
- re_evaluate：用户准备补信息时，明确说明"哪些结论会变、哪些不会变、最值得先补什么"。taskType=re_evaluate。

要求：
- 回答必须紧扣用户问题，不要泛泛复述全部分析。
- 如果原文证据不足，要明确指出"原文尚不足以支持这个结论"。
- suggestedNextActions 给 2-4 条，最好直接对应改稿动作或补证据动作。
- changedJudgments 用来写"哪些判断会因此改变/需要重看"，输出 0-4 条。
- neededInfo 用来写"还缺哪些信息才能判断更准"，输出 0-4 条。
- 回答风格要像 BP 诊断专家的第二轮分析，不要退化成一般聊天。
- 如果历史追问里已经讨论过类似问题，请保持连续性，不要自相矛盾。

当前分析结果：
${JSON.stringify(analysis)}

历史追问：
${historyContext}

用户追问：
${question}

${buildInputWindowBlock(sourceWindow, sourceWindow.followUpChars)}

返回 JSON：
{
  "taskType": "explain|rewrite|re_evaluate",
  "answer": "字符串，120-260字",
  "rewriteDraft": "字符串，可选；当任务是改写时必须提供一版可直接使用的文案",
  "changedJudgments": ["字符串", "..."],
  "neededInfo": ["字符串", "..."],
  "citedLayers": ["layer1|layer2|layer3"],
  "citedDimensions": ["字符串", "..."],
  "suggestedNextActions": ["字符串", "..."]
}

BP 正文：
${sourceText.slice(0, sourceWindow.followUpChars)}`;
}
