import { useDeferredValue, useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  LoaderCircle,
  MessageSquareMore,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import { analyzeDocument, askFollowUp, downloadReport } from '../../api';
import { cn, readFileAsText, severityLabel, trimText } from '../../lib';
import type {
  AnalysisMode,
  AnalysisResult,
  AskResult,
  ConsistencyCheck,
  ConsistencyConflict,
  FollowUpTurn,
  Issue,
  RedFlag,
  ScoredDimension,
  SourceWindow,
} from '../../types';
import { Panel } from '../../components/Panel';
import { ScoreBar } from '../../components/ScoreBar';
import { SectionTitle } from '../../components/SectionTitle';
import { LAYER_COPY, MODE_COPY } from './config';
const LAYER_ORDER = ['layer1', 'layer2', 'layer3'] as const;

const severityClass: Record<string, string> = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  warning: 'bg-amber-100 text-amber-700 border-amber-200',
  suggestion: 'bg-sky-100 text-sky-700 border-sky-200',
};

function LayerNav({
  activeLayer,
  analysis,
  onChange,
}: {
  activeLayer: 'layer1' | 'layer2' | 'layer3';
  analysis: AnalysisResult;
  onChange: (next: 'layer1' | 'layer2' | 'layer3') => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {LAYER_ORDER.map((layerKey) => {
        const layer = analysis[layerKey];
        const isActive = activeLayer === layerKey;
        return (
          <button
            key={layerKey}
            type="button"
            onClick={() => onChange(layerKey)}
            className={cn(
              'rounded-[22px] border p-4 text-left transition',
              isActive
                ? 'border-[color:var(--ink)] bg-[color:var(--ink)] text-white shadow-[0_16px_40px_rgba(28,25,20,0.18)]'
                : 'border-[color:var(--line)] bg-[color:var(--surface-soft)] text-[color:var(--ink)] hover:border-[color:var(--line-strong)]',
            )}
          >
            <div className={cn('text-sm font-semibold', isActive ? 'text-white' : 'text-[color:var(--ink)]')}>
              {LAYER_COPY[layerKey].title}
            </div>
            <div className={cn('mt-2 text-xs leading-6', isActive ? 'text-[color:var(--paper)]/80' : 'text-[color:var(--ink-soft)]')}>
              {LAYER_COPY[layerKey].detail}
            </div>
            <div className={cn('mt-4 text-2xl font-semibold', isActive ? 'text-white' : 'text-[color:var(--ink)]')}>{layer.score}</div>
          </button>
        );
      })}
    </div>
  );
}

function DimensionList({ dimensions }: { dimensions: ScoredDimension[] }) {
  return (
    <div className="space-y-4">
      {dimensions.map((item) => (
        <div key={item.key} className="rounded-[20px] border border-[color:var(--line)] bg-white/70 p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-[color:var(--ink)]">{item.label}</div>
            <div className="text-sm font-semibold text-[color:var(--ink-soft)]">{item.score}</div>
          </div>
          <ScoreBar score={item.score} />
          <p className="mt-3 text-sm leading-7 text-[color:var(--ink-soft)]">{item.reason}</p>
        </div>
      ))}
    </div>
  );
}

function IssueCard({ item, index }: { item: Issue; index: number; key?: string }) {
  return (
    <div className="rounded-[22px] border border-[color:var(--line)] bg-white/80 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-[color:var(--ink)]">
          {index + 1}. {item.title}
        </div>
        <span className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', severityClass[item.severity])}>
          {severityLabel(item.severity)}
        </span>
      </div>
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">{LAYER_COPY[item.layer].title}</div>
      <p className="text-sm leading-7 text-[color:var(--ink-soft)]">{item.suggestion}</p>
    </div>
  );
}

function RedFlagCard({ item }: { item: RedFlag; key?: string }) {
  return (
    <div className="rounded-[20px] border border-red-200 bg-red-50 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700">
        <ShieldAlert size={16} />
        {item.title}
      </div>
      <p className="text-sm leading-7 text-red-700/90">{item.detail}</p>
    </div>
  );
}

function ConsistencyCheckCard({ item }: { item: ConsistencyCheck }) {
  return (
    <div className="rounded-[20px] border border-[color:var(--line)] bg-white/80 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-[color:var(--ink)]">{item.label}</div>
        <div className="text-sm font-semibold text-[color:var(--ink-soft)]">{item.score}</div>
      </div>
      <ScoreBar score={item.score} />
      <p className="mt-3 text-sm leading-7 text-[color:var(--ink-soft)]">{item.summary}</p>
    </div>
  );
}

function ConsistencyConflictCard({ item }: { item: ConsistencyConflict }) {
  return (
    <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-amber-800">{item.title}</div>
        <span className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', severityClass[item.severity])}>
          {severityLabel(item.severity)}
        </span>
      </div>
      <p className="text-sm leading-7 text-amber-800/90">{item.detail}</p>
    </div>
  );
}

function ModeSwitch({
  mode,
  onChange,
}: {
  mode: AnalysisMode;
  onChange: (next: AnalysisMode) => void;
}) {
  return (
    <div className="grid gap-3">
      {(['competition', 'investment'] as AnalysisMode[]).map((item) => {
        const active = mode === item;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            className={cn(
              'rounded-[22px] border p-4 text-left transition',
              active
                ? 'border-[color:var(--accent-strong)] bg-[color:var(--accent)] text-[color:var(--ink)]'
                : 'border-[color:var(--line)] bg-white/60 text-[color:var(--ink)] hover:border-[color:var(--line-strong)]',
            )}
          >
            <div className="text-sm font-semibold">{MODE_COPY[item].title}</div>
            <div className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{MODE_COPY[item].subtitle}</div>
            <div className="mt-3 text-xs leading-6 text-[color:var(--ink-muted)]">{MODE_COPY[item].focus}</div>
          </button>
        );
      })}
    </div>
  );
}

export function Workbench() {
  const [mode, setMode] = useState<AnalysisMode>('competition');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [followUp, setFollowUp] = useState<AskResult | null>(null);
  const [followUpHistory, setFollowUpHistory] = useState<FollowUpTurn[]>([]);
  const [sourceWindow, setSourceWindow] = useState<SourceWindow | null>(null);
  const [question, setQuestion] = useState('');
  const [status, setStatus] = useState<'idle' | 'reading' | 'analyzing' | 'asking' | 'downloading'>('idle');
  const [error, setError] = useState('');
  const [activeLayer, setActiveLayer] = useState<'layer1' | 'layer2' | 'layer3'>('layer1');

  const deferredText = useDeferredValue(sourceText);
  const isBusy = status !== 'idle';

  const activeLayerData = useMemo(() => {
    if (!analysis) return null;
    return analysis[activeLayer];
  }, [analysis, activeLayer]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setStatus('reading');
    setError('');
    setSessionId(null);
    setAnalysis(null);
    setFollowUp(null);
    setFollowUpHistory([]);
    setSourceWindow(null);
    setQuestion('');

    try {
      const text = trimText(await readFileAsText(file));
      setFileName(file.name);
      setSourceText(text);
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : '文件解析失败');
    }
  }

  async function handleAnalyze() {
    if (!sourceText.trim()) {
      setError('请先上传并解析 BP 文档');
      return;
    }

    setStatus('analyzing');
    setError('');

    try {
      const result = await analyzeDocument({
        fileName: fileName || '未命名文件',
        mode,
        sourceText,
      });
      setSessionId(result.sessionId);
      setAnalysis(result.analysis);
      setFollowUp(null);
      setFollowUpHistory([]);
      setSourceWindow(result.sourceWindow);
      setActiveLayer('layer1');
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : '分析失败');
    }
  }

  async function handleAsk() {
    if (!sessionId || !analysis || !question.trim()) return;

    const currentQuestion = question.trim();
    setStatus('asking');
    setError('');

    try {
      const result = await askFollowUp({
        sessionId,
        question: currentQuestion,
      });
      setFollowUp(result);
      setFollowUpHistory((history) => [
        ...history,
        {
          question: currentQuestion,
          result,
        },
      ]);
      setQuestion('');
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : '追问失败');
    }
  }

  async function handleDownload() {
    if (!analysis || !sessionId) return;

    setStatus('downloading');
    setError('');

    try {
      await downloadReport({
        fileName: fileName || 'bp',
        sessionId,
      });
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : '报告导出失败');
    }
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)] text-[color:var(--ink)]">
      <div className="mx-auto max-w-[1540px] px-5 py-6 md:px-8 md:py-8">
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-[34px] border border-[color:var(--line)] bg-[linear-gradient(135deg,#fcfbf6_0%,#f5ecdb_50%,#f2e8d5_100%)] p-7 shadow-[0_24px_80px_rgba(76,55,31,0.12)]"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-3 text-sm font-medium text-[color:var(--ink-soft)]">
                <Sparkles size={16} />
                BP Analyzer MVP
              </div>
              <h1 className="text-4xl font-semibold tracking-tight text-[color:var(--ink)] md:text-5xl">
                商业计划书分析工作台
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[color:var(--ink-soft)] md:text-base">
                这不是一个“自动写评语”的页面，而是一个围绕三层评分展开的 BP 诊断工作台：先识别基础问题，再判断商业逻辑，最后切到比赛或融资场景做专项判断。
              </p>
            </div>
            <div className="grid gap-3 rounded-[26px] border border-[color:var(--line)] bg-white/55 p-4 text-sm text-[color:var(--ink-soft)] md:grid-cols-3">
              <div>
                <div className="font-semibold text-[color:var(--ink)]">第一目标</div>
                <div>不是给总分，而是指出为什么失分</div>
              </div>
              <div>
                <div className="font-semibold text-[color:var(--ink)]">第二目标</div>
                <div>明确不同场景下应该怎么改稿</div>
              </div>
              <div>
                <div className="font-semibold text-[color:var(--ink)]">第三目标</div>
                <div>保留追问与导出，形成演示闭环</div>
              </div>
            </div>
          </div>
        </motion.header>

        <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)_390px]">
          <Panel className="p-5">
            <SectionTitle
              eyebrow="Input"
              title="输入与运行"
              detail="左侧专门处理上传、模式、原文清洗和运行控制，不与结果信息混在一起。"
            />

            <div className="mt-5">
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">场景模式</div>
              <ModeSwitch mode={mode} onChange={setMode} />
            </div>

            <div className="mt-5 rounded-[24px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface-soft)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-[color:var(--ink)]">BP 原文</div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[color:var(--line)] bg-white px-4 py-2 text-sm font-medium text-[color:var(--ink)] transition hover:border-[color:var(--line-strong)]">
                  <Upload size={15} />
                  上传
                  <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleFileChange} />
                </label>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 text-sm text-[color:var(--ink-soft)]">
                <div className="inline-flex items-center gap-2">
                  <FileText size={15} />
                  {fileName || '未选择文件'}
                </div>
                <div>{deferredText.length} 字符</div>
              </div>

              <textarea
                value={sourceText}
                onChange={(event) => setSourceText(event.target.value)}
                placeholder="上传后可直接修正文案、删掉噪音页或补上下文。"
                className="mt-4 h-[560px] w-full resize-none rounded-[20px] border border-[color:var(--line)] bg-white px-4 py-4 text-sm leading-7 text-[color:var(--ink)] outline-none transition focus:border-[color:var(--line-strong)]"
              />
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-1">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isBusy || !sourceText.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[color:var(--ink)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {status === 'reading' || status === 'analyzing' ? <LoaderCircle size={16} className="animate-spin" /> : <Search size={16} />}
                {status === 'reading' ? '解析文件中' : status === 'analyzing' ? '分析中' : '开始分析'}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={isBusy || !analysis}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--line)] bg-white px-5 py-3 text-sm font-semibold text-[color:var(--ink)] transition hover:border-[color:var(--line-strong)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download size={16} />
                下载报告
              </button>
            </div>

            {error ? (
              <div className="mt-4 flex items-start gap-2 rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            ) : null}
          </Panel>

          <div className="space-y-5">
            <Panel className="p-5">
              {!analysis ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[color:var(--line)] bg-[color:var(--surface-soft)] p-8 text-center">
                  <div className="mb-4 rounded-full bg-[color:var(--ink)] p-4 text-white">
                    <ShieldAlert size={24} />
                  </div>
                  <h2 className="text-2xl font-semibold text-[color:var(--ink)]">等待生成诊断</h2>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-[color:var(--ink-soft)]">
                    中栏不是普通结果页，而是诊断主舞台。它会先给出综合判断，再按三层结构展开，便于你快速定位该先改哪一层。
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-[26px] bg-[linear-gradient(135deg,#262019_0%,#59452d_100%)] p-6 text-white">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="max-w-2xl">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d8c6aa]">{MODE_COPY[mode].title}</div>
                        <h2 className="mt-2 text-3xl font-semibold">{analysis.projectName}</h2>
                        <p className="mt-3 text-sm leading-7 text-[#efe3d2]">{analysis.oneLineVerdict}</p>
                        <p className="mt-4 text-sm leading-7 text-[#dfd2bf]">{analysis.executiveSummary}</p>
                      </div>
                      <div className="rounded-[22px] border border-white/10 bg-white/10 px-4 py-4 text-right">
                        <div className="text-xs uppercase tracking-[0.18em] text-[#d8c6aa]">Overall</div>
                        <div className="mt-2 text-3xl font-semibold">{analysis.overall.score}</div>
                      </div>
                    </div>
                    <div className="mt-5 rounded-[20px] bg-white/7 p-4 text-sm leading-7 text-[#f2e8d7]">
                      {analysis.overall.scenarioVerdict}
                    </div>
                    {sourceWindow?.truncatedForAnalysis ? (
                      <div className="mt-4 rounded-[18px] border border-amber-300/30 bg-amber-200/10 px-4 py-3 text-sm text-[#f3ddae]">
                        本轮分析只使用了前 {sourceWindow.analyzedChars} / {sourceWindow.sourceLength} 字，后半部分内容可能未被完整纳入。
                      </div>
                    ) : null}
                  </div>

                  <LayerNav activeLayer={activeLayer} analysis={analysis} onChange={setActiveLayer} />
                </>
              )}
            </Panel>

            {analysis && activeLayerData ? (
              <Panel className="p-5">
                <SectionTitle
                  eyebrow="Deep Dive"
                  title={LAYER_COPY[activeLayer].title}
                  detail={activeLayerData.summary}
                />

                {activeLayer === 'layer1' ? (
                  <div className="mt-5 grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
                    <div>
                      <div className="mb-4 rounded-[22px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-4">
                        <div className="text-sm font-semibold text-[color:var(--ink)]">阻断提示</div>
                        <p className="mt-2 text-sm leading-7 text-[color:var(--ink-soft)]">{analysis.layer1.blockerNote}</p>
                      </div>
                      <DimensionList dimensions={analysis.layer1.dimensions} />
                    </div>
                    <div className="space-y-5">
                      <div className="rounded-[24px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-4">
                        <div className="mb-3 text-sm font-semibold text-[color:var(--ink)]">缺失项扫描</div>
                        <div className="space-y-3">
                          {analysis.layer1.missingItems.map((item) => (
                            <div key={item.label} className="rounded-[18px] border border-[color:var(--line)] bg-white/80 p-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
                                {item.present ? (
                                  <CheckCircle2 size={15} className="text-emerald-500" />
                                ) : (
                                  <AlertCircle size={15} className="text-red-400" />
                                )}
                              </div>
                              <div className="mt-2 text-xs leading-6 text-[color:var(--ink-soft)]">{item.detail}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-4">
                        <div className="mb-3 text-sm font-semibold text-[color:var(--ink)]">红旗扫描</div>
                        <div className="space-y-3">
                          {analysis.layer1.redFlags.length ? (
                            analysis.layer1.redFlags.map((item) => <RedFlagCard key={`${item.title}-${item.detail}`} item={item} />)
                          ) : (
                            <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                              暂未识别到明显红旗项。
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5">
                    <DimensionList dimensions={analysis[activeLayer].dimensions} />
                  </div>
                )}
              </Panel>
            ) : null}
          </div>

          <div className="space-y-5">
            <Panel className="p-5">
              <SectionTitle
                eyebrow="Actions"
                title="行动面板"
                detail="右栏只保留真正会驱动改稿和讨论的内容：Top 问题、改稿建议、追问工作区。"
              />

              {!analysis ? (
                <div className="mt-5 rounded-[24px] border border-dashed border-[color:var(--line)] bg-[color:var(--surface-soft)] p-5 text-sm leading-7 text-[color:var(--ink-soft)]">
                  生成分析后，这里会把“最该先改什么”直接拉出来，而不是把所有结果均匀堆在一起。
                </div>
              ) : (
                <>
                  <div className="mt-5">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">Top 3 问题</div>
                    <div className="space-y-3">
                      {analysis.overall.topIssues.map((item, index) => (
                        <IssueCard key={`${item.title}-${index}`} item={item} index={index} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">一致性检查</div>
                    <div className="mb-3 rounded-[20px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-4">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-sm font-semibold text-[color:var(--ink)]">跨模块一致性</div>
                        <div className="text-sm font-semibold text-[color:var(--ink-soft)]">{analysis.consistency.score}</div>
                      </div>
                      <p className="text-sm leading-7 text-[color:var(--ink-soft)]">{analysis.consistency.summary}</p>
                    </div>
                    <div className="space-y-3">
                      {analysis.consistency.checks.map((item) => (
                        <ConsistencyCheckCard item={item} />
                      ))}
                    </div>
                    {analysis.consistency.conflicts.length ? (
                      <div className="mt-4 space-y-3">
                        {analysis.consistency.conflicts.map((item, index) => (
                          <ConsistencyConflictCard item={item} />
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">改稿建议</div>
                    <div className="space-y-3">
                      {analysis.overall.rewriteSuggestions.map((item) => (
                        <div key={item.title} className="rounded-[20px] border border-[color:var(--line)] bg-white/80 p-4">
                          <div className="text-sm font-semibold text-[color:var(--ink)]">{item.title}</div>
                          <p className="mt-2 text-sm leading-7 text-[color:var(--ink-soft)]">{item.action}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </Panel>

            <Panel className="p-5">
              <SectionTitle
                eyebrow="Q&A"
                title="追问工作区"
                detail="不再只是一个聊天框，而是围绕分析结果继续深挖、准备答辩或准备融资问答。"
              />

              {analysis ? (
                <>
                  <div className="mt-5 rounded-[24px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[color:var(--ink)]">
                      <MessageSquareMore size={16} />
                      推荐追问
                    </div>
                    <div className="space-y-3">
                      {analysis.overall.followUpQuestions.map((item, index) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setQuestion(item)}
                          className="w-full rounded-[18px] border border-[color:var(--line)] bg-white/80 px-4 py-3 text-left text-sm text-[color:var(--ink)] transition hover:border-[color:var(--line-strong)]"
                        >
                          <span className="mr-2 font-semibold">{index + 1}.</span>
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="继续追问更具体的问题，比如：如果要面向投资人重写，这份 BP 最先该删掉哪几页？"
                    className="mt-4 h-36 w-full resize-none rounded-[22px] border border-[color:var(--line)] bg-white px-4 py-4 text-sm leading-7 text-[color:var(--ink)] outline-none transition focus:border-[color:var(--line-strong)]"
                  />

                  <button
                    type="button"
                    onClick={handleAsk}
                    disabled={isBusy || !question.trim()}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[color:var(--accent-strong)] px-5 py-3 text-sm font-semibold text-[color:var(--ink)] transition hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {status === 'asking' ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                    发起追问
                  </button>

                  {followUpHistory.length ? (
                    <div className="mt-5 space-y-4">
                      <div className="text-sm font-semibold text-[color:var(--ink)]">追问历史</div>
                      {followUpHistory.map((turn, index) => (
                        <div key={`${turn.question}-${index}`} className="rounded-[24px] border border-[color:var(--line)] bg-white/85 p-4">
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">
                            Turn {index + 1}
                          </div>
                          <div className="mb-3 rounded-[16px] bg-[color:var(--surface-soft)] px-3 py-3 text-sm leading-7 text-[color:var(--ink)]">
                            <span className="font-semibold">问题：</span>
                            {turn.question}
                          </div>
                          <div className="mb-3 text-sm font-semibold text-[color:var(--ink)]">回答</div>
                          <p className="text-sm leading-7 text-[color:var(--ink-soft)]">{turn.result.answer}</p>

                          {turn.result.citedLayers.length ? (
                            <div className="mt-4">
                              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">关联层级</div>
                              <div className="flex flex-wrap gap-2">
                                {turn.result.citedLayers.map((item) => (
                                  <span key={item} className="rounded-full bg-[color:var(--surface-soft)] px-3 py-1 text-xs text-[color:var(--ink)]">
                                    {LAYER_COPY[item].title}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          {turn.result.citedDimensions.length ? (
                            <div className="mt-4">
                              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">关联维度</div>
                              <div className="flex flex-wrap gap-2">
                                {turn.result.citedDimensions.map((item) => (
                                  <span key={item} className="rounded-full bg-[color:var(--surface-soft)] px-3 py-1 text-xs text-[color:var(--ink)]">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          {turn.result.suggestedNextActions.length ? (
                            <div className="mt-4">
                              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">下一步动作</div>
                              <ul className="space-y-2 text-sm text-[color:var(--ink-soft)]">
                                {turn.result.suggestedNextActions.map((item) => (
                                  <li key={item} className="flex gap-2">
                                    <CheckCircle2 size={14} className="mt-1 shrink-0 text-emerald-500" />
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-[color:var(--line)] bg-[color:var(--surface-soft)] p-5 text-sm leading-7 text-[color:var(--ink-soft)]">
                  没有分析结果时，不展示追问输入，避免页面一开始就显得像一个普通聊天应用。
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
