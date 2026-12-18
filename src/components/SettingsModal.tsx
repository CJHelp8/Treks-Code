import React, {useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  AlertCircle,
  Bell,
  Brain,
  Camera,
  Check,
  ChevronDown,
  Code2,
  Columns2,
  Columns3,
  Keyboard,
  Languages,
  LogIn,
  MousePointer2,
  Palette,
  PencilLine,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {MAX_DISPLAY_NAME_LENGTH} from '../services/firestoreSnippets';
import {
  AiModelPreference,
  AiThinkingLevel,
  InitialEditorLayout,
  KeyBinding,
  ScottCursorSettings,
  ShortcutActionId,
  ShortcutMap,
  SoundSettings,
  SyntaxThemeId,
  UserCursorNameMode,
  UserCursorSettings,
} from '../types/snippet';
import {playAiCompletionSound, playKeystrokeSound} from '../utils/sound';
import {
  SHORTCUT_ACTIONS,
  areBindingsEqual,
  captureKeyBindingFromEvent,
  findDuplicateShortcutGroups,
  findShortcutConflict,
  formatShortcutKeys,
  formatShortcutText,
  getDefaultShortcuts,
  matchesShortcutSearchQuery,
} from '../utils/shortcuts';
import {
  DEFAULT_SCOTT_CURSOR_SETTINGS,
  DEFAULT_USER_CURSOR_SETTINGS,
  compressImageToDataUrl,
  formatCreditsResetCountdown,
} from '../utils/storage';
import {SYNTAX_THEMES, getSyntaxTheme} from '../utils/syntaxThemes';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';
import {
  SCOTT_CURSOR_NAME_PRESETS,
  ScottCursorPreview,
  USER_CURSOR_COLOR_PRESETS,
  USER_CURSOR_EFFECT_OPTIONS,
  USER_CURSOR_MOTION_PRESETS,
  USER_CURSOR_NAME_PRESETS,
  UserCursorPreview,
} from './UserCursorLayer';
import {ScottMascot} from './ScottMascot';

type SettingsTab = 'editor' | 'ai' | 'visual' | 'cursor' | 'shortcuts' | 'profile';

interface SettingsModalProps {
  isOpen: boolean;
  user: User | null;
  profileName: string;
  profilePhoto: string;
  isSavingProfile: boolean;
  soundSettings: SoundSettings;
  codingInPortuguese: boolean;
  keepCssInHtml: boolean;
  initialEditorLayout: InitialEditorLayout;
  aiAllowEdits: boolean;
  aiModelPreference: AiModelPreference;
  aiThinkingLevel: AiThinkingLevel;
  aiCompletionSoundEnabled: boolean;
  aiQuickSuggestionsEnabled: boolean;
  aiCreditsLimit?: number;
  aiCreditsUsed?: number;
  aiCreditsRemaining?: number;
  aiCreditsResetAt?: number;
  theme: 'light' | 'dark';
  syntaxTheme: SyntaxThemeId;
  userCursorSettings: UserCursorSettings;
  scottCursorSettings: ScottCursorSettings;
  shortcuts: ShortcutMap;
  onClose: () => void;
  onSaveProfile: (name: string, photoURL: string) => Promise<void>;
  onSignIn: () => void;
  onChangeSoundSettings: (next: SoundSettings) => void;
  onChangeCodingInPortuguese: (enabled: boolean) => void;
  onChangeKeepCssInHtml: (enabled: boolean) => void;
  onChangeInitialEditorLayout: (layout: InitialEditorLayout) => void;
  onChangeAiAllowEdits: (enabled: boolean) => void;
  onChangeAiModelPreference: (pref: AiModelPreference) => void;
  onChangeAiThinkingLevel: (level: AiThinkingLevel) => void;
  onChangeAiCompletionSoundEnabled: (enabled: boolean) => void;
  onChangeAiQuickSuggestionsEnabled: (enabled: boolean) => void;
  onOpenAi: () => void;
  onChangeTheme: (theme: 'light' | 'dark') => void;
  onChangeSyntaxTheme: (syntaxTheme: SyntaxThemeId) => void;
  onChangeUserCursorSettings: (next: UserCursorSettings) => void;
  onChangeScottCursorSettings: (next: ScottCursorSettings) => void;
  onChangeShortcuts: (shortcuts: ShortcutMap) => void;
  onOpenShortcuts: () => void;
}

function getInitials(name: string, email?: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SettingsModal({
  isOpen,
  user,
  profileName,
  profilePhoto,
  isSavingProfile,
  soundSettings,
  codingInPortuguese,
  keepCssInHtml,
  initialEditorLayout,
  aiAllowEdits,
  aiModelPreference,
  aiThinkingLevel,
  aiCompletionSoundEnabled,
  aiQuickSuggestionsEnabled,
  aiCreditsLimit = 500,
  aiCreditsUsed = 0,
  aiCreditsRemaining = 500,
  aiCreditsResetAt,
  theme,
  syntaxTheme,
  userCursorSettings,
  scottCursorSettings,
  shortcuts,
  onClose,
  onSaveProfile,
  onSignIn,
  onChangeSoundSettings,
  onChangeCodingInPortuguese,
  onChangeKeepCssInHtml,
  onChangeInitialEditorLayout,
  onChangeAiAllowEdits,
  onChangeAiModelPreference,
  onChangeAiThinkingLevel,
  onChangeAiCompletionSoundEnabled,
  onChangeAiQuickSuggestionsEnabled,
  onOpenAi,
  onChangeTheme,
  onChangeSyntaxTheme,
  onChangeUserCursorSettings,
  onChangeScottCursorSettings,
  onChangeShortcuts,
  onOpenShortcuts,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('editor');
  const [cursorTarget, setCursorTarget] = useState<'user' | 'scott'>('user');
  const [draftName, setDraftName] = useState(profileName);
  const [draftPhoto, setDraftPhoto] = useState(profilePhoto);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [isSyntaxThemesOpen, setIsSyntaxThemesOpen] = useState(true);
  const [recordingId, setRecordingId] = useState<ShortcutActionId | null>(null);
  const [shortcutSearch, setShortcutSearch] = useState('');
  const [shortcutNotice, setShortcutNotice] = useState<{
    message: string;
    swapActionId?: ShortcutActionId;
    pendingBinding?: KeyBinding;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shortcutSearchInputRef = useRef<HTMLInputElement>(null);
  const tabScrollRef = useRef<HTMLDivElement>(null);
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);
  const [tabSwitchAnim, setTabSwitchAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);
  const prevTabRef = useRef<SettingsTab>('editor');

  const defaultShortcuts = React.useMemo(() => getDefaultShortcuts(), []);
  const hasCustomShortcuts = SHORTCUT_ACTIONS.some(
    (action) => !areBindingsEqual(shortcuts[action.id], defaultShortcuts[action.id])
  );
  const duplicateGroups = React.useMemo(
    () => findDuplicateShortcutGroups(shortcuts),
    [shortcuts]
  );
  const [, setCreditsTick] = useState(0);
  useEffect(() => {
    if (!isOpen || activeTab !== 'ai' || !aiCreditsResetAt) return;
    const id = window.setInterval(() => {
      setCreditsTick((prev) => prev + 1);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isOpen, activeTab, aiCreditsResetAt]);
  const tabIndicator = useSlidingIndicator<SettingsTab>(
    activeTab,
    `${shouldRender}-${isOpen}-${duplicateGroups.length}`
  );
  const themeIndicator = useSlidingIndicator<'light' | 'dark'>(
    theme,
    `${shouldRender}-${isOpen}-${activeTab}`
  );
  const startupLayoutIndicator = useSlidingIndicator<InitialEditorLayout>(
    initialEditorLayout,
    `${shouldRender}-${isOpen}-${activeTab}`
  );
  const cursorTargetIndicator = useSlidingIndicator<'user' | 'scott'>(
    cursorTarget,
    `${shouldRender}-${isOpen}-${activeTab}`
  );
  const cursorNameModeIndicator = useSlidingIndicator<UserCursorNameMode>(
    userCursorSettings.nameMode,
    `${shouldRender}-${isOpen}-${activeTab}-${cursorTarget}-${userCursorSettings.enabled}`
  );
  const aiModelIndicator = useSlidingIndicator<AiModelPreference>(
    aiModelPreference,
    `${shouldRender}-${isOpen}-${activeTab}`
  );
  const aiThinkingIndicator = useSlidingIndicator<AiThinkingLevel>(
    aiThinkingLevel,
    `${shouldRender}-${isOpen}-${activeTab}`
  );
  const duplicateActionIds = React.useMemo(() => {
    const ids = new Set<ShortcutActionId>();
    for (const group of duplicateGroups) {
      for (const action of group.actions) {
        ids.add(action.id);
      }
    }
    return ids;
  }, [duplicateGroups]);
  const activeSyntaxOption = React.useMemo(
    () => SYNTAX_THEMES.find((item) => item.id === syntaxTheme) ?? SYNTAX_THEMES[0],
    [syntaxTheme]
  );
  const activeSyntaxResolved = React.useMemo(
    () => getSyntaxTheme(syntaxTheme, theme),
    [syntaxTheme, theme]
  );

  useEffect(() => {
    if (isOpen) {
      setDraftName(profileName);
      setDraftPhoto(profilePhoto);
      setPhotoError(null);
      setPreviewBroken(false);
    } else {
      setActiveTab('editor');
      setCursorTarget('user');
      setIsSyntaxThemesOpen(true);
      setRecordingId(null);
      setShortcutSearch('');
      setShortcutNotice(null);
    }
  }, [isOpen, profileName, profilePhoto]);

  useEffect(() => {
    if (!isOpen || !recordingId) return;

    const handleCaptureKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const captured = captureKeyBindingFromEvent(event);
      if (!captured.ok) {
        if (captured.reason === 'cancel') {
          setRecordingId(null);
          setShortcutNotice(null);
        } else if (captured.reason === 'needs-modifier') {
          setShortcutNotice({
            message: 'Combine com Ctrl, Alt ou ⌘ (ou escolha F1–F12).',
          });
        }
        return;
      }

      const conflict = findShortcutConflict(shortcuts, recordingId, captured.binding);
      if (conflict) {
        setShortcutNotice({
          message: `Atalho repetido: "${formatShortcutText(captured.binding)}" já está em "${conflict.label}".`,
          swapActionId: conflict.id,
          pendingBinding: captured.binding,
        });
        return;
      }

      onChangeShortcuts({
        ...shortcuts,
        [recordingId]: captured.binding,
      });
      setRecordingId(null);
      setShortcutNotice(null);
    };

    window.addEventListener('keydown', handleCaptureKeyDown, true);
    return () => window.removeEventListener('keydown', handleCaptureKeyDown, true);
  }, [isOpen, recordingId, shortcuts, onChangeShortcuts]);

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  const handleSelectTab = (nextTab: SettingsTab) => {
    const order: SettingsTab[] = ['editor', 'ai', 'visual', 'cursor', 'shortcuts', 'profile'];
    if (nextTab !== prevTabRef.current) {
      const kind =
        order.indexOf(nextTab) >= order.indexOf(prevTabRef.current) ? 'next' : 'prev';
      setTabSwitchAnim((prev) => ({kind, parity: prev?.parity === 1 ? 0 : 1}));
      prevTabRef.current = nextTab;
    }
    setActiveTab(nextTab);
    setRecordingId(null);
    setShortcutSearch('');
    setShortcutNotice(null);
    if (tabScrollRef.current) {
      tabScrollRef.current.scrollTop = 0;
    }
  };

  const tabPanelAnimClass = tabSwitchAnim
    ? tabSwitchAnim.kind === 'next'
      ? tabSwitchAnim.parity === 0
        ? 'anim-tab-next-a'
        : 'anim-tab-next-b'
      : tabSwitchAnim.parity === 0
      ? 'anim-tab-prev-a'
      : 'anim-tab-prev-b'
    : 'anim-content-in';

  const waterSweepClass = tabSwitchAnim
    ? tabSwitchAnim.kind === 'next'
      ? tabSwitchAnim.parity === 0
        ? 'anim-water-sweep-next-a'
        : 'anim-water-sweep-next-b'
      : tabSwitchAnim.parity === 0
      ? 'anim-water-sweep-prev-a'
      : 'anim-water-sweep-prev-b'
    : '';

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setPreviewBroken(false);
    try {
      const compressed = await compressImageToDataUrl(file);
      setDraftPhoto(compressed);
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : 'Não foi possível carregar a imagem.'
      );
    }
  };

  const handleSubmitProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    await onSaveProfile(draftName, draftPhoto);
  };

  const hasProfileChanges =
    draftName.trim() !== profileName.trim() || draftPhoto.trim() !== profilePhoto.trim();

  const tabs: {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    hasAlert?: boolean;
  }[] = [
    {
      id: 'editor',
      label: 'Editor',
      icon: <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'ai',
      label: 'IA',
      icon: <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'visual',
      label: 'Visual',
      icon: <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'cursor',
      label: 'Cursor',
      icon: <MousePointer2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'shortcuts',
      label: 'Atalhos',
      icon: <Keyboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      hasAlert: duplicateGroups.length > 0,
    },
    {
      id: 'profile',
      label: 'Perfil',
      icon: <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
    >
      <div
        className={`treks-glass-backdrop fixed inset-0 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`treks-glass-surface relative z-10 w-full max-w-xl border rounded-2xl overflow-hidden h-[min(600px,88dvh)] flex flex-col ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        {/* Header + clean tab bar */}
        <div className="treks-glass-subtle px-4 sm:px-5 pt-4 pb-3 border-b space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Configurações
            </h2>
            <button
              type="button"
              onClick={onClose}
              data-tooltip="Fechar (Esc)"
              aria-label="Fechar configurações"
              className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-all duration-150 active:scale-90 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div
            ref={tabIndicator.containerRef}
            role="tablist"
            aria-label="Categorias de configurações"
            className="treks-shuttle-track relative grid grid-cols-6 gap-1 p-1 rounded-xl border"
          >
            {tabIndicator.hasIndicator && (
              <span
                aria-hidden="true"
                style={tabIndicator.indicatorStyle}
                className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
              />
            )}
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={tabIndicator.registerItem(tab.id)}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`treks-no-neon treks-shuttle-item relative z-10 flex flex-col sm:flex-row items-center justify-center text-center gap-1 sm:gap-1.5 min-h-11 sm:min-h-0 px-1 sm:px-2 py-1.5 text-[11px] sm:text-xs rounded-lg active:scale-[0.97] cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? tabIndicator.hasIndicator
                        ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                        : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                      : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                  }`}
                >
                  {tab.icon}
                  <span className="leading-none">{tab.label}</span>
                  {tab.hasAlert && (
                    <span
                      aria-label="Atalhos repetidos"
                      className="absolute top-1.5 right-1.5 sm:static w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Content */}
        <div
          ref={tabScrollRef}
          className="relative flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-5 py-4 sm:py-5"
        >
          {waterSweepClass && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 ${waterSweepClass} treks-liquid-wave`}
            />
          )}
          {activeTab === 'editor' && (
            <div key="editor" role="tabpanel" className={`${tabPanelAnimClass} space-y-3`}>
              {/* Startup Editor Layout */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-start gap-3 min-w-0">
                  <Columns2
                    className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Ao abrir o site
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Escolha se o editor abre somente no código, em tela dividida ou em tela tripla (código, visualização e IA ao mesmo tempo).
                    </p>
                  </div>
                </div>

                <div
                  ref={startupLayoutIndicator.containerRef}
                  role="radiogroup"
                  aria-label="Layout ao abrir o site"
                  className="treks-shuttle-track relative grid grid-cols-1 sm:grid-cols-3 gap-1 p-1 rounded-xl border"
                >
                  {startupLayoutIndicator.hasIndicator && (
                    <span
                      aria-hidden="true"
                      style={startupLayoutIndicator.indicatorStyle}
                      className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                    />
                  )}
                  <button
                    ref={startupLayoutIndicator.registerItem('code-only')}
                    type="button"
                    role="radio"
                    aria-checked={initialEditorLayout === 'code-only'}
                    onClick={() => onChangeInitialEditorLayout('code-only')}
                    className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-lg active:scale-[0.97] whitespace-nowrap cursor-pointer border ${
                      initialEditorLayout === 'code-only'
                        ? startupLayoutIndicator.hasIndicator
                          ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Somente código</span>
                  </button>

                  <button
                    ref={startupLayoutIndicator.registerItem('split')}
                    type="button"
                    role="radio"
                    aria-checked={initialEditorLayout === 'split'}
                    onClick={() => onChangeInitialEditorLayout('split')}
                    className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-lg active:scale-[0.97] whitespace-nowrap cursor-pointer border ${
                      initialEditorLayout === 'split'
                        ? startupLayoutIndicator.hasIndicator
                          ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Tela dividida</span>
                  </button>

                  <button
                    ref={startupLayoutIndicator.registerItem('triple')}
                    type="button"
                    role="radio"
                    aria-checked={initialEditorLayout === 'triple'}
                    onClick={() => onChangeInitialEditorLayout('triple')}
                    data-tooltip={`Atalho: ${formatShortcutText(shortcuts.toggleTripleLayout)}`}
                    className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-lg active:scale-[0.97] whitespace-nowrap cursor-pointer border ${
                      initialEditorLayout === 'triple'
                        ? startupLayoutIndicator.hasIndicator
                          ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    <Columns3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Tela tripla</span>
                  </button>
                </div>
              </div>

              {/* Coding in Portuguese */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Languages
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Codar em português
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Escreva tags HTML, estilos CSS e comandos JS em português.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={codingInPortuguese}
                    aria-label="Ativar ou desativar codar em português"
                    onClick={() => onChangeCodingInPortuguese(!codingInPortuguese)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      codingInPortuguese
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        codingInPortuguese ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Keep CSS in HTML */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Code2
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Não separar CSS do HTML automaticamente
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Mantém estilos dentro de &lt;style&gt; no HTML ao usar o botão Separar ou pedir código para o Scott.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={keepCssInHtml}
                    aria-label="Ativar ou desativar manter CSS dentro do HTML"
                    onClick={() => onChangeKeepCssInHtml(!keepCssInHtml)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      keepCssInHtml
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        keepCssInHtml ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Typing Sound */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0">
                      {soundSettings.enabled ? (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Som ao digitar
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Som tátil de teclado enquanto você digita.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundSettings.enabled}
                    aria-label="Ativar ou desativar som ao digitar"
                    onClick={() => {
                      const nextEnabled = !soundSettings.enabled;
                      onChangeSoundSettings({...soundSettings, enabled: nextEnabled});
                      if (nextEnabled) {
                        playKeystrokeSound(soundSettings.volume);
                      }
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      soundSettings.enabled
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        soundSettings.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {soundSettings.enabled && (
                  <div className="anim-slide-down flex items-center gap-2.5 sm:gap-3 sm:pl-7 pt-1">
                    <label
                      htmlFor="sound-volume-slider"
                      className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0"
                    >
                      Volume
                    </label>
                    <input
                      id="sound-volume-slider"
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={soundSettings.volume}
                      onChange={(e) =>
                        onChangeSoundSettings({
                          ...soundSettings,
                          volume: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                    />
                    <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-9 text-right shrink-0">
                      {Math.round(soundSettings.volume * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => playKeystrokeSound(soundSettings.volume)}
                      className="h-8 sm:h-auto px-2.5 sm:py-1 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.96] cursor-pointer shrink-0"
                    >
                      Testar
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div key="ai" role="tabpanel" className={`${tabPanelAnimClass} space-y-3`}>
              {/* User 500-Credit Allowance */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-2.5 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Créditos do Agente Scott
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Cada conta possui {aiCreditsLimit} créditos (1 caractere do prompt = 1 crédito), renovados automaticamente a cada 24 horas.
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md border ${
                      aiCreditsRemaining <= 0
                        ? 'border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100'
                    }`}
                  >
                    {aiCreditsRemaining} / {aiCreditsLimit}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (aiCreditsRemaining / Math.max(1, aiCreditsLimit)) * 100)
                      )}%`,
                    }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      aiCreditsRemaining <= 0
                        ? 'bg-red-500'
                        : aiCreditsRemaining <= Math.round(aiCreditsLimit * 0.2)
                        ? 'bg-amber-500'
                        : 'bg-blue-600 dark:bg-sky-400'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  {(() => {
                    const countdown =
                      aiCreditsUsed > 0 ? formatCreditsResetCountdown(aiCreditsResetAt) : null;
                    if (aiCreditsRemaining <= 0) {
                      return countdown
                        ? `Seus créditos acabaram — ${countdown}.`
                        : 'Seus créditos acabaram — eles serão renovados automaticamente em até 24 horas.';
                    }
                    if (countdown) {
                      return `${aiCreditsUsed} créditos consumidos · ${countdown}.`;
                    }
                    return `${aiCreditsUsed} créditos consumidos · renovação automática a cada 24h.`;
                  })()}
                </p>
              </div>

              {/* Treks AI Model Selector */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-start gap-3 min-w-0">
                  <Sparkles
                    className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Modelo de IA
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Alterne entre modelos gratuitos e econômicos do Gemini para economizar cota ou priorizar velocidade.
                    </p>
                  </div>
                </div>

                <div
                  ref={aiModelIndicator.containerRef}
                  role="radiogroup"
                  aria-label="Modelo de IA do Treks AI"
                  className="treks-shuttle-track relative grid grid-cols-3 gap-1 p-1 rounded-xl border"
                >
                  {aiModelIndicator.hasIndicator && (
                    <span
                      aria-hidden="true"
                      style={aiModelIndicator.indicatorStyle}
                      className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                    />
                  )}
                  {(
                    [
                      {id: 'auto', label: 'Automático'},
                      {id: 'hydrogen', label: 'Hydrogen'},
                      {id: 'lite', label: 'Flash Lite'},
                    ] as const
                  ).map((opt) => {
                    const isSelected = aiModelPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        ref={aiModelIndicator.registerItem(opt.id)}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onChangeAiModelPreference(opt.id)}
                        className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center px-2 py-1.5 text-xs rounded-lg active:scale-[0.97] whitespace-nowrap cursor-pointer border ${
                          isSelected
                            ? aiModelIndicator.hasIndicator
                              ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                              : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                            : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {aiModelPreference === 'auto'
                    ? 'Usa Gemini 3.5 Flash Lite no modo Conversar e Gemini 4 Hydrogen ao editar código, com troca automática se a cota apertar.'
                    : aiModelPreference === 'hydrogen'
                    ? 'Usa Gemini 4 Hydrogen em todas as mensagens para máxima profundidade em código e análise.'
                    : 'Usa Gemini 3.5 Flash Lite em todas as mensagens para respostas ultra rápidas e máxima economia de créditos.'}
                </p>
              </div>

              {/* Treks AI Thinking Level */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-start gap-3 min-w-0">
                  <Brain
                    className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Nível de raciocínio
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Escolha entre respostas mais rápidas ou análise profunda do código antes de responder.
                    </p>
                  </div>
                </div>

                <div
                  ref={aiThinkingIndicator.containerRef}
                  role="radiogroup"
                  aria-label="Nível de raciocínio do Treks AI"
                  className="treks-shuttle-track relative grid grid-cols-4 gap-1 p-1 rounded-xl border"
                >
                  {aiThinkingIndicator.hasIndicator && (
                    <span
                      aria-hidden="true"
                      style={aiThinkingIndicator.indicatorStyle}
                      className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                    />
                  )}
                  {(
                    [
                      {id: 'LOW', label: 'Baixo'},
                      {id: 'MEDIUM', label: 'Médio'},
                      {id: 'HIGH', label: 'Alto'},
                      {id: 'XHIGH', label: 'Máximo'},
                    ] as const
                  ).map((opt) => {
                    const isSelected = aiThinkingLevel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        ref={aiThinkingIndicator.registerItem(opt.id)}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onChangeAiThinkingLevel(opt.id)}
                        className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center px-2 py-1.5 text-xs rounded-lg active:scale-[0.97] whitespace-nowrap cursor-pointer border ${
                          isSelected
                            ? aiThinkingIndicator.hasIndicator
                              ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                              : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                            : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Treks AI Completion Sound */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Bell
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Alerta sonoro ao concluir
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Toca um aviso suave quando a IA termina uma tarefa, ideal se você estiver fazendo outra coisa.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => playAiCompletionSound(soundSettings.volume)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                    >
                      Testar
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={aiCompletionSoundEnabled}
                      aria-label="Ativar ou desativar som ao concluir trabalho da IA"
                      onClick={() => {
                        const next = !aiCompletionSoundEnabled;
                        onChangeAiCompletionSoundEnabled(next);
                        if (next) {
                          playAiCompletionSound(soundSettings.volume);
                        }
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                        aiCompletionSoundEnabled
                          ? 'bg-neutral-900 dark:bg-neutral-100'
                          : 'bg-neutral-200 dark:bg-neutral-800'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          aiCompletionSoundEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Treks AI Edit Code Preference */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <PencilLine
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Editar código automaticamente
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Ativo para editar apenas as linguagens abertas no projeto; quando desligado, o Scott entra no modo Conversar.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={aiAllowEdits}
                    aria-label="Ativar ou desativar edição automática de código pelo Treks AI"
                    onClick={() => onChangeAiAllowEdits(!aiAllowEdits)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      aiAllowEdits
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        aiAllowEdits ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Quick Suggestions Toggle */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Sparkles
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Sugestões rápidas
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Mostra botões de sugestões prontas na tela inicial do chat antes da primeira mensagem.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={aiQuickSuggestionsEnabled}
                    aria-label="Ativar ou desativar sugestões rápidas no chat da IA"
                    onClick={() => onChangeAiQuickSuggestionsEnabled(!aiQuickSuggestionsEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      aiQuickSuggestionsEnabled
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        aiQuickSuggestionsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Quick Open Treks AI with Scott Mascot */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-neutral-950">
                <div className="flex items-center gap-3 min-w-0">
                  <ScottMascot size="md" mood="idle" showShadow interactive />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Scott · Treks AI
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Seu assistente para criar e editar código.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCursorTarget('scott');
                      handleSelectTab('cursor');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-9 sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MousePointer2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cursor do Scott</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAi();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-9 sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Abrir Treks AI</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'visual' && (
            <div key="visual" role="tabpanel" className={`${tabPanelAnimClass} space-y-3`}>
              {/* Theme */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-neutral-950">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Tema
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Escolha entre modo claro ou escuro.
                  </p>
                </div>

                <div
                  ref={themeIndicator.containerRef}
                  className="treks-shuttle-track relative grid grid-cols-2 sm:flex items-center p-1 rounded-xl border w-full sm:w-auto shrink-0"
                >
                  {themeIndicator.hasIndicator && (
                    <span
                      aria-hidden="true"
                      style={themeIndicator.indicatorStyle}
                      className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                    />
                  )}
                  <button
                    ref={themeIndicator.registerItem('light')}
                    type="button"
                    data-shuttle-active={theme === 'light' ? 'true' : undefined}
                    onClick={() => onChangeTheme('light')}
                    className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center text-center h-8 sm:h-auto px-3 sm:py-1 text-xs rounded-lg active:scale-[0.96] whitespace-nowrap cursor-pointer border ${
                      theme === 'light'
                        ? themeIndicator.hasIndicator
                          ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    Claro
                  </button>
                  <button
                    ref={themeIndicator.registerItem('dark')}
                    type="button"
                    data-shuttle-active={theme === 'dark' ? 'true' : undefined}
                    onClick={() => onChangeTheme('dark')}
                    className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center text-center h-8 sm:h-auto px-3 sm:py-1 text-xs rounded-lg active:scale-[0.96] whitespace-nowrap cursor-pointer border ${
                      theme === 'dark'
                        ? themeIndicator.hasIndicator
                          ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    Escuro
                  </button>
                </div>
              </div>

              {/* Collapsible Syntax Color Scheme */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-950">
                <button
                  type="button"
                  aria-expanded={isSyntaxThemesOpen}
                  onClick={() => setIsSyntaxThemesOpen((prev) => !prev)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Palette
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Cores do código
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                        Atual: {activeSyntaxOption.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-black/10 dark:border-white/15"
                        style={{backgroundColor: activeSyntaxResolved.tokens.keyword}}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-black/10 dark:border-white/15"
                        style={{backgroundColor: activeSyntaxResolved.tokens.fn}}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-black/10 dark:border-white/15"
                        style={{backgroundColor: activeSyntaxResolved.tokens.string}}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-black/10 dark:border-white/15"
                        style={{backgroundColor: activeSyntaxResolved.tokens.tag}}
                      />
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isSyntaxThemesOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isSyntaxThemesOpen && (
                  <div className="anim-collapse-in p-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SYNTAX_THEMES.map((schemeOption) => {
                        const resolved = getSyntaxTheme(schemeOption.id, theme);
                        const isSelected = syntaxTheme === schemeOption.id;
                        return (
                          <button
                            key={schemeOption.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onChangeSyntaxTheme(schemeOption.id)}
                            className={`text-left rounded-lg border p-2.5 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] cursor-pointer bg-white dark:bg-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                              isSelected
                                ? 'border-neutral-900 dark:border-neutral-100 ring-1 ring-neutral-900 dark:ring-neutral-100'
                                : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                {schemeOption.name}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  {schemeOption.toneLabel}
                                </span>
                                {isSelected && (
                                  <Check
                                    className="anim-pop-in w-3.5 h-3.5 text-neutral-900 dark:text-neutral-100"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                            </div>

                            <div
                              aria-hidden="true"
                              style={{
                                backgroundColor: resolved.bg,
                                borderColor: resolved.border,
                                color: resolved.text,
                              }}
                              className="rounded-md border px-2.5 py-2 font-mono text-[11px] leading-[16px] overflow-hidden select-none"
                            >
                              <div className="truncate">
                                <span style={{color: resolved.tokens.keyword}}>const</span>{' '}
                                <span>app</span>{' '}
                                <span style={{color: resolved.tokens.operator}}>=</span>{' '}
                                <span style={{color: resolved.tokens.string}}>&quot;Treks&quot;</span>
                                <span style={{color: resolved.tokens.punctuation}}>;</span>
                              </div>
                              <div className="truncate">
                                <span style={{color: resolved.tokens.fn}}>render</span>
                                <span style={{color: resolved.tokens.punctuation}}>(</span>
                                <span style={{color: resolved.tokens.number}}>42</span>
                                <span style={{color: resolved.tokens.punctuation}}>)</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'cursor' && (
            <div key="cursor" role="tabpanel" className={`${tabPanelAnimClass} space-y-3`}>
              {/* Switch between User Cursor and Scott Cursor */}
              <div
                ref={cursorTargetIndicator.containerRef}
                role="tablist"
                aria-label="Selecionar cursor para personalizar"
                className="treks-shuttle-track relative grid grid-cols-2 gap-1 p-1 rounded-xl border"
              >
                {cursorTargetIndicator.hasIndicator && (
                  <span
                    aria-hidden="true"
                    style={cursorTargetIndicator.indicatorStyle}
                    className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                  />
                )}
                {(
                  [
                    {id: 'user', label: 'Seu cursor'},
                    {id: 'scott', label: 'Cursor do Scott'},
                  ] as const
                ).map((targetOpt) => {
                  const isSelected = cursorTarget === targetOpt.id;
                  return (
                    <button
                      key={targetOpt.id}
                      ref={cursorTargetIndicator.registerItem(targetOpt.id)}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setCursorTarget(targetOpt.id)}
                      className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs rounded-lg whitespace-nowrap cursor-pointer border ${
                        isSelected
                          ? cursorTargetIndicator.hasIndicator
                            ? 'border-transparent text-neutral-950 dark:text-white font-semibold'
                            : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-semibold'
                          : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                      }`}
                    >
                      {targetOpt.id === 'user' ? (
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                          style={{backgroundColor: userCursorSettings.color}}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                          style={{backgroundColor: scottCursorSettings.color}}
                        />
                      )}
                      <span>{targetOpt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* User Cursor Settings */}
              {cursorTarget === 'user' && (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3.5 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <MousePointer2
                      className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Cursor personalizado
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Cursor animado com etiqueta e nome exibidos na tela.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={userCursorSettings.enabled}
                    aria-label="Ativar ou desativar cursor personalizado"
                    onClick={() =>
                      onChangeUserCursorSettings({
                        ...userCursorSettings,
                        enabled: !userCursorSettings.enabled,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      userCursorSettings.enabled
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        userCursorSettings.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <UserCursorPreview
                  settings={userCursorSettings}
                  profileName={profileName}
                />

                <div className="space-y-2.5 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Nome no cursor
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Editável e selecionável
                    </span>
                  </div>

                  <div
                    ref={cursorNameModeIndicator.containerRef}
                    role="radiogroup"
                    aria-label="Modo do nome no cursor"
                    className="treks-shuttle-track relative grid grid-cols-3 gap-1 p-1 rounded-xl border"
                  >
                    {cursorNameModeIndicator.hasIndicator && (
                      <span
                        aria-hidden="true"
                        style={cursorNameModeIndicator.indicatorStyle}
                        className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg border"
                      />
                    )}
                    {(
                      [
                        {id: 'custom', label: 'Personalizado'},
                        {id: 'profile', label: 'Do perfil'},
                        {id: 'hidden', label: 'Sem nome'},
                      ] as const
                    ).map((modeOption) => {
                      const isSelected = userCursorSettings.nameMode === modeOption.id;
                      return (
                        <button
                          key={modeOption.id}
                          ref={cursorNameModeIndicator.registerItem(modeOption.id)}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() =>
                            onChangeUserCursorSettings({
                              ...userCursorSettings,
                              nameMode: modeOption.id,
                            })
                          }
                          className={`treks-no-neon treks-shuttle-item relative z-10 px-2 py-1.5 text-xs rounded-lg whitespace-nowrap cursor-pointer border ${
                            isSelected
                              ? cursorNameModeIndicator.hasIndicator
                                ? 'border-transparent text-neutral-950 dark:text-white font-medium'
                                : 'treks-shuttle-thumb text-neutral-950 dark:text-white font-medium'
                              : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white font-medium'
                          }`}
                        >
                          {modeOption.label}
                        </button>
                      );
                    })}
                  </div>

                  {userCursorSettings.nameMode === 'custom' && (
                    <div className="anim-slide-down space-y-2">
                      <input
                        type="text"
                        value={userCursorSettings.customName}
                        maxLength={24}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            customName: e.target.value,
                          })
                        }
                        placeholder="Digite o nome exibido no cursor..."
                        aria-label="Nome exibido no cursor"
                        className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        {USER_CURSOR_NAME_PRESETS.map((preset) => {
                          const isCurrent = userCursorSettings.customName.trim() === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() =>
                                onChangeUserCursorSettings({
                                  ...userCursorSettings,
                                  customName: preset,
                                })
                              }
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                        {profileName.trim() &&
                          !USER_CURSOR_NAME_PRESETS.some(
                            (preset) => preset === profileName.trim().slice(0, 24)
                          ) && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeUserCursorSettings({
                                  ...userCursorSettings,
                                  customName: profileName.trim().slice(0, 24),
                                })
                              }
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                userCursorSettings.customName.trim() ===
                                profileName.trim().slice(0, 24)
                                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                              }`}
                            >
                              {profileName.trim().slice(0, 24)}
                            </button>
                          )}
                      </div>
                    </div>
                  )}

                  {userCursorSettings.nameMode === 'profile' && (
                    <div className="anim-slide-down flex items-center justify-between gap-2 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 px-3 py-2 text-xs text-neutral-600 dark:text-neutral-400">
                      <span className="truncate">
                        {profileName.trim()
                          ? `Exibindo seu nome do perfil: "${profileName.trim().slice(0, 24)}"`
                          : 'Seu perfil está sem nome — usando o nome personalizado.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('profile')}
                        className="font-semibold text-neutral-900 dark:text-neutral-100 underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Editar perfil
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-1 border-t border-neutral-100 dark:border-neutral-900">
                  <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Cor do cursor
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {USER_CURSOR_COLOR_PRESETS.map((swatch) => {
                      const isSelected =
                        userCursorSettings.color.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() =>
                            onChangeUserCursorSettings({
                              ...userCursorSettings,
                              color: swatch.hex,
                            })
                          }
                          data-tooltip={swatch.label}
                          aria-label={`Selecionar cor ${swatch.label}`}
                          aria-pressed={isSelected}
                          style={{backgroundColor: swatch.hex}}
                          className={`w-6 h-6 rounded-full border border-black/15 dark:border-white/20 inline-flex items-center justify-center transition-transform duration-150 hover:scale-110 cursor-pointer ${
                            isSelected
                              ? 'ring-2 ring-offset-2 ring-neutral-900 dark:ring-neutral-100 dark:ring-offset-neutral-950 scale-105'
                              : ''
                          }`}
                        >
                          {isSelected && (
                            <Check
                              className="w-3 h-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
                              strokeWidth={2.8}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}

                    <label
                      className="relative inline-flex items-center gap-1.5 h-6 px-2 rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                        style={{backgroundColor: userCursorSettings.color}}
                      />
                      <span>Outra</span>
                      <input
                        type="color"
                        value={userCursorSettings.color}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            color: e.target.value,
                          })
                        }
                        aria-label="Escolher cor personalizada para o cursor"
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {/* Cursor Effect & Motion Customization */}
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Movimento e efeitos
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeUserCursorSettings({
                          ...userCursorSettings,
                          size: DEFAULT_USER_CURSOR_SETTINGS.size,
                          smoothing: DEFAULT_USER_CURSOR_SETTINGS.smoothing,
                          speed: DEFAULT_USER_CURSOR_SETTINGS.speed,
                          tiltStrength: DEFAULT_USER_CURSOR_SETTINGS.tiltStrength,
                          pressScale: DEFAULT_USER_CURSOR_SETTINGS.pressScale,
                          effect: DEFAULT_USER_CURSOR_SETTINGS.effect,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restaurar padrão</span>
                    </button>
                  </div>

                  {/* Quick Motion Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {USER_CURSOR_MOTION_PRESETS.map((preset) => {
                      const isActivePreset =
                        userCursorSettings.speed === preset.speed &&
                        userCursorSettings.smoothing === preset.smoothing &&
                        userCursorSettings.tiltStrength === preset.tiltStrength &&
                        Math.abs(userCursorSettings.pressScale - preset.pressScale) < 0.01;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeUserCursorSettings({
                              ...userCursorSettings,
                              speed: preset.speed,
                              smoothing: preset.smoothing,
                              tiltStrength: preset.tiltStrength,
                              pressScale: preset.pressScale,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            isActivePreset
                              ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Effect Mode Selector */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                      Efeito visual
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {USER_CURSOR_EFFECT_OPTIONS.map((opt) => {
                        const isSelected = userCursorSettings.effect === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              onChangeUserCursorSettings({
                                ...userCursorSettings,
                                effect: opt.id,
                              })
                            }
                            className={`text-left rounded-lg border px-2.5 py-2 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                              isSelected
                                ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-50 dark:bg-neutral-900 ring-1 ring-neutral-900 dark:ring-neutral-100'
                                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-300 dark:hover:border-neutral-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                {opt.label}
                              </span>
                              {isSelected && (
                                <Check
                                  className="w-3 h-3 text-neutral-900 dark:text-neutral-100 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sliders */}
                  <div className="space-y-2.5 pt-0.5">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="cursor-smoothing-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Suavização
                      </label>
                      <input
                        id="cursor-smoothing-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={userCursorSettings.smoothing}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            smoothing: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {userCursorSettings.smoothing}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="cursor-speed-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Velocidade
                      </label>
                      <input
                        id="cursor-speed-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={userCursorSettings.speed}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            speed: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {userCursorSettings.speed}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="cursor-size-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Tamanho
                      </label>
                      <input
                        id="cursor-size-slider"
                        type="range"
                        min={18}
                        max={36}
                        step={1}
                        value={userCursorSettings.size}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            size: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {userCursorSettings.size}px
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="cursor-press-scale-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Efeito ao clicar
                      </label>
                      <input
                        id="cursor-press-scale-slider"
                        type="range"
                        min={0.65}
                        max={1}
                        step={0.02}
                        value={userCursorSettings.pressScale}
                        onChange={(e) =>
                          onChangeUserCursorSettings({
                            ...userCursorSettings,
                            pressScale: parseFloat(e.target.value),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {Math.round(userCursorSettings.pressScale * 100)}%
                      </span>
                    </div>

                    {userCursorSettings.effect !== 'none' && (
                      <div className="anim-slide-down flex items-center gap-3">
                        <label
                          htmlFor="cursor-tilt-slider"
                          className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                        >
                          Inclinação
                        </label>
                        <input
                          id="cursor-tilt-slider"
                          type="range"
                          min={0}
                          max={24}
                          step={1}
                          value={userCursorSettings.tiltStrength}
                          onChange={(e) =>
                            onChangeUserCursorSettings({
                              ...userCursorSettings,
                              tiltStrength: parseInt(e.target.value, 10),
                            })
                          }
                          className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                        />
                        <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                          {userCursorSettings.tiltStrength}°
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              )}

              {/* Scott Cursor Settings */}
              {cursorTarget === 'scott' && (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-3.5 bg-white dark:bg-neutral-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <ScottMascot size="sm" mood="idle" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Cursor personalizado do Scott
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Aparece somente quando você pede algo e se move pela tela enquanto o Scott trabalha.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={scottCursorSettings.enabled}
                    aria-label="Ativar ou desativar cursor personalizado do Scott"
                    onClick={() =>
                      onChangeScottCursorSettings({
                        ...scottCursorSettings,
                        enabled: !scottCursorSettings.enabled,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                      scottCursorSettings.enabled
                        ? 'bg-neutral-900 dark:bg-neutral-100'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-neutral-950 shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        scottCursorSettings.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <ScottCursorPreview settings={scottCursorSettings} />

                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Nome no cursor do Scott
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Editável
                    </span>
                  </div>

                  <input
                    type="text"
                    value={scottCursorSettings.name}
                    maxLength={24}
                    onChange={(e) =>
                      onChangeScottCursorSettings({
                        ...scottCursorSettings,
                        name: e.target.value,
                      })
                    }
                    placeholder="Scott"
                    aria-label="Nome exibido no cursor do Scott"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    {SCOTT_CURSOR_NAME_PRESETS.map((preset) => {
                      const isCurrent = scottCursorSettings.name.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            onChangeScottCursorSettings({
                              ...scottCursorSettings,
                              name: preset,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1 border-t border-neutral-100 dark:border-neutral-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Cor do cursor do Scott
                    </span>
                    <span className="font-mono text-[11px] uppercase text-neutral-500 dark:text-neutral-400">
                      {scottCursorSettings.color}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {USER_CURSOR_COLOR_PRESETS.map((swatch) => {
                      const isSelected =
                        scottCursorSettings.color.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() =>
                            onChangeScottCursorSettings({
                              ...scottCursorSettings,
                              color: swatch.hex,
                            })
                          }
                          data-tooltip={swatch.label}
                          aria-label={`Selecionar cor ${swatch.label} para o Scott`}
                          aria-pressed={isSelected}
                          style={{backgroundColor: swatch.hex}}
                          className={`w-6 h-6 rounded-full border border-black/15 dark:border-white/20 inline-flex items-center justify-center transition-transform duration-150 hover:scale-110 cursor-pointer ${
                            isSelected
                              ? 'ring-2 ring-offset-2 ring-neutral-900 dark:ring-neutral-100 dark:ring-offset-neutral-950 scale-105'
                              : ''
                          }`}
                        >
                          {isSelected && (
                            <Check
                              className="w-3 h-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
                              strokeWidth={2.8}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}

                    <label className="relative inline-flex items-center gap-1.5 h-6 px-2 rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                        style={{backgroundColor: scottCursorSettings.color}}
                      />
                      <span>Outra</span>
                      <input
                        type="color"
                        value={scottCursorSettings.color}
                        onChange={(e) =>
                          onChangeScottCursorSettings({
                            ...scottCursorSettings,
                            color: e.target.value,
                          })
                        }
                        aria-label="Escolher cor personalizada para o cursor do Scott"
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {/* Scott Cursor Effect & Motion Customization */}
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Movimento e efeitos do Scott
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeScottCursorSettings({
                          ...scottCursorSettings,
                          size: DEFAULT_SCOTT_CURSOR_SETTINGS.size,
                          smoothing: DEFAULT_SCOTT_CURSOR_SETTINGS.smoothing,
                          speed: DEFAULT_SCOTT_CURSOR_SETTINGS.speed,
                          tiltStrength: DEFAULT_SCOTT_CURSOR_SETTINGS.tiltStrength,
                          pressScale: DEFAULT_SCOTT_CURSOR_SETTINGS.pressScale,
                          effect: DEFAULT_SCOTT_CURSOR_SETTINGS.effect,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restaurar padrão</span>
                    </button>
                  </div>

                  {/* Quick Motion Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {USER_CURSOR_MOTION_PRESETS.map((preset) => {
                      const isActivePreset =
                        scottCursorSettings.speed === preset.speed &&
                        scottCursorSettings.smoothing === preset.smoothing &&
                        scottCursorSettings.tiltStrength === preset.tiltStrength &&
                        Math.abs(scottCursorSettings.pressScale - preset.pressScale) < 0.01;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeScottCursorSettings({
                              ...scottCursorSettings,
                              speed: preset.speed,
                              smoothing: preset.smoothing,
                              tiltStrength: preset.tiltStrength,
                              pressScale: preset.pressScale,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            isActivePreset
                              ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Effect Mode Selector */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                      Efeito visual
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {USER_CURSOR_EFFECT_OPTIONS.map((opt) => {
                        const isSelected = scottCursorSettings.effect === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              onChangeScottCursorSettings({
                                ...scottCursorSettings,
                                effect: opt.id,
                              })
                            }
                            className={`text-left rounded-lg border px-2.5 py-2 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                              isSelected
                                ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-50 dark:bg-neutral-900 ring-1 ring-neutral-900 dark:ring-neutral-100'
                                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-300 dark:hover:border-neutral-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                {opt.label}
                              </span>
                              {isSelected && (
                                <Check
                                  className="w-3 h-3 text-neutral-900 dark:text-neutral-100 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sliders */}
                  <div className="space-y-2.5 pt-0.5">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="scott-cursor-smoothing-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Suavização
                      </label>
                      <input
                        id="scott-cursor-smoothing-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={scottCursorSettings.smoothing}
                        onChange={(e) =>
                          onChangeScottCursorSettings({
                            ...scottCursorSettings,
                            smoothing: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {scottCursorSettings.smoothing}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="scott-cursor-speed-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Velocidade
                      </label>
                      <input
                        id="scott-cursor-speed-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={scottCursorSettings.speed}
                        onChange={(e) =>
                          onChangeScottCursorSettings({
                            ...scottCursorSettings,
                            speed: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {scottCursorSettings.speed}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="scott-cursor-size-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Tamanho
                      </label>
                      <input
                        id="scott-cursor-size-slider"
                        type="range"
                        min={18}
                        max={36}
                        step={1}
                        value={scottCursorSettings.size}
                        onChange={(e) =>
                          onChangeScottCursorSettings({
                            ...scottCursorSettings,
                            size: parseInt(e.target.value, 10),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {scottCursorSettings.size}px
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="scott-cursor-press-scale-slider"
                        className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                      >
                        Efeito ao clicar
                      </label>
                      <input
                        id="scott-cursor-press-scale-slider"
                        type="range"
                        min={0.65}
                        max={1}
                        step={0.02}
                        value={scottCursorSettings.pressScale}
                        onChange={(e) =>
                          onChangeScottCursorSettings({
                            ...scottCursorSettings,
                            pressScale: parseFloat(e.target.value),
                          })
                        }
                        className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                      />
                      <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                        {Math.round(scottCursorSettings.pressScale * 100)}%
                      </span>
                    </div>

                    {scottCursorSettings.effect !== 'none' && (
                      <div className="anim-slide-down flex items-center gap-3">
                        <label
                          htmlFor="scott-cursor-tilt-slider"
                          className="text-xs text-neutral-600 dark:text-neutral-400 w-32 shrink-0"
                        >
                          Inclinação
                        </label>
                        <input
                          id="scott-cursor-tilt-slider"
                          type="range"
                          min={0}
                          max={24}
                          step={1}
                          value={scottCursorSettings.tiltStrength}
                          onChange={(e) =>
                            onChangeScottCursorSettings({
                              ...scottCursorSettings,
                              tiltStrength: parseInt(e.target.value, 10),
                            })
                          }
                          className="flex-1 min-w-0 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
                        />
                        <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 w-10 text-right shrink-0">
                          {scottCursorSettings.tiltStrength}°
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              )}
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div key="shortcuts" role="tabpanel" className={`${tabPanelAnimClass} space-y-3`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Clique em um atalho e pressione as novas teclas.
                </p>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasCustomShortcuts && (
                    <button
                      type="button"
                      onClick={() => {
                        setRecordingId(null);
                        setShortcutNotice(null);
                        onChangeShortcuts(defaultShortcuts);
                      }}
                      className="inline-flex items-center justify-center gap-1 h-8 sm:h-auto px-2.5 sm:py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restaurar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRecordingId(null);
                      setShortcutNotice(null);
                      onOpenShortcuts();
                    }}
                    className="h-8 sm:h-auto px-2.5 sm:py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ver todos
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0 flex items-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-neutral-900/80 focus-within:border-neutral-400 dark:focus-within:border-neutral-600 focus-within:bg-white dark:focus-within:bg-neutral-950 transition-colors">
                  <Search
                    className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 ml-3 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={shortcutSearchInputRef}
                    type="text"
                    value={shortcutSearch}
                    onChange={(e) => {
                      setShortcutSearch(e.target.value);
                      setRecordingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && shortcutSearch) {
                        e.preventDefault();
                        e.stopPropagation();
                        setShortcutSearch('');
                      }
                    }}
                    placeholder="Buscar atalho, comando ou tecla..."
                    aria-label="Pesquisar atalhos nas configurações"
                    className="flex-1 min-w-0 h-9 px-2.5 bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                  />
                  {shortcutSearch.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShortcutSearch('');
                        shortcutSearchInputRef.current?.focus();
                      }}
                      aria-label="Limpar busca de atalhos"
                      className="treks-no-neon mr-1.5 h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {duplicateGroups.length > 0 && (
                <div
                  role="alert"
                  className="anim-slide-down px-3 py-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 text-xs text-red-800 dark:text-red-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Atalhos repetidos</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordingId(null);
                        setShortcutNotice(null);
                        onChangeShortcuts(defaultShortcuts);
                      }}
                      className="text-[11px] font-semibold underline hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Corrigir
                    </button>
                  </div>
                  <ul className="space-y-0.5 text-[11px] pl-5 list-disc">
                    {duplicateGroups.map((group) => (
                      <li key={group.bindingText}>
                        <span className="font-mono font-semibold">{group.bindingText}</span>:{' '}
                        {group.actions.map((a) => a.label).join(', ')}.
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {shortcutNotice && (
                <div
                  role="alert"
                  className="anim-slide-down flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{shortcutNotice.message}</span>
                  </div>
                  {recordingId &&
                    shortcutNotice.swapActionId &&
                    shortcutNotice.pendingBinding && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const swapId = shortcutNotice.swapActionId!;
                            const nextBinding = shortcutNotice.pendingBinding!;
                            const previousBinding = shortcuts[recordingId];
                            onChangeShortcuts({
                              ...shortcuts,
                              [recordingId]: nextBinding,
                              [swapId]: previousBinding,
                            });
                            setRecordingId(null);
                            setShortcutNotice(null);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Trocar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeShortcuts({
                              ...shortcuts,
                              [recordingId]: shortcutNotice.pendingBinding!,
                            });
                            setRecordingId(null);
                            setShortcutNotice(null);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-300 dark:border-amber-700 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Manter
                        </button>
                      </div>
                    )}
                </div>
              )}

              <div className="space-y-3">
                {(() => {
                  const groupDefs = [
                    {id: 'project', title: 'Projeto e navegação'},
                    {id: 'ai', title: 'Treks AI'},
                    {id: 'view', title: 'Visualização e tema'},
                    {id: 'editor', title: 'Editor de código'},
                  ] as const;

                  const filteredGroups = groupDefs
                    .map((group) => ({
                      ...group,
                      actions: SHORTCUT_ACTIONS.filter(
                        (action) =>
                          action.group === group.id &&
                          matchesShortcutSearchQuery(
                            shortcutSearch,
                            [group.title, action.label, action.description],
                            formatShortcutKeys(shortcuts[action.id])
                          )
                      ),
                    }))
                    .filter((group) => group.actions.length > 0);

                  if (filteredGroups.length === 0) {
                    return (
                      <div className="py-8 text-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/20 space-y-2.5">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          Nenhum atalho encontrado para &ldquo;{shortcutSearch.trim()}&rdquo;.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setShortcutSearch('');
                            shortcutSearchInputRef.current?.focus();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                        >
                          Limpar pesquisa
                        </button>
                      </div>
                    );
                  }

                  return filteredGroups.map((group) => {
                    const groupActions = group.actions;
                    return (
                      <div key={group.id} className="space-y-1.5">
                        <h3 className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 px-0.5">
                          {group.title}
                        </h3>
                        <ul className="rounded-lg border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-900 overflow-hidden">
                        {groupActions.map((action) => {
                          const binding = shortcuts[action.id];
                          const isRecording = recordingId === action.id;
                          const isDuplicate = duplicateActionIds.has(action.id);
                          const isModified = !areBindingsEqual(
                            binding,
                            defaultShortcuts[action.id]
                          );
                          const keyLabels = formatShortcutKeys(binding);

                          return (
                            <li
                              key={action.id}
                              className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                                isDuplicate
                                  ? 'bg-red-50/40 dark:bg-red-950/15'
                                  : 'bg-white dark:bg-neutral-950'
                              }`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                  {action.label}
                                </span>
                                {isDuplicate && (
                                  <span className="text-[11px] font-medium text-red-600 dark:text-red-400 shrink-0">
                                    · Repetido
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {isModified && !isRecording && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const conflict = findShortcutConflict(
                                        shortcuts,
                                        action.id,
                                        defaultShortcuts[action.id]
                                      );
                                      if (conflict) {
                                        onChangeShortcuts({
                                          ...shortcuts,
                                          [action.id]: defaultShortcuts[action.id],
                                          [conflict.id]: shortcuts[action.id],
                                        });
                                      } else {
                                        onChangeShortcuts({
                                          ...shortcuts,
                                          [action.id]: defaultShortcuts[action.id],
                                        });
                                      }
                                      setShortcutNotice(null);
                                    }}
                                    aria-label={`Restaurar atalho padrão de ${action.label}`}
                                    className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setShortcutNotice(null);
                                    setRecordingId((prev) =>
                                      prev === action.id ? null : action.id
                                    );
                                  }}
                                  aria-pressed={isRecording}
                                  aria-label={
                                    isRecording
                                      ? `Gravando novo atalho para ${action.label}. Pressione Esc para cancelar.`
                                      : `Editar atalho para ${action.label}: ${formatShortcutText(binding)}`
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 ${
                                    isRecording
                                      ? 'border-neutral-900 dark:border-neutral-100 ring-1 ring-neutral-900 dark:ring-neutral-100 bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100'
                                      : isDuplicate
                                      ? 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 hover:border-red-400 dark:hover:border-red-700'
                                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60 hover:border-neutral-400 dark:hover:border-neutral-600'
                                  }`}
                                >
                                  {isRecording ? (
                                    <span className="text-[11px] font-medium px-1">
                                      Pressione as teclas...
                                    </span>
                                  ) : (
                                    keyLabels.map((keyLabel, idx) => (
                                      <React.Fragment key={`${action.id}-${idx}-${keyLabel}`}>
                                        {idx > 0 && (
                                          <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                                            +
                                          </span>
                                        )}
                                        <kbd className="inline-flex items-center justify-center min-w-[1.35rem] px-1 py-0.5 text-[11px] font-mono font-medium rounded border border-neutral-200/90 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-800 dark:text-neutral-200">
                                          {keyLabel}
                                        </kbd>
                                      </React.Fragment>
                                    ))
                                  )}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                  });
                })()}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <form
              key="profile"
              role="tabpanel"
              onSubmit={(e) => void handleSubmitProfile(e)}
              className={`${tabPanelAnimClass} space-y-5`}
            >
              <div className="flex items-center gap-4">
                {draftPhoto && !previewBroken ? (
                  <img
                    src={draftPhoto}
                    alt={draftName || 'Foto de perfil'}
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewBroken(true)}
                    className="w-14 h-14 rounded-full object-cover border border-neutral-200 dark:border-neutral-800 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-base font-semibold flex items-center justify-center shrink-0">
                    {getInitials(draftName, user?.email)}
                  </div>
                )}

                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePhotoSelect(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 min-h-9 sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Escolher foto</span>
                    </button>

                    {draftPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftPhoto('');
                          setPhotoError(null);
                          setPreviewBroken(false);
                        }}
                        className="inline-flex items-center gap-1 min-h-9 sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-lg text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remover</span>
                      </button>
                    )}
                  </div>
                  {photoError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{photoError}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-name-input"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Nome de exibição
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={draftName}
                  maxLength={MAX_DISPLAY_NAME_LENGTH}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Como você quer ser chamado..."
                  className="w-full px-3 py-2.5 sm:py-2 text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
              </div>

              {!user && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 rounded-lg border border-neutral-200 dark:border-neutral-800 p-3.5 bg-neutral-50/60 dark:bg-neutral-900/40">
                  Entre com sua conta Google para salvar seu perfil e seus projetos na nuvem.
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
                {!user ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center justify-center sm:justify-start gap-1.5 h-9 sm:h-auto text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Entrar com Google</span>
                  </button>
                ) : (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate text-center sm:text-left">
                    {user.email}
                  </span>
                )}

                <button
                  type="submit"
                  disabled={isSavingProfile || !hasProfileChanges}
                  className="w-full sm:w-auto h-9 sm:h-auto px-4 sm:py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSavingProfile ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
