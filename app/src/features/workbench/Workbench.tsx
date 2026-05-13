import type { ButtonHTMLAttributes, ReactNode } from 'react';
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
  BusinessModelDiagnosisDeep,
  ConsistencyCheck,
  ConsistencyConflict,
  DimensionResult,
  DimensionStatus,
  FollowUpTurn,
  Issue,
  ResilienceRating,
  SourceWindow,
  StakeholderCategory,
  UnderstandingResult,
} from '../../../shared/analysis';
import {
  STAKEHOLDER_CATEGORY_LABEL,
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
  critical: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
  warning: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  suggestion: 'bg-[color:var(--info-soft)] text-[color:var(--info-ink)]',
};

const STATUS_LABEL: Record<DimensionStatus, string> = {
  solid: '扎实',
  partial: '需补强',
  weak: '不足',
  missing: '缺失',
};

const STATUS_TONE: Record<DimensionStatus, string> = {
  solid: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  partial: 'bg-[color:var(--info-soft)] text-[color:var(--info-ink)]',
  weak: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  missing: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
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
  'mx-auto max-w-[840px] border border-[color:var(--line)] bg-white shadow-[0_16px_40px_rgba(18,24,38,0.05)]';

const DOCUMENT_BODY_CLASS =
  'min-h-[500px] px-5 py-6 sm:px-8 sm:py-8 lg:min-h-[620px]';

const PDF_PREVIEW_HEIGHT_CLASS = 'h-[500px] w-full lg:h-[620px]';

const UNDERSTANDING_STATUS_LABEL = {
  clear: '清楚',
  partial: '待确认',
  missing: '缺失',
} as const;

const UNDERSTANDING_STATUS_TONE = {
  clear: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  partial: 'bg-[color:var(--info-soft)] text-[color:var(--info-ink)]',
  missing: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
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
  pending: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  confirmed: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
};

type AnalysisRailTab = 'understanding' | 'overview' | 'details' | 'copilot';
type WorkbenchStageKey = 'upload' | 'understand' | 'confirm' | 'analyze' | 'copilot';

const WORKBENCH_STAGE_COPY: Array<{
  key: WorkbenchStageKey;
  label: string;
}> = [
  { key: 'upload', label: '上传文档' },
  { key: 'understand', label: '理解提取' },
  { key: 'confirm', label: '人工确认' },
  { key: 'analyze', label: '正式分析' },
  { key: 'copilot', label: '追问改稿' },
];

function getCurrentStage(input: {
  hasDocument: boolean;
  hasUnderstandingDraft: boolean;
  hasConfirmedUnderstanding: boolean;
  hasAnalysis: boolean;
}): WorkbenchStageKey {
  if (!input.hasDocument) return 'upload';
  if (!input.hasUnderstandingDraft) return 'understand';
  if (!input.hasConfirmedUnderstanding) return 'confirm';
  if (!input.hasAnalysis) return 'analyze';
  return 'copilot';
}

function StatusBadge({ status }: { status: DimensionStatus }) {
  return (
    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_TONE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const actionButtonBaseClass =
  'inline-flex items-center justify-center gap-2 rounded-[16px] px-4 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--bg)] active:translate-y-px';

function getActionButtonClass(tone: 'primary' | 'secondary' | 'quiet', disabled?: boolean) {
  return cn(
    actionButtonBaseClass,
    tone === 'primary'
      ? 'bg-[color:var(--brand)] text-white shadow-[0_12px_24px_rgba(51,92,153,0.16)] hover:bg-[color:var(--brand-strong)]'
      : tone === 'secondary'
        ? 'border border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--brand)]'
        : 'border border-transparent bg-transparent text-[color:var(--ink-soft)] hover:bg-white hover:text-[color:var(--ink)]',
    disabled &&
      (tone === 'primary'
        ? 'cursor-not-allowed opacity-45'
        : 'cursor-not-allowed border-[color:var(--line)] bg-white text-[color:var(--ink-muted)] opacity-100 hover:border-[color:var(--line)] hover:text-[color:var(--ink-muted)] hover:bg-white'),
  );
}

function ActionButton({
  tone,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone: 'primary' | 'secondary' | 'quiet';
}) {
  return <button {...props} className={cn(getActionButtonClass(tone, props.disabled), className)} />;
}

function StageRail({
  currentStage,
}: {
  currentStage: WorkbenchStageKey;
}) {
  const currentIndex = WORKBENCH_STAGE_COPY.findIndex((item) => item.key === currentStage);

  return (
    <nav className="rounded-[20px] border border-[color:var(--line)] bg-white/92 px-4 py-4 backdrop-blur" aria-label="工作流阶段">
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-3">
        {WORKBENCH_STAGE_COPY.map((stage, index) => {
          const state =
            index < currentIndex ? 'complete' : index === currentIndex ? 'current' : 'upcoming';

          return (
            <li key={stage.key} className="flex min-w-0 items-center gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold',
                      state === 'current'
                        ? 'bg-[color:var(--brand)] text-white shadow-[0_8px_18px_rgba(51,92,153,0.16)]'
                        : state === 'complete'
                          ? 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]'
                          : 'bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
                    )}
                    aria-hidden="true"
                  >
                    {state === 'complete' ? <CheckCircle2 size={14} /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      'truncate text-sm font-medium',
                      state === 'current'
                        ? 'text-[color:var(--ink)]'
                        : state === 'complete'
                          ? 'text-[color:var(--success-ink)]'
                          : 'text-[color:var(--ink-soft)]',
                    )}
                    aria-current={state === 'current' ? 'step' : undefined}
                  >
                    {stage.label}
                  </span>
                </div>
              </div>
              {index < WORKBENCH_STAGE_COPY.length - 1 ? (
                <div className="hidden h-px w-8 bg-[color:var(--line-soft)] sm:block" />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function OutputChecklist({
  items,
  emphasisIndex,
}: {
  items: string[];
  emphasisIndex: number;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div
          key={`${item}-${index}`}
          className={cn(
            'flex items-center gap-3 rounded-[16px] px-3 py-3',
            index === emphasisIndex
              ? 'bg-[color:var(--brand-ghost)] text-[color:var(--ink)] shadow-[inset_0_0_0_1px_var(--line-soft)]'
              : 'bg-[color:var(--surface-subtle)] text-[color:var(--ink-soft)]',
          )}
        >
          <span
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold',
              index === emphasisIndex
                ? 'bg-white text-[color:var(--brand)] shadow-[inset_0_0_0_1px_var(--line-soft)]'
                : 'bg-white text-[color:var(--ink-muted)]',
            )}
          >
            {index + 1}
          </span>
          <span className="text-sm font-medium">{item}</span>
        </div>
      ))}
    </div>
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
    <div
      className="inline-flex w-full rounded-[18px] border border-[color:var(--line)] bg-white p-1 lg:w-auto lg:rounded-2xl"
      role="group"
      aria-label="分析模式"
    >
      {(['competition', 'investment'] as AnalysisMode[]).map((item) => {
        const active = item === mode;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            disabled={disabled}
            aria-pressed={active}
            className={cn(
              'flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 lg:flex-none',
              active
                ? 'bg-[color:var(--brand-ghost)] text-[color:var(--brand-strong)] shadow-[inset_0_0_0_1px_var(--line-soft)]'
                : 'text-[color:var(--ink-soft)] hover:text-[color:var(--ink)]',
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
      <div className="mx-auto flex max-w-[1580px] items-end gap-5 px-4 md:px-6" role="tablist" aria-label="移动视图">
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
              role="tab"
              aria-selected={active}
              className={cn(
                'relative -mb-px border-b-2 px-1 py-3 text-sm font-medium transition',
                active
                  ? 'border-[color:var(--brand)] text-[color:var(--ink)]'
                  : 'border-transparent text-[color:var(--ink-soft)]',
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
              active ? 'bg-[color:var(--brand-ghost)]' : 'bg-white',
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
  name,
  ariaLabel,
  rows = 3,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  name: string;
  ariaLabel: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      readOnly={disabled}
      name={name}
      aria-label={ariaLabel}
      autoComplete="off"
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
  fieldName,
  rows = 3,
}: {
  title: string;
  summary: string;
  onSummaryChange: (value: string) => void;
  disabled: boolean;
  fieldName: string;
  rows?: number;
}) {
  return (
    <div className="border border-[color:var(--line)] bg-white px-4 py-4">
      <label className="text-sm font-semibold text-[color:var(--ink)]">{title}</label>
      <UnderstandingTextArea
        value={summary}
        onChange={onSummaryChange}
        disabled={disabled}
        name={fieldName}
        ariaLabel={title}
        rows={rows}
      />
    </div>
  );
}

function UnderstandingReadBlock({
  title,
  summary,
}: {
  title: string;
  summary: string;
}) {
  return (
    <div className="rounded-[18px] bg-white px-4 py-4 shadow-[inset_0_0_0_1px_var(--line-soft)]">
      <div className="text-sm font-semibold text-[color:var(--ink)]">{title}</div>
      <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{summary}</p>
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
  isEditing,
  canToggleEdit,
  canConfirm,
  onStartEditing,
  onStopEditing,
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
  isEditing: boolean;
  canToggleEdit: boolean;
  canConfirm: boolean;
  onStartEditing: () => void;
  onStopEditing: () => void;
}) {
  return (
    <div className="space-y-4 px-5 py-5">
      <div className="rounded-[18px] border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-[color:var(--ink)]">理解确认</div>
          </div>
          <div className="flex items-center gap-2">
            <UnderstandingConfirmationBadge state={confirmationState} />
            <button
              type="button"
              onClick={isEditing ? onStopEditing : onStartEditing}
              disabled={!canToggleEdit}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition',
                canToggleEdit
                  ? 'border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--brand)]'
                  : 'border-[color:var(--line)] bg-white text-[color:var(--ink-muted)]',
                'disabled:cursor-not-allowed',
              )}
            >
              {isEditing ? '收起编辑' : '编辑理解'}
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_120px]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
              项目名称
            </div>
            {isEditing ? (
              <input
                value={understandingDraft.projectName}
                onChange={(event) => onProjectNameChange(event.target.value)}
                readOnly={!canToggleEdit}
                name="projectName"
                aria-label="项目名称"
                autoComplete="off"
                className={cn(
                  'mt-2 w-full border border-[color:var(--line)] px-3 py-3 text-base font-semibold text-[color:var(--ink)] outline-none transition',
                  canToggleEdit
                    ? 'bg-white focus:border-[color:var(--brand)]'
                    : 'cursor-not-allowed bg-[color:var(--surface-subtle)] text-[color:var(--ink-muted)]',
                )}
              />
            ) : (
              <div className="mt-2 text-lg font-semibold text-[color:var(--ink)]">
                {understandingDraft.projectName}
              </div>
            )}
          </div>
          {sourceWindow ? (
            <div className="rounded-[14px] border border-[color:var(--line)] bg-white px-3 py-3 text-right">
              <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
                输入窗口
              </div>
              <div className="mt-2 text-lg font-semibold text-[color:var(--ink)]">
                {sourceWindow.analyzedChars}
              </div>
              <div className="text-xs text-[color:var(--ink-muted)]">
                / {sourceWindow.sourceLength}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {isEditing ? (
          <>
            <UnderstandingBlock
              title="项目定位"
              summary={understandingDraft.projectPositioning.summary}
              onSummaryChange={(value) => onSectionSummaryChange('projectPositioning', value)}
              disabled={!canToggleEdit}
              fieldName="projectPositioning"
              rows={5}
            />
            <UnderstandingBlock
              title="目标对象"
              summary={understandingDraft.targetCustomer.summary}
              onSummaryChange={(value) => onSectionSummaryChange('targetCustomer', value)}
              disabled={!canToggleEdit}
              fieldName="targetCustomer"
              rows={5}
            />
            <UnderstandingBlock
              title="产品进展"
              summary={understandingDraft.productProgress.summary}
              onSummaryChange={(value) => onSectionSummaryChange('productProgress', value)}
              disabled={!canToggleEdit}
              fieldName="productProgress"
              rows={5}
            />
            <UnderstandingBlock
              title="融资进展"
              summary={understandingDraft.financingProgress.summary}
              onSummaryChange={(value) => onSectionSummaryChange('financingProgress', value)}
              disabled={!canToggleEdit}
              fieldName="financingProgress"
              rows={5}
            />
          </>
        ) : (
          <>
            <UnderstandingReadBlock
              title="项目定位"
              summary={understandingDraft.projectPositioning.summary}
            />
            <UnderstandingReadBlock
              title="目标对象"
              summary={understandingDraft.targetCustomer.summary}
            />
            <UnderstandingReadBlock
              title="产品进展"
              summary={understandingDraft.productProgress.summary}
            />
            <UnderstandingReadBlock
              title="融资进展"
              summary={understandingDraft.financingProgress.summary}
            />
          </>
        )}
      </div>

      <div className="rounded-[20px] bg-white px-5 py-4 shadow-[inset_0_0_0_1px_var(--line-soft)]">
        <div className="text-sm font-semibold text-[color:var(--ink)]">六问结构</div>
        {isEditing ? (
          <UnderstandingTextArea
            value={understandingDraft.businessModelDiagnosis.summary}
            onChange={onBusinessModelSummaryChange}
            disabled={!canToggleEdit}
            name="businessModelSummary"
            ariaLabel="六问结构总览"
            rows={4}
          />
        ) : (
          <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">
            {understandingDraft.businessModelDiagnosis.summary}
          </p>
        )}
        <div className="mt-4 space-y-3">
          {understandingDraft.businessModelDiagnosis.items.map((item) => (
            <div
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-[16px] bg-[color:var(--surface-subtle)] px-4 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
                {isEditing ? (
                  <UnderstandingTextArea
                    value={item.summary}
                    onChange={(value) =>
                      onBusinessModelItemSummaryChange(item.key, value)
                    }
                    disabled={!canToggleEdit}
                    name={item.key}
                    ariaLabel={item.label}
                  />
                ) : (
                  <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{item.summary}</p>
                )}
              </div>
              <UnderstandingStatusBadge status={item.status} />
            </div>
          ))}
        </div>

        <div className="mt-4 border-t border-[color:var(--line)] pt-4">
          <div className="text-sm font-semibold text-[color:var(--ink)]">待确认信息</div>
          {isEditing ? (
            <UnderstandingTextArea
              value={understandingDraft.businessModelDiagnosis.keyUnknowns.join('\n')}
              onChange={onKeyUnknownsChange}
              disabled={!canToggleEdit}
              name="keyUnknowns"
              ariaLabel="待确认信息"
              rows={4}
            />
          ) : (
            <div className="mt-3 space-y-2">
              {understandingDraft.businessModelDiagnosis.keyUnknowns.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="flex items-start gap-3 text-sm leading-6 text-[color:var(--ink-soft)]"
                >
                  <span className="mt-[5px] text-[10px] text-[color:var(--warning-ink)]">●</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-[18px] border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-4">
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

function RailTabButton({
  label,
  active,
  disabled,
  controls,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  controls: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      role="tab"
      aria-selected={active}
      aria-controls={controls}
      className={cn(
        'border-b-2 px-3 py-2 text-sm font-medium transition',
        active
          ? 'border-[color:var(--brand)] text-[color:var(--ink)]'
          : 'border-transparent text-[color:var(--ink-soft)] hover:text-[color:var(--ink)]',
        disabled && 'cursor-not-allowed text-[color:var(--ink-muted)] opacity-55 hover:text-[color:var(--ink-muted)]',
      )}
    >
      {label}
    </button>
  );
}

function RailPlaceholder({
  title,
  body,
}: {
  title: string;
  body?: string;
}) {
  return (
    <div className="px-5 py-5">
      <div className="rounded-[18px] border border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-5 py-5">
        <div className="text-base font-semibold text-[color:var(--ink)]">{title}</div>
        {body ? (
          <div className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{body}</div>
        ) : null}
      </div>
    </div>
  );
}

function PendingOverview({
  mode,
  confirmationState,
}: {
  mode: AnalysisMode;
  confirmationState: UnderstandingConfirmationState;
}) {
  const modeCopy = MODE_COPY[mode];
  const ready = confirmationState === 'confirmed';

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <OverviewMetric label="理解状态" value={ready ? '已确认' : '待确认'} />
        <OverviewMetric
          label="下一步"
          value={ready ? modeCopy.analyzeActionLabel : '确认理解'}
          tone="brand"
        />
        <OverviewMetric label="输出项" value={String(modeCopy.pendingSections.length)} />
      </div>

      <div className="rounded-[20px] bg-white px-5 py-5 shadow-[inset_0_0_0_1px_var(--line-soft)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="text-lg font-semibold text-[color:var(--ink)]">输出结构</div>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', modeCopy.badgeTone)}>
            {modeCopy.focus}
          </span>
        </div>
        <OutputChecklist items={modeCopy.pendingSections} emphasisIndex={ready ? 1 : 0} />
      </div>

      <div className="rounded-[20px] bg-[color:var(--surface-subtle)] px-5 py-5 shadow-[inset_0_0_0_1px_var(--line-soft)]">
        <div className="text-base font-semibold text-[color:var(--ink)]">
          {ready ? '理解已经冻结，下一步直接进入正式分析。' : '先确认理解，再打开正式分析。'}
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
        <div className="rounded-full bg-[color:var(--brand-ghost)] px-2 py-0.5 text-xs font-semibold text-[color:var(--brand-strong)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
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

function PriorityActionList({
  issues,
  rewriteActions,
}: {
  issues: Issue[];
  rewriteActions: AnalysisResult['overall']['rewriteSuggestions'];
}) {
  return (
    <div className="overflow-hidden rounded-[20px] bg-white shadow-[inset_0_0_0_1px_var(--line-soft)]">
      <div className="border-b border-[color:var(--line)] px-4 py-3 text-sm font-semibold text-[color:var(--ink)]">
        优先处理顺序
      </div>
      <div className="cv-auto">
        {issues.map((item, index) => (
          <div key={`${item.title}-${index}`} className="border-t border-[color:var(--line-soft)] px-4 py-4 first:border-t-0">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-[color:var(--brand-ghost)] px-2 py-0.5 text-xs font-semibold text-[color:var(--brand-strong)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                {index + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-sm font-semibold text-[color:var(--ink)]">{item.title}</div>
                  <div className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', severityTone[item.severity])}>
                    {severityLabel(item.severity)}
                  </div>
                </div>
                <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{item.suggestion}</p>
                {rewriteActions[index] ? (
                  <p className="mt-2 text-sm leading-6 text-[color:var(--ink)]">
                    <span className="text-[color:var(--ink-muted)]">下一步：</span>
                    {rewriteActions[index]?.action}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ))}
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
          <p className="mt-2 text-sm leading-6 text-[color:var(--ink)]">
            <span className="text-[color:var(--ink-muted)]">建议：</span>
            {item.suggestion}
          </p>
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
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-semibold',
                item.isConsistent
                  ? 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]'
                  : 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
              )}
            >
              {item.isConsistent ? '一致' : '存在张力'}
            </span>
          </div>
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">{item.summary}</p>
        </div>
      ))}

      {conflicts.length ? (
        <div className="border-t border-[color:var(--line)] bg-[color:var(--warning-soft)]/80 px-5 py-4">
          <div className="space-y-3">
            {conflicts.map((item, index) => (
              <div key={`${item.title}-${index}`}>
                <div className="text-sm font-semibold text-[color:var(--warning-ink)]">{item.title}</div>
                <p className="mt-1 text-sm leading-6 text-[color:var(--warning-ink)]">{item.detail}</p>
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
    tone === 'green'
      ? 'text-[color:var(--success-ink)]'
      : tone === 'red'
        ? 'text-[color:var(--danger-ink)]'
        : 'text-[color:var(--brand)]';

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
  embedded = false,
}: {
  analysis: AnalysisResult;
  question: string;
  onQuestionChange: (value: string) => void;
  onAsk: () => void;
  status: WorkbenchStatus;
  canPrepareFollowUp: boolean;
  canAsk: boolean;
  followUpHistory: FollowUpTurn[];
  embedded?: boolean;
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
    <div className={cn(!embedded && 'border-t border-[color:var(--line)]')}>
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
            <span className="font-semibold text-[color:var(--brand-strong)]">{index + 1}</span>
            <span>{item}</span>
          </button>
        ))}

        <textarea
          value={question}
          onChange={(event) => onQuestionChange(event.target.value)}
          placeholder={placeholder}
          readOnly={!canEditQuestion}
          aria-label="追问输入"
          name="followUpQuestion"
          autoComplete="off"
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
          <div className="cv-auto space-y-4">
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

function OverviewMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'brand';
}) {
  return (
    <dl
      className={cn(
        'rounded-[18px] px-4 py-4 shadow-[inset_0_0_0_1px_var(--line-soft)]',
        tone === 'brand' ? 'bg-[color:var(--brand-ghost)]' : 'bg-white/92',
      )}
    >
      <dt className="text-[11px] uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">
        {label}
      </dt>
      <dd className="mt-2 text-xl font-semibold tracking-tight tabular-nums text-[color:var(--ink)]">
        {value}
      </dd>
    </dl>
  );
}

// ---------------------------------------------------------------------------
// Business model deep analysis UI components
// ---------------------------------------------------------------------------

const STAKEHOLDER_CATEGORY_TONE: Record<StakeholderCategory, string> = {
  endUser: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  supplier: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  channelPlatform: 'bg-[color:var(--info-soft)] text-[color:var(--info-ink)]',
  capital: 'bg-[color:var(--brand-ghost)] text-[color:var(--brand-strong)]',
  partner: 'bg-[color:var(--surface-subtle)] text-[color:var(--ink)]',
  regulator: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
};

const EDGE_STATUS_TONE: Record<string, string> = {
  defined: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  partial: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  undefined: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
};

const ELEMENT_STATUS_TONE: Record<string, string> = {
  aligned: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  partial: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  rupture: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
};

const ELEMENT_STATUS_LABEL: Record<string, string> = {
  aligned: '支撑',
  partial: '部分',
  rupture: '断裂',
};

const RESILIENCE_RATING_TONE: Record<ResilienceRating, string> = {
  strong: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
  moderate: 'bg-[color:var(--info-soft)] text-[color:var(--info-ink)]',
  weak: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
  absent: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
};

const RESILIENCE_RATING_LABEL: Record<ResilienceRating, string> = {
  strong: '强',
  moderate: '中',
  weak: '弱',
  absent: '缺失',
};

const TRANSACTION_ELEMENT_LABELS: Record<string, string> = {
  subject: '交易主体',
  content: '交易内容',
  modeAndPricing: '定价方式',
  valueDistribution: '收益分配',
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 text-sm font-semibold text-[color:var(--ink)]">{children}</div>
  );
}

function StakeholderMapPanel({ data }: { data: BusinessModelDiagnosisDeep['stakeholderMap'] }) {
  return (
    <div className="space-y-3">
      <SectionTitle>Step 1 — 利益相关者全图</SectionTitle>
      <div className="space-y-2">
        {data.identified.map((node, i) => (
          <div
            key={`${node.category}-${i}`}
            className="flex items-start gap-2 rounded-[14px] border border-[color:var(--line-soft)] bg-white px-3 py-2.5"
          >
            <span className={cn('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', STAKEHOLDER_CATEGORY_TONE[node.category])}>
              {STAKEHOLDER_CATEGORY_LABEL[node.category]}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-[color:var(--ink)]">{node.name}</span>
                {!node.isExplicit && (
                  <span className="rounded-full bg-[color:var(--surface-subtle)] px-1.5 py-0.5 text-[10px] text-[color:var(--ink-muted)]">隐性</span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-5 text-[color:var(--ink-soft)]">{node.note}</p>
            </div>
          </div>
        ))}
      </div>
      {data.missingNodes.length > 0 && (
        <div className="rounded-[14px] border border-[color:var(--danger-soft)] bg-[color:var(--danger-soft)]/30 px-3 py-2.5">
          <div className="mb-1.5 text-xs font-semibold text-[color:var(--danger-ink)]">BP 遗漏节点</div>
          <div className="space-y-1">
            {data.missingNodes.map((node, i) => (
              <div key={`missing-${i}`} className="flex items-start gap-2 text-xs text-[color:var(--ink-soft)]">
                <span className={cn('mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 font-semibold', STAKEHOLDER_CATEGORY_TONE[node.category])}>
                  {STAKEHOLDER_CATEGORY_LABEL[node.category]}
                </span>
                <span className="leading-5">{node.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TransactionEdgesPanel({ edges }: { edges: BusinessModelDiagnosisDeep['transactionEdges'] }) {
  return (
    <div className="space-y-3">
      <SectionTitle>Step 2 — 交易边四要素拆解</SectionTitle>
      <div className="space-y-3">
        {edges.map((edge, i) => (
          <div key={`edge-${i}`} className="rounded-[14px] border border-[color:var(--line-soft)] bg-white px-3 py-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-semibold text-[color:var(--ink)]">↔ {edge.counterparty}</span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', EDGE_STATUS_TONE[edge.edgeStatus])}>
                {edge.edgeStatus === 'defined' ? '已定义' : edge.edgeStatus === 'partial' ? '部分定义' : '未定义'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['subject', 'content', 'modeAndPricing', 'valueDistribution'] as const).map((key) => {
                const el = edge[key];
                return (
                  <div key={key} className="rounded-[10px] bg-[color:var(--surface-subtle)] px-2.5 py-2">
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[10px] font-semibold text-[color:var(--ink-muted)]">{TRANSACTION_ELEMENT_LABELS[key]}</span>
                      <span className={cn(
                        'rounded-full px-1.5 py-0.5 text-[9px] font-semibold',
                        el.status === 'clear' ? 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]'
                        : el.status === 'partial' ? 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]'
                        : 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
                      )}>
                        {el.status === 'clear' ? '清楚' : el.status === 'partial' ? '部分' : '未定义'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-4 text-[color:var(--ink-soft)]">{el.content}</p>
                  </div>
                );
              })}
            </div>
            {edge.note ? (
              <p className="mt-2 text-[11px] leading-4 text-[color:var(--danger-ink)]">{edge.note}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function SixElementPanel({ data }: { data: BusinessModelDiagnosisDeep['sixElementConsistency'] }) {
  const OVERALL_LABEL: Record<string, string> = {
    coherent: '整体自洽',
    fragmented: '局部断裂',
    broken: '严重不自洽',
  };
  const OVERALL_TONE: Record<string, string> = {
    coherent: 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]',
    fragmented: 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]',
    broken: 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]',
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SectionTitle>Step 3 — 六要素一致性</SectionTitle>
        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', OVERALL_TONE[data.overallStatus])}>
          {OVERALL_LABEL[data.overallStatus]}
        </span>
      </div>
      <div className="space-y-1.5">
        {data.elements.map((el) => (
          <div key={el.key} className="flex items-start gap-2 rounded-[12px] border border-[color:var(--line-soft)] bg-white px-3 py-2">
            <span className={cn('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', ELEMENT_STATUS_TONE[el.status])}>
              {ELEMENT_STATUS_LABEL[el.status]}
            </span>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[color:var(--ink)]">{el.label}</span>
              <p className="mt-0.5 text-xs leading-5 text-[color:var(--ink-soft)]">{el.summary}</p>
            </div>
          </div>
        ))}
      </div>
      {data.ruptures.length > 0 && (
        <div className="rounded-[12px] border border-[color:var(--danger-soft)] bg-[color:var(--danger-soft)]/30 px-3 py-2.5 space-y-1.5">
          <div className="text-xs font-semibold text-[color:var(--danger-ink)]">断裂点</div>
          {data.ruptures.map((r, i) => (
            <p key={i} className="text-xs leading-5 text-[color:var(--ink-soft)]">{r.description}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function ResiliencePanel({ data }: { data: BusinessModelDiagnosisDeep['resilienceDiagnosis'] }) {
  return (
    <div className="space-y-3">
      <SectionTitle>Step 4 — 韧性五项诊断</SectionTitle>
      <div className="space-y-2">
        {data.items.map((item) => (
          <div key={item.key} className="flex items-start gap-2 rounded-[12px] border border-[color:var(--line-soft)] bg-white px-3 py-2.5">
            <span className={cn('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', RESILIENCE_RATING_TONE[item.rating])}>
              {RESILIENCE_RATING_LABEL[item.rating]}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[color:var(--ink)]">{item.label}</div>
              <p className="mt-0.5 text-xs leading-5 text-[color:var(--ink-soft)]">{item.conclusion}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BusinessModelDeepPanel({ bmd }: { bmd: BusinessModelDiagnosisDeep }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[20px] bg-white shadow-[inset_0_0_0_1px_var(--line-soft)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div>
          <span className="text-sm font-semibold text-[color:var(--ink)]">商业模式深度诊断</span>
          <span className="ml-2 text-xs text-[color:var(--ink-muted)]">利益相关者 · 交易边 · 六要素 · 韧性</span>
        </div>
        <span className="text-[color:var(--ink-muted)]">
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </button>
      {open && (
        <div className="border-t border-[color:var(--line-soft)] px-5 pb-5 pt-4 space-y-6">
          <StakeholderMapPanel data={bmd.stakeholderMap} />
          <TransactionEdgesPanel edges={bmd.transactionEdges} />
          <SixElementPanel data={bmd.sixElementConsistency} />
          <ResiliencePanel data={bmd.resilienceDiagnosis} />
        </div>
      )}
    </div>
  );
}

function OverviewTab({
  mode,
  analysis,
  onShowDetails,
  onShowCopilot,
}: {
  mode: AnalysisMode;
  analysis: AnalysisResult;
  onShowDetails: () => void;
  onShowCopilot: () => void;
}) {
  const modeCopy = MODE_COPY[mode];
  const priorityIssues = analysis.overall.topIssues.slice(0, 3);
  const rewriteActions = analysis.overall.rewriteSuggestions.slice(0, 3);
  const strongestDimension = [...analysis.layer2.dimensions].sort(
    (a, b) => STATUS_ORDER[b.status] - STATUS_ORDER[a.status],
  )[0];

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <OverviewMetric label="理解状态" value="已确认" />
        <OverviewMetric label="问题数量" value={String(analysis.overall.topIssues.length)} />
        <OverviewMetric label="追问建议" value={String(analysis.overall.followUpQuestions.length)} tone="brand" />
      </div>

      <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(247,250,255,0.98)_0%,rgba(255,255,255,0.98)_72%,rgba(238,244,252,0.96)_100%)] px-5 py-5 shadow-[inset_0_0_0_1px_rgba(213,222,234,0.92)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xl font-semibold tracking-tight text-[color:var(--ink)]">{modeCopy.title}</span>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', modeCopy.badgeTone)}>
            {modeCopy.focus}
          </span>
        </div>
        <div className="mt-4 text-2xl font-semibold tracking-tight text-[color:var(--ink)]">
          {analysis.oneLineVerdict}
        </div>
        <p className="mt-3 text-sm leading-7 text-[color:var(--ink-soft)]">
          {analysis.overall.scenarioVerdict}
        </p>
        {strongestDimension ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
              <span className="font-semibold text-[color:var(--ink)]">当前最强支点</span>
              <span>{strongestDimension.label}</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
              <span className="font-semibold text-[color:var(--ink)]">改稿动作</span>
              <span className="tabular-nums">{analysis.overall.rewriteSuggestions.length}</span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-[20px] bg-white px-5 py-5 shadow-[inset_0_0_0_1px_var(--line-soft)]">
        <div className="mb-1 text-lg font-semibold text-[color:var(--ink)]">{modeCopy.summaryLabel}</div>
        <div className="mt-4">
          <DimensionOverview dimensions={analysis.layer2.dimensions} />
        </div>
      </div>

      <BusinessModelDeepPanel bmd={analysis.layer2.businessModelDiagnosis} />

      <PriorityActionList issues={priorityIssues} rewriteActions={rewriteActions} />

      <div className="flex flex-wrap gap-2">
        <ActionButton
          type="button"
          onClick={onShowDetails}
          tone="secondary"
        >
          查看完整诊断
          <ArrowRight size={14} />
        </ActionButton>
        <ActionButton
          type="button"
          onClick={onShowCopilot}
          tone="quiet"
        >
          去追问
          <MessageSquareMore size={14} />
        </ActionButton>
      </div>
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

  return (
    <div className={WORKBENCH_SPLIT_CLASS}>
      <Panel className={cn('overflow-hidden rounded-[20px] lg:rounded-[24px]', mobileView !== 'document' ? 'hidden lg:block' : '')}>
        <div className="border-b border-[color:var(--line)] px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-[color:var(--ink)]">BP 文档</div>
            <div className="text-sm text-[color:var(--ink-muted)]">等待上传</div>
          </div>
        </div>

        <div className="border-b border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-4 py-4 sm:px-6 sm:py-6">
          <div className={DOCUMENT_FRAME_CLASS}>
            <div className="border-b border-[color:var(--line)] px-5 py-3 text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
              原文预览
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
                    <div className="h-56 bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2f8_100%)]" />
                    <div className="grid gap-4">
                      <div className="h-[120px] bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2f8_100%)]" />
                      <div className="h-[120px] bg-[linear-gradient(180deg,#f7f9fc_0%,#edf2f8_100%)]" />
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
          <div className="border-b border-[color:var(--line)] px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-xl font-semibold text-[color:var(--ink)]">工作台</div>
              <span className="rounded-full bg-[color:var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[color:var(--ink-muted)]">
                等待文档
              </span>
            </div>
          </div>
          <div className="space-y-5 px-5 py-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <OverviewMetric label="当前阶段" value="待上传" />
              <OverviewMetric label="下一步" value="上传 BP" tone="brand" />
              <OverviewMetric label="当前模式" value={modeCopy.title} />
            </div>

            <div className="rounded-[20px] bg-white px-5 py-5 shadow-[inset_0_0_0_1px_var(--line-soft)]">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="text-lg font-semibold text-[color:var(--ink)]">输出结构</div>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', modeCopy.badgeTone)}>
                  {modeCopy.focus}
                </span>
              </div>
              <OutputChecklist items={modeCopy.pendingSections} emphasisIndex={0} />
            </div>

            <div className="rounded-[20px] bg-[color:var(--surface-subtle)] px-5 py-5 shadow-[inset_0_0_0_1px_var(--line-soft)]">
              <div className="text-sm font-semibold text-[color:var(--ink)]">当前模式</div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[color:var(--ink-soft)]">
                {(['competition', 'investment'] as AnalysisMode[]).map((m) => (
                  <span
                    key={m}
                    className={cn(
                      'rounded-full px-2.5 py-1 font-medium',
                      m === mode ? MODE_COPY[m].badgeTone : 'bg-white text-[color:var(--ink)] shadow-[inset_0_0_0_1px_var(--line-soft)]',
                    )}
                  >
                    {MODE_COPY[m].title}
                  </span>
                ))}
              </div>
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

      <div className="border-b border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-4 py-4 sm:px-6 sm:py-6">
        <div className={DOCUMENT_FRAME_CLASS}>
          <div className="border-b border-[color:var(--line)] px-5 py-3 text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
            原文预览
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
                  <h2 className="mt-2 text-[22px] font-semibold tracking-tight text-[color:var(--ink)] sm:text-[26px]">{section.heading}</h2>
                  <p className="mt-3 whitespace-pre-wrap text-[14px] leading-7 text-[color:var(--ink-soft)]">{section.body}</p>
                </section>
              ))}
            </article>
          )}
        </div>
      </div>

      <div className="grid gap-3 border-b border-[color:var(--line)] px-5 py-3 sm:grid-cols-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">字符数</div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-[color:var(--ink)]">{deferredText.length}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">场景模式</div>
          <div className="mt-1 text-lg font-semibold text-[color:var(--ink)]">{MODE_COPY[mode].title}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
            {processedLabel}
          </div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-[color:var(--ink)]">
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
            aria-label="文档文本"
            name="sourceText"
            autoComplete="off"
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
  isUnderstandingEditing,
  canToggleUnderstandingEdit,
  onStartUnderstandingEdit,
  onStopUnderstandingEdit,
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
  isUnderstandingEditing: boolean;
  canToggleUnderstandingEdit: boolean;
  onStartUnderstandingEdit: () => void;
  onStopUnderstandingEdit: () => void;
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
  const [activeRailTab, setActiveRailTab] = useState<AnalysisRailTab>('overview');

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

  useEffect(() => {
    if (analysis) {
      setActiveRailTab('overview');
      return;
    }
    if (understandingDraft) {
      setActiveRailTab(
        confirmationState === 'confirmed' && !isUnderstandingEditing
          ? 'overview'
          : 'understanding',
      );
      return;
    }
    setActiveRailTab('overview');
  }, [analysis, confirmationState, isUnderstandingEditing, understandingDraft]);

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden rounded-[20px] lg:flex lg:max-h-[calc(100vh-1rem)] lg:min-h-[760px] lg:flex-col lg:rounded-[24px]">
        <div className="border-b border-[color:var(--line)] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-semibold text-[color:var(--ink)]">
                  {analysis ? modeCopy.title : understandingDraft ? '理解工作台' : '工作台'}
                </span>
                {analysis ? (
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', modeCopy.badgeTone)}>
                    {modeCopy.focus}
                  </span>
                ) : null}
                {understandingDraft ? (
                    <UnderstandingConfirmationBadge state={confirmationState} />
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {analysis ? (
                  <>
                    <span className="rounded-full bg-[color:var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[color:var(--ink)]">
                      {analysis.oneLineVerdict}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                      问题 {analysis.overall.topIssues.length}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                      追问 {analysis.overall.followUpQuestions.length}
                    </span>
                  </>
                ) : understandingDraft ? (
                  <span className="rounded-full bg-[color:var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[color:var(--ink)]">
                    {confirmationState === 'confirmed' ? '理解已确认' : '等待人工确认'}
                  </span>
                ) : (
                  <span className="rounded-full bg-[color:var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[color:var(--ink)]">
                    等待上传文档
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-[color:var(--line)] bg-[color:var(--surface-subtle)] px-3 py-3">
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-4" role="tablist" aria-label="分析工作台">
            <RailTabButton
              label="理解"
              active={activeRailTab === 'understanding'}
              disabled={!understandingDraft}
              controls="rail-panel-understanding"
              onClick={() => setActiveRailTab('understanding')}
            />
            <RailTabButton
              label="结论"
              active={activeRailTab === 'overview'}
              controls="rail-panel-overview"
              onClick={() => setActiveRailTab('overview')}
            />
            <RailTabButton
              label="明细"
              active={activeRailTab === 'details'}
              disabled={!analysis}
              controls="rail-panel-details"
              onClick={() => setActiveRailTab('details')}
            />
            <RailTabButton
              label="追问"
              active={activeRailTab === 'copilot'}
              disabled={!analysis}
              controls="rail-panel-copilot"
              onClick={() => setActiveRailTab('copilot')}
            />
          </div>
        </div>

        <div className="min-h-0 lg:flex-1 lg:overflow-y-auto">
          {activeRailTab === 'understanding' ? (
            <div id="rail-panel-understanding" role="tabpanel" className="panel-entrance">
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
                isEditing={isUnderstandingEditing}
                canToggleEdit={canToggleUnderstandingEdit}
                canConfirm={canConfirmUnderstanding}
                onStartEditing={onStartUnderstandingEdit}
                onStopEditing={onStopUnderstandingEdit}
              />
            ) : (
              <RailPlaceholder
                title="先生成理解草稿"
                body="生成后这里会进入可确认状态。"
              />
            )}
            </div>
          ) : null}

          {activeRailTab === 'overview' ? (
            <div id="rail-panel-overview" role="tabpanel" className="panel-entrance">
            {analysis ? (
              <OverviewTab
                mode={mode}
                analysis={analysis}
                onShowDetails={() => setActiveRailTab('details')}
                onShowCopilot={() => setActiveRailTab('copilot')}
              />
            ) : understandingDraft ? (
              <PendingOverview mode={mode} confirmationState={confirmationState} />
            ) : (
              <RailPlaceholder
                title="等待理解确认"
                body="先生成理解草稿，再确认后进入正式分析。"
              />
            )}
            </div>
          ) : null}

          {activeRailTab === 'details' ? (
            <div id="rail-panel-details" role="tabpanel" className="panel-entrance">
            {analysis ? (
              <>
                <div className="border-b border-[color:var(--line)] px-5 py-4">
                  <div className="text-lg font-semibold text-[color:var(--ink)]">完整诊断明细</div>
                </div>

                <div className="border-b border-[color:var(--line)]">
                  <div className="px-5 py-4 text-lg font-semibold text-[color:var(--ink)]">批注与建议</div>
                  <div className="cv-auto">
                    {analysis.overall.topIssues.map((item, index) => (
                      <div key={`${item.title}-${index}`}>
                        <IssueRow item={item} index={index} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[color:var(--line)]">
                  <div className="px-5 py-4 text-lg font-semibold text-[color:var(--ink)]">
                    {modeCopy.rewriteTitle}
                  </div>
                  <div className="cv-auto">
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
                    <span className="text-[color:var(--ink-muted)]">
                      {showLayerDetails ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </button>
                  {showLayerDetails ? (
                    <div className="border-t border-[color:var(--line)]">
                      <LayerTabs activeLayer={activeLayer} analysis={analysis} onChange={onActiveLayerChange} />
                      <div className="px-5 py-4">
                        <div className="text-sm font-semibold text-[color:var(--ink)]">
                          {activeLayer === 'layer3' ? modeCopy.layer3Title : LAYER_COPY[activeLayer].title}
                        </div>
                        <div className="mt-1 text-xs text-[color:var(--ink-muted)]">
                          {LAYER_COPY[activeLayer].detail}
                        </div>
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
                      <span className="text-[color:var(--ink-muted)]">
                        {showRisks ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </button>
                    {showRisks ? (
                      <div className="border-t border-[color:var(--line)]">
                        <div className="bg-[color:var(--surface-subtle)] px-5 py-4">
                          <div className="text-sm font-semibold text-[color:var(--ink)]">阻断提示</div>
                          <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">
                            {analysis.layer1.blockerNote}
                          </p>
                        </div>
                        <div className="px-5 py-4">
                          <div className="space-y-3">
                            {analysis.layer1.missingItems.map((item, index) => (
                              <div
                                key={`${item.label}-${index}`}
                                className="flex items-start justify-between gap-3 border-b border-[color:var(--line-soft)] pb-3 last:border-b-0 last:pb-0"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-medium text-[color:var(--ink)]">{item.label}</div>
                                  <div className="mt-1 text-sm leading-6 text-[color:var(--ink-soft)]">{item.detail}</div>
                                </div>
                                {item.present ? (
                                  <CheckCircle2 size={16} className="mt-1 shrink-0 text-[color:var(--success-ink)]" />
                                ) : (
                                  <AlertCircle size={16} className="mt-1 shrink-0 text-[color:var(--danger-ink)]" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="border-t border-[color:var(--line)] bg-[color:var(--danger-soft)]/80 px-5 py-4">
                          {analysis.layer1.redFlags.length ? (
                            <div className="space-y-3">
                              {analysis.layer1.redFlags.map((item, index) => (
                                <div key={`${item.title}-${index}`}>
                                  <div className="flex items-center gap-2 text-sm font-semibold text-[color:var(--danger-ink)]">
                                    <ShieldAlert size={16} />
                                    {item.title}
                                  </div>
                                  <p className="mt-1 text-sm leading-6 text-[color:var(--danger-ink)]">{item.detail}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-sm text-[color:var(--success-ink)]">暂未识别到明显红旗项。</div>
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
                    <span className="text-[color:var(--ink-muted)]">
                      {showConsistency ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </button>
                  {showConsistency ? (
                    <div className="border-t border-[color:var(--line)]">
                      <div className="bg-[color:var(--surface-subtle)] px-5 py-4">
                        <div className="text-sm font-semibold text-[color:var(--ink)]">跨模块一致性</div>
                        <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">
                          {analysis.consistency.summary}
                        </p>
                      </div>
                      <ConsistencyRows
                        checks={analysis.consistency.checks}
                        conflicts={analysis.consistency.conflicts}
                      />
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-[color:var(--line)]">
                  <button
                    type="button"
                    onClick={() => setShowConcernColumns((value) => !value)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                  >
                    <span className="text-lg font-semibold text-[color:var(--ink)]">
                      {modeCopy.concernGoodTitle}与提问
                    </span>
                    <span className="text-[color:var(--ink-muted)]">
                      {showConcernColumns ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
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
              </>
            ) : (
              <RailPlaceholder
                title="明细会在分析后出现"
                body="先完成正式分析，右侧才会展开完整诊断。"
              />
            )}
            </div>
          ) : null}

          {activeRailTab === 'copilot' ? (
            <div id="rail-panel-copilot" role="tabpanel" className="panel-entrance">
            {analysis ? (
              <FollowUpPanel
                analysis={analysis}
                question={question}
                onQuestionChange={onQuestionChange}
                onAsk={onAsk}
                status={status}
                canPrepareFollowUp={canPrepareFollowUp}
                canAsk={canAsk}
                followUpHistory={followUpHistory}
                embedded
              />
            ) : (
              <RailPlaceholder
                title="追问区会在分析后开启"
                body="先完成正式分析，再围绕当前结果继续追问。"
              />
            )}
            </div>
          ) : null}
        </div>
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
  const [isUnderstandingEditing, setIsUnderstandingEditing] = useState(false);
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
  const currentStage = getCurrentStage({
    hasDocument,
    hasUnderstandingDraft: Boolean(understandingDraft),
    hasConfirmedUnderstanding: Boolean(confirmedUnderstanding),
    hasAnalysis: Boolean(analysis),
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
  const stageFocus = useMemo(() => {
    if (currentStage === 'upload') {
      return { title: '上传 BP' };
    }
    if (currentStage === 'understand') {
      return { title: '生成理解' };
    }
    if (currentStage === 'confirm') {
      return { title: '确认理解' };
    }
    if (currentStage === 'analyze') {
      return { title: MODE_COPY[mode].analyzeActionLabel };
    }
    return { title: '查看结果' };
  }, [currentStage, mode]);
  const primaryActionKey =
    currentStage === 'upload'
      ? 'upload'
      : currentStage === 'understand'
        ? 'understand'
        : currentStage === 'confirm'
          ? 'confirm'
          : currentStage === 'analyze'
            ? 'analyze'
            : 'download';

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
    setIsUnderstandingEditing(false);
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
      setIsUnderstandingEditing(false);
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
    setIsUnderstandingEditing(false);
    setError('');
  }

  function handleStartUnderstandingEdit() {
    if (!understandingDraft || status !== 'idle') return;
    setIsUnderstandingEditing(true);
    setError('');
  }

  function handleStopUnderstandingEdit() {
    if (status !== 'idle') return;
    setIsUnderstandingEditing(false);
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
      <a
        href="#workbench-main"
        className="skip-link"
      >
        跳到主内容
      </a>
      <MobileViewTabs value={mobileView} onChange={setMobileView} />

      <div className="mx-auto max-w-[1580px] px-4 py-4 md:px-6 lg:px-8">
        <header className="mb-4 rounded-[22px] border border-[color:var(--line)] bg-[linear-gradient(180deg,rgba(255,255,255,0.97)_0%,rgba(244,248,253,0.96)_100%)] px-4 py-4 shadow-[0_18px_40px_rgba(18,24,38,0.05)] sm:px-5 lg:px-6 lg:py-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--brand)] text-base font-bold text-white shadow-[0_10px_24px_rgba(51,92,153,0.18)]">
                  BP
                </div>
                <div className="text-xl font-semibold tracking-tight text-[color:var(--ink)]">
                  BP 分析工作台
                </div>
                {hasDocument ? (
                  <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                    {fileName}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-col gap-3 xl:items-end">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', MODE_COPY[mode].badgeTone)}>
                    {MODE_COPY[mode].title}
                  </span>
                  {understandingDraft ? (
                    <UnderstandingConfirmationBadge state={confirmationState} />
                  ) : (
                    <span className="rounded-full bg-[color:var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[color:var(--ink-muted)]">
                      未生成理解
                    </span>
                  )}
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[color:var(--ink)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                    当前动作 · {stageFocus.title}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                  <ModeTabs mode={mode} onChange={handleModeChange} disabled={!availability.canSwitchMode} />
                  {primaryActionKey === 'upload' ? (
                    <label
                      className={cn(
                        getActionButtonClass('primary', !availability.canUploadFile),
                        availability.canUploadFile ? 'cursor-pointer' : 'cursor-not-allowed',
                      )}
                    >
                      <Upload size={15} />
                      上传 BP
                      <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleFileChange} disabled={!availability.canUploadFile} />
                    </label>
                  ) : primaryActionKey === 'understand' ? (
                    <ActionButton type="button" tone="primary" onClick={handleUnderstand} disabled={!availability.canUnderstand}>
                      {status === 'understanding' ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      {status === 'understanding'
                        ? getStatusLabel(status)
                        : understandingDraft
                          ? '重新生成理解'
                          : '生成理解'}
                    </ActionButton>
                  ) : primaryActionKey === 'confirm' ? (
                    <ActionButton
                      type="button"
                      tone="primary"
                      onClick={handleConfirmUnderstanding}
                      disabled={!availability.canConfirmUnderstanding}
                    >
                      <CheckCircle2 size={15} />
                      {confirmationState === 'confirmed' ? '已确认理解' : '确认理解'}
                    </ActionButton>
                  ) : primaryActionKey === 'analyze' ? (
                    <ActionButton type="button" tone="primary" onClick={handleAnalyze} disabled={!availability.canAnalyze}>
                      {status === 'analyzing' ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <ArrowRight size={15} />
                      )}
                      {status === 'analyzing'
                        ? getStatusLabel(status)
                        : MODE_COPY[mode].analyzeActionLabel}
                    </ActionButton>
                  ) : (
                    <ActionButton type="button" tone="primary" onClick={handleDownload} disabled={!availability.canDownload}>
                      <Download size={15} />
                      下载报告
                    </ActionButton>
                  )}
                </div>
              </div>
            </div>

            <StageRail currentStage={currentStage} />

            <div className="flex flex-col gap-3 rounded-[18px] bg-[color:var(--surface-subtle)] px-4 py-4 shadow-[inset_0_0_0_1px_var(--line-soft)] xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--ink-muted)]">
                  阶段说明
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                  {stageFocus.title}
                </span>
                {analysis ? (
                  <>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                      问题 {analysis.overall.topIssues.length}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                      追问 {analysis.overall.followUpQuestions.length}
                    </span>
                  </>
                ) : understandingDraft ? (
                  <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                    理解草稿已生成
                  </span>
                ) : (
                  <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[color:var(--ink-soft)] shadow-[inset_0_0_0_1px_var(--line-soft)]">
                    等待上传文档
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {primaryActionKey !== 'upload' ? (
                  <label
                    className={cn(
                      getActionButtonClass('secondary', !availability.canUploadFile),
                      availability.canUploadFile ? 'cursor-pointer' : 'cursor-not-allowed',
                    )}
                  >
                    <Upload size={15} />
                    上传 BP
                    <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleFileChange} disabled={!availability.canUploadFile} />
                  </label>
                ) : null}
                {hasDocument && primaryActionKey !== 'understand' ? (
                  <ActionButton type="button" tone="quiet" onClick={handleUnderstand} disabled={!availability.canUnderstand}>
                    {status === 'understanding' ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={15} />
                    )}
                    {understandingDraft ? '重新生成理解' : '生成理解'}
                  </ActionButton>
                ) : null}
                {hasDocument &&
                confirmationState !== 'confirmed' &&
                primaryActionKey !== 'confirm' ? (
                  <ActionButton
                    type="button"
                    tone="quiet"
                    onClick={handleConfirmUnderstanding}
                    disabled={!availability.canConfirmUnderstanding}
                  >
                    <CheckCircle2 size={15} />
                    确认理解
                  </ActionButton>
                ) : null}
                {hasDocument && primaryActionKey !== 'analyze' ? (
                  <ActionButton type="button" tone="quiet" onClick={handleAnalyze} disabled={!availability.canAnalyze}>
                    <ArrowRight size={15} />
                    {analysis ? '重新分析' : MODE_COPY[mode].analyzeActionLabel}
                  </ActionButton>
                ) : null}
                {availability.canDownload && primaryActionKey !== 'download' ? (
                  <ActionButton type="button" tone="quiet" onClick={handleDownload} disabled={!availability.canDownload}>
                    <Download size={15} />
                    下载报告
                  </ActionButton>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {error ? (
          <div
            className="mb-4 border border-[color:var(--danger-soft)] bg-[color:var(--danger-soft)] px-4 py-3 text-sm text-[color:var(--danger-ink)]"
            role="alert"
            aria-live="polite"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          </div>
        ) : null}

        <main id="workbench-main" aria-busy={status !== 'idle'}>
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
                <div className="mt-4 border border-[color:var(--warning-soft)] bg-[color:var(--warning-soft)] px-4 py-3 text-sm text-[color:var(--warning-ink)]">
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
                isUnderstandingEditing={isUnderstandingEditing}
                canToggleUnderstandingEdit={status === 'idle' && Boolean(understandingDraft)}
                onStartUnderstandingEdit={handleStartUnderstandingEdit}
                onStopUnderstandingEdit={handleStopUnderstandingEdit}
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
        </main>
      </div>
    </div>
  );
}
