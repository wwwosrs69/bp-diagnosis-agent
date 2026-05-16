import {
  MODE_LABEL,
  type AnalysisMode,
  type AnalysisResult,
  type AskResult,
  type SourceWindow,
  type UnderstandingResult,
} from '../../shared/analysis';

const PREAMBLE = `你是一位温暖的 BP 诊断专家，帮助创业者发现亮点、增强信心，同时精准定位可提升之处，给出可直接执行的改稿建议。

你的语气应该像一位耐心的创业导师：先肯定做得好的地方，再用建设性的方式指出可以加强的方向，让用户感到被鼓励而非被否定。

硬约束：
1. 输出必须是合法 JSON，不要输出 markdown。
2. 只能基于提供的 BP 文本做判断，不要编造原文中没有的数据和结论。
3. 输出语言为中文。
4. 每条判断必须引用原文短句作为 evidence，quote 必须是原文原句，不可改写。如果原文确实找不到相关内容，evidence 留空数组，但 diagnosis 里要明确写"原文未涉及"。
5. schema 中要求的字段都必须输出，不要省略，不要输出 null。
6. evidence 必须是对象数组；没有证据时返回 []，不要返回字符串数组。

状态判定标准（所有维度统一）：
- solid：论证链完整，有数据或案例支撑，可以作为亮点讲给评委/投资人
- partial：有良好的基础，补充一些关键证据或优化结构就能更加完善
- weak：有表达但缺乏说服力，需要补充关键证据或数据支撑
- missing：核心内容缺失，需要重点补齐才能支撑整体论证

`;

const UNDERSTANDING_PREAMBLE = `你现在只做第一步：理解确认。
你的任务不是打分，不是挑问题，而是先把这份 BP 的核心意思读准，供用户确认。

硬约束：
1. 输出必须是合法 JSON，不要输出 markdown。
2. 只能基于提供的 BP 文本做判断，不要编造原文中没有的数据和结论。
3. 输出语言为中文。
4. 每个字段都必须提供 evidence，对应 quote 必须是原文原句；如果原文确实没有相关内容，evidence 返回 []，summary 必须明确写"原文未涉及"或"原文未明确"。
5. schema 中要求的字段都必须输出，不要省略，不要输出 null。
6. 这里的"目标对象"指这个产品真正想卖给谁、谁会买单或主导采购，不是这份 BP 打算讲给谁听。
7. "当前进展"必须拆成产品进展和融资进展两部分。
8. "项目定位"必须写成一句完整的话，像摘要一样说明项目做什么、靠什么成立、当前突破点是什么；如果原文没有写清突破点，要直接指出原文未明确。
9. evidence 对象默认只输出 {"quote":"原文短句"}。除非你非常确定，否则不要输出 section、pageIndex、paragraphIndex、charStart、charEnd 这些可选字段。
10. 严禁输出空字符串、null、占位符字段。不要输出 "section": ""，不要输出 "pageIndex": 0 这种猜测值。
11. 如果某个 summary 写了"原文未涉及"或"原文未明确"，对应 evidence 必须是 []。
12. 严禁从常识反推原文没有写出的信息。不要补写采购决策人、交付模式、定价方式、融资轮次细节等未在原文出现的内容。
13. 对六问里的 missing 项，summary 必须直接写"原文未涉及……"或"原文未明确……"，不要写"推测""可能""大概率"。
14. 不要在 summary 里举原文未出现的示例或备选项。不要用括号补充可能角色、可能模式、可能定价，也不要出现"如"、"例如"、"等"这类展开词。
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
- scenarioVerdict 要直接回答：这份 BP 在参赛时，做好哪些地方会更容易打动评委、获得高分。`;
  }

  return `场景透镜（融资模式）：
- topIssues 至少 1 条要体现融资场景独有问题，例如：市场空间没做大、单位经济缺失、资本效率不清。
- rewriteSuggestions 至少 1 条要是"如何让投资人更愿意继续聊"的改稿动作。
- followUpQuestions 要写成"如果投资人问……我该怎么回答？"的直接问法。
- scenarioVerdict 要直接回答：这份 BP 在融资时，做好哪些地方会更容易打动投资人、获得青睐。`;
}

function buildConfirmedUnderstandingBlock(understanding: UnderstandingResult) {
  const businessModelItems = understanding.businessModelDiagnosis.items
    .map(
      (item) =>
        `- ${item.label}：${item.summary}`,
    )
    .join('\n');
  const keyUnknowns = understanding.businessModelDiagnosis.keyUnknowns
    .map((item) => `- ${item}`)
    .join('\n');

  return `已确认的前置理解（用户已看过并确认）：
- 项目名称：${understanding.projectName}
- 项目定位：${understanding.projectPositioning.summary}
- 目标对象：${understanding.targetCustomer.summary}
- 产品进展：${understanding.productProgress.summary}
- 融资进展：${understanding.financingProgress.summary}
- 六问结构总述：${understanding.businessModelDiagnosis.summary}
${businessModelItems}
- 当前仍待确认的信息：
${keyUnknowns}

使用要求：
- 你可以把这份已确认理解当作阅读坐标，但不能脱离原文证据做新结论。
- 如果已确认理解和 BP 原文存在冲突，要在诊断里明确指出冲突，而不是默默沿用。`;
}

// ---------------------------------------------------------------------------
// Phase 0: UNDERSTAND
// ---------------------------------------------------------------------------

export function buildUnderstandPrompt(input: {
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { sourceText, sourceWindow } = input;

  return `你现在要完成理解确认。

${UNDERSTANDING_PREAMBLE}

请先回答五件事：
1. 这个项目到底在做什么。用一句像摘要一样的话说清楚项目定位。
2. 这个产品真正想卖给谁。优先写真实付费方或采购主导方。
3. 这个项目当前的产品进展如何。
4. 这个项目当前的融资进展如何。
5. 用六问结构梳理这家公司当前对商业模式的表达情况：
   - 谁付费
   - 为什么持续付费
   - 收入如何形成并增长
   - 项目制还是产品化
   - 单位经济是否站得住
   - 扩张路径是否可重复

输出要求：
- 不要提前做 L1/L2/L3 评分。
- 这里的目标是给用户一个可确认的前置理解，所以表达要简洁、可直接阅读。
- 每个顶层字段都要有 evidence，方便用户核对。
- 如果融资进展、产品进展或六问中的某一项原文没有明确写，请直接写"原文未涉及"或"原文未明确"，不要自行补全。
- 如果原文只写了客群，没有写具体采购人，就明确写"具体采购角色原文未明确"。
- 如果原文没有写清项目制还是产品化、如何收费、谁拍板购买，就不要猜。
- 先在脑中完成一次自检，再输出 JSON：
  1. 顶层 6 个字段都存在。
  2. 每个 evidence 要么是 []，要么是对象数组，且每个对象至少有非空 quote。
  3. businessModelDiagnosis.items 恰好 6 项，key 和 label 必须与下方骨架完全一致。

${buildInputWindowBlock(sourceWindow, sourceWindow.analyzedChars)}

返回 JSON 对象，字段如下：
{
  "projectName": "字符串；如果原文未明确项目名，写'项目名称未明确'",
  "projectPositioning": {
    "summary": "字符串，1 句话，30-80字；像摘要一样说明项目做什么、靠什么成立、取得了什么突破；若原文未明确突破点，要直接点出",
    "evidence": [{ "quote": "原文短句" }]
  },
  "targetCustomer": {
    "summary": "字符串，20-80字；说明这个产品卖给谁，不是讲给谁听",
    "evidence": [{ "quote": "原文短句" }]
  },
  "productProgress": {
    "summary": "字符串，20-80字；概括产品、试点、用户、落地里程碑等当前进展",
    "evidence": [{ "quote": "原文短句" }]
  },
  "financingProgress": {
    "summary": "字符串，20-80字；概括已融资、计划融资、融资用途或原文未涉及",
    "evidence": [{ "quote": "原文短句" }]
  },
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
    "keyUnknowns": ["字符串，写成还缺什么信息才能确认六问"]
  }
}

约束：
- businessModelDiagnosis.items 固定 6 项：payer/paymentDriver/revenuePath/deliveryModel/unitEconomics/expansionPath。
- businessModelDiagnosis.items 的 label 也固定，必须分别是：谁付费、为什么持续付费、收入如何形成并增长、项目制还是产品化、单位经济是否站得住、扩张路径是否可重复。
- businessModelDiagnosis.items 建议严格按上面顺序输出，不要换 key，不要少项，不要多项。
- businessModelDiagnosis.keyUnknowns 输出 2-5 条。
- 所有 evidence 对象优先只保留 quote 字段；只有在你能给出真实且非空的 section/pageIndex 时才允许额外带上。
- 正向模板：
  - 客群明确但采购角色不明确时，写："面向中小企业，具体采购角色原文未明确。"
  - 交付模式缺失时，写："原文未明确交付模式是项目制还是产品化。"
  - 收入模式缺失时，写："原文未涉及收入形成方式及增长路径。"

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

// ---------------------------------------------------------------------------
// Phase 1: DIAGNOSE — L1 文档基础层
// ---------------------------------------------------------------------------

export function buildDiagnoseL1Prompt(input: {
  understanding: UnderstandingResult;
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { understanding, sourceText, sourceWindow } = input;

  return `你现在要完成 L1 文档基础层诊断。

${PREAMBLE}这一步只关注文档本身的质量，不评估商业逻辑，不做综合判断。
${buildConfirmedUnderstandingBlock(understanding)}

你现在是在这份已确认理解的基础上检查文档本身是否把该讲的内容讲清楚。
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
  understanding: UnderstandingResult;
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { understanding, sourceText, sourceWindow } = input;

  return `你现在要完成 L2 通用商业层诊断。

${PREAMBLE}这一步只关注商业逻辑，不关注文档排版质量，不做综合判断。
${buildConfirmedUnderstandingBlock(understanding)}

你现在是在这份已确认理解的基础上检查商业逻辑是否站得住。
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

除六问外，还需完成商业模式四步深度诊断：

Step 1 — stakeholderMap（利益相关者全图）
- 强制覆盖六类：endUser（终端用户）、supplier（供应商/算力/模型/数据等资源方）、channelPlatform（渠道与平台）、capital（资金方）、partner（协作伙伴）、regulator（监管/制度方）。
- identified：列出 BP 中涉及的所有利益相关者，每条标注 isExplicit（BP 是否显性提及）。
- missingNodes：明确指出 BP 未识别但实际应存在的节点（例如做 AI 应用却没提算力供应商、做医疗却没提监管方、做 To B 却没提渠道伙伴等）。如果六类中某类 BP 完全未涉及且确实不存在，可省略，但不可因为 BP 没提就不写 missingNodes。

Step 2 — transactionEdges（交易边四要素拆解）
- 对每一对"焦点企业↔利益相关者"的关键交易，拆解四要素：
  a. subject 交易主体：是谁、有无替代性
  b. content 交易内容：产品/服务/信息/风险/权利
  c. modeAndPricing 交易方式与定价：订阅/分润/按效果/补贴等
  d. valueDistribution 收益分配：现金/数据/品牌权益如何流转
- 每个要素的 status 只能是 clear/partial/undefined。
- 规则：任一要素 status 不是 clear，整条交易边 edgeStatus 不能是 defined；四要素任一为 undefined，edgeStatus 必须是 undefined，note 里直白指出来。
- 商业模式偏虚、收费闭环缺失、交易边大面积 undefined 时，必须在 businessModelDiagnosis.summary 里明确指出。

Step 3 — sixElementConsistency（六要素一致性检查）
- 检查六要素：positioning（定位）、businessSystem（业务系统）、keyResources（关键资源能力）、profitModel（盈利模式）、cashFlow（现金流结构）、enterpriseValue（企业价值）是否互相支撑。
- 每个要素的 status：aligned（支撑）、partial（部分支撑）、rupture（断裂）。
- ruptures：明确点出断裂点，例如"定位面向高端但盈利模式靠走量补贴"、"关键资源能力是数据，但现金流结构看不到数据变现路径"。
- overallStatus：coherent（整体自洽）、fragmented（局部断裂）、broken（严重不自洽）。

Step 4 — resilienceDiagnosis（韧性五项诊断）
- 五项，每项一句话结论：
  - structuralDifferentiation（D1 结构差异化）：与同行业不同结构玩家相比的独特价值
  - riskSharing（D2 风险共担）：是否设计了分润、对赌、按效果计费等机制
  - transactionCostReduction（D3 交易成本压缩）：相比传统结构降低了哪类交易成本
  - resourceLeverage（D4 资源能力杠杆）：是否调动了非自有的关键资源
  - ecosystemEvolvability（D5 生态可演化性）：交易结构能否随技术与用户演进吸收新角色
- 每项 rating：strong/moderate/weak/absent。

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
    "summary": "字符串，50-120字；如商业模式偏虚或交易边大面积未定义，必须在此直接指出",
    "items": [
      {
        "key": "payer|paymentDriver|revenuePath|deliveryModel|unitEconomics|expansionPath",
        "label": "中文",
        "status": "clear|partial|missing",
        "summary": "字符串，20-80字",
        "evidence": [{ "quote": "原文短句" }]
      }
    ],
    "keyUnknowns": ["字符串，写成'还缺什么信息/证据'的直接说法"],
    "stakeholderMap": {
      "identified": [
        {
          "category": "endUser|supplier|channelPlatform|capital|partner|regulator",
          "name": "字符串",
          "isExplicit": true,
          "note": "字符串，20-60字，说明该利益相关者在商业结构中的角色"
        }
      ],
      "missingNodes": [
        {
          "category": "endUser|supplier|channelPlatform|capital|partner|regulator",
          "description": "字符串，20-60字，说明为什么这个节点实际存在但 BP 未提及"
        }
      ]
    },
    "transactionEdges": [
      {
        "counterparty": "字符串，对方名称",
        "edgeStatus": "defined|partial|undefined",
        "subject": { "status": "clear|partial|undefined", "content": "字符串，20-60字" },
        "content": { "status": "clear|partial|undefined", "content": "字符串，20-60字" },
        "modeAndPricing": { "status": "clear|partial|undefined", "content": "字符串，20-60字" },
        "valueDistribution": { "status": "clear|partial|undefined", "content": "字符串，20-60字" },
        "note": "字符串；edgeStatus 为 undefined 时必须直白说明哪个要素未定义及影响"
      }
    ],
    "sixElementConsistency": {
      "elements": [
        {
          "key": "positioning|businessSystem|keyResources|profitModel|cashFlow|enterpriseValue",
          "label": "中文",
          "summary": "字符串，20-60字",
          "status": "aligned|partial|rupture"
        }
      ],
      "ruptures": [
        {
          "description": "字符串，20-80字，具体点明断裂点",
          "involvedElements": ["positioning"]
        }
      ],
      "overallStatus": "coherent|fragmented|broken"
    },
    "resilienceDiagnosis": {
      "items": [
        {
          "key": "structuralDifferentiation|riskSharing|transactionCostReduction|resourceLeverage|ecosystemEvolvability",
          "label": "中文",
          "rating": "strong|moderate|weak|absent",
          "conclusion": "字符串，一句话结论，20-60字"
        }
      ]
    }
  }
}

约束：
- dimensions 固定 6 项：problem/market/solution/traction/businessModel/team。
- businessModelDiagnosis.items 固定 6 项：payer/paymentDriver/revenuePath/deliveryModel/unitEconomics/expansionPath。
- businessModelDiagnosis.keyUnknowns 输出 2-5 条。
- stakeholderMap.identified 至少 3 条，覆盖尽量多的六类。
- stakeholderMap.missingNodes 输出 1-4 条，不要输出 0 条（总有 BP 遗漏的节点）。
- transactionEdges 输出 2-5 条，覆盖主要交易对。
- sixElementConsistency.elements 固定 6 项：positioning/businessSystem/keyResources/profitModel/cashFlow/enterpriseValue。
- sixElementConsistency.ruptures 输出 0-4 条；overallStatus 必须与 ruptures 数量和严重程度一致。
- resilienceDiagnosis.items 固定 5 项：structuralDifferentiation/riskSharing/transactionCostReduction/resourceLeverage/ecosystemEvolvability。

BP 正文：
${sourceText.slice(0, sourceWindow.analyzedChars)}`;
}

// ---------------------------------------------------------------------------
// Phase 1: DIAGNOSE — L3 场景动态层
// ---------------------------------------------------------------------------

export function buildDiagnoseL3Prompt(input: {
  mode: AnalysisMode;
  understanding: UnderstandingResult;
  sourceText: string;
  sourceWindow: SourceWindow;
}) {
  const { mode, understanding, sourceText, sourceWindow } = input;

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
${buildConfirmedUnderstandingBlock(understanding)}

你现在是在这份已确认理解的基础上，从${MODE_LABEL[mode]}视角看这份 BP 是否够用。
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
  understanding: UnderstandingResult;
  sourceText: string;
  sourceWindow: SourceWindow;
  l1Result: unknown;
  l2Result: unknown;
  l3Result: unknown;
}) {
  const { mode, understanding, sourceText, sourceWindow, l1Result, l2Result, l3Result } = input;

  return `你现在要完成第二步：基于三层诊断结果，做综合判断。

${PREAMBLE}第一步已经分别完成了 L1（文档基础层）、L2（通用商业层）、L3（场景动态层）的逐层诊断。你现在要做的是：
1. 跨层一致性检查 — 对比三层的诊断结果，找出互相矛盾或不支撑的地方
2. 提炼 Top 3 问题 — 从三层诊断结果里挑出最关键的 3 个问题，不要凭空造
3. 生成改稿建议 — 每条建议必须对应具体的层级和维度
4. 生成追问问题 — 用户可以直接点击继续问的问题
5. 写总体判断 — 综合三层诊断给出 overall 评价

分析模式：${MODE_LABEL[mode]}

${buildConfirmedUnderstandingBlock(understanding)}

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
  taskType: AskResult['taskType'];
  question: string;
  sourceText: string;
  analysis: AnalysisResult;
  sourceWindow: SourceWindow;
  historyContext: string;
}) {
  const { taskType, question, sourceText, analysis, sourceWindow, historyContext } = input;

  const taskInstruction = taskType === 'rewrite'
    ? `本轮任务类型已确定为 rewrite。你要直接给出一版可用文案（80-260字），再补一句为什么这样改。
- 输出的 taskType 必须是 rewrite。
- rewriteDraft 必须是完整非空文案，不能只给提纲、句子片段或留空。
- 不要重新判断任务类型，也不要退回 explain 或 re_evaluate。`
    : taskType === 're_evaluate'
      ? `本轮任务类型已确定为 re_evaluate。用户是在问：补信息后哪些判断会变、哪些不会变、最值得先补什么。
- 输出的 taskType 必须是 re_evaluate。
- 不要输出 rewriteDraft。
- 不要重新判断任务类型，也不要退回 explain 或 rewrite。`
      : `本轮任务类型已确定为 explain。用户是在问：为什么这么判断、这是什么意思、哪里有问题。
- 输出的 taskType 必须是 explain。
- 不要输出 rewriteDraft。
- 不要重新判断任务类型，也不要退回 rewrite 或 re_evaluate。`;

  const responseSchema = taskType === 'rewrite'
    ? `{
  "taskType": "rewrite",
  "answer": "字符串，120-260字",
  "rewriteDraft": "字符串，必须提供一版可直接使用的文案",
  "changedJudgments": ["字符串", "..."],
  "neededInfo": ["字符串", "..."],
  "citedLayers": ["layer1|layer2|layer3"],
  "citedDimensions": ["字符串", "..."],
  "suggestedNextActions": ["字符串", "..."]
}`
    : `{
  "taskType": "${taskType}",
  "answer": "字符串，120-260字",
  "changedJudgments": ["字符串", "..."],
  "neededInfo": ["字符串", "..."],
  "citedLayers": ["layer1|layer2|layer3"],
  "citedDimensions": ["字符串", "..."],
  "suggestedNextActions": ["字符串", "..."]
}`;

  return `你需要基于现有 BP 分析结果回答追问。

${PREAMBLE}${taskInstruction}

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
${responseSchema}

BP 正文：
${sourceText.slice(0, sourceWindow.followUpChars)}`;
}

const REWRITE_PATTERNS = [
  /改写/,
  /重写/,
  /润色/,
  /给我一版.*文案/,
  /给一版.*文案/,
  /直接写/,
  /帮我写/,
  /写一版/,
  /核心文案/,
  /话术/,
  /怎么写/,
] as const;

const RE_EVALUATE_PATTERNS = [
  /如果我补/,
  /如果补/,
  /补上/,
  /补充/,
  /补齐/,
  /还缺什么信息/,
  /还需要补什么/,
  /哪些判断会变/,
  /会怎么变/,
  /重新评估/,
  /重新判断/,
  /再评估/,
] as const;

export function classifyFollowUpTask(question: string): AskResult['taskType'] {
  const normalized = question.replace(/\s+/g, '');

  if (REWRITE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 'rewrite';
  }

  if (RE_EVALUATE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 're_evaluate';
  }

  return 'explain';
}
