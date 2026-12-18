import React, {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  AlertCircle,
  AlignLeft,
  AlignRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Bell,
  BellOff,
  Brain,
  Bug,
  Check,
  Copy,
  ExternalLink,
  Globe,
  GripVertical,
  ImagePlus,
  LayoutGrid,
  Lock,
  Maximize2,
  MessageCircle,
  Mic,
  Minus,
  Move,
  PanelRight,
  PencilLine,
  PictureInPicture2,
  Plus,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  RippleButton,
  RippleButtonRipples,
} from '@animate-ui/react/primitives/buttons/ripple';
import {
  AiModelPreference,
  AiPanelActionType,
  AiProgressStep,
  AiResolvedModelId,
  AiThinkingLevel,
  ShortcutMap,
  WebTab,
} from '../types/snippet';
import {formatAiDuration, useAiElapsedMs} from '../utils/aiTime';
import {formatShortcutText} from '../utils/shortcuts';
import {SlidingSegmented} from './SlidingSegmented';
import {
  AiPanelLayoutState,
  MAX_USER_CREDITS,
  computePromptCreditCost,
  formatCreditsResetCountdown,
  loadAiPanelLayout,
  saveAiPanelLayout,
} from '../utils/storage';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {ScottMascot} from './ScottMascot';

const MAX_ATTACHMENTS = 4;
const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024; // 6 MB

export interface AiPendingAttachment {
  id: string;
  kind: 'image' | 'audio';
  name: string;
  mimeType: string;
  dataBase64: string;
  previewUrl: string;
  sizeBytes: number;
}

export interface AiMessageAttachmentSummary {
  id: string;
  kind: 'image' | 'audio';
  name: string;
  mimeType: string;
  previewUrl: string;
}

export interface AiCodeSnapshot {
  html: string;
  css: string;
  js: string;
  ts: string;
  react: string;
  webTabs: WebTab[];
}

export interface AiCodeEditPayload {
  html?: string;
  css?: string;
  js?: string;
  ts?: string;
  react?: string;
  enableTabs?: WebTab[];
}

export interface AiGroundingSource {
  title: string;
  uri: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachments?: AiMessageAttachmentSummary[];
  editSummary?: string;
  snapshotBefore?: AiCodeSnapshot;
  editedCode?: AiCodeEditPayload;
  applied?: boolean;
  error?: boolean;
  sources?: AiGroundingSource[];
  searchFallback?: boolean;
  modelUsed?: AiResolvedModelId;
  fallbackUsed?: boolean;
  durationMs?: number;
  creditsCharged?: number;
  agentActions?: string[];
}

interface AiCodePanelProps {
  isOpen: boolean;
  messages: AiChatMessage[];
  isLoading: boolean;
  workingStartedAt?: number | null;
  streamingReply?: string | null;
  progressSteps?: AiProgressStep[];
  allowEdits: boolean;
  modelPreference: AiModelPreference;
  thinkingLevel: AiThinkingLevel;
  completionSoundEnabled: boolean;
  quickSuggestionsEnabled?: boolean;
  isCodeLocked: boolean;
  codingInPortuguese: boolean;
  webTabs: WebTab[];
  htmlLength: number;
  cssLength: number;
  jsLength: number;
  tsLength?: number;
  reactLength?: number;
  creditsLimit?: number;
  creditsUsed?: number;
  creditsRemaining?: number;
  creditsResetAt?: number;
  forceDockedTrigger?: number;
  panelAction?: {id: number; type: AiPanelActionType} | null;
  shortcuts: ShortcutMap;
  voiceRecordTrigger: number;
  onClose: () => void;
  onStopAi: () => void;
  onChangeAllowEdits: (allowEdits: boolean) => void;
  onChangeModelPreference: (pref: AiModelPreference) => void;
  onChangeThinkingLevel: (level: AiThinkingLevel) => void;
  onToggleCompletionSound: () => void;
  onClearConversation: () => void;
  onSendPrompt: (
    prompt: string,
    attachments: AiPendingAttachment[]
  ) => Promise<boolean>;
  onApplyMessageEdit: (messageId: string) => void;
  onUndoMessageEdit: (messageId: string) => void;
}

const AI_MODEL_OPTIONS: {
  id: AiModelPreference;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  {
    id: 'auto',
    label: 'Automático',
    shortLabel: 'Auto',
    hint: 'Flash Lite para conversar · Hydrogen para código',
  },
  {
    id: 'hydrogen',
    label: 'Gemini 4 Hydrogen',
    shortLabel: 'Hydrogen',
    hint: 'Raciocínio completo para criar e editar código',
  },
  {
    id: 'lite',
    label: 'Gemini 3.5 Flash Lite',
    shortLabel: 'Flash Lite',
    hint: 'Modelo rápido e econômico para poupar cota',
  },
];

const MODEL_SHORT_LABELS: Record<AiResolvedModelId, string> = {
  'gemini-4-hydrogen': 'Hydrogen',
  'gemini-3.5-flash-lite': 'Flash Lite',
};

const THINKING_LEVEL_OPTIONS: {
  id: AiThinkingLevel;
  label: string;
  hint: string;
}[] = [
  {id: 'LOW', label: 'Baixo', hint: 'Respostas mais rápidas'},
  {id: 'MEDIUM', label: 'Médio', hint: 'Equilíbrio entre velocidade e detalhe'},
  {id: 'HIGH', label: 'Alto', hint: 'Raciocínio avançado (padrão)'},
  {id: 'XHIGH', label: 'Máximo', hint: 'Análise profunda e detalhada'},
];

const TAB_LABEL_UPPER: Record<WebTab, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JS',
  ts: 'TS',
  react: 'React',
};

const STARTER_PROMPTS = [
  {
    title: 'Melhorar visual',
    hint: 'Cores e alinhamento',
    prompt:
      'Melhorar o visual, alinhamento e espaçamento do projeto usando HTML, CSS, JS, TS ou React conforme necessário',
    icon: 'wand' as const,
  },
  {
    title: 'Corrigir erros',
    hint: 'Revisar código',
    prompt: 'Revisar todo o código do projeto (HTML, CSS, JS, TS e React) e corrigir possíveis erros',
    icon: 'bug' as const,
  },
  {
    title: 'Deixar responsivo',
    hint: 'Mobile e layout',
    prompt:
      'Deixar o layout responsivo e bem adaptado usando CSS e a estrutura do projeto',
    icon: 'phone' as const,
  },
  {
    title: 'Criar interface',
    hint: 'Estrutura completa',
    prompt:
      'Criar uma interface moderna, limpa e funcional combinando HTML, CSS, JS, TS ou React conforme necessário',
    icon: 'sparkles' as const,
  },
];

function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Não foi possível ler o arquivo enviado.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => {
      reject(new Error('Falha ao carregar o arquivo selecionado.'));
    };
    reader.readAsDataURL(blob);
  });
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function renderInlineCodeSegments(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(`[^`\n]+`)/g);
  return parts.map((segment, idx) => {
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length >= 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="px-1.5 py-0.5 rounded-md bg-black/[0.06] dark:bg-white/[0.1] border border-black/[0.05] dark:border-white/[0.08] font-mono text-[11px] text-neutral-900 dark:text-neutral-100"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{segment}</React.Fragment>;
  });
}

function CodeBlockCard({
  langLabel,
  codeBody,
}: {
  langLabel: string;
  codeBody: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeBody.trimEnd());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/75 dark:bg-black/40 overflow-hidden shadow-2xs">
      <div className="px-3 py-1.5 border-b border-black/[0.06] dark:border-white/[0.08] bg-black/[0.025] dark:bg-white/[0.03] flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {langLabel || 'código'}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copiar trecho de código"
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-[11px] leading-[17px] text-neutral-900 dark:text-neutral-100">
        <code>{codeBody.trimEnd()}</code>
      </pre>
    </div>
  );
}

function AssistantMessageBody({text}: {text: string}) {
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2.5 text-[12.5px] leading-[1.6] break-words">
      {blocks.map((block, index) => {
        if (block.startsWith('```') && block.endsWith('```') && block.length >= 6) {
          const inner = block.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const langLabel =
            firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : '';
          const codeBody =
            firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;

          return (
            <CodeBlockCard
              key={`blk-${index}`}
              langLabel={langLabel}
              codeBody={codeBody}
            />
          );
        }

        const trimmed = block.trim();
        if (!trimmed) return null;

        return (
          <p key={`txt-${index}`} className="whitespace-pre-wrap">
            {renderInlineCodeSegments(trimmed, `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}

function getEditedTabLabels(editedCode: AiCodeEditPayload): string[] {
  const labels: string[] = [];
  if (typeof editedCode.html === 'string') labels.push('HTML');
  if (typeof editedCode.css === 'string') labels.push('CSS');
  if (typeof editedCode.js === 'string') labels.push('JS');
  if (typeof editedCode.ts === 'string') labels.push('TS');
  if (typeof editedCode.react === 'string') labels.push('React');
  return labels;
}

export function AiCodePanel({
  isOpen,
  messages,
  isLoading,
  workingStartedAt = null,
  streamingReply = null,
  progressSteps = [],
  allowEdits,
  modelPreference,
  thinkingLevel,
  completionSoundEnabled,
  quickSuggestionsEnabled = true,
  isCodeLocked,
  codingInPortuguese,
  webTabs,
  htmlLength,
  cssLength,
  jsLength,
  tsLength = 0,
  reactLength = 0,
  creditsLimit = MAX_USER_CREDITS,
  creditsUsed = 0,
  creditsRemaining = MAX_USER_CREDITS,
  creditsResetAt,
  forceDockedTrigger = 0,
  panelAction = null,
  shortcuts,
  voiceRecordTrigger,
  onClose,
  onStopAi,
  onChangeAllowEdits,
  onChangeModelPreference,
  onChangeThinkingLevel,
  onToggleCompletionSound,
  onClearConversation,
  onSendPrompt,
  onApplyMessageEdit,
  onUndoMessageEdit,
}: AiCodePanelProps) {
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<AiPendingAttachment[]>([]);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [isThinkingMenuOpen, setIsThinkingMenuOpen] = useState(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const {shouldRender, state} = useAnimatedPresence(isOpen, 250);
  const reduceMotion = Boolean(useReducedMotion());
  const elapsedMs = useAiElapsedMs(isLoading ? workingStartedAt : null);

  const [panelLayout, setPanelLayout] = useState<AiPanelLayoutState>(() =>
    loadAiPanelLayout()
  );
  const panelLayoutRef = useRef(panelLayout);
  panelLayoutRef.current = panelLayout;
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 640px)').matches
      : true
  );
  const [isLayoutMenuOpen, setIsLayoutMenuOpen] = useState(false);
  const layoutMenuRef = useRef<HTMLDivElement>(null);
  const [interactionKind, setInteractionKind] = useState<
    | null
    | 'dock-resize'
    | 'drag'
    | 'resize-e'
    | 'resize-w'
    | 'resize-s'
    | 'resize-se'
    | 'resize-sw'
  >(null);
  const dragStateRef = useRef<{
    kind:
      | 'dock-resize'
      | 'drag'
      | 'resize-e'
      | 'resize-w'
      | 'resize-s'
      | 'resize-se'
      | 'resize-sw';
    startX: number;
    startY: number;
    initial: AiPanelLayoutState;
    pointerId: number;
    captureEl: HTMLElement | null;
  } | null>(null);
  const [, setCreditsTick] = useState(0);
  const prevForceDockedRef = useRef(forceDockedTrigger);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const handleChange = () => setIsDesktop(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isLayoutMenuOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (
        layoutMenuRef.current &&
        !layoutMenuRef.current.contains(event.target as Node)
      ) {
        setIsLayoutMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [isLayoutMenuOpen]);

  useEffect(() => {
    if (forceDockedTrigger === prevForceDockedRef.current) return;
    prevForceDockedRef.current = forceDockedTrigger;
    setPanelLayout((prev) => {
      const next: AiPanelLayoutState = {
        ...prev,
        mode: 'docked',
        minimized: false,
      };
      saveAiPanelLayout(next);
      return next;
    });
  }, [forceDockedTrigger]);

  useEffect(() => {
    if (!isOpen || !creditsResetAt) return;
    const id = window.setInterval(() => {
      setCreditsTick((prev) => prev + 1);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isOpen, creditsResetAt]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPanelLayout((prev) => {
        const nextWidth = Math.max(280, Math.min(Math.max(320, vw - 24), prev.floatingWidth));
        const nextHeight = Math.max(280, Math.min(Math.max(300, vh - 24), prev.floatingHeight));
        const nextX = Math.max(8, Math.min(Math.max(8, vw - nextWidth - 8), prev.floatingX));
        const nextY = Math.max(8, Math.min(Math.max(8, vh - 56), prev.floatingY));
        if (
          nextWidth === prev.floatingWidth &&
          nextHeight === prev.floatingHeight &&
          nextX === prev.floatingX &&
          nextY === prev.floatingY
        ) {
          return prev;
        }
        return {
          ...prev,
          floatingWidth: nextWidth,
          floatingHeight: nextHeight,
          floatingX: nextX,
          floatingY: nextY,
        };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const updatePanelLayout = useCallback(
    (updater: (prev: AiPanelLayoutState) => AiPanelLayoutState) => {
      setPanelLayout((prev) => {
        const next = updater(prev);
        saveAiPanelLayout(next);
        return next;
      });
    },
    []
  );

  const startPanelInteraction = useCallback(
    (
      kind:
        | 'dock-resize'
        | 'drag'
        | 'resize-e'
        | 'resize-w'
        | 'resize-s'
        | 'resize-se'
        | 'resize-sw',
      e: React.PointerEvent
    ) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const captureEl = e.currentTarget as HTMLElement;
      try {
        captureEl.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
      dragStateRef.current = {
        kind,
        startX: e.clientX,
        startY: e.clientY,
        initial: panelLayoutRef.current,
        pointerId: e.pointerId,
        captureEl,
      };
      setIsLayoutMenuOpen(false);
      setInteractionKind(kind);
    },
    []
  );

  useEffect(() => {
    if (!interactionKind) return;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const handlePointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const init = ds.initial;

      if (ds.kind === 'dock-resize') {
        const maxDocked = Math.min(640, Math.max(300, Math.floor(vw * 0.52)));
        const nextWidth = Math.max(260, Math.min(maxDocked, Math.round(init.dockedWidth - dx)));
        setPanelLayout((prev) => ({...prev, dockedWidth: nextWidth}));
        return;
      }

      if (ds.kind === 'drag') {
        const visibleWidth = init.minimized ? Math.min(init.floatingWidth, 340) : init.floatingWidth;
        const maxX = Math.max(8, vw - visibleWidth - 8);
        const maxY = Math.max(8, vh - (init.minimized ? 68 : 76));
        const nextX = Math.max(8, Math.min(maxX, Math.round(init.floatingX + dx)));
        const nextY = Math.max(8, Math.min(maxY, Math.round(init.floatingY + dy)));
        setPanelLayout((prev) => ({...prev, floatingX: nextX, floatingY: nextY}));
        return;
      }

      const maxW = Math.max(300, vw - 16);
      const maxH = Math.max(280, vh - 16);
      let nextX = init.floatingX;
      let nextW = init.floatingWidth;
      let nextH = init.floatingHeight;

      if (ds.kind === 'resize-e' || ds.kind === 'resize-se') {
        nextW = Math.max(
          280,
          Math.min(Math.min(maxW, vw - init.floatingX - 8), Math.round(init.floatingWidth + dx))
        );
      }
      if (ds.kind === 'resize-w' || ds.kind === 'resize-sw') {
        const rawW = Math.round(init.floatingWidth - dx);
        const rightEdge = init.floatingX + init.floatingWidth;
        nextW = Math.max(280, Math.min(rightEdge - 8, maxW, rawW));
        nextX = rightEdge - nextW;
      }
      if (ds.kind === 'resize-s' || ds.kind === 'resize-se' || ds.kind === 'resize-sw') {
        nextH = Math.max(
          280,
          Math.min(Math.min(maxH, vh - init.floatingY - 8), Math.round(init.floatingHeight + dy))
        );
      }

      setPanelLayout((prev) => ({
        ...prev,
        floatingX: Math.max(8, nextX),
        floatingWidth: nextW,
        floatingHeight: nextH,
      }));
    };

    const finishInteraction = () => {
      const ds = dragStateRef.current;
      if (ds) {
        try {
          ds.captureEl?.releasePointerCapture?.(ds.pointerId);
        } catch {
          // Ignore if already released
        }
        saveAiPanelLayout(panelLayoutRef.current);
      }
      dragStateRef.current = null;
      setInteractionKind(null);
    };

    document.addEventListener('pointermove', handlePointerMove, true);
    document.addEventListener('pointerup', finishInteraction, true);
    document.addEventListener('pointercancel', finishInteraction, true);
    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.removeEventListener('pointermove', handlePointerMove, true);
      document.removeEventListener('pointerup', finishInteraction, true);
      document.removeEventListener('pointercancel', finishInteraction, true);
    };
  }, [interactionKind]);

  const applyFloatingPreset = useCallback(
    (preset: 'min' | 'compact' | 'default' | 'wide' | 'snap-left' | 'snap-right' | 'dock') => {
      setIsLayoutMenuOpen(false);
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
      updatePanelLayout((prev) => {
        if (preset === 'dock') {
          return {...prev, mode: 'docked', minimized: false};
        }
        if (preset === 'snap-left') {
          const w = Math.min(prev.floatingWidth, Math.max(280, vw - 24));
          return {
            ...prev,
            mode: 'floating',
            minimized: false,
            floatingX: 16,
            floatingY: Math.max(56, Math.min(prev.floatingY, vh - prev.floatingHeight - 16)),
            floatingWidth: w,
          };
        }
        if (preset === 'snap-right') {
          const w = Math.min(prev.floatingWidth, Math.max(280, vw - 24));
          return {
            ...prev,
            mode: 'floating',
            minimized: false,
            floatingX: Math.max(16, vw - w - 16),
            floatingY: Math.max(56, Math.min(prev.floatingY, vh - prev.floatingHeight - 16)),
            floatingWidth: w,
          };
        }
        const dims =
          preset === 'min'
            ? {w: 280, h: 280}
            : preset === 'compact'
            ? {w: 310, h: 430}
            : preset === 'wide'
            ? {w: 480, h: 660}
            : {w: 370, h: 540};
        const w = Math.max(280, Math.min(vw - 24, dims.w));
        const h = Math.max(280, Math.min(vh - 72, dims.h));
        return {
          ...prev,
          mode: 'floating',
          minimized: false,
          floatingWidth: w,
          floatingHeight: h,
          floatingX: Math.max(8, Math.min(vw - w - 8, prev.floatingX)),
          floatingY: Math.max(8, Math.min(vh - h - 8, prev.floatingY)),
        };
      });
    },
    [updatePanelLayout]
  );

  const lastPanelActionIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!panelAction || panelAction.id === lastPanelActionIdRef.current) return;
    lastPanelActionIdRef.current = panelAction.id;
    switch (panelAction.type) {
      case 'toggle-floating':
        updatePanelLayout((prev) => ({
          ...prev,
          mode: prev.mode === 'floating' ? 'docked' : 'floating',
          minimized: false,
        }));
        break;
      case 'toggle-minimize':
        updatePanelLayout((prev) => ({
          ...prev,
          mode: 'floating',
          minimized: prev.mode === 'floating' ? !prev.minimized : true,
        }));
        break;
      case 'size-min':
        applyFloatingPreset('min');
        break;
      case 'size-default':
        applyFloatingPreset('default');
        break;
      case 'size-wide':
        applyFloatingPreset('wide');
        break;
      case 'snap-left':
        applyFloatingPreset('snap-left');
        break;
      case 'snap-right':
        applyFloatingPreset('snap-right');
        break;
    }
  }, [panelAction, applyFloatingPreset, updatePanelLayout]);

  const isFloatingDesktop = isDesktop && panelLayout.mode === 'floating';
  const isDockedDesktop = isDesktop && panelLayout.mode === 'docked';
  const isFloatingMinimized = isFloatingDesktop && panelLayout.minimized;
  const isUltraCompact =
    isFloatingDesktop &&
    !isFloatingMinimized &&
    panelLayout.floatingWidth <= 300 &&
    panelLayout.floatingHeight <= 300;

  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const thinkingMenuRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const cancelRecordingRef = useRef(false);
  const recordingTimerRef = useRef<number | null>(null);

  const stopStreamTracks = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsAttachMenuOpen(false);
      setIsThinkingMenuOpen(false);
      setIsModelMenuOpen(false);
      return;
    }
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 60);
  }, [isOpen]);

  useEffect(() => {
    if (!isAttachMenuOpen && !isThinkingMenuOpen && !isModelMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        isAttachMenuOpen &&
        attachMenuRef.current &&
        !attachMenuRef.current.contains(target)
      ) {
        setIsAttachMenuOpen(false);
      }
      if (
        isThinkingMenuOpen &&
        thinkingMenuRef.current &&
        !thinkingMenuRef.current.contains(target)
      ) {
        setIsThinkingMenuOpen(false);
      }
      if (
        isModelMenuOpen &&
        modelMenuRef.current &&
        !modelMenuRef.current.contains(target)
      ) {
        setIsModelMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAttachMenuOpen(false);
        setIsThinkingMenuOpen(false);
        setIsModelMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAttachMenuOpen, isThinkingMenuOpen, isModelMenuOpen]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      stopStreamTracks();
    };
  }, [stopStreamTracks]);

  const inferMimeFromName = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'png') return 'image/png';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'mp3') return 'audio/mpeg';
    if (ext === 'wav') return 'audio/wav';
    if (ext === 'ogg' || ext === 'opus') return 'audio/ogg';
    if (ext === 'm4a' || ext === 'mp4') return 'audio/mp4';
    if (ext === 'aac') return 'audio/aac';
    if (ext === 'flac') return 'audio/flac';
    if (ext === 'webm' || ext === 'weba') return 'audio/webm';
    return '';
  };

  const addFiles = useCallback(
    async (files: FileList | File[], forcedKind?: 'image' | 'audio') => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const availableSlots = MAX_ATTACHMENTS - attachments.length;
      if (availableSlots <= 0) {
        setPanelError(`Limite de ${MAX_ATTACHMENTS} anexos por mensagem atingido.`);
        return;
      }

      setPanelError(null);
      const nextItems: AiPendingAttachment[] = [];
      let totalBytes = attachments.reduce((sum, item) => sum + item.sizeBytes, 0);

      for (const file of list.slice(0, availableSlots)) {
        const rawMime = (file.type || '').split(';')[0].trim().toLowerCase();
        const mime = rawMime || inferMimeFromName(file.name);
        const detectedKind: 'image' | 'audio' | null =
          forcedKind ??
          (mime.startsWith('image/')
            ? 'image'
            : mime.startsWith('audio/') || mime === 'video/webm'
            ? 'audio'
            : null);

        if (!detectedKind) {
          setPanelError(
            `Arquivo "${file.name}" não suportado. Envie uma imagem ou um áudio.`
          );
          continue;
        }

        if (file.size > MAX_ATTACHMENT_BYTES) {
          setPanelError(`Arquivo "${file.name}" excede o limite de 6 MB.`);
          continue;
        }

        if (totalBytes + file.size > 11 * 1024 * 1024) {
          setPanelError(
            'Os anexos juntos ultrapassam 11 MB. Envie arquivos menores.'
          );
          break;
        }

        try {
          const dataBase64 = await readBlobAsBase64(file);
          const previewUrl = URL.createObjectURL(file);
          totalBytes += file.size;
          nextItems.push({
            id: createLocalId(),
            kind: detectedKind,
            name:
              file.name ||
              (detectedKind === 'image' ? 'imagem.png' : 'audio.webm'),
            mimeType:
              mime || (detectedKind === 'image' ? 'image/png' : 'audio/webm'),
            dataBase64,
            previewUrl,
            sizeBytes: file.size,
          });
        } catch (err) {
          setPanelError(
            err instanceof Error ? err.message : 'Erro ao preparar anexo.'
          );
        }
      }

      if (nextItems.length > 0) {
        setAttachments((prev) => [...prev, ...nextItems].slice(0, MAX_ATTACHMENTS));
      }
    },
    [attachments]
  );

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleStartRecording = async () => {
    if (isRecording || isLoading) return;
    if (attachments.length >= MAX_ATTACHMENTS) {
      setPanelError(`Limite de ${MAX_ATTACHMENTS} anexos por mensagem atingido.`);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setPanelError(
        'Seu navegador não suporta gravação de áudio direta. Use o botão de anexar arquivo de áudio.'
      );
      return;
    }

    setPanelError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, {mimeType: chosenMime})
        : new MediaRecorder(stream);

      recordingChunksRef.current = [];
      cancelRecordingRef.current = false;
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelRecordingRef.current;
        const mimeType =
          (recorder.mimeType || chosenMime || 'audio/webm')
            .split(';')[0]
            .trim()
            .toLowerCase() || 'audio/webm';
        const blob = new Blob(recordingChunksRef.current, {type: mimeType});
        stopStreamTracks();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (wasCancelled || blob.size === 0) return;

        if (blob.size > MAX_ATTACHMENT_BYTES) {
          setPanelError('A gravação ultrapassou 6 MB. Tente um áudio mais curto.');
          return;
        }

        try {
          const dataBase64 = await readBlobAsBase64(blob);
          const previewUrl = URL.createObjectURL(blob);
          const ext = mimeType.includes('mp4')
            ? 'm4a'
            : mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';

          setAttachments((prev) =>
            [
              ...prev,
              {
                id: createLocalId(),
                kind: 'audio' as const,
                name: `audio-gravado.${ext}`,
                mimeType,
                dataBase64,
                previewUrl,
                sizeBytes: blob.size,
              },
            ].slice(0, MAX_ATTACHMENTS)
          );
        } catch {
          setPanelError('Não foi possível processar o áudio gravado.');
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      stopStreamTracks();
      setIsRecording(false);
      setPanelError(
        'Não foi possível acessar o microfone. Verifique a permissão no navegador.'
      );
    }
  };

  const handleStopRecording = useCallback(
    (cancel = false) => {
      cancelRecordingRef.current = cancel;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        stopStreamTracks();
        setIsRecording(false);
        setRecordingSeconds(0);
      }
    },
    [stopStreamTracks]
  );

  const lastVoiceTriggerRef = useRef(voiceRecordTrigger);
  useEffect(() => {
    if (voiceRecordTrigger === lastVoiceTriggerRef.current) return;
    lastVoiceTriggerRef.current = voiceRecordTrigger;
    if (!isOpen || voiceRecordTrigger === 0) return;
    if (isRecording) {
      handleStopRecording(false);
    } else {
      void handleStartRecording();
    }
    // Intentionally trigger only when voiceRecordTrigger changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceRecordTrigger, isOpen]);

  const handleSubmit = async (customPrompt?: string) => {
    if (isLoading || isRecording) return;
    const textToSend = (customPrompt ?? prompt).trim();
    const pendingToSend = customPrompt ? [] : [...attachments];
    if (!textToSend && pendingToSend.length === 0) {
      setPanelError('Escreva um pedido ou anexe uma imagem ou áudio.');
      return;
    }

    const promptCost = computePromptCreditCost(textToSend, pendingToSend.length);
    if (creditsRemaining <= 0) {
      setPanelError(
        `Seus ${creditsLimit} créditos acabaram. Não é possível enviar novos prompts.`
      );
      return;
    }
    if (promptCost > creditsRemaining) {
      setPanelError(
        `Este prompt tem ${promptCost} caracteres e consome ${promptCost} créditos, mas você tem apenas ${creditsRemaining} restantes.`
      );
      return;
    }

    setPanelError(null);
    setIsAttachMenuOpen(false);
    setIsThinkingMenuOpen(false);
    setIsModelMenuOpen(false);

    if (!customPrompt) {
      setPrompt('');
      setAttachments([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }

    await onSendPrompt(textToSend, pendingToSend);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = event.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (
        item.kind === 'file' &&
        (item.type.startsWith('image/') || item.type.startsWith('audio/'))
      ) {
        const file = item.getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      event.preventDefault();
      void addFiles(pastedFiles);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      void addFiles(event.dataTransfer.files);
    }
  };

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  const activeTabStats: string[] = [];
  if (webTabs.includes('html')) activeTabStats.push(`HTML ${htmlLength > 0 ? 'ativo' : 'vazio'}`);
  if (webTabs.includes('css')) activeTabStats.push(`CSS ${cssLength > 0 ? 'ativo' : 'vazio'}`);
  if (webTabs.includes('js')) activeTabStats.push(`JS ${jsLength > 0 ? 'ativo' : 'vazio'}`);
  if (webTabs.includes('ts')) activeTabStats.push(`TS ${tsLength > 0 ? 'ativo' : 'vazio'}`);
  if (webTabs.includes('react')) activeTabStats.push(`React ${reactLength > 0 ? 'ativo' : 'vazio'}`);
  const availableLanguagesSummary = webTabs.map((t) => TAB_LABEL_UPPER[t]).join(', ');
  const currentThinkingOption =
    THINKING_LEVEL_OPTIONS.find((opt) => opt.id === thinkingLevel) ??
    THINKING_LEVEL_OPTIONS[2];
  const currentModelOption =
    AI_MODEL_OPTIONS.find((opt) => opt.id === modelPreference) ??
    AI_MODEL_OPTIONS[0];
  const activeProgressStep =
    progressSteps.find((step) => step.status === 'active') ??
    progressSteps[progressSteps.length - 1] ??
    null;

  const pendingCharCost = computePromptCreditCost(prompt, attachments.length);
  const safeRemaining = Math.max(0, Math.min(creditsLimit, creditsRemaining));
  const creditsPercent =
    creditsLimit > 0 ? Math.max(0, Math.min(100, (safeRemaining / creditsLimit) * 100)) : 0;
  const isOutOfCredits = safeRemaining <= 0;
  const exceedsCredits = !isOutOfCredits && pendingCharCost > safeRemaining;
  const isLowCredits = !isOutOfCredits && safeRemaining <= Math.round(creditsLimit * 0.2);

  const creditsResetCountdown =
    creditsUsed > 0 ? formatCreditsResetCountdown(creditsResetAt) : null;

  const interactionCursorClass =
    interactionKind === 'drag'
      ? 'cursor-grabbing'
      : interactionKind === 'dock-resize'
      ? 'cursor-col-resize'
      : interactionKind === 'resize-e' || interactionKind === 'resize-w'
      ? 'cursor-ew-resize'
      : interactionKind === 'resize-s'
      ? 'cursor-ns-resize'
      : interactionKind === 'resize-se'
      ? 'cursor-nwse-resize'
      : interactionKind === 'resize-sw'
      ? 'cursor-nesw-resize'
      : '';

  const isInteracting = interactionKind !== null;
  const isResizingFloating =
    interactionKind !== null &&
    interactionKind !== 'drag' &&
    interactionKind !== 'dock-resize';

  const floatingStyle: React.CSSProperties | undefined = isFloatingDesktop
    ? {
        left: `${panelLayout.floatingX}px`,
        top: `${panelLayout.floatingY}px`,
        width: `${isFloatingMinimized ? Math.min(panelLayout.floatingWidth, 340) : panelLayout.floatingWidth}px`,
        height: isFloatingMinimized ? 'auto' : `${panelLayout.floatingHeight}px`,
      }
    : isDockedDesktop
    ? ({
        '--ai-panel-w': `${panelLayout.dockedWidth}px`,
      } as React.CSSProperties)
    : undefined;

  const panelContent = (
      <aside
        aria-label="Treks AI"
        data-mode={isFloatingDesktop ? 'floating' : 'docked'}
        style={floatingStyle}
        className={
          isFloatingDesktop
            ? `treks-ai-aside treks-glass-surface fixed z-[70] rounded-2xl border overflow-hidden flex flex-col transition-shadow duration-150 ${
                isInteracting
                  ? 'border-blue-500/60 dark:border-sky-400/60 ring-4 ring-blue-500/15 dark:ring-sky-400/15 shadow-[0_28px_72px_-12px_rgba(15,23,42,0.38)] dark:shadow-[0_32px_80px_-12px_rgba(0,0,0,0.85)]'
                  : 'border-neutral-200/90 dark:border-neutral-700/80 shadow-[0_24px_60px_-14px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_68px_-14px_rgba(0,0,0,0.8)]'
              } ${
                isClosing
                  ? 'opacity-0 scale-95 transition-all duration-200 pointer-events-none'
                  : 'opacity-100 scale-100'
              }`
            : `treks-ai-aside treks-glass-surface fixed inset-y-0 right-0 z-40 w-[min(420px,92vw)] sm:relative sm:inset-auto sm:z-auto sm:shrink-0 h-full min-h-0 overflow-hidden border-l ${
                isClosing ? 'anim-ai-panel-out pointer-events-none' : 'anim-ai-panel-in'
              }`
        }
      >
        {/* Docked left-edge resize handle (desktop/tablet) */}
        {isDockedDesktop && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Redimensionar painel da IA"
            onPointerDown={(e) => startPanelInteraction('dock-resize', e)}
            onDoubleClick={() =>
              updatePanelLayout((prev) => ({...prev, dockedWidth: 360}))
            }
            data-tooltip={`Arraste para redimensionar (${panelLayout.dockedWidth}px · duplo clique: padrão)`}
            className={`hidden sm:flex absolute inset-y-0 left-0 w-2 z-20 cursor-col-resize touch-none items-center justify-center group transition-colors ${
              interactionKind === 'dock-resize'
                ? 'bg-blue-500/20 dark:bg-sky-400/20'
                : 'hover:bg-blue-500/12 dark:hover:bg-sky-400/12'
            }`}
          >
            <span
              className={`rounded-full transition-all duration-150 ${
                interactionKind === 'dock-resize'
                  ? 'w-1 h-16 bg-blue-600 dark:bg-sky-400'
                  : 'w-[2px] h-10 bg-neutral-300/80 dark:bg-neutral-700/80 group-hover:w-1 group-hover:h-14 group-hover:bg-blue-500 dark:group-hover:bg-sky-400'
              }`}
            />
          </div>
        )}

        {/* Floating resize handles (desktop/tablet floating & expanded) */}
        {isFloatingDesktop && !isFloatingMinimized && (
          <>
            <div
              aria-hidden="true"
              onPointerDown={(e) => startPanelInteraction('resize-e', e)}
              className="absolute top-10 bottom-4 right-0 w-2 z-30 cursor-ew-resize touch-none group flex items-center justify-end"
            >
              <span className="w-[2px] h-12 rounded-full mr-0.5 bg-transparent group-hover:bg-blue-500/70 dark:group-hover:bg-sky-400/70 transition-colors" />
            </div>
            <div
              aria-hidden="true"
              onPointerDown={(e) => startPanelInteraction('resize-w', e)}
              className="absolute top-10 bottom-4 left-0 w-2 z-30 cursor-ew-resize touch-none group flex items-center justify-start"
            >
              <span className="w-[2px] h-12 rounded-full ml-0.5 bg-transparent group-hover:bg-blue-500/70 dark:group-hover:bg-sky-400/70 transition-colors" />
            </div>
            <div
              aria-hidden="true"
              onPointerDown={(e) => startPanelInteraction('resize-s', e)}
              className="absolute left-4 right-4 bottom-0 h-2 z-30 cursor-ns-resize touch-none group flex items-end justify-center"
            >
              <span className="h-[2px] w-14 rounded-full mb-0.5 bg-transparent group-hover:bg-blue-500/70 dark:group-hover:bg-sky-400/70 transition-colors" />
            </div>
            <div
              aria-hidden="true"
              onPointerDown={(e) => startPanelInteraction('resize-sw', e)}
              className="absolute bottom-0 left-0 w-4 h-4 z-30 cursor-nesw-resize touch-none flex items-end justify-start p-0.5 text-neutral-400/50 dark:text-neutral-500/50 hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
            >
              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
                <path
                  d="M1 3L7 9M1 7L3 9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div
              aria-label="Redimensionar janela da IA"
              data-tooltip={
                isResizingFloating
                  ? `${panelLayout.floatingWidth} × ${panelLayout.floatingHeight}`
                  : 'Arraste para redimensionar'
              }
              onPointerDown={(e) => startPanelInteraction('resize-se', e)}
              className="absolute bottom-0 right-0 w-4 h-4 z-30 cursor-nwse-resize touch-none flex items-end justify-end p-0.5 text-neutral-400/80 dark:text-neutral-500/80 hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
            >
              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
                <path
                  d="M9 3L3 9M9 7L7 9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </>
        )}

        <div className="w-full h-full min-h-0 flex flex-col">
          {/* Sleek Floating Window Drag Chrome Strip */}
          {isFloatingDesktop && (
            <div
              onPointerDown={(e) => startPanelInteraction('drag', e)}
              onDoubleClick={() => {
                if (isUltraCompact) {
                  applyFloatingPreset('default');
                } else {
                  updatePanelLayout((prev) => ({
                    ...prev,
                    minimized: !prev.minimized,
                  }));
                }
              }}
              title={
                isUltraCompact
                  ? `Arraste para mover · Duplo clique para restaurar (${formatShortcutText(shortcuts.aiSizeDefault)})`
                  : `Arraste para mover · Duplo clique para minimizar (${formatShortcutText(shortcuts.toggleAiMinimize)})`
              }
              className={`${
                isUltraCompact ? 'h-3.5' : 'h-5'
              } px-3 flex items-center justify-center relative shrink-0 touch-none select-none cursor-grab active:cursor-grabbing border-b transition-colors ${
                interactionKind === 'drag'
                  ? 'bg-blue-500/12 dark:bg-sky-400/12 border-blue-500/25 dark:border-sky-400/25'
                  : 'bg-neutral-100/85 dark:bg-neutral-900/95 border-neutral-200/70 dark:border-neutral-800/80 hover:bg-neutral-200/70 dark:hover:bg-neutral-800/80'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-10 h-1 rounded-full transition-colors ${
                  interactionKind === 'drag'
                    ? 'bg-blue-600 dark:bg-sky-400'
                    : 'bg-neutral-300 dark:bg-neutral-600'
                }`}
              />
            </div>
          )}

          {/* Panel Header */}
          <div
            className={`treks-glass-subtle anim-tabbar-in ${
              isUltraCompact
                ? 'px-2 py-2 border-b space-y-1.5'
                : `px-3.5 ${isFloatingDesktop ? 'pt-2.5' : 'pt-3'} ${
                    isFloatingMinimized ? 'pb-2.5 border-b-0' : 'pb-3 border-b space-y-2.5'
                  }`
            } shrink-0`}
          >
            {!isUltraCompact && (
            <div
              onPointerDown={
                isFloatingDesktop
                  ? (e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('button, a, input, textarea, select, [data-no-drag]')) {
                        return;
                      }
                      startPanelInteraction('drag', e);
                    }
                  : undefined
              }
              onDoubleClick={
                isFloatingDesktop
                  ? (e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('button, a, input, textarea, select, [data-no-drag]')) {
                        return;
                      }
                      updatePanelLayout((prev) => ({
                        ...prev,
                        minimized: !prev.minimized,
                      }));
                    }
                  : undefined
              }
              className={`flex items-center justify-between gap-2 ${
                isFloatingDesktop
                  ? 'cursor-grab active:cursor-grabbing select-none touch-none'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isFloatingDesktop && (
                  <GripVertical
                    className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0 -ml-1"
                    aria-hidden="true"
                  />
                )}
                <div className={isFloatingDesktop ? 'pointer-events-none shrink-0' : 'shrink-0'}>
                  <ScottMascot
                    size="md"
                    mood={isLoading ? 'working' : 'idle'}
                    interactive={!isFloatingDesktop}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2 className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 truncate leading-tight">
                      Treks AI
                    </h2>
                    {isFloatingDesktop && !isFloatingMinimized && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-medium bg-blue-500/10 text-blue-700 dark:bg-sky-400/15 dark:text-sky-300 border border-blue-500/20 dark:border-sky-400/25 shrink-0">
                        Flutuante
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                    {isFloatingMinimized
                      ? `Agente Scott · ${safeRemaining}/${creditsLimit} créd.`
                      : `Agente Scott · ${activeTabStats.join(' · ')}${codingInPortuguese ? ' · PT-BR' : ''}`}
                  </p>
                </div>
              </div>

              <div
                data-no-drag="true"
                className="flex items-center gap-0.5 shrink-0 p-0.5 rounded-lg bg-neutral-200/50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60"
              >
                {/* Floating quick size & snap presets menu */}
                {isFloatingDesktop && (
                  <div ref={layoutMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setIsLayoutMenuOpen((prev) => !prev)}
                      data-tooltip="Tamanho e posição"
                      aria-label="Escolher tamanho ou posição da janela"
                      aria-expanded={isLayoutMenuOpen}
                      className={`h-6 w-6 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                        isLayoutMenuOpen
                          ? 'bg-white dark:bg-neutral-700 text-blue-600 dark:text-sky-300 shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-white/70 dark:hover:bg-neutral-700/60'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {isLayoutMenuOpen && (
                      <div className="treks-glass-popover anim-dropdown-in absolute right-0 top-8 z-[80] w-48 rounded-xl border p-1.5 space-y-1">
                        <p className="px-2 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                          Tamanho da janela
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            onClick={() => applyFloatingPreset('min')}
                            data-tooltip={`280×280 (${formatShortcutText(shortcuts.aiSizeMin)})`}
                            className="px-1.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-sky-950/50 dark:hover:border-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            280
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFloatingPreset('default')}
                            data-tooltip={`Padrão (${formatShortcutText(shortcuts.aiSizeDefault)})`}
                            className="px-1.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-sky-950/50 dark:hover:border-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            Padrão
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFloatingPreset('wide')}
                            data-tooltip={`Amplo (${formatShortcutText(shortcuts.aiSizeWide)})`}
                            className="px-1.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-sky-950/50 dark:hover:border-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            Amplo
                          </button>
                        </div>

                        <div className="h-px bg-neutral-200 dark:bg-neutral-800 my-1" />

                        <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                          Posição rápida
                        </p>
                        <button
                          type="button"
                          onClick={() => applyFloatingPreset('snap-left')}
                          data-tooltip={formatShortcutText(shortcuts.aiSnapLeft)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11.5px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <AlignLeft className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>Encostar à esquerda</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyFloatingPreset('snap-right')}
                          data-tooltip={formatShortcutText(shortcuts.aiSnapRight)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11.5px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <AlignRight className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>Encostar à direita</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyFloatingPreset('dock')}
                          data-tooltip={formatShortcutText(shortcuts.toggleAiFloating)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11.5px] font-medium text-blue-700 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
                        >
                          <PanelRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Acoplar na tela tripla</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Desktop Float / Dock / Minimize controls */}
                {isDesktop && isFloatingDesktop && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePanelLayout((prev) => ({
                        ...prev,
                        minimized: !prev.minimized,
                      }))
                    }
                    data-tooltip={`${isFloatingMinimized ? 'Expandir IA' : 'Minimizar IA'} (${formatShortcutText(shortcuts.toggleAiMinimize)})`}
                    aria-label={isFloatingMinimized ? 'Expandir painel da IA' : 'Minimizar painel da IA'}
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-white/80 dark:hover:bg-neutral-700/70 transition-colors cursor-pointer"
                  >
                    {isFloatingMinimized ? (
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                {isDesktop && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePanelLayout((prev) => ({
                        ...prev,
                        mode: prev.mode === 'floating' ? 'docked' : 'floating',
                        minimized: false,
                      }))
                    }
                    data-tooltip={`${
                      isFloatingDesktop
                        ? 'Acoplar à direita'
                        : 'Destacar em janela flutuante'
                    } (${formatShortcutText(shortcuts.toggleAiFloating)})`}
                    aria-label={
                      isFloatingDesktop
                        ? 'Acoplar painel da IA à direita'
                        : 'Destacar painel da IA como janela flutuante'
                    }
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-blue-600 dark:hover:text-sky-300 hover:bg-white/80 dark:hover:bg-neutral-700/70 transition-colors cursor-pointer"
                  >
                    {isFloatingDesktop ? (
                      <PanelRight className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                {!isFloatingMinimized && (
                  <button
                    type="button"
                    onClick={onToggleCompletionSound}
                    aria-pressed={completionSoundEnabled}
                    data-tooltip={
                      completionSoundEnabled
                        ? 'Som ao concluir ativo'
                        : 'Som ao concluir silenciado'
                    }
                    aria-label={
                      completionSoundEnabled
                        ? 'Desativar som ao concluir trabalho da IA'
                        : 'Ativar som ao concluir trabalho da IA'
                    }
                    className={`h-6 w-6 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                      completionSoundEnabled
                        ? 'text-blue-600 dark:text-sky-400 hover:bg-white/80 dark:hover:bg-neutral-700/70'
                        : 'text-neutral-400 dark:text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-white/80 dark:hover:bg-neutral-700/70'
                    }`}
                  >
                    {completionSoundEnabled ? (
                      <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                {!isFloatingMinimized && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearConversation}
                    disabled={isLoading}
                    data-tooltip={`Limpar conversa (${formatShortcutText(shortcuts.clearAiChat)})`}
                    aria-label="Limpar conversa do Treks AI"
                    className="h-6 px-1.5 inline-flex items-center gap-1 text-[11px] font-medium rounded-md text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-white/80 dark:hover:bg-neutral-700/70 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  data-tooltip={`Fechar Treks AI (${formatShortcutText(shortcuts.toggleAi)})`}
                  aria-label="Fechar Treks AI"
                  className="h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            )}

            {!isFloatingMinimized && (
              <>
                {/* AI Mode Selector: Editar código or Conversar */}
                {isCodeLocked ? (
                  <div
                    data-tooltip="Código trancado (modo Conversar ativo)"
                    className={`flex items-center justify-between gap-2 ${
                      isUltraCompact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                    } rounded-xl border border-amber-400/40 dark:border-amber-500/35 bg-amber-500/12 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 font-medium`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Somente leitura · Conversar</span>
                    </span>
                  </div>
                ) : (
                  <div
                    data-tooltip={`Alternar modo (${formatShortcutText(shortcuts.toggleAiEditMode)})`}
                  >
                    <SlidingSegmented<'edit' | 'chat'>
                      role="radiogroup"
                      ariaLabel="Modo da IA"
                      layout="grid"
                      size={isUltraCompact ? 'xs' : 'sm'}
                      value={allowEdits ? 'edit' : 'chat'}
                      onChange={(next) => onChangeAllowEdits(next === 'edit')}
                      recalcKey={`${isUltraCompact}-${isFloatingDesktop}-${panelLayout.floatingWidth}-${panelLayout.dockedWidth}`}
                      containerClassName={
                        isUltraCompact ? 'p-0.5 rounded-lg' : 'p-1 rounded-xl'
                      }
                      thumbClassName={
                        isUltraCompact ? 'rounded-md' : 'rounded-lg'
                      }
                      items={[
                        {
                          id: 'edit',
                          label: (
                            <>
                              <PencilLine
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  allowEdits
                                    ? 'text-blue-600 dark:text-sky-400'
                                    : 'text-neutral-400 dark:text-neutral-500'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate">Editar código</span>
                            </>
                          ),
                          className: isUltraCompact ? 'text-[11px]' : 'text-xs',
                        },
                        {
                          id: 'chat',
                          label: (
                            <>
                              <MessageCircle
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  !allowEdits
                                    ? 'text-neutral-700 dark:text-neutral-200'
                                    : 'text-neutral-400 dark:text-neutral-500'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate">Conversar</span>
                            </>
                          ),
                          className: isUltraCompact ? 'text-[11px]' : 'text-xs',
                        },
                      ]}
                    />
                  </div>
                )}

                {/* User 500-Credit Allowance Meter */}
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-medium tabular-nums truncate ${
                        isOutOfCredits
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : isLowCredits
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      Créditos: <span className="font-mono font-semibold">{safeRemaining}</span> /{' '}
                      <span className="font-mono">{creditsLimit}</span>
                    </span>
                    <span
                      className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                        exceedsCredits
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : pendingCharCost > 0
                          ? 'text-blue-700 dark:text-sky-300 font-medium'
                          : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    >
                      {pendingCharCost > 0
                        ? `-${pendingCharCost} ${pendingCharCost === 1 ? 'crédito' : 'créditos'}`
                        : creditsResetCountdown
                        ? creditsResetCountdown
                        : 'renova em 24h'}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Créditos restantes do Agente Scott"
                    aria-valuemin={0}
                    aria-valuemax={creditsLimit}
                    aria-valuenow={safeRemaining}
                    className="h-1.5 w-full rounded-full bg-neutral-200/80 dark:bg-neutral-800 overflow-hidden"
                  >
                    <div
                      style={{width: `${creditsPercent}%`}}
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOutOfCredits
                          ? 'bg-red-500'
                          : isLowCredits
                          ? 'bg-amber-500'
                          : 'bg-blue-600 dark:bg-sky-400'
                      }`}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {!isFloatingMinimized && (
            <>
          {/* Message Feed */}
          <div className={`flex-1 min-h-0 overflow-y-auto ${isUltraCompact ? 'px-2 py-2 space-y-2' : 'px-3.5 py-3 space-y-3'}`}>
            {messages.length === 0 && !isLoading ? (
              isUltraCompact ? (
                <div className="h-full flex items-center justify-center text-center px-2">
                  <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                    Envie uma mensagem para o chat.
                  </p>
                </div>
              ) : (
              <motion.div
                initial={reduceMotion ? false : {opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
                className="space-y-3"
              >
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-3.5 flex items-center gap-3">
                  <ScottMascot size="lg" mood="idle" showShadow interactive />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                      Oi! Eu sou o Agente Scott
                    </p>
                    <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400 mt-0.5">
                      {allowEdits && !isCodeLocked
                        ? 'Inspeciono, audito e programo em HTML, CSS, JS, TS e React de forma autônoma, em qualquer aba.'
                        : `Modo conversa ativo — analiso e tiro dúvidas sobre todo o seu projeto (${availableLanguagesSummary}).`}
                    </p>
                  </div>
                </div>

                {quickSuggestionsEnabled && (
                  <div className="space-y-2">
                    <span className="block px-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Sugestões rápidas
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {STARTER_PROMPTS.map((suggestion, index) => {
                        const iconBox =
                          suggestion.icon === 'wand' ? (
                            <span className="w-6 h-6 rounded-md bg-blue-50 dark:bg-sky-950/70 text-blue-600 dark:text-sky-400 inline-flex items-center justify-center shrink-0">
                              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          ) : suggestion.icon === 'bug' ? (
                            <span className="w-6 h-6 rounded-md bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 inline-flex items-center justify-center shrink-0">
                              <Bug className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          ) : suggestion.icon === 'phone' ? (
                            <span className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
                              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-md bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 inline-flex items-center justify-center shrink-0">
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          );

                        const suggestionCost = computePromptCreditCost(suggestion.prompt, 0);
                        const suggestionDisabled =
                          isOutOfCredits || suggestionCost > safeRemaining;
                        return (
                          <motion.button
                            key={suggestion.title}
                            type="button"
                            disabled={suggestionDisabled}
                            initial={reduceMotion ? false : {opacity: 0, y: 6}}
                            animate={{opacity: 1, y: 0}}
                            transition={
                              reduceMotion
                                ? {duration: 0.01}
                                : {
                                    delay: 0.03 * index,
                                    duration: 0.22,
                                    ease: [0.22, 1, 0.36, 1],
                                  }
                            }
                            onClick={() => void handleSubmit(suggestion.prompt)}
                            className="group treks-glass-card w-full text-left p-2.5 rounded-xl border hover:border-blue-500/45 dark:hover:border-sky-400/45 disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-150 active:scale-[0.98] cursor-pointer flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              {iconBox}
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                                <span>-{suggestionCost}cr</span>
                                <ArrowUpRight
                                  className="w-3.5 h-3.5 group-hover:text-blue-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                                  aria-hidden="true"
                                />
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-tight truncate">
                                {suggestion.title}
                              </span>
                              <span className="block text-[10.5px] text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                                {suggestion.hint}
                              </span>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
              )
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={reduceMotion ? false : {opacity: 0, y: 8, scale: 0.985}}
                      animate={{opacity: 1, y: 0, scale: 1}}
                      transition={{duration: 0.22, ease: [0.22, 1, 0.36, 1]}}
                      className="flex justify-end"
                    >
                      <div className="max-w-[88%] rounded-2xl rounded-br-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 px-3.5 py-2.5 shadow-sm ring-1 ring-black/10 dark:ring-white/20 space-y-2">
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="space-y-1.5">
                            {msg.attachments.map((att) =>
                              att.kind === 'image' ? (
                                <img
                                  key={att.id}
                                  src={att.previewUrl}
                                  alt={att.name}
                                  className="max-h-40 w-auto rounded-xl object-cover border border-white/15 dark:border-black/15"
                                />
                              ) : (
                                <div
                                  key={att.id}
                                  className="rounded-xl bg-white/10 dark:bg-black/10 p-1.5 space-y-1"
                                >
                                  <span className="block text-[10px] opacity-80 truncate px-1">
                                    {att.name}
                                  </span>
                                  <audio
                                    controls
                                    src={att.previewUrl}
                                    className="w-full h-7"
                                  />
                                </div>
                              )
                            )}
                          </div>
                        )}
                        {msg.text && (
                          <p className="text-[12.5px] leading-[1.55] whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                }

                const editedLabels = msg.editedCode
                  ? getEditedTabLabels(msg.editedCode)
                  : [];

                return (
                  <motion.div
                    key={msg.id}
                    initial={reduceMotion ? false : {opacity: 0, y: 10, scale: 0.985}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
                    className={`rounded-2xl border px-3.5 py-3 space-y-2.5 ${
                      msg.error
                        ? 'border-red-400/40 dark:border-red-500/35 bg-red-500/10 dark:bg-red-950/35 text-red-900 dark:text-red-200'
                        : 'treks-glass-card text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        {msg.error && (
                          <AlertCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {msg.modelUsed
                            ? `Agente Scott · ${MODEL_SHORT_LABELS[msg.modelUsed]}${msg.fallbackUsed ? ' (automático)' : ''}`
                            : 'Agente Scott · Treks AI'}
                        </span>
                      </span>
                      <span className="font-mono font-medium tabular-nums text-[10.5px] text-neutral-400 dark:text-neutral-500 whitespace-nowrap shrink-0">
                        {typeof msg.creditsCharged === 'number' && !msg.error
                          ? `-${msg.creditsCharged} cr · `
                          : ''}
                        {typeof msg.durationMs === 'number'
                          ? msg.error
                            ? `Em ${formatAiDuration(msg.durationMs)}`
                            : `Concluído em ${formatAiDuration(msg.durationMs)}`
                          : ''}
                      </span>
                    </div>

                    {msg.agentActions && msg.agentActions.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-blue-700 dark:text-sky-300">
                        {msg.agentActions.map((actionLabel) => (
                          <span
                            key={actionLabel}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-500/10 dark:bg-sky-400/12 border border-blue-500/20 dark:border-sky-400/20"
                          >
                            <Check className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            <span>{actionLabel}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <AssistantMessageBody text={msg.text} />

                    {msg.sources && msg.sources.length > 0 ? (
                      <div className="pt-2.5 border-t border-black/[0.07] dark:border-white/[0.08] space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                          <Globe className="w-3 h-3" aria-hidden="true" />
                          <span>Fontes do Google</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-black/[0.07] dark:border-white/[0.1] bg-white/60 dark:bg-white/[0.05] text-[11px] font-medium text-blue-700 dark:text-sky-300 hover:border-blue-500/40 dark:hover:border-sky-400/40 max-w-full truncate transition-colors"
                            >
                              <span className="truncate max-w-[175px]">
                                {src.title}
                              </span>
                              <ExternalLink
                                className="w-2.5 h-2.5 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : msg.searchFallback ? (
                      <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center gap-1.5 text-[10px] text-neutral-500 dark:text-neutral-400">
                        <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          Cota da Pesquisa Google indisponível na chave atual (Settings &gt; Secrets) — resposta gerada sem busca na web.
                        </span>
                      </div>
                    ) : null}

                    {msg.editedCode && editedLabels.length > 0 && (
                      <div className="pt-2.5 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-2 flex-wrap">
                        <div className="min-w-0 flex-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                            {editedLabels.join(' · ')}
                          </span>
                          {msg.editSummary ? ` — ${msg.editSummary}` : ''}
                        </div>

                        {msg.applied ? (
                          <button
                            type="button"
                            disabled={isCodeLocked}
                            onClick={() => onUndoMessageEdit(msg.id)}
                            data-tooltip="Desfazer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-black/[0.1] dark:border-white/[0.14] bg-white/80 dark:bg-white/[0.08] text-neutral-800 dark:text-neutral-100 hover:bg-white dark:hover:bg-white/[0.14] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Undo2 className="w-3 h-3" aria-hidden="true" />
                            <span>Desfazer</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isCodeLocked}
                            onClick={() => onApplyMessageEdit(msg.id)}
                            data-tooltip="Aplicar no código"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Aplicar no código</span>
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}

            {isLoading && (
              <motion.div
                initial={reduceMotion ? false : {opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                className="treks-glass-card rounded-2xl border overflow-hidden text-xs text-neutral-600 dark:text-neutral-300"
              >
                <div className="relative h-0.5 w-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div className="treks-code-sweep h-full w-1/2 bg-blue-600 dark:bg-sky-400 rounded-full" />
                </div>
                <div className="px-3.5 py-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles
                        className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 animate-pulse shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                        {activeProgressStep?.label ??
                          (allowEdits && !isCodeLocked
                            ? 'Construindo código em tempo real...'
                            : 'Scott está respondendo...')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-semibold tabular-nums text-[11px] text-blue-700 dark:text-sky-300">
                        {formatAiDuration(elapsedMs)}
                      </span>
                      <button
                        type="button"
                        onClick={onStopAi}
                        aria-label="Parar atividade da IA"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 text-[10.5px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                        <span>Parar</span>
                      </button>
                    </div>
                  </div>

                  {progressSteps.length > 0 && (
                    <ol className="space-y-1.5 pt-1 border-t border-neutral-100 dark:border-neutral-800/80">
                      {progressSteps.map((step) => {
                        const isDone = step.status === 'done';
                        return (
                          <li
                            key={step.id}
                            className={`flex items-center gap-2 text-[11px] leading-snug ${
                              isDone
                                ? 'text-neutral-400 dark:text-neutral-500'
                                : 'text-neutral-800 dark:text-neutral-200 font-medium'
                            }`}
                          >
                            {isDone ? (
                              <Check
                                className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="w-3 h-3 inline-flex items-center justify-center shrink-0"
                                aria-hidden="true"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-sky-400 animate-ping" />
                              </span>
                            )}
                            <span className="truncate">{step.label}</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {streamingReply && streamingReply.trim().length > 0 && (
                    <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300">
                      <AssistantMessageBody text={streamingReply} />
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            <div ref={feedEndRef} />
          </div>

          {/* Modern Frosted Composer Dock */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`treks-glass-subtle ${isUltraCompact ? 'p-2' : 'p-3'} border-t shrink-0 space-y-2`}
          >
            {isOutOfCredits ? (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2 rounded-xl border border-red-400/45 dark:border-red-500/40 bg-red-500/12 dark:bg-red-950/40 text-[11px] font-medium text-red-800 dark:text-red-200"
              >
                <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {creditsResetCountdown
                    ? `Seus ${creditsLimit} créditos acabaram — ${creditsResetCountdown}.`
                    : `Seus ${creditsLimit} créditos acabaram. Eles serão renovados automaticamente em até 24 horas.`}
                </span>
              </div>
            ) : exceedsCredits ? (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2 rounded-xl border border-amber-400/45 dark:border-amber-500/40 bg-amber-500/12 dark:bg-amber-950/35 text-[11px] font-medium text-amber-800 dark:text-amber-200"
              >
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  Este prompt consome {pendingCharCost} créditos (1 por caractere), mas você tem apenas {safeRemaining} restantes.
                </span>
              </div>
            ) : null}

            {panelError && (
              <div
                role="alert"
                className="anim-slide-down flex items-start justify-between gap-2 px-3 py-2 rounded-xl border border-red-400/40 dark:border-red-500/35 bg-red-500/10 dark:bg-red-950/35 text-[11px] text-red-800 dark:text-red-200"
              >
                <div className="flex items-start gap-1.5 min-w-0">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{panelError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelError(null)}
                  aria-label="Fechar aviso"
                  className="text-red-600 dark:text-red-300 hover:opacity-75 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Pending Attachments Preview */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {attachments.map((att) =>
                  att.kind === 'image' ? (
                    <div key={att.id} className="anim-pop-in relative group">
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="w-14 h-14 rounded-xl object-cover border border-black/10 dark:border-white/15 shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        aria-label={`Remover ${att.name}`}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div
                      key={att.id}
                      className="treks-glass-card flex items-center gap-2 px-2.5 py-1.5 rounded-xl border max-w-full"
                    >
                      <AudioLines
                        className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0"
                        aria-hidden="true"
                      />
                      <audio controls src={att.previewUrl} className="h-7 max-w-[175px]" />
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        aria-label={`Remover ${att.name}`}
                        className="p-0.5 rounded text-neutral-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

            {/* Live Microphone Recording Bar */}
            {isRecording && (
              <div className="anim-slide-down flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-red-400/40 dark:border-red-500/35 bg-red-500/10 dark:bg-red-950/35">
                <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 font-medium">
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse shrink-0" />
                  <span>Gravando áudio</span>
                  <span className="font-mono tabular-nums text-[11px]">
                    {formatDuration(recordingSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStopRecording(true)}
                    className="px-2 py-1 text-[11px] font-medium rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStopRecording(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                    <span>Usar áudio</span>
                  </button>
                </div>
              </div>
            )}

            <div className={`treks-glass-card ${isUltraCompact ? 'rounded-xl flex items-center gap-1.5 px-2 py-1.5' : 'rounded-2xl'} border focus-within:border-blue-500/50 dark:focus-within:border-sky-400/50 focus-within:ring-2 focus-within:ring-blue-500/15 dark:focus-within:ring-sky-400/15 transition-all`}>
              <textarea
                ref={textareaRef}
                rows={isUltraCompact ? 1 : 2}
                value={prompt}
                disabled={isLoading || isOutOfCredits}
                onPaste={handlePaste}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, isUltraCompact ? 64 : 140)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                placeholder={
                  isOutOfCredits
                    ? 'Seus 500 créditos acabaram'
                    : isUltraCompact
                    ? 'Mensagem...'
                    : allowEdits && !isCodeLocked
                    ? 'Peça ao Agente Scott para criar/editar código, cole imagem ou grave áudio...'
                    : 'Converse com o Agente Scott, tire dúvidas, cole imagem ou grave áudio...'
                }
                aria-label="Prompt para o Treks AI"
                className={`${
                  isUltraCompact
                    ? 'flex-1 min-w-0 resize-none bg-transparent py-0.5 text-xs max-h-[64px]'
                    : 'w-full resize-none bg-transparent px-3.5 pt-2.5 pb-1.5 text-xs max-h-[140px]'
                } text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none disabled:opacity-50`}
              />

              <div className={isUltraCompact ? 'flex items-center shrink-0' : 'px-2.5 pb-2 flex items-center justify-between gap-2'}>
                <div className={isUltraCompact ? 'hidden' : 'flex items-center gap-1.5'}>
                  <div ref={attachMenuRef} className="relative flex items-center">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) {
                          void addFiles(e.target.files, 'image');
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) {
                          void addFiles(e.target.files, 'audio');
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />

                    <AnimatePresence>
                      {isAttachMenuOpen && (
                        <motion.div
                          role="menu"
                          aria-label="Opções de anexo e gravação"
                          initial={reduceMotion ? false : {opacity: 0, y: 8, scale: 0.94}}
                          animate={{opacity: 1, y: 0, scale: 1}}
                          exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: 6, scale: 0.95}}
                          transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
                          className="treks-glass-popover absolute left-0 bottom-full mb-2 z-30 w-52 p-1.5 rounded-2xl border origin-bottom-left"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            disabled={isLoading || isRecording || attachments.length >= MAX_ATTACHMENTS}
                            onClick={() => {
                              setIsAttachMenuOpen(false);
                              imageInputRef.current?.click();
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-800 dark:text-neutral-100 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-2">
                              <ImagePlus className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                              <span>Imagem</span>
                            </span>
                            <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                              Ctrl + V
                            </span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            disabled={isLoading || isRecording || attachments.length >= MAX_ATTACHMENTS}
                            onClick={() => {
                              setIsAttachMenuOpen(false);
                              audioInputRef.current?.click();
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-800 dark:text-neutral-100 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-2">
                              <AudioLines className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                              <span>Áudio</span>
                            </span>
                            <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                              Arquivo
                            </span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            disabled={isLoading || attachments.length >= MAX_ATTACHMENTS}
                            onClick={() => {
                              setIsAttachMenuOpen(false);
                              if (isRecording) {
                                handleStopRecording(false);
                              } else {
                                void handleStartRecording();
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                              isRecording
                                ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                                : 'text-neutral-800 dark:text-neutral-100 hover:bg-black/[0.06] dark:hover:bg-white/10'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Mic
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isRecording ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{isRecording ? 'Parar gravação' : 'Gravar áudio'}</span>
                            </span>
                            <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                              {formatShortcutText(shortcuts.toggleAiVoiceRecord)}
                            </span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setIsThinkingMenuOpen(false);
                        setIsModelMenuOpen(false);
                        setIsAttachMenuOpen((prev) => !prev);
                      }}
                      data-tooltip="Anexar ou gravar"
                      aria-label="Anexar imagem, áudio ou gravar"
                      aria-haspopup="menu"
                      aria-expanded={isAttachMenuOpen}
                      className={`h-8 w-8 inline-flex items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-40 ${
                        isRecording
                          ? 'border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-300'
                          : isAttachMenuOpen
                          ? 'border-blue-500/35 dark:border-sky-400/35 bg-blue-500/12 dark:bg-sky-400/15 text-blue-700 dark:text-sky-300'
                          : 'border-black/[0.08] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.05] text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/12'
                      }`}
                    >
                      <Plus
                        className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isAttachMenuOpen ? 'rotate-45' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Expandable Brain Reasoning Level Selector */}
                  <div ref={thinkingMenuRef} className="relative flex items-center">
                    <AnimatePresence>
                      {isThinkingMenuOpen && (
                        <motion.div
                          role="radiogroup"
                          aria-label="Nível de raciocínio da IA"
                          initial={reduceMotion ? false : {opacity: 0, y: 8, scale: 0.94}}
                          animate={{opacity: 1, y: 0, scale: 1}}
                          exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: 6, scale: 0.95}}
                          transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
                          className="treks-glass-popover absolute left-0 bottom-full mb-2 z-30 w-60 p-1.5 rounded-2xl border origin-bottom-left"
                        >
                          <div className="px-2.5 pt-1 pb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            <Brain className="w-3 h-3 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                            <span>Nível de raciocínio</span>
                          </div>
                          <div className="space-y-0.5">
                            {THINKING_LEVEL_OPTIONS.map((option) => {
                              const isSelected = thinkingLevel === option.id;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  disabled={isLoading}
                                  onClick={() => {
                                    onChangeThinkingLevel(option.id);
                                    setIsThinkingMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-40 ${
                                    isSelected
                                      ? 'bg-blue-600/12 dark:bg-sky-400/15 text-blue-800 dark:text-sky-200'
                                      : 'text-neutral-800 dark:text-neutral-100 hover:bg-black/[0.06] dark:hover:bg-white/10'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold leading-tight">
                                      {option.label}
                                    </div>
                                    <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                                      {option.hint}
                                    </div>
                                  </div>
                                  {isSelected && (
                                    <Check
                                      className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setIsAttachMenuOpen(false);
                        setIsModelMenuOpen(false);
                        setIsThinkingMenuOpen((prev) => !prev);
                      }}
                      data-tooltip={`Raciocínio: ${currentThinkingOption.label}`}
                      aria-label={`Nível de raciocínio: ${currentThinkingOption.label}`}
                      aria-haspopup="true"
                      aria-expanded={isThinkingMenuOpen}
                      className={`h-8 w-8 inline-flex items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-40 ${
                        isThinkingMenuOpen
                          ? 'border-blue-500/35 dark:border-sky-400/35 bg-blue-500/12 dark:bg-sky-400/15 text-blue-700 dark:text-sky-300'
                          : 'border-black/[0.08] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.05] text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/12'
                      }`}
                    >
                      <Brain className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Expandable Model Selector */}
                  <div ref={modelMenuRef} className="relative flex items-center">
                    <AnimatePresence>
                      {isModelMenuOpen && (
                        <motion.div
                          role="radiogroup"
                          aria-label="Modelo de IA do Treks AI"
                          initial={reduceMotion ? false : {opacity: 0, y: 8, scale: 0.94}}
                          animate={{opacity: 1, y: 0, scale: 1}}
                          exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: 6, scale: 0.95}}
                          transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
                          className="treks-glass-popover absolute left-0 bottom-full mb-2 z-30 w-64 p-1.5 rounded-2xl border origin-bottom-left"
                        >
                          <div className="px-2.5 pt-1 pb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            <Sparkles className="w-3 h-3 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                            <span>Modelo de IA</span>
                          </div>
                          <div className="space-y-0.5">
                            {AI_MODEL_OPTIONS.map((option) => {
                              const isSelected = modelPreference === option.id;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  disabled={isLoading}
                                  onClick={() => {
                                    onChangeModelPreference(option.id);
                                    setIsModelMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-40 ${
                                    isSelected
                                      ? 'bg-blue-600/12 dark:bg-sky-400/15 text-blue-800 dark:text-sky-200'
                                      : 'text-neutral-800 dark:text-neutral-100 hover:bg-black/[0.06] dark:hover:bg-white/10'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold leading-tight">
                                      {option.label}
                                    </div>
                                    <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                                      {option.hint}
                                    </div>
                                  </div>
                                  {isSelected && (
                                    <Check
                                      className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setIsAttachMenuOpen(false);
                        setIsThinkingMenuOpen(false);
                        setIsModelMenuOpen((prev) => !prev);
                      }}
                      data-tooltip={`Modelo: ${currentModelOption.label}`}
                      aria-label={`Modelo de IA: ${currentModelOption.label}`}
                      aria-haspopup="true"
                      aria-expanded={isModelMenuOpen}
                      className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border text-[11px] font-medium transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                        isModelMenuOpen
                          ? 'border-blue-500/35 dark:border-sky-400/35 bg-blue-500/12 dark:bg-sky-400/15 text-blue-700 dark:text-sky-300'
                          : 'border-black/[0.08] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.05] text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/12'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{currentModelOption.shortLabel}</span>
                    </button>
                  </div>
                </div>

                {isLoading ? (
                  <RippleButton
                    type="button"
                    hoverScale={1.06}
                    tapScale={0.94}
                    onClick={onStopAi}
                    data-tooltip="Parar IA"
                    aria-label="Parar atividade da Treks AI"
                    className="relative overflow-hidden h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer shrink-0 shadow-xs text-[11px] font-semibold"
                  >
                    <RippleButtonRipples color="rgba(255, 255, 255, 0.3)" />
                    <Square className="relative z-10 w-3 h-3 fill-current" aria-hidden="true" />
                    <span className="relative z-10">Parar</span>
                  </RippleButton>
                ) : (
                  <RippleButton
                    type="button"
                    hoverScale={1.06}
                    tapScale={0.94}
                    disabled={
                      isRecording ||
                      isOutOfCredits ||
                      exceedsCredits ||
                      (!prompt.trim() && attachments.length === 0)
                    }
                    onClick={() => void handleSubmit()}
                    data-tooltip="Enviar (Enter)"
                    aria-label="Enviar para o Treks AI"
                    className="relative overflow-hidden h-8 w-8 inline-flex items-center justify-center rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 disabled:opacity-35 transition-opacity cursor-pointer shrink-0 shadow-xs"
                  >
                    <RippleButtonRipples color="rgba(128, 128, 128, 0.35)" />
                    <ArrowUp className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                  </RippleButton>
                )}
              </div>
            </div>
          </div>
            </>
          )}
        </div>
      </aside>
  );

  const interactionOverlay =
    interactionKind && typeof document !== 'undefined'
      ? createPortal(
          <>
            <div
              aria-hidden="true"
              className={`fixed inset-0 z-[9999] select-none touch-none ${interactionCursorClass}`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-[10000] px-3.5 py-1.5 rounded-full bg-neutral-900/92 dark:bg-neutral-100/95 text-white dark:text-neutral-950 text-[11px] font-medium font-mono tabular-nums shadow-xl flex items-center gap-1.5 border border-white/10 dark:border-black/10"
            >
              <Move className="w-3 h-3 shrink-0" aria-hidden="true" />
              {interactionKind === 'drag'
                ? 'Arrastando janela do Scott'
                : interactionKind === 'dock-resize'
                ? `Largura: ${panelLayout.dockedWidth} px`
                : `${panelLayout.floatingWidth} × ${panelLayout.floatingHeight} px`}
            </div>
          </>,
          document.body
        )
      : null;

  return (
    <>
      {interactionOverlay}

      {/* Soft backdrop ONLY on narrow mobile phones (<640px) where the drawer overlaps the full screen */}
      {!isDesktop && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className={`fixed inset-0 z-30 bg-black/25 sm:hidden ${
            isClosing ? 'anim-backdrop-out pointer-events-none' : 'anim-backdrop-in'
          }`}
        />
      )}

      {isFloatingDesktop && typeof document !== 'undefined'
        ? createPortal(panelContent, document.body)
        : panelContent}
    </>
  );
}
