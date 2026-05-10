# Beginner Prompts

This file gives copy-paste prompts for a beginner who wants an agent to add a feature, validate it, commit it, and prepare a PR description.

## Fastest copy-paste prompt

Replace the bracketed fields before sending:

```text
你现在在这个仓库里帮我做一个功能。

功能目标：
[一句话说明要加什么功能]

用户场景：
[谁会用，在哪个页面或接口里用，想解决什么问题]

完成标准：
1. 实现功能本身
2. 不要改无关文件
3. 跑必要验证，并告诉我结果
4. 如果启动方式、文档、环境变量、接口契约受影响，要同步更新 README.md、AGENTS.md、docs/LOCAL_RUN.md 或相关文档
5. 把和这次功能直接相关的文件单独 commit
6. 最后给我一份可以直接拿去提 PR 的说明

工作方式要求：
1. 先阅读相关代码和文档，再动手
2. 直接修改代码，不要只停留在方案讨论
3. 遇到阻塞时先自己排查，再告诉我具体阻塞点
4. commit message 用英文，简洁明确
5. PR 说明用中文，适合新手直接复制

最终输出请按这个结构给我：
1. 改了什么
2. 验证结果
3. commit hash
4. PR 文案
```

## More guided feature prompt

Use this version when the feature is slightly more complex and you want the agent to keep the work narrowly scoped:

```text
请在这个仓库里完成一个小功能，并负责做到可提交状态。

功能名称：
[功能名]

背景：
[为什么现在要做]

具体需求：
- [需求 1]
- [需求 2]
- [需求 3]

不要做的事：
- [明确排除项 1]
- [明确排除项 2]

验收标准：
- [用户可见结果 1]
- [用户可见结果 2]
- [技术约束 1]

请你按下面流程执行：
1. 先阅读相关代码、README、AGENTS、运行文档，确认入口和影响面
2. 用最小改动实现功能
3. 跑和这次改动直接相关的验证
4. 如有必要，补充或修正文档
5. 只把本次功能相关文件提交为一个或多个清晰 commit
6. 输出一份 PR 文案，包含背景、改动、验证、风险

如果你需要做选择，优先：
- 简单直接
- 保持现有契约
- 不引入 fallback
- 不扩大范围
```

## PR output template

If you only want the agent to draft the PR description after code is done, use this:

```text
请基于当前已完成的改动，帮我写一份可直接提交的 PR 文案。

要求：
1. 用中文
2. 面向第一次参与这个仓库的人也能看懂
3. 不要空话，只写这次改动真实做了什么
4. 包含验证结果
5. 如果有风险或未覆盖项，要明确写出来

请按这个结构输出：

标题：
[一句话]

背景：
- ...

改动：
- ...

验证：
- ...

风险与说明：
- ...
```

## Example filled prompt

```text
你现在在这个仓库里帮我做一个功能。

功能目标：
在工作台里增加“复制追问回答”按钮，方便用户直接复制 explain/rewrite/re_evaluate 的回答文本。

用户场景：
分析完成后，用户在右侧“追问”区域拿到一段回答，希望一键复制到微信或文档里，而不是手动选中文本。

完成标准：
1. 每条追问回答旁边都有复制按钮
2. 复制成功和失败都有明确反馈
3. 不影响现有追问链路
4. 跑必要验证，并告诉我结果
5. 提交 commit
6. 给我 PR 文案
```

## When to use which prompt

- Use `Fastest copy-paste prompt` for small,明确的功能。
- Use `More guided feature prompt` when the feature touches multiple files or needs tighter scope control.
- Use `PR output template` when代码已经完成，你只需要整理 PR 说明。
