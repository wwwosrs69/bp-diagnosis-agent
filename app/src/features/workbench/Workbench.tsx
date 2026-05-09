import type { ReactNode } from 'react';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Download,
  FileText,
  LoaderCircle,
  MessageSquareMore,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { analyzeDocument, askFollowUp, downloadReport, understandDocument } from '../../api';
import { cn, readFileAsText, severityLabel, trimText } from '../../lib';
import type {
  AnalysisMode,
  AnalysisResult,
  ConsistencyCheck,
  ConsistencyConflict,
  DimensionResult,
  DimensionStatus,
  FollowUpTurn,
  Issue,
  SourceWindow,
  UnderstandingResult,
} from '../../../shared/analysis';
function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('border border-[color:var(--line)] bg-[color:var(--surface)]', className)}>
      {children}
    </div>
  );
}
import {
  LAYER_COPY,
  MODE_COPY,
  canConfirmUnderstandingDraft,
  cloneUnderstandingResult,
  type WorkbenchStatus,
  getDefaultSidebarSections,
  getStatusLabel,
  getUnderstandingConfirmationState,
  getWorkbenchAvailability,
  shouldApplyAsyncResult,
  type UnderstandingConfirmationState,
} from './helpers';

const LAYER_ORDER = ['layer1', 'layer2', 'layer3'] as const;

const severityTone: Record<Issue['severity'], string> = {
  critical: 'bg-red-50 text-red-700',
  warning: 'bg-amber-50 text-amber-700',
  suggestion: 'bg-sky-50 text-sky-700',
};

const STATUS_LABEL: Record<DimensionStatus, string> = {
  solid: '扎实',
  partial: '需补强',
  weak: '不足',
  missing: '缺失',
};

const STATUS_TONE: Record<DimensionStatus, string> = {
  solid: 'bg-emerald-50 text-emerald-700',
  partial: 'bg-sky-50 text-sky-700',
  weak: 'bg-amber-50 text-amber-700',
  missing: 'bg-red-50 text-red-700',
};

const STATUS_ORDER: Record<DimensionStatus, number> = {
  solid: 4,
  partial: 3,
  weak: 2,
  missing: 1,
};

const WORKBENCH_SPLIT_CLASS =
  'grid gap-4 lg:grid-cols-[minmax(0,1fr)_540px] 2xl:grid-cols-[minmax(0,1fr)_600px]';

const DOCUMENT_FRAME_CLASS =
  'mx-auto max-w-[840px] border border-[color:var(--line)] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.06)]';

const DOCUMENT_BODY_CLASS =
  'min-h-[560px] px-6 py-8 sm:px-10 sm:py-10 lg:min-h-[680px]';

const PDF_PREVIEW_HEIGHT_CLASS = 'h-[560px] w-full lg:h-[680px]';

const UNDERSTANDING_STATUS_LABEL = {
  clear: '清楚',
  partial: '待确认',
  missing: '缺失',
} as const;

const UNDERSTANDING_STATUS_TONE = {
  clear: 'bg-emerald-50 text-emerald-700',
  partial: 'bg-sky-50 text-sky-700',
  missing: 'bg-red-50 text-red-700',
} as const;

const UNDERSTANDING_CONFIRMATION_LABEL: Record<
  UnderstandingConfirmationState,
  string
> = {
  missing: '未生成',
  pending: '待确认',
  confirmed: '已确认',
};

const UNDERSTANDING_CONFIRMATION_TONE: Record<
  UnderstandingConfirmationState,
  string
> = {
  missing: 'bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-emerald-50 text-emerald-700',
};

function StatusBadge({ status }: { status: DimensionStatus }) {
  return (
    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_TONE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

function shortText(input: string, limit = 42) {
  return input.length > limit ? `${input.slice(0, limit)}...` : input;
}

function splitDocument(sourceText: string) {
  return sourceText
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .slice(0, 14)
    .map((block, index) => {
      const lines = block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const firstLine = lines[0] || `章节 ${index + 1}`;
      const isHeading = firstLine.length <= 26 || /^[一二三四五六七八九十\dIVXivx]/.test(firstLine);

      return {
        key: `${index}-${firstLine.slice(0, 16)}`,
        heading: isHeading ? firstLine : index === 0 ? '项目概述' : `章节 ${index + 1}`,
        body: isHeading ? lines.slice(1).join('\n') || firstLine : block,
      };
    });
}

function ModeTabs({
  mode,
  onChange,
  disabled,
}: {
  mode: AnalysisMode;
  onChange: (next: AnalysisMode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="inline-flex w-full rounded-[18px] border border-[color:var(--line)] bg-white p-1 lg:w-auto lg:rounded-2xl">
      {(['competition', 'investment'] as AnalysisMode[]).map((item) => {
        const active = item === mode;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            disabled={disabled}
            className={cn(
              'flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 lg:flex-none',
              active ? 'bg-[color:var(--brand-soft)] text-[color:var(--brand-strong)]' : 'text-[color:var(--ink-soft)] hover:text-[color:var(--ink)]',
            )}
          >
            {MODE_COPY[item].title}
          </button>
        );
      })}
    </div>
  );
}

function MobileViewTabs({
  value,
  onChange,
}: {
  value: 'document' | 'analysis';
  onChange: (next: 'document' | 'analysis') => void;
}) {
  return (
    <div className="sticky top-0 z-20 border-b border-[color:var(--line)] bg-[color:var(--bg)] lg:hidden">
      <div className="mx-auto flex max-w-[1580px] items-end gap-5 px-4 md:px-6">
        {[
          { key: 'document' as const, label: '文档' },
          { key: 'analysis' as const, label: '分析' },
        ].map((item) => {
          const active = item.key === value;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onChange(item.key)}
              className={cn(
                'relative -mb-px border-b-2 px-1 py-3 text-sm font-medium transition',
                active ? 'border-[color:var(--brand)] text-[color:var(--ink)]' : 'border-transparent text-[color:var(--ink-soft)]',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LayerTabs({
  activeLayer,
  analysis,
  onChange,
}: {
  activeLayer: 'layer1' | 'layer2' | 'layer3';
  analysis: AnalysisResult;
  onChange: (next: 'layer1' | 'layer2' | 'layer3') => void;
}) {
  return (
    <div className="grid grid-cols-3 border-b border-[color:var(--line)]">
      {LAYER_ORDER.map((layerKey) => {
        const active = layerKey === activeLayer;
        return (
          <button
            key={layerKey}
            type="button"
            onClick={() => onChange(layerKey)}
            className={cn(
              'border-r border-[color:var(--line)] px-4 py-4 text-left last:border-r-0',
              active ? 'bg-[color:var(--brand-soft)]' : 'bg-white',
            )}
          >
            <div className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">{LAYER_COPY[layerKey].title}</div>
            <div className="mt-1 truncate text-sm text-[color:var(--ink-soft)]">{shortText(analysis[layerKey].summary, 20)}</div>
          </button>
        );
      })}
    </div>
  );
}

function DimensionOverview({ dimensions }: { dimensions: DimensionResult[] }) {
  return (
    <div className="space-y-3">
      {dimensions.map((item) => (
        <div key={`${item.key}-${item.label}`} className="flex items-center justify-between gap-3 border-b border-[color:var(--line-soft)] pb-3 last:border-b-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
            <div className="mt-1 text-sm leading-6 text-[color:var(--ink-soft)]">{shortText(item.diagnosis, 36)}</div>
          </div>
          <StatusBadge status={item.status} />
        </div>
      ))}
    </div>
  );
}

function UnderstandingStatusBadge({
  status,
}: {
  status: keyof typeof UNDERSTANDING_STATUS_LABEL;
}) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-semibold',
        UNDERSTANDING_STATUS_TONE[status],
      )}
    >
      {UNDERSTANDING_STATUS_LABEL[status]}
    </span>
  );
}

function UnderstandingConfirmationBadge({
  state,
}: {
  state: UnderstandingConfirmationState;
}) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-semibold',
        UNDERSTANDING_CONFIRMATION_TONE[state],
      )}
    >
      {UNDERSTANDING_CONFIRMATION_LABEL[state]}
    </span>
  );
}

function UnderstandingTextArea({
  value,
  onChange,
  disabled,
  rows = 3,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      readOnly={disabled}
      rows={rows}
      className={cn(
        'mt-2 w-full resize-none border border-[color:var(--line)] px-3 py-3 text-sm leading-6 text-[color:var(--ink)] outline-none transition',
        disabled
          ? 'cursor-not-allowed bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]'
          : 'bg-white focus:border-[color:var(--brand)]',
      )}
    />
  );
}

function UnderstandingBlock({
  title,
  summary,
  onSummaryChange,
  disabled,
}: {
  title: string;
  summary: string;
  onSummaryChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="border-t border-[color:var(--line)] px-5 py-4 first:border-t-0">
      <div className="text-sm font-semibold text-[color:var(--ink)]">{title}</div>
      <UnderstandingTextArea
        value={summary}
        onChange={onSummaryChange}
        disabled={disabled}
      />
    </div>
  );
}

function UnderstandingCard({
  understandingDraft,
  confirmationState,
  sourceWindow,
  onProjectNameChange,
  onSectionSummaryChange,
  onBusinessModelSummaryChange,
  onBusinessModelItemSummaryChange,
  onKeyUnknownsChange,
  onConfirm,
  canEdit,
  canConfirm,
}: {
  understandingDraft: UnderstandingResult;
  confirmationState: UnderstandingConfirmationState;
  sourceWindow: SourceWindow | null;
  onProjectNameChange: (value: string) => void;
  onSectionSummaryChange: (
    key: 'projectPositioning' | 'targetCustomer' | 'productProgress' | 'financingProgress',
    value: string,
  ) => void;
  onBusinessModelSummaryChange: (value: string) => void;
  onBusinessModelItemSummaryChange: (
    key: UnderstandingResult['businessModelDiagnosis']['items'][number]['key'],
    value: string,
  ) => void;
  onKeyUnknownsChange: (value: string) => void;
  onConfirm: () => void;
  canEdit: boolean;
  canConfirm: boolean;
}) {
  return (
    <div className="border-b border-[color:var(--line)]">
      <div className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-[color:var(--ink)]">理解确认</div>
            <div className="mt-1 text-xs text-[color:var(--ink-muted)]">
              先确认项目定位、目标对象、当前进展和六问结构，再进入三层分析。
            </div>
          </div>
          <UnderstandingConfirmationBadge state={confirmationState} />
        </div>
        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
            项目名称
          </div>
          <input
            value={understandingDraft.projectName}
            onChange={(event) => onProjectNameChange(event.target.value)}
            readOnly={!canEdit}
            className={cn(
              'mt-2 w-full border border-[color:var(--line)] px-3 py-3 text-base font-semibold text-[color:var(--ink)] outline-none transition',
              canEdit
                ? 'bg-white focus:border-[color:var(--brand)]'
                : 'cursor-not-allowed bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
            )}
          />
        </div>
        {sourceWindow ? (
          <div className="mt-4 text-right">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
              输入窗口
            </div>
            <div className="mt-1 text-sm font-semibold text-[color:var(--ink)]">
              {sourceWindow.analyzedChars} / {sourceWindow.sourceLength}
            </div>
          </div>
        ) : null}
      </div>

      <UnderstandingBlock
        title="项目定位"
        summary={understandingDraft.projectPositioning.summary}
        onSummaryChange={(value) => onSectionSummaryChange('projectPositioning', value)}
        disabled={!canEdit}
      />
      <UnderstandingBlock
        title="目标对象"
        summary={understandingDraft.targetCustomer.summary}
        onSummaryChange={(value) => onSectionSummaryChange('targetCustomer', value)}
        disabled={!canEdit}
      />
      <UnderstandingBlock
        title="产品进展"
        summary={understandingDraft.productProgress.summary}
        onSummaryChange={(value) => onSectionSummaryChange('productProgress', value)}
        disabled={!canEdit}
      />
      <UnderstandingBlock
        title="融资进展"
        summary={understandingDraft.financingProgress.summary}
        onSummaryChange={(value) => onSectionSummaryChange('financingProgress', value)}
        disabled={!canEdit}
      />

      <div className="border-t border-[color:var(--line)] px-5 py-4">
        <div className="text-sm font-semibold text-[color:var(--ink)]">六问结构</div>
        <UnderstandingTextArea
          value={understandingDraft.businessModelDiagnosis.summary}
          onChange={onBusinessModelSummaryChange}
          disabled={!canEdit}
          rows={4}
        />
        <div className="mt-4 space-y-3">
          {understandingDraft.businessModelDiagnosis.items.map((item) => (
            <div
              key={item.key}
              className="flex items-start justify-between gap-3 border-b border-[color:var(--line-soft)] pb-3 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
                <UnderstandingTextArea
                  value={item.summary}
                  onChange={(value) =>
                    onBusinessModelItemSummaryChange(item.key, value)
                  }
                  disabled={!canEdit}
                />
              </div>
              <UnderstandingStatusBadge status={item.status} />
            </div>
          ))}
        </div>

        <div className="mt-4 border-t border-[color:var(--line)] pt-4">
          <div className="text-sm font-semibold text-[color:var(--ink)]">待确认信息</div>
          <UnderstandingTextArea
            value={understandingDraft.businessModelDiagnosis.keyUnknowns.join('\n')}
            onChange={onKeyUnknownsChange}
            disabled={!canEdit}
            rows={4}
          />
          <div className="mt-2 text-xs text-[color:var(--ink-muted)]">
            每行一条，确认后这份理解才会用于分析。
          </div>
        </div>
      </div>

      <div className="border-t border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-4">
        <div className="text-sm font-medium text-[color:var(--ink)]">
          {confirmationState === 'confirmed'
            ? '当前分析会锁定这份已确认理解。继续编辑会撤销确认并清空已有分析。'
            : '先编辑并确认这份理解草稿，三层分析按钮才会开启。'}
        </div>
        <div className="mt-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition',
              canConfirm
                ? 'bg-[color:var(--brand)] text-white hover:bg-[color:var(--brand-strong)]'
                : 'border border-[color:var(--line)] bg-white text-[color:var(--ink-muted)]',
              'disabled:cursor-not-allowed disabled:opacity-100',
            )}
          >
            <CheckCircle2 size={15} />
            {confirmationState === 'confirmed' ? '已确认理解' : '确认理解草稿'}
          </button>
        </div>
      </div>
    </div>
  );
}

function IssueRow({ item, index }: { item: Issue; index: number }) {
  return (
    <div className="border-t border-[color:var(--line)] px-5 py-4 first:border-t-0">
      <div className="flex items-start gap-3">
        <div className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', severityTone[item.severity])}>
          {severityLabel(item.severity)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="text-sm font-semibold text-[color:var(--ink)]">{item.title}</div>
            <div className="text-xs text-[color:var(--ink-muted)]">{index + 1}</div>
          </div>
          <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{item.suggestion}</p>
        </div>
      </div>
    </div>
  );
}

function RewriteActionRow({
  title,
  action,
  index,
}: {
  title: string;
  action: string;
  index: number;
}) {
  return (
    <div className="border-t border-[color:var(--line)] px-5 py-4 first:border-t-0">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-[color:var(--brand-soft)] px-2 py-0.5 text-xs font-semibold text-[color:var(--brand)]">
          {index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-[color:var(--ink)]">{title}</div>
          <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{action}</p>
        </div>
      </div>
    </div>
  );
}

function DimensionRows({ dimensions }: { dimensions: DimensionResult[] }) {
  return (
    <div>
      {dimensions.map((item) => (
        <div key={`${item.key}-${item.label}`} className="border-t border-[color:var(--line)] px-5 py-4 first:border-t-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-[color:var(--ink)]">{item.label}</div>
            <StatusBadge status={item.status} />
          </div>
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">{item.diagnosis}</p>
          <p className="mt-2 text-sm leading-6 text-[color:var(--brand)]">{item.suggestion}</p>
        </div>
      ))}
    </div>
  );
}

function ConsistencyRows({
  checks,
  conflicts,
}: {
  checks: ConsistencyCheck[];
  conflicts: ConsistencyConflict[];
}) {
  return (
    <div className="border-t border-[color:var(--line)]">
      {checks.map((item) => (
        <div key={item.key} className="border-b border-[color:var(--line-soft)] px-5 py-4 last:border-b-0">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-[color:var(--ink)]">{item.label}</div>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', item.isConsistent ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
              {item.isConsistent ? '一致' : '存在张力'}
            </span>
          </div>
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">{item.summary}</p>
        </div>
      ))}

      {conflicts.length ? (
        <div className="border-t border-[color:var(--line)] bg-amber-50/70 px-5 py-4">
          <div className="space-y-3">
            {conflicts.map((item, index) => (
              <div key={`${item.title}-${index}`}>
                <div className="text-sm font-semibold text-amber-900">{item.title}</div>
                <p className="mt-1 text-sm leading-6 text-amber-800">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ConcernColumn({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'green' | 'red' | 'blue';
}) {
  const marker =
    tone === 'green' ? 'text-emerald-500' : tone === 'red' ? 'text-red-500' : 'text-[color:var(--brand)]';

  return (
    <div className="border border-[color:var(--line)] bg-[color:var(--surface)]">
      <div className="border-b border-[color:var(--line)] px-4 py-3 text-sm font-semibold text-[color:var(--ink)]">{title}</div>
      <div className="space-y-3 px-4 py-4">
        {items.map((item, index) => (
          <div key={`${item}-${index}`} className="flex items-start gap-3 text-sm leading-6 text-[color:var(--ink-soft)]">
            <span className={cn('mt-[5px] text-[10px]', marker)}>●</span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FollowUpPanel({
  analysis,
  question,
  onQuestionChange,
  onAsk,
  status,
  canPrepareFollowUp,
  canAsk,
  followUpHistory,
}: {
  analysis: AnalysisResult;
  question: string;
  onQuestionChange: (value: string) => void;
  onAsk: () => void;
  status: WorkbenchStatus;
  canPrepareFollowUp: boolean;
  canAsk: boolean;
  followUpHistory: FollowUpTurn[];
}) {
  const canEditQuestion = canPrepareFollowUp;
  const isSubmitDisabled = !canAsk;
  const isAsking = status === 'asking';
  const placeholder =
    status === 'reading'
      ? '文档解析中，完成后可继续追问'
      : status === 'understanding'
        ? '理解确认中，完成后可继续追问'
      : status === 'analyzing'
        ? '分析进行中，完成后可继续追问'
        : status === 'downloading'
          ? '报告导出中，完成后可继续追问'
          : '继续追问更具体的问题';

  return (
    <div className="border-t border-[color:var(--line)]">
      <div className="border-b border-[color:var(--line)] px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[color:var(--ink)]">
          <MessageSquareMore size={16} />
          继续追问
        </div>
      </div>

      <div className="space-y-3 px-5 py-4">
        {analysis.overall.followUpQuestions.map((item, index) => (
          <button
            key={`${item}-${index}`}
            type="button"
            onClick={() => onQuestionChange(item)}
            disabled={!canPrepareFollowUp}
            className="flex w-full items-start gap-3 border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-4 py-3 text-left text-sm text-[color:var(--ink)] transition hover:border-[color:var(--brand)] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <span className="font-semibold text-[color:var(--brand)]">{index + 1}</span>
            <span>{item}</span>
          </button>
        ))}

        <textarea
          value={question}
          onChange={(event) => onQuestionChange(event.target.value)}
          placeholder={placeholder}
          readOnly={!canEditQuestion}
          className={cn(
            'h-28 w-full resize-none border border-[color:var(--line)] px-4 py-4 text-sm leading-7 text-[color:var(--ink)] outline-none transition',
            canEditQuestion ? 'bg-white focus:border-[color:var(--brand)]' : 'cursor-not-allowed bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
          )}
        />

        <button
          type="button"
          onClick={onAsk}
          disabled={isSubmitDisabled}
          className="inline-flex items-center gap-2 bg-[color:var(--brand)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[color:var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isAsking ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowRight size={15} />}
          发起追问
        </button>
      </div>

      {followUpHistory.length ? (
        <div className="border-t border-[color:var(--line)] px-5 py-4">
          <div className="mb-3 text-sm font-semibold text-[color:var(--ink)]">追问历史</div>
          <div className="space-y-4">
            {followUpHistory.map((turn, index) => (
              <div key={`${turn.question}-${turn.askedAt}-${index}`} className="border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-4 py-4">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">Turn {index + 1}</div>
                <div className="mt-2 text-sm font-semibold text-[color:var(--ink)]">{turn.question}</div>
                <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{turn.result.answer}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function EmptyState({
  onFileChange,
  mobileView,
  mode,
}: {
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  mobileView: 'document' | 'analysis';
  mode: AnalysisMode;
}) {
  const modeCopy = MODE_COPY[mode];
  const pendingSections = modeCopy.pendingSections;

  return (
    <div className={WORKBENCH_SPLIT_CLASS}>
      <Panel className={cn('overflow-hidden rounded-[20px] lg:rounded-[24px]', mobileView !== 'document' ? 'hidden lg:block' : '')}>
        <div className="border-b border-[color:var(--line)] px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-[color:var(--ink)]">BP 文档</div>
            <div className="text-sm text-[color:var(--ink-muted)]">等待上传</div>
          </div>
        </div>

        <div className="border-b border-[color:var(--line)] bg-[#f7f9fc] px-4 py-4 sm:px-6 sm:py-6">
          <div className={DOCUMENT_FRAME_CLASS}>
            <div className="border-b border-[color:var(--line)] px-6 py-4 text-[11px] uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">
              Document
            </div>
            <div className={DOCUMENT_BODY_CLASS}>
              <div className="border-b border-[color:var(--line-soft)] pb-8">
                <div className="text-[30px] font-semibold tracking-tight text-[color:var(--ink)] sm:text-[36px]">上传 BP</div>
                <div className="mt-3 h-[1px] w-28 bg-[color:var(--line-soft)]" />
                <label className="mt-6 inline-flex cursor-pointer items-center gap-2 bg-[color:var(--brand)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[color:var(--brand-strong)]">
                  <Upload size={15} />
                  选择文件
                  <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={onFileChange} />
                </label>
                <div className="mt-4 text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">pdf / docx / txt / md</div>
              </div>

              <div className="space-y-10 pt-8">
                <section>
                  <div className="h-7 w-44 bg-[color:var(--line-soft)]" />
                  <div className="mt-5 space-y-3">
                    <div className="h-3.5 w-full bg-[color:var(--line-soft)]" />
                    <div className="h-3.5 w-[92%] bg-[color:var(--line-soft)]" />
                    <div className="h-3.5 w-[76%] bg-[color:var(--line-soft)]" />
                  </div>
                </section>

                <section>
                  <div className="h-6 w-36 bg-[color:var(--line-soft)]" />
                  <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.85fr)]">
                    <div className="h-56 bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2fb_100%)]" />
                    <div className="grid gap-4">
                      <div className="h-[120px] bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2fb_100%)]" />
                      <div className="h-[120px] bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2fb_100%)]" />
                    </div>
                  </div>
                </section>

                <section>
                  <div className="h-6 w-32 bg-[color:var(--line-soft)]" />
                  <div className="mt-5 space-y-3">
                    <div className="h-3.5 w-full bg-[color:var(--line-soft)]" />
                    <div className="h-3.5 w-[94%] bg-[color:var(--line-soft)]" />
                    <div className="h-3.5 w-[81%] bg-[color:var(--line-soft)]" />
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <div className={cn('space-y-4', mobileView !== 'analysis' ? 'hidden lg:block' : '')}>
        <Panel className="overflow-hidden rounded-[20px] lg:rounded-[24px]">
          <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-4">
            <div className="text-sm font-semibold text-[color:var(--ink)]">分析侧栏</div>
            <div className="text-sm text-[color:var(--ink-muted)]">待生成</div>
          </div>
          <div>
            {pendingSections.map((title, index) => (
              <div
                key={title}
                className={cn(
                  'flex items-center justify-between gap-4 px-5 py-4',
                  index === 0 ? '' : 'border-t border-[color:var(--line)]',
                )}
              >
                <div className="text-sm font-semibold text-[color:var(--ink)]">{title}</div>
                <div className="text-sm font-medium text-[color:var(--ink-muted)]">--</div>
              </div>
            ))}
            <div className="border-t border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-4">
              <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">Mode</div>
              <div className="mt-2 flex items-center gap-2 text-sm text-[color:var(--ink-soft)]">
                {(['competition', 'investment'] as AnalysisMode[]).map((m) => (
                  <span key={m} className={cn('rounded-full px-2.5 py-1 font-medium', m === mode ? MODE_COPY[m].badgeTone : 'bg-white text-[color:var(--ink)]')}>
                    {MODE_COPY[m].title}
                  </span>
                ))}
              </div>
              <div className="mt-2 text-xs text-[color:var(--ink-muted)]">{modeCopy.subtitle}</div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function DocumentPane({
  fileName,
  mode,
  sourceText,
  previewKind,
  previewUrl,
  showEditor,
  onToggleEditor,
  onSourceChange,
  sourceWindow,
  processedLabel,
  sourceEditable,
}: {
  fileName: string;
  mode: AnalysisMode;
  sourceText: string;
  previewKind: 'pdf' | 'text' | null;
  previewUrl: string | null;
  showEditor: boolean;
  onToggleEditor: () => void;
  onSourceChange: (value: string) => void;
  sourceWindow: SourceWindow | null;
  processedLabel: string;
  sourceEditable: boolean;
}) {
  const deferredText = useDeferredValue(sourceText);
  const sections = useMemo(() => splitDocument(deferredText), [deferredText]);

  return (
    <Panel className="overflow-hidden rounded-[20px] lg:rounded-[24px]">
      <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <FileText size={16} className="shrink-0 text-[color:var(--ink-soft)]" />
          <div className="truncate text-sm font-semibold text-[color:var(--ink)]">{fileName || '未选择文件'}</div>
        </div>
        <button
          type="button"
          onClick={onToggleEditor}
          disabled={!sourceEditable}
          className="text-sm font-medium text-[color:var(--brand)] transition hover:text-[color:var(--brand-strong)] disabled:cursor-not-allowed disabled:text-[color:var(--ink-muted)]"
        >
          {showEditor ? '收起文本' : '编辑文本'}
        </button>
      </div>

      <div className="border-b border-[color:var(--line)] bg-[#f7f9fc] px-4 py-4 sm:px-6 sm:py-6">
        <div className={DOCUMENT_FRAME_CLASS}>
          <div className="border-b border-[color:var(--line)] px-6 py-4 text-[11px] uppercase tracking-[0.16em] text-[color:var(--ink-muted)]">
            Document
          </div>
          {previewKind === 'pdf' && previewUrl ? (
            <div className={DOCUMENT_BODY_CLASS}>
              <iframe
                title="BP PDF preview"
                src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                className={PDF_PREVIEW_HEIGHT_CLASS}
              />
            </div>
          ) : (
            <article className={cn('space-y-10', DOCUMENT_BODY_CLASS)}>
              {sections.map((section, index) => (
                <section key={section.key}>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-[color:var(--ink-muted)]">{String(index + 1).padStart(2, '0')}</div>
                  <h2 className="mt-2 text-[28px] font-semibold tracking-tight text-[color:var(--ink)] sm:text-[34px]">{section.heading}</h2>
                  <p className="mt-4 whitespace-pre-wrap text-[15px] leading-8 text-[color:var(--ink-soft)]">{section.body}</p>
                </section>
              ))}
            </article>
          )}
        </div>
      </div>

      <div className="grid gap-3 border-b border-[color:var(--line)] px-5 py-4 sm:grid-cols-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">字符数</div>
          <div className="mt-1 text-xl font-semibold text-[color:var(--ink)]">{deferredText.length}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">场景模式</div>
          <div className="mt-1 text-xl font-semibold text-[color:var(--ink)]">{MODE_COPY[mode].title}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
            {processedLabel}
          </div>
          <div className="mt-1 text-xl font-semibold text-[color:var(--ink)]">
            {sourceWindow ? `${sourceWindow.analyzedChars} / ${sourceWindow.sourceLength}` : '未生成'}
          </div>
        </div>
      </div>

      {showEditor ? (
        <div className="px-5 py-4">
          <textarea
            value={sourceText}
            onChange={(event) => onSourceChange(event.target.value)}
            placeholder="上传后可直接修正文案、删掉噪音页或补上下文。"
            readOnly={!sourceEditable}
            className="h-[260px] w-full resize-none border border-[color:var(--line)] bg-white px-4 py-4 text-sm leading-7 text-[color:var(--ink)] outline-none transition focus:border-[color:var(--brand)]"
          />
        </div>
      ) : null}
    </Panel>
  );
}

function AnalysisPane({
  mode,
  understandingDraft,
  confirmationState,
  analysis,
  sourceWindow,
  activeLayer,
  onActiveLayerChange,
  onProjectNameChange,
  onSectionSummaryChange,
  onBusinessModelSummaryChange,
  onBusinessModelItemSummaryChange,
  onKeyUnknownsChange,
  onConfirmUnderstanding,
  question,
  onQuestionChange,
  onAsk,
  status,
  canEditUnderstanding,
  canConfirmUnderstanding,
  canPrepareFollowUp,
  canAsk,
  followUpHistory,
}: {
  mode: AnalysisMode;
  understandingDraft: UnderstandingResult | null;
  confirmationState: UnderstandingConfirmationState;
  analysis: AnalysisResult | null;
  sourceWindow: SourceWindow | null;
  activeLayer: 'layer1' | 'layer2' | 'layer3';
  onActiveLayerChange: (next: 'layer1' | 'layer2' | 'layer3') => void;
  onProjectNameChange: (value: string) => void;
  onSectionSummaryChange: (
    key: 'projectPositioning' | 'targetCustomer' | 'productProgress' | 'financingProgress',
    value: string,
  ) => void;
  onBusinessModelSummaryChange: (value: string) => void;
  onBusinessModelItemSummaryChange: (
    key: UnderstandingResult['businessModelDiagnosis']['items'][number]['key'],
    value: string,
  ) => void;
  onKeyUnknownsChange: (value: string) => void;
  onConfirmUnderstanding: () => void;
  question: string;
  onQuestionChange: (value: string) => void;
  onAsk: () => void;
  status: WorkbenchStatus;
  canEditUnderstanding: boolean;
  canConfirmUnderstanding: boolean;
  canPrepareFollowUp: boolean;
  canAsk: boolean;
  followUpHistory: FollowUpTurn[];
}) {
  const layerDimensions = useMemo(() => {
    if (!analysis) return [];
    if (activeLayer === 'layer1') return analysis.layer1.dimensions;
    if (activeLayer === 'layer2') return analysis.layer2.dimensions;
    return analysis.layer3.dimensions;
  }, [analysis, activeLayer]);

  const modeCopy = MODE_COPY[mode];

  const activeLayerSummary = useMemo(() => {
    if (!analysis) return '';
    if (activeLayer === 'layer1') return analysis.layer1.summary;
    if (activeLayer === 'layer2') return analysis.layer2.summary;
    return analysis.layer3.summary;
  }, [analysis, activeLayer]);

  const concernColumns = useMemo(() => {
    if (!analysis) {
      return {
        good: [],
        risks: [],
        questions: [],
      };
    }

    const strongest = [...analysis.layer2.dimensions]
      .sort((a, b) => STATUS_ORDER[b.status] - STATUS_ORDER[a.status])
      .slice(0, 5)
      .map((item) => `${item.label}：${shortText(item.diagnosis, 28)}`);

    return {
      good: strongest,
      risks: analysis.overall.topIssues.slice(0, 5).map((item) => `${item.title}：${shortText(item.suggestion, 24)}`),
      questions: analysis.overall.followUpQuestions.slice(0, 5),
    };
  }, [analysis]);

  const [showConcernColumns, setShowConcernColumns] = useState(false);
  const [showConsistency, setShowConsistency] = useState(false);
  const [showLayerDetails, setShowLayerDetails] = useState(false);
  const [showRisks, setShowRisks] = useState(false);
  useEffect(() => {
    if (!analysis) return;
    const defaults = getDefaultSidebarSections(analysis);
    setShowConcernColumns(defaults.showConcernColumns);
    setShowConsistency(defaults.showConsistency);
    setShowLayerDetails(defaults.showLayerDetails);
    setShowRisks(defaults.showRisks);
  }, [analysis, mode]);

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden rounded-[20px] lg:rounded-[24px]">
        {understandingDraft ? (
          <UnderstandingCard
            understandingDraft={understandingDraft}
            confirmationState={confirmationState}
            sourceWindow={sourceWindow}
            onProjectNameChange={onProjectNameChange}
            onSectionSummaryChange={onSectionSummaryChange}
            onBusinessModelSummaryChange={onBusinessModelSummaryChange}
            onBusinessModelItemSummaryChange={onBusinessModelItemSummaryChange}
            onKeyUnknownsChange={onKeyUnknownsChange}
            onConfirm={onConfirmUnderstanding}
            canEdit={canEditUnderstanding}
            canConfirm={canConfirmUnderstanding}
          />
        ) : null}

        {!analysis ? (
          <>
            {understandingDraft ? (
              <div className="px-5 py-5">
                <div className="rounded-[16px] border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-5">
                  <div className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">
                    下一步
                  </div>
                  <div className="mt-3 text-base font-semibold text-[color:var(--ink)]">
                    {confirmationState === 'confirmed'
                      ? '理解已确认，等待开始三层分析'
                      : '理解草稿待确认'}
                  </div>
                  <div className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">
                    {confirmationState === 'confirmed'
                      ? `点击顶部按钮进入${MODE_COPY[mode].title}的并行三层分析。`
                      : '先在上方直接修订理解草稿，再点击“确认理解草稿”，分析按钮才会开启。'}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="border-b border-[color:var(--line)] px-5 py-4">
                  <div className="text-sm font-semibold text-[color:var(--ink)]">分析侧栏</div>
                </div>
                <div className="px-5 py-5">
                  <div className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">诊断摘要</div>
                  <div className="mt-3 space-y-3 border-t border-[color:var(--line)] pt-4">
                    <div className="h-5 w-28 bg-[color:var(--line-soft)]" />
                    <div className="h-4 w-full bg-[color:var(--line-soft)]" />
                    <div className="h-4 w-4/5 bg-[color:var(--line-soft)]" />
                  </div>
                  <div className="mt-5 border-t border-[color:var(--line)] pt-4">
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">商业维度</div>
                    <div className="mt-4 h-48 bg-[radial-gradient(circle_at_center,rgba(34,94,230,0.18),transparent_58%),linear-gradient(180deg,#f8fafe_0%,#f1f5fb_100%)]" />
                  </div>
                  <div className="mt-5 border-t border-[color:var(--line)] pt-5 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[color:var(--ink-soft)]">
                      <ShieldAlert size={20} />
                    </div>
                    <div className="mt-4 text-base font-semibold text-[color:var(--ink)]">等待理解确认</div>
                    <div className="mt-2 text-sm text-[color:var(--ink-soft)]">
                      上传后先运行理解确认，再进入比赛或融资视角分析。
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <div className="border-b border-[color:var(--line)] px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-semibold text-[color:var(--ink)]">{modeCopy.title}</span>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', modeCopy.badgeTone)}>{modeCopy.focus}</span>
                  </div>
                  <div className="mt-1 text-xs text-[color:var(--ink-muted)]">{modeCopy.subtitle}</div>
                  <div className="mt-2 text-sm font-medium text-[color:var(--ink)]">{analysis.oneLineVerdict}</div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-7 text-[color:var(--ink-soft)]">{analysis.overall.scenarioVerdict}</p>
            </div>

            <div className="border-b border-[color:var(--line)] px-5 py-5">
              <div className="mb-1 text-lg font-semibold text-[color:var(--ink)]">{modeCopy.summaryLabel}</div>
              <p className="mb-4 text-xs text-[color:var(--ink-muted)]">{modeCopy.lensDescription}</p>
              <DimensionOverview dimensions={analysis.layer2.dimensions} />
            </div>

            <div className="border-b border-[color:var(--line)]">
              <div className="px-5 py-4 text-lg font-semibold text-[color:var(--ink)]">批注与建议</div>
              <div>
                {analysis.overall.topIssues.map((item, index) => (
                  <div key={`${item.title}-${index}`}>
                    <IssueRow item={item} index={index} />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[color:var(--line)]">
              <div className="px-5 py-4 text-lg font-semibold text-[color:var(--ink)]">{modeCopy.rewriteTitle}</div>
              <div>
                {analysis.overall.rewriteSuggestions.map((item, index) => (
                  <div key={`${item.title}-${index}`}>
                    <RewriteActionRow title={item.title} action={item.action} index={index} />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[color:var(--line)]">
              <button
                type="button"
                onClick={() => setShowLayerDetails((value) => !value)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="text-lg font-semibold text-[color:var(--ink)]">三层诊断明细</span>
                <span className="text-[color:var(--ink-muted)]">{showLayerDetails ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
              </button>
              {showLayerDetails ? (
                <div className="border-t border-[color:var(--line)]">
                  <LayerTabs activeLayer={activeLayer} analysis={analysis} onChange={onActiveLayerChange} />
                  <div className="px-5 py-4">
                    <div className="text-sm font-semibold text-[color:var(--ink)]">
                      {activeLayer === 'layer3' ? modeCopy.layer3Title : LAYER_COPY[activeLayer].title}
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--ink-muted)]">{LAYER_COPY[activeLayer].detail}</div>
                  </div>
                  <div className="border-t border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-4 text-sm leading-6 text-[color:var(--ink-soft)]">
                    {activeLayerSummary}
                  </div>
                  <DimensionRows dimensions={layerDimensions} />
                </div>
              ) : null}
            </div>

            {activeLayer === 'layer1' ? (
              <div className="border-t border-[color:var(--line)]">
                <button
                  type="button"
                  onClick={() => setShowRisks((value) => !value)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <span className="text-lg font-semibold text-[color:var(--ink)]">红旗与缺失项</span>
                  <span className="text-[color:var(--ink-muted)]">{showRisks ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
                </button>
                {showRisks ? (
                  <div className="border-t border-[color:var(--line)]">
                    <div className="bg-[color:var(--surface-subtle)] px-5 py-4">
                      <div className="text-sm font-semibold text-[color:var(--ink)]">阻断提示</div>
                      <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{analysis.layer1.blockerNote}</p>
                    </div>
                    <div className="px-5 py-4">
                      <div className="space-y-3">
                        {analysis.layer1.missingItems.map((item, index) => (
                          <div key={`${item.label}-${index}`} className="flex items-start justify-between gap-3 border-b border-[color:var(--line-soft)] pb-3 last:border-b-0 last:pb-0">
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
                              <div className="mt-1 text-sm leading-6 text-[color:var(--ink-soft)]">{item.detail}</div>
                            </div>
                            {item.present ? (
                              <CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald-500" />
                            ) : (
                              <AlertCircle size={16} className="mt-1 shrink-0 text-red-400" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="border-t border-[color:var(--line)] bg-red-50/70 px-5 py-4">
                      {analysis.layer1.redFlags.length ? (
                        <div className="space-y-3">
                          {analysis.layer1.redFlags.map((item, index) => (
                            <div key={`${item.title}-${index}`}>
                              <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                                <ShieldAlert size={16} />
                                {item.title}
                              </div>
                              <p className="mt-1 text-sm leading-6 text-red-700/90">{item.detail}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-emerald-700">暂未识别到明显红旗项。</div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="border-t border-[color:var(--line)]">
              <button
                type="button"
                onClick={() => setShowConsistency((value) => !value)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="text-lg font-semibold text-[color:var(--ink)]">一致性检查</span>
                <span className="text-[color:var(--ink-muted)]">{showConsistency ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
              </button>
              {showConsistency ? (
                <div className="border-t border-[color:var(--line)]">
                  <div className="bg-[color:var(--surface-subtle)] px-5 py-4">
                    <div className="text-sm font-semibold text-[color:var(--ink)]">跨模块一致性</div>
                    <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{analysis.consistency.summary}</p>
                  </div>
                  <ConsistencyRows checks={analysis.consistency.checks} conflicts={analysis.consistency.conflicts} />
                </div>
              ) : null}
            </div>

            <div className="border-t border-[color:var(--line)]">
              <button
                type="button"
                onClick={() => setShowConcernColumns((value) => !value)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="text-lg font-semibold text-[color:var(--ink)]">{modeCopy.concernGoodTitle}与提问</span>
                <span className="text-[color:var(--ink-muted)]">{showConcernColumns ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
              </button>
              {showConcernColumns ? (
                <div className="border-t border-[color:var(--line)] px-5 py-5">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ConcernColumn title={modeCopy.concernGoodTitle} items={concernColumns.good} tone="green" />
                    <ConcernColumn title={modeCopy.concernRiskTitle} items={concernColumns.risks} tone="red" />
                    <ConcernColumn title={modeCopy.concernQuestionTitle} items={concernColumns.questions} tone="blue" />
                  </div>
                </div>
              ) : null}
            </div>

            <FollowUpPanel
              analysis={analysis}
              question={question}
              onQuestionChange={onQuestionChange}
              onAsk={onAsk}
              status={status}
              canPrepareFollowUp={canPrepareFollowUp}
              canAsk={canAsk}
              followUpHistory={followUpHistory}
            />
          </>
        )}
      </Panel>
    </div>
  );
}

export function Workbench() {
  const [mode, setMode] = useState<AnalysisMode>('competition');
  const [mobileView, setMobileView] = useState<'document' | 'analysis'>('document');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [understandingDraft, setUnderstandingDraft] =
    useState<UnderstandingResult | null>(null);
  const [confirmedUnderstanding, setConfirmedUnderstanding] =
    useState<UnderstandingResult | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [followUpHistory, setFollowUpHistory] = useState<FollowUpTurn[]>([]);
  const [sourceWindow, setSourceWindow] = useState<SourceWindow | null>(null);
  const [question, setQuestion] = useState('');
  const [status, setStatus] = useState<WorkbenchStatus>('idle');
  const [error, setError] = useState('');
  const [activeLayer, setActiveLayer] = useState<'layer1' | 'layer2' | 'layer3'>('layer1');
  const [previewKind, setPreviewKind] = useState<'pdf' | 'text' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const readRequestIdRef = useRef(0);
  const understandRequestIdRef = useRef(0);
  const analyzeRequestIdRef = useRef(0);
  const askRequestIdRef = useRef(0);
  const contextVersionRef = useRef(0);
  const hasDocument = Boolean(fileName);
  const processedWindowLabel = analysis
    ? '分析字数'
    : understandingDraft
      ? '理解字数'
      : '分析字数';
  const sourceWindowActionLabel = analysis ? '分析' : understandingDraft ? '理解确认' : '分析';
  const confirmationState = getUnderstandingConfirmationState({
    hasUnderstandingDraft: Boolean(understandingDraft),
    hasConfirmedUnderstanding: Boolean(confirmedUnderstanding),
  });
  const understandingDraftConfirmable = canConfirmUnderstandingDraft(understandingDraft);
  const availability = useMemo(
    () =>
      getWorkbenchAvailability({
        status,
        hasSourceText: Boolean(sourceText.trim()),
        hasUnderstandingDraft: Boolean(understandingDraft),
        canConfirmUnderstandingDraft: understandingDraftConfirmable,
        hasConfirmedUnderstanding: Boolean(confirmedUnderstanding),
        hasAnalysis: Boolean(analysis),
        hasQuestion: Boolean(question.trim()),
      }),
    [
      analysis,
      confirmedUnderstanding,
      question,
      sourceText,
      status,
      understandingDraft,
      understandingDraftConfirmable,
    ],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function bumpContextVersion() {
    contextVersionRef.current += 1;
    readRequestIdRef.current += 1;
    understandRequestIdRef.current += 1;
    analyzeRequestIdRef.current += 1;
    askRequestIdRef.current += 1;
    return contextVersionRef.current;
  }

  function clearAnalysisState() {
    setSessionId(null);
    setAnalysis(null);
    setFollowUpHistory([]);
    setQuestion('');
    setActiveLayer('layer1');
  }

  function clearUnderstandingState() {
    clearAnalysisState();
    setUnderstandingDraft(null);
    setConfirmedUnderstanding(null);
    setSourceWindow(null);
  }

  function updateUnderstandingDraft(
    updater: (current: UnderstandingResult) => UnderstandingResult,
  ) {
    if (!understandingDraft || status !== 'idle') return;

    const nextDraft = updater(understandingDraft);
    if (nextDraft === understandingDraft) return;

    bumpContextVersion();
    setUnderstandingDraft(nextDraft);
    setError('');

    if (confirmedUnderstanding) {
      setConfirmedUnderstanding(null);
      clearAnalysisState();
    }
  }

  function replaceSourceText(nextSourceText: string) {
    bumpContextVersion();
    clearUnderstandingState();
    setStatus('idle');
    setError('');
    setSourceText(nextSourceText);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    const requestContextVersion = bumpContextVersion();
    const requestId = readRequestIdRef.current;

    const lowerName = file.name.toLowerCase();
    const nextPreviewUrl = lowerName.endsWith('.pdf') ? URL.createObjectURL(file) : null;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setStatus('reading');
    setError('');
    clearUnderstandingState();
    setFileName(file.name);
    setSourceText('');
    setMobileView('document');
    setPreviewKind(lowerName.endsWith('.pdf') ? 'pdf' : 'text');
    setPreviewUrl(nextPreviewUrl);
    setShowEditor(!lowerName.endsWith('.pdf'));

    try {
      const text = trimText(await readFileAsText(file));
      if (
        !shouldApplyAsyncResult({
          requestId,
          latestRequestId: readRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        return;
      }
      setSourceText(text);
      setStatus('idle');
    } catch (err) {
      if (
        shouldApplyAsyncResult({
          requestId,
          latestRequestId: readRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        setStatus('idle');
        setError(err instanceof Error ? err.message : '文件解析失败');
      }
    }
  }

  function handleModeChange(nextMode: AnalysisMode) {
    if (nextMode === mode) return;
    if (!availability.canSwitchMode) return;

    bumpContextVersion();
    setStatus('idle');
    setMode(nextMode);
    clearAnalysisState();
    setError('');
  }

  async function handleUnderstand() {
    if (!fileName) {
      setError('请先上传 BP 文档');
      return;
    }

    if (!sourceText.trim()) {
      setError('请先上传并解析 BP 文档');
      return;
    }

    setStatus('understanding');
    setError('');
    const requestId = ++understandRequestIdRef.current;
    const requestContextVersion = contextVersionRef.current;

    try {
      const result = await understandDocument({
        sourceText: sourceText.trim(),
      });
      if (
        !shouldApplyAsyncResult({
          requestId,
          latestRequestId: understandRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        return;
      }
      clearAnalysisState();
      setUnderstandingDraft(cloneUnderstandingResult(result.understanding));
      setConfirmedUnderstanding(null);
      setSourceWindow(result.sourceWindow);
      setMobileView('analysis');
      setStatus('idle');
    } catch (err) {
      if (
        shouldApplyAsyncResult({
          requestId,
          latestRequestId: understandRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        setStatus('idle');
        setError(err instanceof Error ? err.message : '理解确认失败');
      }
    }
  }

  async function handleAnalyze() {
    if (!fileName) {
      setError('请先上传 BP 文档');
      return;
    }

    if (!sourceText.trim()) {
      setError('请先上传并解析 BP 文档');
      return;
    }

    if (!confirmedUnderstanding) {
      setError('请先确认理解草稿');
      return;
    }

    setStatus('analyzing');
    setError('');
    const requestId = ++analyzeRequestIdRef.current;
    const requestContextVersion = contextVersionRef.current;
    const requestPayload = {
      fileName,
      mode,
      sourceText: sourceText.trim(),
      understanding: confirmedUnderstanding,
    };

    try {
      const result = await analyzeDocument(requestPayload);
      if (
        !shouldApplyAsyncResult({
          requestId,
          latestRequestId: analyzeRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        return;
      }
      setSessionId(result.sessionId);
      setAnalysis(result.analysis);
      setFollowUpHistory([]);
      setSourceWindow(result.sourceWindow);
      setActiveLayer('layer1');
      setMobileView('analysis');
      setStatus('idle');
    } catch (err) {
      if (
        shouldApplyAsyncResult({
          requestId,
          latestRequestId: analyzeRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        setStatus('idle');
        setError(err instanceof Error ? err.message : '分析失败');
      }
    }
  }

  async function handleAsk() {
    if (!sessionId || !analysis || !question.trim()) return;

    const currentQuestion = question.trim();
    setStatus('asking');
    setError('');
    const requestId = ++askRequestIdRef.current;
    const requestContextVersion = contextVersionRef.current;

    try {
      const result = await askFollowUp({
        sessionId,
        question: currentQuestion,
      });
      if (
        !shouldApplyAsyncResult({
          requestId,
          latestRequestId: askRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        return;
      }
      setFollowUpHistory((history) => [
        ...history,
        {
          question: currentQuestion,
          result,
          askedAt: new Date().toISOString(),
        },
      ]);
      setQuestion('');
      setStatus('idle');
      setMobileView('analysis');
    } catch (err) {
      if (
        shouldApplyAsyncResult({
          requestId,
          latestRequestId: askRequestIdRef.current,
          requestContextVersion,
          latestContextVersion: contextVersionRef.current,
        })
      ) {
        setStatus('idle');
        setError(err instanceof Error ? err.message : '追问失败');
      }
    }
  }

  async function handleDownload() {
    if (!analysis || !sessionId || !fileName) return;

    setStatus('downloading');
    setError('');

    try {
      await downloadReport({
        fileName,
        sessionId,
      });
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : '报告导出失败');
    }
  }

  function handleConfirmUnderstanding() {
    if (!understandingDraft || status !== 'idle') return;

    setConfirmedUnderstanding(cloneUnderstandingResult(understandingDraft));
    setError('');
  }

  function handleProjectNameChange(value: string) {
    const nextValue = value;
    updateUnderstandingDraft((current) => {
      if (nextValue === current.projectName) return current;
      return {
        ...current,
        projectName: nextValue,
      };
    });
  }

  function handleSectionSummaryChange(
    key: 'projectPositioning' | 'targetCustomer' | 'productProgress' | 'financingProgress',
    value: string,
  ) {
    const nextValue = value;
    updateUnderstandingDraft((current) => {
      if (nextValue === current[key].summary) return current;
      return {
        ...current,
        [key]: {
          ...current[key],
          summary: nextValue,
        },
      };
    });
  }

  function handleBusinessModelSummaryChange(value: string) {
    const nextValue = value;
    updateUnderstandingDraft((current) => {
      if (nextValue === current.businessModelDiagnosis.summary) return current;
      return {
        ...current,
        businessModelDiagnosis: {
          ...current.businessModelDiagnosis,
          summary: nextValue,
        },
      };
    });
  }

  function handleBusinessModelItemSummaryChange(
    key: UnderstandingResult['businessModelDiagnosis']['items'][number]['key'],
    value: string,
  ) {
    const nextValue = value;
    updateUnderstandingDraft((current) => {
      const nextItems = current.businessModelDiagnosis.items.map((item) =>
        item.key === key && item.summary !== nextValue
          ? {
              ...item,
              summary: nextValue,
            }
          : item,
      );

      const didChange = nextItems.some(
        (item, index) => item !== current.businessModelDiagnosis.items[index],
      );
      if (!didChange) return current;

      return {
        ...current,
        businessModelDiagnosis: {
          ...current.businessModelDiagnosis,
          items: nextItems,
        },
      };
    });
  }

  function handleKeyUnknownsChange(value: string) {
    const nextUnknowns = value
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
    const nextSerialized = nextUnknowns.join('\n');

    updateUnderstandingDraft((current) => {
      if (nextSerialized === current.businessModelDiagnosis.keyUnknowns.join('\n')) {
        return current;
      }

      return {
        ...current,
        businessModelDiagnosis: {
          ...current.businessModelDiagnosis,
          keyUnknowns: nextUnknowns,
        },
      };
    });
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)] text-[color:var(--ink)]">
      <MobileViewTabs value={mobileView} onChange={setMobileView} />

      <div className="mx-auto max-w-[1580px] px-4 py-4 md:px-6 lg:px-8">
        <div className="mb-4 flex flex-col gap-3 rounded-[18px] border border-[color:var(--line)] bg-white px-4 py-4 sm:px-5 lg:gap-4 lg:rounded-[22px] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--brand)] text-base font-bold text-white">BP</div>
            <div className="text-lg font-semibold text-[color:var(--ink)]">BP 评估助手</div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <ModeTabs mode={mode} onChange={handleModeChange} disabled={!availability.canSwitchMode} />
            <div className="flex flex-wrap gap-2">
              <label
                className={cn(
                  'inline-flex items-center gap-2 border border-[color:var(--line)] px-4 py-2.5 text-sm font-medium',
                  availability.canUploadFile
                    ? 'cursor-pointer bg-white text-[color:var(--ink)]'
                    : 'cursor-not-allowed bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
                )}
              >
                <Upload size={15} />
                上传 BP
                <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleFileChange} disabled={!availability.canUploadFile} />
              </label>
              {hasDocument ? (
                <>
                  <button
                    type="button"
                    onClick={handleUnderstand}
                    disabled={!availability.canUnderstand}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition',
                      availability.canUnderstand
                        ? 'border border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--brand)]'
                        : 'border border-[color:var(--line)] bg-white text-[color:var(--ink-muted)]',
                      'disabled:cursor-not-allowed disabled:opacity-100',
                    )}
                  >
                    {status === 'understanding' ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={15} />
                    )}
                    {status === 'understanding'
                      ? getStatusLabel(status)
                      : understandingDraft
                        ? '重新生成理解'
                        : '理解确认'}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmUnderstanding}
                    disabled={!availability.canConfirmUnderstanding}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition',
                      availability.canConfirmUnderstanding
                        ? 'border border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--brand)]'
                        : 'border border-[color:var(--line)] bg-white text-[color:var(--ink-muted)]',
                      'disabled:cursor-not-allowed disabled:opacity-100',
                    )}
                  >
                    <CheckCircle2 size={15} />
                    {confirmationState === 'confirmed' ? '已确认理解' : '确认理解'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={!availability.canAnalyze}
                    className="inline-flex items-center justify-center gap-2 bg-[color:var(--brand)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[color:var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {status === 'analyzing' ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <ArrowRight size={15} />
                    )}
                    {status === 'analyzing'
                      ? getStatusLabel(status)
                      : MODE_COPY[mode].analyzeActionLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!availability.canDownload}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition',
                      availability.canDownload
                        ? 'bg-[color:var(--brand)] text-white hover:bg-[color:var(--brand-strong)]'
                        : 'border border-[color:var(--line)] bg-white text-[color:var(--ink-muted)]',
                      'disabled:cursor-not-allowed disabled:opacity-100',
                    )}
                  >
                    <Download size={15} />
                    下载报告
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {error ? (
          <div className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          </div>
        ) : null}

        {!hasDocument ? (
          <EmptyState onFileChange={handleFileChange} mobileView={mobileView} mode={mode} />
        ) : (
          <div className={WORKBENCH_SPLIT_CLASS}>
            <section className={cn(mobileView !== 'document' ? 'hidden lg:block' : '')}>
              <DocumentPane
                fileName={fileName}
                mode={mode}
                sourceText={sourceText}
                previewKind={previewKind}
                previewUrl={previewUrl}
                showEditor={showEditor}
                onToggleEditor={() => setShowEditor((value) => !value)}
                onSourceChange={replaceSourceText}
                sourceWindow={sourceWindow}
                processedLabel={processedWindowLabel}
                sourceEditable={availability.canEditSource}
              />

              {sourceWindow?.truncatedForAnalysis ? (
                <div className="mt-4 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  本轮{sourceWindowActionLabel}只使用了前 {sourceWindow.analyzedChars} /{' '}
                  {sourceWindow.sourceLength} 字。
                </div>
              ) : null}
            </section>

            <aside className={cn(mobileView !== 'analysis' ? 'hidden lg:block' : '', 'lg:sticky lg:top-4 lg:self-start')}>
              <AnalysisPane
                mode={mode}
                understandingDraft={understandingDraft}
                confirmationState={confirmationState}
                analysis={analysis}
                sourceWindow={sourceWindow}
                activeLayer={activeLayer}
                onActiveLayerChange={setActiveLayer}
                onProjectNameChange={handleProjectNameChange}
                onSectionSummaryChange={handleSectionSummaryChange}
                onBusinessModelSummaryChange={handleBusinessModelSummaryChange}
                onBusinessModelItemSummaryChange={handleBusinessModelItemSummaryChange}
                onKeyUnknownsChange={handleKeyUnknownsChange}
                onConfirmUnderstanding={handleConfirmUnderstanding}
                question={question}
                onQuestionChange={setQuestion}
                onAsk={handleAsk}
                status={status}
                canEditUnderstanding={status === 'idle' && Boolean(understandingDraft)}
                canConfirmUnderstanding={
                  availability.canConfirmUnderstanding &&
                  confirmationState !== 'confirmed'
                }
                canPrepareFollowUp={availability.canPrepareFollowUp}
                canAsk={availability.canAsk}
                followUpHistory={followUpHistory}
              />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
