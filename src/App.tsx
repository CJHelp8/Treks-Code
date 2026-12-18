import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {User, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  Code2,
  Columns2,
  Eye,
  FileCode2,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Lock,
  LogIn,
  LogOut,
  Maximize,
  Monitor,
  Moon,
  Radio,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Sun,
  Tablet,
  UserRoundCheck,
} from 'lucide-react';
import {
  AiChatMessage,
  AiCodeEditPayload,
  AiCodePanel,
  AiGroundingSource,
  AiPendingAttachment,
} from './components/AiCodePanel';
import {AuthModal} from './components/AuthModal';
import {CodeEditor} from './components/CodeEditor';
import {CodeLockModal} from './components/CodeLockModal';
import {LivePreviewPane} from './components/LivePreviewPane';
import {MagneticButton, MagneticCluster} from './components/MagneticButtons';
import {RunPage} from './components/RunPage';
import {SavedDrawer} from './components/SavedDrawer';
import {SettingsModal} from './components/SettingsModal';
import {ShortcutsModal} from './components/ShortcutsModal';
import {TermsSecurityModal} from './components/TermsSecurityModal';
import {
  DEFAULT_WORKSPACE_DIMENSIONS,
  TopBar,
  WorkspaceDimensions,
} from './components/TopBar';
import {ScottCursorLayer, UserCursorLayer} from './components/UserCursorLayer';
import {VisualStudioPage} from './components/VisualStudioPage';
import {auth, googleProvider} from './firebase';
import {
  ALL_WEB_TABS,
  DEFAULT_WEB_TABS,
  MAX_CODE_LENGTH,
  MAX_TITLE_LENGTH,
  createUserSnippet,
  deleteUserSnippet,
  ensureUserProfile,
  sanitizeWebTabs,
  subscribeUserSnippets,
  updateUserInitialEditorLayout,
  updateUserProfileDetails,
  updateUserSnippet,
  updateUserSnippetLock,
} from './services/firestoreSnippets';
import {
  deductUserCredits,
  ensureUserCredits,
  subscribeUserCredits,
} from './services/firestoreCredits';
import {LiveShareModal} from './components/LiveShareModal';
import {LiveSessionBanner} from './components/LiveSessionBanner';
import {
  LiveSessionCodePatch,
  buildLiveShareUrl,
  createLiveSession,
  deleteLiveSession,
  describeLivePermissions,
  extractLiveSessionIdFromInput,
  listOwnerLiveSessions,
  removeLiveParticipant,
  subscribeLiveParticipants,
  subscribeLiveSession,
  updateLiveSessionCode,
  updateLiveSessionSettings,
  upsertLiveParticipant,
} from './services/liveShare';
import {
  AiModelPreference,
  AiPanelActionType,
  AiProgressStep,
  AiResolvedModelId,
  AiThinkingLevel,
  AppPage,
  ConsoleEntry,
  InitialEditorLayout,
  LanguageTab,
  LiveParticipant,
  LiveSession,
  LiveSessionPermissions,
  ScottCursorSettings,
  ShortcutMap,
  Snippet,
  SoundSettings,
  SyntaxThemeId,
  UserCreditsState,
  UserCursorSettings,
  UserProfileData,
  ViewportMode,
  WebTab,
} from './types/snippet';
import {beautifyCode} from './utils/beautify';
import {canSplitHtmlBundle, splitAllInOneHtml} from './utils/splitHtmlCode';
import {buildPreviewDocument, buildStandaloneHtml} from './utils/runner';
import {hasLockPassword} from './utils/codeLock';
import {CodeDiagnostic, analyzeCode} from './utils/diagnostics';
import {formatShortcutText, matchesShortcut} from './utils/shortcuts';
import {playAiCompletionSound, primeAiAudioContext} from './utils/sound';
import {
  GuestProfile,
  computePromptCreditCost,
  consumeGuestCredits,
  loadActiveUserHint,
  loadAiPreferences,
  loadCodingInPortuguese,
  loadDraft,
  loadGuestCredits,
  loadGuestProfile,
  loadInitialEditorLayout,
  loadKeepCssInHtml,
  loadScottCursorSettings,
  loadShortcuts,
  loadSoundSettings,
  loadSyntaxTheme,
  loadTheme,
  loadUserCursorSettings,
  sanitizeSafeImageUrl,
  saveActiveUserHint,
  saveAiPreferences,
  saveCodingInPortuguese,
  saveDraft,
  saveGuestProfile,
  saveInitialEditorLayout,
  saveKeepCssInHtml,
  saveScottCursorSettings,
  saveShortcuts,
  saveSoundSettings,
  saveSyntaxTheme,
  saveTheme,
  saveUserCursorSettings,
  triggerBlobDownload,
  triggerFileDownload,
} from './utils/storage';
import {useAnimatedPresence} from './utils/useAnimatedPresence';
import {
  DomTreeNode,
  VISUAL_INSERT_PRESETS,
  VisualElementSnapshot,
  VisualInsertPresetId,
  VisualStylePatch,
  changeElementTagInHtml,
  convertElementLinkTypeInHtml,
  deleteElementInHtml,
  duplicateElementInHtml,
  insertElementInHtml,
  moveElementOrderInHtml,
  updateBodyStyleInCss,
  updateElementAttributeInHtml,
  updateElementInlineStyleInHtml,
  updateElementRawAttributeInHtml,
  updateElementTextInHtml,
} from './utils/visualEdit';
import {
  CSS_ANIMATION_PRESETS,
  STUDIO_HTML_PRESETS,
  appendCssMediaQueryRule,
  ensureCssKeyframes,
} from './utils/visualStudio';
import {buildProjectZipBlob} from './utils/zipExport';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `traco-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function slugifyFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'projeto-treks';
}

function getInitials(name: string | null, email: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function isEditableTarget(target: EventTarget | null): boolean {
  const checkEl = (el: Element | null): boolean => {
    if (!el || !(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      el.isContentEditable
    );
  };
  if (target instanceof Element && checkEl(target)) return true;
  if (typeof document !== 'undefined' && checkEl(document.activeElement)) return true;
  return false;
}

const HOST_LIVE_SESSION_STORAGE_KEY = 'treks_host_live_session_v1';

function readInitialLiveParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('live');
    return param ? extractLiveSessionIdFromInput(param) : null;
  } catch {
    return null;
  }
}

function loadSavedHostLiveSession(): {ownerUid: string; sessionId: string} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(HOST_LIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {ownerUid?: unknown; sessionId?: unknown};
    if (
      typeof parsed?.ownerUid === 'string' &&
      typeof parsed?.sessionId === 'string' &&
      extractLiveSessionIdFromInput(parsed.sessionId)
    ) {
      return {ownerUid: parsed.ownerUid, sessionId: parsed.sessionId};
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveHostLiveSessionHint(ownerUid: string, sessionId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!sessionId) {
      window.localStorage.removeItem(HOST_LIVE_SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        HOST_LIVE_SESSION_STORAGE_KEY,
        JSON.stringify({ownerUid, sessionId})
      );
    }
  } catch {
    // ignore storage errors
  }
}

function updateLiveUrlQuery(sessionId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (sessionId) {
      url.searchParams.set('live', sessionId);
    } else {
      url.searchParams.delete('live');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore history errors
  }
}

export default function App() {
  const initialUserHint = useMemo(() => loadActiveUserHint(), []);
  const initialDraft = useMemo(
    () => loadDraft(initialUserHint) ?? loadDraft(null),
    [initialUserHint]
  );
  const initialStartupLayout = useMemo(
    () => loadInitialEditorLayout(initialUserHint),
    [initialUserHint]
  );

  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuPresence = useAnimatedPresence(isAccountMenuOpen, 215);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [isLoadingSnippets, setIsLoadingSnippets] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const [webTabs, setWebTabs] = useState<WebTab[]>(
    () => initialDraft?.webTabs ?? [...DEFAULT_WEB_TABS]
  );
  const [activeSnippetId, setActiveSnippetId] = useState<string | null>(
    () => initialDraft?.activeSnippetId ?? null
  );
  const [title, setTitle] = useState<string>(() => initialDraft?.title ?? 'Sem título');
  const [html, setHtml] = useState<string>(() => initialDraft?.html ?? '');
  const [css, setCss] = useState<string>(() => initialDraft?.css ?? '');
  const [js, setJs] = useState<string>(() => initialDraft?.js ?? '');
  const [ts, setTs] = useState<string>(() => initialDraft?.ts ?? '');
  const [react, setReact] = useState<string>(() => initialDraft?.react ?? '');
  const [draftLocked, setDraftLocked] = useState<boolean>(() => Boolean(initialDraft?.isLocked));
  const [draftLockPasswordHash, setDraftLockPasswordHash] = useState<string>(() =>
    initialDraft?.isLocked ? (initialDraft.lockPasswordHash ?? '') : ''
  );
  const [lockModalState, setLockModalState] = useState<{
    mode: 'lock' | 'unlock';
    targetType: 'snippet' | 'draft';
    snippetId?: string;
    title: string;
    hasPassword: boolean;
    storedPasswordHash: string;
    unlockReason?: string | null;
  } | null>(null);

  const [page, setPage] = useState<AppPage>('editor');
  const [activeTab, setActiveTab] = useState<LanguageTab>(
    () => initialDraft?.webTabs?.[0] ?? 'html'
  );
  const [viewport, setViewport] = useState<ViewportMode>('full');
  const [isSupportedViewport, setIsSupportedViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 640px)').matches
      : true
  );
  const [splitPercent, setSplitPercent] = useState(() => {
    if (typeof window === 'undefined') return 50;
    try {
      const saved = Number(window.localStorage.getItem('treks_split_percent_v1'));
      if (Number.isFinite(saved)) {
        return Math.min(80, Math.max(25, saved));
      }
    } catch {
      // ignore storage failure
    }
    return 50;
  });
  const [workspaceDims, setWorkspaceDims] = useState<WorkspaceDimensions>(() => {
    if (typeof window === 'undefined') return DEFAULT_WORKSPACE_DIMENSIONS;
    try {
      const raw = window.localStorage.getItem('treks_workspace_dims_v1');
      if (!raw) return DEFAULT_WORKSPACE_DIMENSIONS;
      const parsed = JSON.parse(raw) as Partial<WorkspaceDimensions>;
      return {
        topBarHeight:
          typeof parsed.topBarHeight === 'number' && Number.isFinite(parsed.topBarHeight)
            ? Math.min(84, Math.max(38, Math.round(parsed.topBarHeight)))
            : DEFAULT_WORKSPACE_DIMENSIONS.topBarHeight,
        toolbarHeight:
          typeof parsed.toolbarHeight === 'number' && Number.isFinite(parsed.toolbarHeight)
            ? Math.min(68, Math.max(36, Math.round(parsed.toolbarHeight)))
            : DEFAULT_WORKSPACE_DIMENSIONS.toolbarHeight,
        previewSide: parsed.previewSide === 'left' ? 'left' : 'right',
      };
    } catch {
      return DEFAULT_WORKSPACE_DIMENSIONS;
    }
  });
  const [visualStudioToolMode, setVisualStudioToolMode] = useState<
    'move' | 'text' | 'resize'
  >('move');
  const [initialEditorLayout, setInitialEditorLayout] = useState<InitialEditorLayout>(
    () => initialStartupLayout
  );
  const [isSplitPreviewOpen, setIsSplitPreviewOpen] = useState<boolean>(
    () => initialStartupLayout === 'split' || initialStartupLayout === 'triple'
  );
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [splitVisualEdit, setSplitVisualEdit] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const hasManualSplitToggleRef = useRef(false);
  const prevAuthUidRef = useRef<string | null | undefined>(undefined);

  const [runCounter, setRunCounter] = useState(0);
  const [executedTitle, setExecutedTitle] = useState(title);
  const [executedDoc, setExecutedDoc] = useState('');
  const activeRunIdRef = useRef<string>('');
  const pendingSaveAfterAuthRef = useRef(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [dismissedRuntimeErrorId, setDismissedRuntimeErrorId] = useState<string | null>(null);
  const dismissedRuntimeMessagesRef = useRef<Set<string>>(new Set());
  const prevShowConsoleRef = useRef(showConsole);

  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isLiveShareModalOpen, setIsLiveShareModalOpen] = useState(false);
  const [mobileJoinInput, setMobileJoinInput] = useState('');
  const [mobileJoinError, setMobileJoinError] = useState<string | null>(null);
  const initialLiveUrlId = useMemo(() => readInitialLiveParam(), []);
  const [activeLiveSessionId, setActiveLiveSessionId] = useState<string | null>(
    () => initialLiveUrlId
  );
  const [liveSession, setLiveSession] = useState<LiveSession | null>(null);
  const [liveParticipants, setLiveParticipants] = useState<LiveParticipant[]>([]);
  const [liveRequiresAuthGate, setLiveRequiresAuthGate] = useState(false);
  const [liveMissingOrEnded, setLiveMissingOrEnded] = useState(false);
  const [ownerLiveSessions, setOwnerLiveSessions] = useState<LiveSession[]>([]);
  const [isLoadingOwnerSessions, setIsLoadingOwnerSessions] = useState(false);
  const [isCreatingLiveSession, setIsCreatingLiveSession] = useState(false);
  const [isUpdatingLivePermissions, setIsUpdatingLivePermissions] = useState(false);
  const [isSyncingLiveCode, setIsSyncingLiveCode] = useState(false);
  const preLiveSnapshotRef = useRef<{
    activeSnippetId: string | null;
    title: string;
    webTabs: WebTab[];
    html: string;
    css: string;
    js: string;
    ts: string;
    react: string;
    draftLocked: boolean;
    draftLockPasswordHash: string;
    activeTab: LanguageTab;
    codingInPortuguese: boolean;
  } | null>(null);
  const dirtyLiveFieldsRef = useRef<Set<keyof LiveSessionCodePatch>>(new Set());
  const liveSyncTimerRef = useRef<number | null>(null);
  const lastRemoteSessionRef = useRef<LiveSession | null>(null);
  const activeLiveSessionIdRef = useRef<string | null>(activeLiveSessionId);
  activeLiveSessionIdRef.current = activeLiveSessionId;
  const liveSessionRef = useRef<LiveSession | null>(liveSession);
  liveSessionRef.current = liveSession;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const initialAiPrefs = useMemo(() => loadAiPreferences(), []);
  const [isAiOpen, setIsAiOpen] = useState<boolean>(
    () =>
      initialStartupLayout === 'triple' &&
      (typeof window === 'undefined' ? true : window.matchMedia('(min-width: 640px)').matches)
  );
  const [aiForceDockedTrigger, setAiForceDockedTrigger] = useState(0);
  const [aiPanelAction, setAiPanelAction] = useState<{
    id: number;
    type: AiPanelActionType;
  } | null>(null);
  const triggerAiPanelAction = useCallback((type: AiPanelActionType) => {
    setIsAiOpen(true);
    setAiPanelAction({id: Date.now() + Math.random(), type});
  }, []);
  const [aiAllowEdits, setAiAllowEdits] = useState<boolean>(initialAiPrefs.allowEdits);
  const [aiModelPreference, setAiModelPreference] = useState<AiModelPreference>(
    initialAiPrefs.modelPreference
  );
  const [aiThinkingLevel, setAiThinkingLevel] = useState<AiThinkingLevel>(
    initialAiPrefs.thinkingLevel
  );
  const [aiCompletionSoundEnabled, setAiCompletionSoundEnabled] = useState<boolean>(
    initialAiPrefs.completionSoundEnabled
  );
  const [aiQuickSuggestionsEnabled, setAiQuickSuggestionsEnabled] = useState<boolean>(
    initialAiPrefs.quickSuggestionsEnabled
  );
  const [aiVoiceTrigger, setAiVoiceTrigger] = useState(0);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiRequestStartedAt, setAiRequestStartedAt] = useState<number | null>(null);
  const [aiProgressSteps, setAiProgressSteps] = useState<AiProgressStep[]>([]);
  const [aiStreamState, setAiStreamState] = useState<{
    reply?: string;
    activeLang?: LanguageTab | null;
    code: Partial<Record<LanguageTab, string>>;
  } | null>(null);
  const aiAbortControllerRef = useRef<AbortController | null>(null);
  const aiCancelledByUserRef = useRef(false);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [userCredits, setUserCredits] = useState<UserCreditsState>(() => loadGuestCredits());
  const userCreditsRef = useRef(userCredits);
  userCreditsRef.current = userCredits;
  const lastResetAttemptWindowRef = useRef<number | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() => loadGuestProfile());
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() => loadSoundSettings());
  const [codingInPortuguese, setCodingInPortuguese] = useState<boolean>(() =>
    loadCodingInPortuguese()
  );
  const codingInPortugueseRef = useRef(codingInPortuguese);
  codingInPortugueseRef.current = codingInPortuguese;
  const [keepCssInHtml, setKeepCssInHtml] = useState<boolean>(() =>
    loadKeepCssInHtml()
  );
  const [isVisualStudioOpen, setIsVisualStudioOpen] = useState(false);
  const [visualDomTree, setVisualDomTree] = useState<DomTreeNode | null>(null);
  const [runVisualEditEnabled, setRunVisualEditEnabled] = useState(false);
  const [runUsesCurrentProject, setRunUsesCurrentProject] = useState(true);
  const [selectedVisualElement, setSelectedVisualElement] =
    useState<VisualElementSnapshot | null>(null);
  const [visualUndoStack, setVisualUndoStack] = useState<
    Array<{
      html: string;
      css: string;
      js: string;
      ts: string;
      react: string;
      path: string;
      coalesceKey?: string;
      timestamp: number;
    }>
  >([]);
  const [visualRedoStack, setVisualRedoStack] = useState<
    Array<{
      html: string;
      css: string;
      js: string;
      ts: string;
      react: string;
      path: string;
    }>
  >([]);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const runIframeRef = useRef<HTMLIFrameElement>(null);
  const visualStudioIframeRef = useRef<HTMLIFrameElement>(null);
  const isVisualStudioOpenRef = useRef(isVisualStudioOpen);
  isVisualStudioOpenRef.current = isVisualStudioOpen;
  const pageRef = useRef<AppPage>(page);
  pageRef.current = page;
  const skipNextLiveRebuildRef = useRef(false);
  const reselectVisualPathRef = useRef<string | null>(null);
  const studioIframeRebuildTimerRef = useRef<number | null>(null);
  const visualShortcutHandlerRef = useRef<(action: string) => void>(() => {});
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [syntaxTheme, setSyntaxTheme] = useState<SyntaxThemeId>(() => loadSyntaxTheme());
  const [userCursorSettings, setUserCursorSettings] = useState<UserCursorSettings>(() =>
    loadUserCursorSettings()
  );
  const [scottCursorSettings, setScottCursorSettings] = useState<ScottCursorSettings>(() =>
    loadScottCursorSettings()
  );
  const userCursorEnabledRef = useRef(userCursorSettings.enabled);
  userCursorEnabledRef.current = userCursorSettings.enabled;
  const [shortcuts, setShortcuts] = useState<ShortcutMap>(() => loadShortcuts());
  const [diagnostics, setDiagnostics] = useState<CodeDiagnostic[]>(() =>
    analyzeCode(html, css, js, webTabs, loadCodingInPortuguese(), ts, react)
  );
  const [toast, setToast] = useState<string | null>(null);
  const [renderedToast, setRenderedToast] = useState<string | null>(null);
  const toastPresence = useAnimatedPresence(Boolean(toast), 235);
  const toastTimerRef = useRef<number | null>(null);
  const activeSnippetIdRef = useRef<string | null>(activeSnippetId);
  activeSnippetIdRef.current = activeSnippetId;
  const hasEditedSinceMountRef = useRef(false);
  const hydratedDraftUidRef = useRef<string | null | undefined>(
    initialUserHint ?? undefined
  );
  const latestProjectRef = useRef({
    title,
    webTabs,
    html,
    css,
    js,
    ts,
    react,
    isLocked: draftLocked,
    lockPasswordHash: draftLockPasswordHash,
  });
  latestProjectRef.current = {
    title,
    webTabs,
    html,
    css,
    js,
    ts,
    react,
    isLocked: draftLocked,
    lockPasswordHash: draftLockPasswordHash,
  };

  if (syncError) {
    throw syncError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
    setRenderedToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveSyntaxTheme(syntaxTheme);
  }, [syntaxTheme]);

  useEffect(() => {
    saveUserCursorSettings(userCursorSettings);
    const msg = {
      source: 'treks-cursor-sync',
      hideNativeCursor: userCursorSettings.enabled,
    };
    previewIframeRef.current?.contentWindow?.postMessage(msg, '*');
    runIframeRef.current?.contentWindow?.postMessage(msg, '*');
  }, [userCursorSettings]);

  useEffect(() => {
    saveScottCursorSettings(scottCursorSettings);
  }, [scottCursorSettings]);

  useEffect(() => {
    saveShortcuts(shortcuts);
  }, [shortcuts]);

  useEffect(() => {
    saveCodingInPortuguese(codingInPortuguese);
  }, [codingInPortuguese]);

  useEffect(() => {
    saveKeepCssInHtml(keepCssInHtml);
  }, [keepCssInHtml]);

  useEffect(() => {
    saveAiPreferences({
      allowEdits: aiAllowEdits,
      modelPreference: aiModelPreference,
      thinkingLevel: aiThinkingLevel,
      completionSoundEnabled: aiCompletionSoundEnabled,
      quickSuggestionsEnabled: aiQuickSuggestionsEnabled,
    });
  }, [
    aiAllowEdits,
    aiModelPreference,
    aiThinkingLevel,
    aiCompletionSoundEnabled,
    aiQuickSuggestionsEnabled,
  ]);

  useEffect(() => {
    if (page !== 'run') {
      setRunVisualEditEnabled(false);
      setSelectedVisualElement(null);
    }
  }, [page]);

  // Restrict site experience to computer and tablet viewports (>= 640px)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 640px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsSupportedViewport(event.matches);
    };
    setIsSupportedViewport(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('treks_split_percent_v1', String(Math.round(splitPercent)));
    } catch {
      // ignore storage failure
    }
  }, [splitPercent]);

  useEffect(() => {
    try {
      window.localStorage.setItem('treks_workspace_dims_v1', JSON.stringify(workspaceDims));
    } catch {
      // ignore storage failure
    }
  }, [workspaceDims]);

  const handleChangeWorkspaceDims = useCallback((patch: Partial<WorkspaceDimensions>) => {
    setWorkspaceDims((prev) => ({
      ...prev,
      ...patch,
      topBarHeight:
        typeof patch.topBarHeight === 'number'
          ? Math.min(84, Math.max(38, Math.round(patch.topBarHeight)))
          : prev.topBarHeight,
      toolbarHeight:
        typeof patch.toolbarHeight === 'number'
          ? Math.min(68, Math.max(36, Math.round(patch.toolbarHeight)))
          : prev.toolbarHeight,
      previewSide: patch.previewSide === 'left' ? 'left' : patch.previewSide === 'right' ? 'right' : prev.previewSide,
    }));
  }, []);

  const handleResetWorkspaceDims = useCallback(() => {
    setWorkspaceDims(DEFAULT_WORKSPACE_DIMENSIONS);
    setSplitPercent(50);
    showToast('Dimensões restauradas para o padrão');
  }, [showToast]);

  const handleSwapPreviewSide = useCallback(() => {
    setWorkspaceDims((prev) => {
      const nextSide = prev.previewSide === 'right' ? 'left' : 'right';
      return {...prev, previewSide: nextSide};
    });
  }, []);

  useEffect(() => {
    if (!isSupportedViewport && isFocusMode) {
      setIsFocusMode(false);
    }
  }, [isSupportedViewport, isFocusMode]);

  // Resizable split divider on computer and tablet (code 25%..80%, preview 20%..75%)
  useEffect(() => {
    if (!isDraggingSplit) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.documentElement.setAttribute('data-treks-cursor-lock', 'col-resize');

    const handlePointerMove = (event: PointerEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawRatio = ((event.clientX - rect.left) / rect.width) * 100;
      const codeRatio = workspaceDims.previewSide === 'left' ? 100 - rawRatio : rawRatio;
      const clamped = Math.min(80, Math.max(25, codeRatio));
      setSplitPercent(clamped);
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      document.documentElement.removeAttribute('data-treks-cursor-lock');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingSplit, workspaceDims.previewSide]);

  // Analyze code for syntax errors and unknown tags/properties/identifiers
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDiagnostics(analyzeCode(html, css, js, webTabs, codingInPortuguese, ts, react));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [html, css, js, ts, react, webTabs, codingInPortuguese]);

  // Close account dropdown when clicking outside
  useEffect(() => {
    if (!isAccountMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isAccountMenuOpen]);

  // Firebase Auth listener + per-user Firestore snippets & credits subscriptions
  useEffect(() => {
    let unsubscribeSnippets: (() => void) | null = null;
    let unsubscribeCredits: (() => void) | null = null;
    let cancelled = false;

    const unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubscribeSnippets) {
        unsubscribeSnippets();
        unsubscribeSnippets = null;
      }
      if (unsubscribeCredits) {
        unsubscribeCredits();
        unsubscribeCredits = null;
      }

      setAvatarFailed(false);
      setUser(nextUser);
      setIsAuthReady(true);

      if (!nextUser) {
        if (hydratedDraftUidRef.current !== null && !hasEditedSinceMountRef.current) {
          const guestDraft = loadDraft(null);
          if (
            guestDraft &&
            (guestDraft.html ||
              guestDraft.css ||
              guestDraft.js ||
              guestDraft.ts ||
              guestDraft.react ||
              guestDraft.activeSnippetId ||
              guestDraft.title !== 'Sem título')
          ) {
            setActiveSnippetId(guestDraft.activeSnippetId);
            setTitle(guestDraft.title);
            setWebTabs(guestDraft.webTabs);
            setHtml(guestDraft.html);
            setCss(guestDraft.css);
            setJs(guestDraft.js);
            setTs(guestDraft.ts);
            setReact(guestDraft.react);
            setDraftLocked(Boolean(guestDraft.isLocked));
            setDraftLockPasswordHash(
              guestDraft.isLocked ? (guestDraft.lockPasswordHash ?? '') : ''
            );
            setActiveTab(guestDraft.webTabs[0] ?? 'html');
          }
        }
        hydratedDraftUidRef.current = null;
        saveActiveUserHint(null);
        const guestLayout = loadInitialEditorLayout(null);
        setInitialEditorLayout(guestLayout);
        if (prevAuthUidRef.current !== undefined || !hasManualSplitToggleRef.current) {
          setIsSplitPreviewOpen(guestLayout === 'split' || guestLayout === 'triple');
          if (guestLayout === 'triple') {
            setIsAiOpen(true);
            setAiForceDockedTrigger((n) => n + 1);
          }
        }
        prevAuthUidRef.current = null;
        setUserProfile(null);
        setSnippets([]);
        setUserCredits(loadGuestCredits());
        setIsLoadingSnippets(false);
        return;
      }

      if (
        hydratedDraftUidRef.current !== nextUser.uid &&
        !hasEditedSinceMountRef.current
      ) {
        const userDraft = loadDraft(nextUser.uid);
        if (
          userDraft &&
          (userDraft.html ||
            userDraft.css ||
            userDraft.js ||
            userDraft.ts ||
            userDraft.react ||
            userDraft.activeSnippetId ||
            userDraft.title !== 'Sem título')
        ) {
          setActiveSnippetId(userDraft.activeSnippetId);
          setTitle(userDraft.title);
          setWebTabs(userDraft.webTabs);
          setHtml(userDraft.html);
          setCss(userDraft.css);
          setJs(userDraft.js);
          setTs(userDraft.ts);
          setReact(userDraft.react);
          setDraftLocked(Boolean(userDraft.isLocked));
          setDraftLockPasswordHash(
            userDraft.isLocked ? (userDraft.lockPasswordHash ?? '') : ''
          );
          setActiveTab(userDraft.webTabs[0] ?? 'html');
        }
      }
      hydratedDraftUidRef.current = nextUser.uid;
      saveActiveUserHint(nextUser.uid);
      setIsLoadingSnippets(true);
      try {
        const profile = await ensureUserProfile(nextUser);
        if (cancelled) return;
        const guestUsed = loadGuestCredits().creditsUsed;
        const initialCredits = await ensureUserCredits(nextUser, guestUsed);
        if (cancelled) return;
        setUserCredits(initialCredits);

        const resolvedLayout =
          profile.initialEditorLayout ?? loadInitialEditorLayout(nextUser.uid);
        saveInitialEditorLayout(resolvedLayout, nextUser.uid);
        setInitialEditorLayout(resolvedLayout);
        const switchedAccount =
          prevAuthUidRef.current !== undefined && prevAuthUidRef.current !== nextUser.uid;
        if (switchedAccount || !hasManualSplitToggleRef.current) {
          setIsSplitPreviewOpen(resolvedLayout === 'split' || resolvedLayout === 'triple');
          if (resolvedLayout === 'triple') {
            setIsAiOpen(true);
            setAiForceDockedTrigger((n) => n + 1);
          }
        }
        prevAuthUidRef.current = nextUser.uid;
        setUserProfile({
          ...profile,
          initialEditorLayout: resolvedLayout,
        });

        // Resume owner's live session automatically after accidental reload (when not joining a friend's URL)
        if (!activeLiveSessionIdRef.current) {
          const savedHost = loadSavedHostLiveSession();
          if (savedHost && savedHost.ownerUid === nextUser.uid) {
            setActiveLiveSessionId(savedHost.sessionId);
          }
        }

        unsubscribeCredits = subscribeUserCredits(
          nextUser.uid,
          (nextCredits) => {
            setUserCredits(nextCredits);
          },
          (err) => {
            setSyncError(err);
          }
        );

        unsubscribeSnippets = subscribeUserSnippets(
          nextUser.uid,
          (items) => {
            setSnippets(items);
            setIsLoadingSnippets(false);
          },
          (err) => {
            setIsLoadingSnippets(false);
            setSyncError(err);
          }
        );

        // If user triggered Save right before signing in, save their current code immediately
        if (pendingSaveAfterAuthRef.current) {
          pendingSaveAfterAuthRef.current = false;
          const newId = createId();
          const current = latestProjectRef.current;
          const activeTabs = current.webTabs;
          const nextHtml = activeTabs.includes('html') ? current.html : '';
          const nextCss = activeTabs.includes('css') ? current.css : '';
          const nextJs = activeTabs.includes('js') ? current.js : '';
          const nextTs = activeTabs.includes('ts') ? current.ts : '';
          const nextReact = activeTabs.includes('react') ? current.react : '';
          await createUserSnippet(nextUser.uid, newId, {
            title: current.title,
            mode: 'web',
            webTabs: activeTabs,
            html: nextHtml,
            css: nextCss,
            js: nextJs,
            ts: nextTs,
            react: nextReact,
            isLocked: current.isLocked,
            lockPasswordHash: current.lockPasswordHash,
          });
          setDraftLocked(false);
          setDraftLockPasswordHash('');
          setActiveSnippetId(newId);
          showToast('Código armazenado na sua conta');
        }
      } catch (err) {
        if (!cancelled) {
          setIsLoadingSnippets(false);
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
      if (unsubscribeSnippets) {
        unsubscribeSnippets();
      }
      if (unsubscribeCredits) {
        unsubscribeCredits();
      }
    };
    // Intentionally subscribe once on mount; pending save reads latest refs/state via closure when triggered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger a single credit reset check once the 24h window expires (no Firestore polling)
  useEffect(() => {
    const resetAt = userCredits.resetAt;
    if (!resetAt || userCredits.creditsUsed <= 0) {
      lastResetAttemptWindowRef.current = null;
      return;
    }

    const checkExpiration = () => {
      if (Date.now() < resetAt) return;
      if (lastResetAttemptWindowRef.current === resetAt) return;
      lastResetAttemptWindowRef.current = resetAt;
      if (user) {
        void ensureUserCredits(user, 0)
          .then((nextCredits) => {
            setUserCredits(nextCredits);
          })
          .catch(() => {
            // Allow retrying on the next prompt attempt or page reload
          });
      } else {
        setUserCredits(loadGuestCredits());
      }
    };

    checkExpiration();
    const timerId = window.setInterval(checkExpiration, 60_000);
    return () => window.clearInterval(timerId);
  }, [user, userCredits.creditsUsed, userCredits.resetAt]);

  // Real-time live collaboration derivations
  const isLiveOwner = Boolean(liveSession && user && liveSession.ownerId === user.uid);
  const isGuestLiveSession = Boolean(activeLiveSessionId && !isLiveOwner);
  const guestSessionPaused = Boolean(isGuestLiveSession && liveSession && !liveSession.isActive);
  const effectiveCanViewCode =
    !isGuestLiveSession || Boolean(liveSession && !guestSessionPaused && liveSession.canViewCode);
  const effectiveCanEditCode =
    !isGuestLiveSession ||
    Boolean(liveSession && !guestSessionPaused && user && liveSession.canEditCode);
  const effectiveCanVisualEdit =
    !isGuestLiveSession ||
    Boolean(liveSession && !guestSessionPaused && user && liveSession.canVisualEdit);
  const effectiveCanViewConsole =
    !isGuestLiveSession ||
    Boolean(liveSession && !guestSessionPaused && liveSession.canViewConsole);
  const effectiveCanExport =
    !isGuestLiveSession || Boolean(liveSession && !guestSessionPaused && liveSession.canExport);

  const isGuestLiveSessionRef = useRef(isGuestLiveSession);
  isGuestLiveSessionRef.current = isGuestLiveSession;

  // Persist current draft scoped to user (or guest) without overwriting before auth hydration or during a friend's live session
  useEffect(() => {
    if (isGuestLiveSession) {
      return;
    }
    const targetUid = user?.uid ?? null;
    if (!isAuthReady && hydratedDraftUidRef.current !== targetUid) {
      return;
    }
    saveDraft(
      {
        activeSnippetId,
        title,
        webTabs,
        html,
        css,
        js,
        ts,
        react,
        isLocked: draftLocked,
        lockPasswordHash: draftLockPasswordHash,
      },
      targetUid
    );
  }, [
    isGuestLiveSession,
    isAuthReady,
    activeSnippetId,
    title,
    webTabs,
    html,
    css,
    js,
    ts,
    react,
    draftLocked,
    draftLockPasswordHash,
    user?.uid,
  ]);

  // Ensure accidental reloads / tab closes flush latest draft synchronously
  useEffect(() => {
    const flushDraft = () => {
      if (isGuestLiveSessionRef.current) return;
      const targetUid = user?.uid ?? hydratedDraftUidRef.current ?? null;
      const current = latestProjectRef.current;
      saveDraft(
        {
          activeSnippetId: activeSnippetIdRef.current,
          title: current.title,
          webTabs: current.webTabs,
          html: current.html,
          css: current.css,
          js: current.js,
          ts: current.ts,
          react: current.react,
          isLocked: current.isLocked,
          lockPasswordHash: current.lockPasswordHash,
        },
        targetUid
      );
    };
    window.addEventListener('pagehide', flushDraft);
    window.addEventListener('beforeunload', flushDraft);
    return () => {
      window.removeEventListener('pagehide', flushDraft);
      window.removeEventListener('beforeunload', flushDraft);
    };
  }, [user?.uid]);

  const effectiveHtml = webTabs.includes('html') ? html : '';
  const effectiveCss = webTabs.includes('css') ? css : '';
  const effectiveJs = webTabs.includes('js') ? js : '';
  const effectiveTs = webTabs.includes('ts') ? ts : '';
  const effectiveReact = webTabs.includes('react') ? react : '';
  const canSplitHtml = useMemo(() => canSplitHtmlBundle(html), [html]);

  const activeSavedSnippet = useMemo(
    () => snippets.find((item) => item.id === activeSnippetId) ?? null,
    [snippets, activeSnippetId]
  );

  const isActiveCodeLocked = useMemo(() => {
    const localLocked = activeSavedSnippet ? Boolean(activeSavedSnippet.isLocked) : draftLocked;
    if (isGuestLiveSession) {
      return localLocked || !effectiveCanEditCode;
    }
    return localLocked;
  }, [activeSavedSnippet, draftLocked, isGuestLiveSession, effectiveCanEditCode]);

  const isDirty = useMemo(() => {
    if (!activeSavedSnippet) return true;
    const savedTabs = sanitizeWebTabs(activeSavedSnippet.webTabs);
    const tabsChanged =
      savedTabs.length !== webTabs.length ||
      savedTabs.some((tab, index) => webTabs[index] !== tab);
    return (
      activeSavedSnippet.title !== title ||
      tabsChanged ||
      activeSavedSnippet.html !== effectiveHtml ||
      activeSavedSnippet.css !== effectiveCss ||
      activeSavedSnippet.js !== effectiveJs ||
      (activeSavedSnippet.ts ?? '') !== effectiveTs ||
      (activeSavedSnippet.react ?? '') !== effectiveReact
    );
  }, [
    activeSavedSnippet,
    title,
    webTabs,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
    effectiveTs,
    effectiveReact,
  ]);

  const executeCode = useCallback(
    (
      overrideCode?: {
        title: string;
        webTabs?: WebTab[];
        html: string;
        css: string;
        js: string;
        ts?: string;
        react?: string;
      },
      openFullPage?: boolean
    ) => {
      const nextTitle = overrideCode ? overrideCode.title : title;
      const shouldOpenFullPage = openFullPage ?? true;
      const enteringRunPage = shouldOpenFullPage && pageRef.current !== 'run';
      const nextRunVisualEdit = overrideCode
        ? false
        : enteringRunPage
        ? false
        : shouldOpenFullPage
        ? runVisualEditEnabled
        : false;

      if (overrideCode) {
        setRunUsesCurrentProject(false);
        setRunVisualEditEnabled(false);
        setSelectedVisualElement(null);
      } else if (shouldOpenFullPage) {
        setRunUsesCurrentProject(true);
        if (enteringRunPage) {
          setRunVisualEditEnabled(false);
          setSplitVisualEdit(false);
          setSelectedVisualElement(null);
        }
      }

      setExecutedTitle(nextTitle);
      setIsSavedOpen(false);

      const nextTabs = overrideCode?.webTabs ?? webTabs;
      const nextHtml = nextTabs.includes('html')
        ? overrideCode
          ? overrideCode.html
          : html
        : '';
      const nextCss = nextTabs.includes('css')
        ? overrideCode
          ? overrideCode.css
          : css
        : '';
      const nextJs = nextTabs.includes('js')
        ? overrideCode
          ? overrideCode.js
          : js
        : '';
      const nextTs = nextTabs.includes('ts')
        ? overrideCode
          ? overrideCode.ts ?? ''
          : ts
        : '';
      const nextReact = nextTabs.includes('react')
        ? overrideCode
          ? overrideCode.react ?? ''
          : react
        : '';
      const runId = createId();

      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setDismissedRuntimeErrorId(null);
      dismissedRuntimeMessagesRef.current.clear();
      if (shouldOpenFullPage) {
        setShowConsole(false);
      }
      const visualActiveForDoc = shouldOpenFullPage ? nextRunVisualEdit : false;
      setExecutedDoc(
        buildPreviewDocument(
          nextHtml,
          nextCss,
          nextJs,
          runId,
          codingInPortuguese,
          {
            ts: nextTs,
            react: nextReact,
            visualEdit: visualActiveForDoc,
            initialSelectedPath: visualActiveForDoc ? reselectVisualPathRef.current : null,
            hideNativeCursor: userCursorEnabledRef.current,
          }
        )
      );
      reselectVisualPathRef.current = null;
      setRunCounter((prev) => prev + 1);
      if (shouldOpenFullPage) {
        setPage('run');
      }
    },
    [
      title,
      webTabs,
      html,
      css,
      js,
      ts,
      react,
      codingInPortuguese,
      runVisualEditEnabled,
    ]
  );

  const profileName = user
    ? userProfile?.displayName || user.displayName || ''
    : guestProfile.displayName;
  const profilePhoto = sanitizeSafeImageUrl(
    user ? userProfile?.photoURL ?? user.photoURL ?? '' : guestProfile.photoURL
  );

  const flushLiveCodePatch = useCallback(async () => {
    if (liveSyncTimerRef.current !== null) {
      window.clearTimeout(liveSyncTimerRef.current);
      liveSyncTimerRef.current = null;
    }
    const sessionId = activeLiveSessionIdRef.current;
    const session = liveSessionRef.current;
    if (!sessionId || !session || !user) {
      dirtyLiveFieldsRef.current.clear();
      return;
    }

    const owner = session.ownerId === user.uid;
    const canEditAll = owner || (session.isActive && session.canEditCode);
    const canVisualOnly = !canEditAll && session.isActive && session.canVisualEdit;
    if (!canEditAll && !canVisualOnly) {
      dirtyLiveFieldsRef.current.clear();
      return;
    }

    const dirty = Array.from(dirtyLiveFieldsRef.current);
    dirtyLiveFieldsRef.current.clear();
    if (dirty.length === 0) return;

    const current = latestProjectRef.current;
    const patch: LiveSessionCodePatch = {};

    for (const key of dirty) {
      if (key === 'html') patch.html = current.html;
      else if (key === 'css') patch.css = current.css;
      else if (canEditAll) {
        if (key === 'title') patch.title = current.title;
        else if (key === 'webTabs') patch.webTabs = current.webTabs;
        else if (key === 'js') patch.js = current.js;
        else if (key === 'ts') patch.ts = current.ts;
        else if (key === 'react') patch.react = current.react;
      }
    }

    if (Object.keys(patch).length === 0) return;

    const alias =
      userProfile?.displayName ||
      user.displayName ||
      guestProfile.displayName ||
      (owner ? 'Criador' : 'Participante');

    setIsSyncingLiveCode(true);
    try {
      await updateLiveSessionCode(sessionId, user.uid, alias, patch);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!owner && msg.toLowerCase().includes('permission')) {
        showToast('O criador alterou as permissões de edição.');
      } else {
        setSyncError(err instanceof Error ? err : new Error(msg));
      }
    } finally {
      setIsSyncingLiveCode(false);
    }
  }, [guestProfile.displayName, showToast, user, userProfile?.displayName]);

  const queueLiveCodePatch = useCallback(
    (fields: Array<keyof LiveSessionCodePatch>, immediate = false) => {
      const sessionId = activeLiveSessionIdRef.current;
      const session = liveSessionRef.current;
      if (!sessionId || !session || !user) return;

      const owner = session.ownerId === user.uid;
      const canEditAll = owner || (session.isActive && session.canEditCode);
      const canVisualOnly = !canEditAll && session.isActive && session.canVisualEdit;
      if (!canEditAll && !canVisualOnly) return;

      let added = false;
      for (const field of fields) {
        if (canVisualOnly && field !== 'html' && field !== 'css') continue;
        dirtyLiveFieldsRef.current.add(field);
        added = true;
      }
      if (!added) return;

      if (liveSyncTimerRef.current !== null) {
        window.clearTimeout(liveSyncTimerRef.current);
        liveSyncTimerRef.current = null;
      }

      if (immediate) {
        void flushLiveCodePatch();
      } else {
        liveSyncTimerRef.current = window.setTimeout(() => {
          void flushLiveCodePatch();
        }, 1000);
      }
    },
    [flushLiveCodePatch, user]
  );

  const restorePreLiveSnapshot = useCallback(() => {
    const snap = preLiveSnapshotRef.current;
    if (!snap) return;
    preLiveSnapshotRef.current = null;
    setActiveSnippetId(snap.activeSnippetId);
    setTitle(snap.title);
    setWebTabs(snap.webTabs);
    setHtml(snap.html);
    setCss(snap.css);
    setJs(snap.js);
    setTs(snap.ts);
    setReact(snap.react);
    setDraftLocked(snap.draftLocked);
    setDraftLockPasswordHash(snap.draftLockPasswordHash);
    setActiveTab(snap.activeTab);
    setCodingInPortuguese(snap.codingInPortuguese);
    setSelectedVisualElement(null);
    setVisualUndoStack([]);
  }, []);

  const handleLeaveGuestSession = useCallback(() => {
    if (liveSyncTimerRef.current !== null) {
      window.clearTimeout(liveSyncTimerRef.current);
      liveSyncTimerRef.current = null;
    }
    dirtyLiveFieldsRef.current.clear();
    const sessionId = activeLiveSessionIdRef.current;
    if (sessionId && user) {
      void removeLiveParticipant(sessionId, user.uid);
    }
    lastRemoteSessionRef.current = null;
    setActiveLiveSessionId(null);
    setLiveSession(null);
    setLiveParticipants([]);
    setLiveRequiresAuthGate(false);
    setLiveMissingOrEnded(false);
    setSplitVisualEdit(false);
    setRunVisualEditEnabled(false);
    setSelectedVisualElement(null);
    updateLiveUrlQuery(null);
    restorePreLiveSnapshot();
    showToast('Você saiu da sessão ao vivo');
  }, [restorePreLiveSnapshot, showToast, user]);

  const handleCloneGuestToDraft = useCallback(() => {
    if (!liveSession || !effectiveCanExport) return;
    if (liveSyncTimerRef.current !== null) {
      window.clearTimeout(liveSyncTimerRef.current);
      liveSyncTimerRef.current = null;
    }
    dirtyLiveFieldsRef.current.clear();
    const sessionId = activeLiveSessionIdRef.current;
    if (sessionId && user) {
      void removeLiveParticipant(sessionId, user.uid);
    }
    preLiveSnapshotRef.current = null;
    lastRemoteSessionRef.current = null;
    setActiveLiveSessionId(null);
    setLiveSession(null);
    setLiveParticipants([]);
    setLiveRequiresAuthGate(false);
    setLiveMissingOrEnded(false);
    setSplitVisualEdit(false);
    setRunVisualEditEnabled(false);
    setSelectedVisualElement(null);
    updateLiveUrlQuery(null);

    const clonedTitle = `${(latestProjectRef.current.title || 'Sem título').replace(/\s+\(cópia\)$/i, '')} (cópia)`.slice(
      0,
      MAX_TITLE_LENGTH
    );
    hasEditedSinceMountRef.current = true;
    setActiveSnippetId(null);
    setDraftLocked(false);
    setDraftLockPasswordHash('');
    setTitle(clonedTitle);
    showToast('Cópia salva no seu editor pessoal');
  }, [effectiveCanExport, liveSession, showToast, user]);

  const handleStartLiveSession = useCallback(
    async (permissions: LiveSessionPermissions) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return;
      }
      setIsCreatingLiveSession(true);
      try {
        const cur = latestProjectRef.current;
        const alias =
          userProfile?.displayName || user.displayName || guestProfile.displayName || 'Criador';
        const sessionId = await createLiveSession(user, alias, {
          title: cur.title,
          webTabs: cur.webTabs,
          html: cur.html,
          css: cur.css,
          js: cur.js,
          ts: cur.ts,
          react: cur.react,
          codingInPortuguese: codingInPortugueseRef.current,
          permissions,
        });
        saveHostLiveSessionHint(user.uid, sessionId);
        lastRemoteSessionRef.current = null;
        dirtyLiveFieldsRef.current.clear();
        setLiveMissingOrEnded(false);
        setLiveRequiresAuthGate(false);
        setActiveLiveSessionId(sessionId);
        try {
          await navigator.clipboard.writeText(buildLiveShareUrl(sessionId));
          showToast('Sessão ao vivo iniciada e link copiado');
        } catch {
          showToast('Sessão ao vivo iniciada');
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsCreatingLiveSession(false);
      }
    },
    [guestProfile.displayName, showToast, user, userProfile?.displayName]
  );

  const handleUpdateLivePermissions = useCallback(
    async (
      sessionId: string,
      patch: Partial<LiveSessionPermissions> & {isActive?: boolean}
    ) => {
      if (!user) return;
      setIsUpdatingLivePermissions(true);
      try {
        const alias =
          userProfile?.displayName || user.displayName || guestProfile.displayName || 'Criador';
        await updateLiveSessionSettings(sessionId, user.uid, alias, patch);
        if (typeof patch.isActive === 'boolean') {
          showToast(patch.isActive ? 'Link ao vivo retomado' : 'Link ao vivo pausado');
        } else {
          showToast('Permissões atualizadas em tempo real');
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsUpdatingLivePermissions(false);
      }
    },
    [guestProfile.displayName, showToast, user, userProfile?.displayName]
  );

  const handleEndLiveSession = useCallback(
    async (sessionId: string) => {
      if (!user) return;
      try {
        if (liveSyncTimerRef.current !== null) {
          window.clearTimeout(liveSyncTimerRef.current);
          liveSyncTimerRef.current = null;
        }
        dirtyLiveFieldsRef.current.clear();
        await removeLiveParticipant(sessionId, user.uid);
        await deleteLiveSession(sessionId);
        saveHostLiveSessionHint(user.uid, null);
        if (activeLiveSessionIdRef.current === sessionId) {
          lastRemoteSessionRef.current = null;
          setActiveLiveSessionId(null);
          setLiveSession(null);
          setLiveParticipants([]);
          updateLiveUrlQuery(null);
        }
        setOwnerLiveSessions((prev) => prev.filter((item) => item.id !== sessionId));
        showToast('Sessão ao vivo encerrada');
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    },
    [showToast, user]
  );

  const handleJoinBySessionId = useCallback(
    (rawId: string) => {
      const cleaned = extractLiveSessionIdFromInput(rawId);
      if (!cleaned) return;
      if (liveSyncTimerRef.current !== null) {
        window.clearTimeout(liveSyncTimerRef.current);
        liveSyncTimerRef.current = null;
      }
      dirtyLiveFieldsRef.current.clear();
      const prevId = activeLiveSessionIdRef.current;
      if (prevId && prevId !== cleaned && user) {
        void removeLiveParticipant(prevId, user.uid);
      }
      lastRemoteSessionRef.current = null;
      setLiveMissingOrEnded(false);
      setLiveRequiresAuthGate(false);
      setLiveSession(null);
      setLiveParticipants([]);
      setActiveLiveSessionId(cleaned);
      updateLiveUrlQuery(cleaned);
      setIsSplitPreviewOpen(true);
      showToast('Conectando à sessão ao vivo...');
    },
    [showToast, user]
  );

  const handleResumeOwnerSession = useCallback(
    (session: LiveSession) => {
      if (!user || session.ownerId !== user.uid) return;
      saveHostLiveSessionHint(user.uid, session.id);
      lastRemoteSessionRef.current = null;
      dirtyLiveFieldsRef.current.clear();
      setLiveMissingOrEnded(false);
      setLiveRequiresAuthGate(false);
      setActiveLiveSessionId(session.id);
      setIsLiveShareModalOpen(false);
      showToast('Sessão ao vivo retomada');
    },
    [showToast, user]
  );

  // Subscribe to active real-time live session document
  useEffect(() => {
    if (!activeLiveSessionId) {
      setLiveSession(null);
      setLiveRequiresAuthGate(false);
      setLiveMissingOrEnded(false);
      lastRemoteSessionRef.current = null;
      return;
    }

    let cancelled = false;
    setLiveMissingOrEnded(false);
    setLiveRequiresAuthGate(false);

    const unsubscribe = subscribeLiveSession(
      activeLiveSessionId,
      (remote) => {
        if (cancelled) return;
        setLiveRequiresAuthGate(false);
        setLiveMissingOrEnded(false);

        const isOwner = Boolean(user && remote.ownerId === user.uid);
        const prevRemote = lastRemoteSessionRef.current;
        const isFirstAttachment = !prevRemote || prevRemote.id !== remote.id;
        lastRemoteSessionRef.current = remote;
        setLiveSession(remote);

        if (isOwner && user) {
          saveHostLiveSessionHint(user.uid, remote.id);
        }

        if (!isOwner && !preLiveSnapshotRef.current) {
          const cur = latestProjectRef.current;
          preLiveSnapshotRef.current = {
            activeSnippetId: activeSnippetIdRef.current,
            title: cur.title,
            webTabs: [...cur.webTabs],
            html: cur.html,
            css: cur.css,
            js: cur.js,
            ts: cur.ts,
            react: cur.react,
            draftLocked: cur.isLocked,
            draftLockPasswordHash: cur.lockPasswordHash,
            activeTab: activeTabRef.current,
            codingInPortuguese: codingInPortugueseRef.current,
          };
          setActiveSnippetId(null);
          setDraftLocked(false);
          setDraftLockPasswordHash('');
          setIsSplitPreviewOpen(true);
        }

        const shouldApplyRemoteCode =
          !isOwner || !isFirstAttachment || !hasEditedSinceMountRef.current;

        if (shouldApplyRemoteCode && (isOwner || remote.isActive)) {
          const dirty = dirtyLiveFieldsRef.current;
          const cur = latestProjectRef.current;

          if (!dirty.has('title') && remote.title !== cur.title) {
            setTitle(remote.title);
          }

          if (!dirty.has('webTabs')) {
            const nextTabs = sanitizeWebTabs(remote.webTabs);
            const tabsDiffer =
              nextTabs.length !== cur.webTabs.length ||
              nextTabs.some((t, idx) => cur.webTabs[idx] !== t);
            if (tabsDiffer) {
              setWebTabs(nextTabs);
              if (!nextTabs.includes(activeTabRef.current)) {
                setActiveTab(nextTabs[0]);
              }
            }
          }

          if (!dirty.has('html') && remote.html !== cur.html) {
            setHtml(remote.html);
          }
          if (!dirty.has('css') && remote.css !== cur.css) {
            setCss(remote.css);
          }
          if (!dirty.has('js') && remote.js !== cur.js) {
            setJs(remote.js);
          }
          if (!dirty.has('ts') && remote.ts !== cur.ts) {
            setTs(remote.ts);
          }
          if (!dirty.has('react') && remote.react !== cur.react) {
            setReact(remote.react);
          }
          if (!isOwner && remote.codingInPortuguese !== codingInPortugueseRef.current) {
            setCodingInPortuguese(remote.codingInPortuguese);
          }
        }
      },
      () => {
        if (cancelled) return;
        const savedHost = loadSavedHostLiveSession();
        if (savedHost?.sessionId === activeLiveSessionId) {
          saveHostLiveSessionHint(savedHost.ownerUid, null);
          setActiveLiveSessionId(null);
          setLiveSession(null);
          lastRemoteSessionRef.current = null;
          updateLiveUrlQuery(null);
          showToast('Sessão ao vivo encerrada');
        } else {
          setLiveSession(null);
          setLiveMissingOrEnded(true);
        }
      },
      (error, rawCode) => {
        if (cancelled) return;
        if (rawCode === 'permission-denied' && !user) {
          setLiveRequiresAuthGate(true);
          return;
        }
        setSyncError(error);
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeLiveSessionId, showToast, user]);

  // Subscribe to participants list while session is active & permitted
  useEffect(() => {
    if (!activeLiveSessionId || !liveSession) {
      setLiveParticipants([]);
      return;
    }
    const owner = Boolean(user && liveSession.ownerId === user.uid);
    if (!owner && !liveSession.isActive) {
      setLiveParticipants([]);
      return;
    }

    const unsubscribe = subscribeLiveParticipants(
      activeLiveSessionId,
      (items) => {
        setLiveParticipants(items);
      },
      () => {
        // Ignore transient permission loss on pause/revocation
      }
    );

    return () => unsubscribe();
  }, [activeLiveSessionId, liveSession, user]);

  // Publish signed-in participant presence (debounced on active tab changes)
  const liveRoleForPresence: 'owner' | 'editor' | 'viewer' = isLiveOwner
    ? 'owner'
    : liveSession?.canEditCode || liveSession?.canVisualEdit
    ? 'editor'
    : 'viewer';
  const safePresenceTab: WebTab = webTabs.includes(activeTab)
    ? activeTab
    : webTabs[0] ?? 'html';

  useEffect(() => {
    if (!activeLiveSessionId || !liveSession || !user) return;
    if (!isLiveOwner && !liveSession.isActive) return;

    const timer = window.setTimeout(() => {
      const alias =
        userProfile?.displayName ||
        user.displayName ||
        guestProfile.displayName ||
        (isLiveOwner ? 'Criador' : 'Participante');
      void upsertLiveParticipant(
        activeLiveSessionId,
        user,
        alias,
        liveRoleForPresence,
        safePresenceTab
      ).catch(() => {
        // ignore transient participant presence errors
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    activeLiveSessionId,
    guestProfile.displayName,
    isLiveOwner,
    liveRoleForPresence,
    liveSession?.id,
    liveSession?.isActive,
    safePresenceTab,
    user,
    userProfile?.displayName,
  ]);

  // Clean up participant presence on tab unload if signed in to a live session
  useEffect(() => {
    const handleUnloadParticipant = () => {
      const sessionId = activeLiveSessionIdRef.current;
      if (sessionId && user) {
        void removeLiveParticipant(sessionId, user.uid);
      }
    };
    window.addEventListener('pagehide', handleUnloadParticipant);
    return () => window.removeEventListener('pagehide', handleUnloadParticipant);
  }, [user]);

  // Enforce dynamic permission reductions immediately for guests
  useEffect(() => {
    if (!isGuestLiveSession) return;
    if (!effectiveCanViewConsole && showConsole) {
      setShowConsole(false);
    }
    if (!effectiveCanVisualEdit) {
      if (splitVisualEdit) setSplitVisualEdit(false);
      if (runVisualEditEnabled) setRunVisualEditEnabled(false);
      if (selectedVisualElement) setSelectedVisualElement(null);
    }
    if (!effectiveCanViewCode) {
      if (isAiOpen) setIsAiOpen(false);
      if (!guestSessionPaused && !isSplitPreviewOpen) {
        setIsSplitPreviewOpen(true);
      }
    }
  }, [
    effectiveCanViewCode,
    effectiveCanViewConsole,
    effectiveCanVisualEdit,
    guestSessionPaused,
    isAiOpen,
    isGuestLiveSession,
    isSplitPreviewOpen,
    runVisualEditEnabled,
    selectedVisualElement,
    showConsole,
    splitVisualEdit,
  ]);

  useEffect(() => {
    const wasOpen = prevShowConsoleRef.current;
    prevShowConsoleRef.current = showConsole;
    if (wasOpen && !showConsole) {
      const runtimeErrors = consoleEntries.filter((entry) => entry.level === 'error');
      const latest = runtimeErrors[runtimeErrors.length - 1];
      if (latest) {
        setDismissedRuntimeErrorId(latest.id);
        dismissedRuntimeMessagesRef.current.add(latest.message);
      }
    }
  }, [consoleEntries, showConsole]);

  useEffect(() => {
    setDismissedRuntimeErrorId(null);
    dismissedRuntimeMessagesRef.current.clear();
  }, [activeSnippetId]);

  const handleDismissRuntimeError = useCallback(() => {
    const runtimeErrors = consoleEntries.filter((entry) => entry.level === 'error');
    const latest = runtimeErrors[runtimeErrors.length - 1];
    if (!latest) return;
    setDismissedRuntimeErrorId(latest.id);
    dismissedRuntimeMessagesRef.current.add(latest.message);
  }, [consoleEntries]);

  const handleClearConsole = useCallback(() => {
    setConsoleEntries([]);
    setDismissedRuntimeErrorId(null);
    dismissedRuntimeMessagesRef.current.clear();
  }, []);

  // Load owner's recent live sessions when opening LiveShareModal
  useEffect(() => {
    if (!isLiveShareModalOpen || !user) return;
    let cancelled = false;
    setIsLoadingOwnerSessions(true);
    void listOwnerLiveSessions(user.uid)
      .then((sessions) => {
        if (!cancelled) {
          setOwnerLiveSessions(sessions);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOwnerLiveSessions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingOwnerSessions(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isLiveShareModalOpen, user]);

  const isMobilePreviewOnlyLive = Boolean(
    !isSupportedViewport &&
      isGuestLiveSession &&
      liveSession &&
      liveSession.isActive &&
      !liveSession.canViewCode &&
      !liveSession.canEditCode &&
      !liveSession.canVisualEdit
  );

  const showSplitPreviewPane =
    isMobilePreviewOnlyLive ||
    (isSupportedViewport &&
      (isFocusMode || isSplitPreviewOpen || (isGuestLiveSession && !effectiveCanViewCode)));
  const activeSplitVisualEdit =
    isSupportedViewport &&
    showSplitPreviewPane &&
    !isFocusMode &&
    splitVisualEdit &&
    page === 'editor' &&
    effectiveCanVisualEdit;

  // Sync canonical and og:url metadata with active runtime origin for search engines
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrlMeta = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalUrl;
  }, []);

  // Real-time live preview update when split preview, focus mode, or mobile view-only live is open
  useEffect(() => {
    if (skipNextLiveRebuildRef.current) {
      skipNextLiveRebuildRef.current = false;
      return;
    }
    if (!showSplitPreviewPane) return;

    const delay = runCounter === 0 ? 0 : 280;
    const timer = window.setTimeout(() => {
      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedTitle(title);
      const initialSelectedPath = reselectVisualPathRef.current;
      reselectVisualPathRef.current = null;
      setExecutedDoc(
        buildPreviewDocument(
          effectiveHtml,
          effectiveCss,
          effectiveJs,
          runId,
          codingInPortuguese,
          {
            ts: effectiveTs,
            react: effectiveReact,
            visualEdit: activeSplitVisualEdit,
            initialSelectedPath: activeSplitVisualEdit ? initialSelectedPath : null,
            hideNativeCursor: userCursorEnabledRef.current && isSupportedViewport,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    showSplitPreviewPane,
    isSupportedViewport,
    title,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
    effectiveTs,
    effectiveReact,
    codingInPortuguese,
    activeSplitVisualEdit,
  ]);

  const pushVisualUndoSnapshot = useCallback(
    (path: string, coalesceKey?: string) => {
      const now = Date.now();
      const cur = latestProjectRef.current;
      setVisualRedoStack([]);
      setVisualUndoStack((prev) => {
        const last = prev[prev.length - 1];
        if (
          coalesceKey &&
          last &&
          last.coalesceKey === coalesceKey &&
          now - last.timestamp < 1200
        ) {
          const updated = [...prev];
          updated[updated.length - 1] = {...last, timestamp: now};
          return updated;
        }
        return [
          ...prev.slice(-39),
          {
            html: cur.html,
            css: cur.css,
            js: cur.js,
            ts: cur.ts,
            react: cur.react,
            path,
            coalesceKey,
            timestamp: now,
          },
        ];
      });
    },
    []
  );

  // Receive console output and visual-edit events only from active sandboxed preview iframes
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const previewWin = previewIframeRef.current?.contentWindow ?? null;
      const runWin = runIframeRef.current?.contentWindow ?? null;
      const studioWin = visualStudioIframeRef.current?.contentWindow ?? null;
      if (
        !event.source ||
        (event.source !== previewWin && event.source !== runWin && event.source !== studioWin)
      ) {
        return;
      }
      const data = event.data;
      if (
        !activeRunIdRef.current ||
        !data ||
        typeof data !== 'object' ||
        data.runId !== activeRunIdRef.current
      ) {
        return;
      }

      if (data.source === 'traco-visual') {
        if (data.type === 'dom-tree' && data.tree) {
          setVisualDomTree(data.tree as DomTreeNode);
          return;
        }
        if (data.type === 'select' && data.snapshot) {
          setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          if (!isVisualStudioOpenRef.current) {
            setShowConsole(false);
          }
          return;
        }
        if (data.type === 'snapshot-updated' && data.snapshot) {
          setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          return;
        }
        if (data.type === 'shortcut' && typeof data.action === 'string') {
          visualShortcutHandlerRef.current(data.action);
          return;
        }
        if (
          data.type === 'text-input' &&
          typeof data.path === 'string' &&
          typeof data.text === 'string'
        ) {
          if (isActiveCodeLocked && !effectiveCanVisualEdit) {
            showToast(
              isGuestLiveSession
                ? 'Sem permissão para editar este projeto.'
                : 'Código trancado. Abra o cadeado para editar.'
            );
            return;
          }
          if (!effectiveCanVisualEdit) {
            showToast('O criador não liberou edição na visualização.');
            return;
          }
          pushVisualUndoSnapshot(data.path, `inline-text:${data.path}`);
          const nextHtml = updateElementTextInHtml(
            latestProjectRef.current.html,
            data.path,
            data.text
          ).slice(0, MAX_CODE_LENGTH);
          if (nextHtml !== latestProjectRef.current.html) {
            latestProjectRef.current = {...latestProjectRef.current, html: nextHtml};
            skipNextLiveRebuildRef.current = true;
            setHtml(nextHtml);
            queueLiveCodePatch(['html']);
          }
          setSelectedVisualElement((prev) =>
            prev && prev.path === data.path ? {...prev, text: data.text} : prev
          );
          return;
        }
        if (
          data.type === 'style-commit' &&
          typeof data.path === 'string' &&
          data.styles &&
          typeof data.styles === 'object'
        ) {
          if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
            showToast(
              isGuestLiveSession
                ? 'O criador não liberou edição na visualização.'
                : 'Código trancado. Abra o cadeado para editar.'
            );
            const cur = latestProjectRef.current;
            const runId = createId();
            activeRunIdRef.current = runId;
            setExecutedDoc(
              buildPreviewDocument(
                cur.webTabs.includes('html') ? cur.html : '',
                cur.webTabs.includes('css') ? cur.css : '',
                cur.webTabs.includes('js') ? cur.js : '',
                runId,
                codingInPortuguese,
                {
                  ts: cur.webTabs.includes('ts') ? cur.ts : '',
                  react: cur.webTabs.includes('react') ? cur.react : '',
                  visualEdit: effectiveCanVisualEdit,
                  initialSelectedPath: data.path,
                  hideNativeCursor: userCursorEnabledRef.current,
                }
              )
            );
            setRunCounter((prev) => prev + 1);
            return;
          }
          if (data.path !== 'body') {
            pushVisualUndoSnapshot(data.path);
            const nextHtml = updateElementInlineStyleInHtml(
              latestProjectRef.current.html,
              data.path,
              data.styles as Record<string, string | null>,
              codingInPortuguese
            ).slice(0, MAX_CODE_LENGTH);
            if (nextHtml !== latestProjectRef.current.html) {
              latestProjectRef.current = {...latestProjectRef.current, html: nextHtml};
              skipNextLiveRebuildRef.current = true;
              setHtml(nextHtml);
              queueLiveCodePatch(['html'], true);
            }
          }
          if (data.snapshot) {
            setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          }
          return;
        }
        return;
      }

      if (data.source !== 'traco-runner') {
        return;
      }
      const level =
        data.level === 'error' || data.level === 'warn' || data.level === 'info'
          ? data.level
          : 'log';

      const entry: ConsoleEntry = {
        id: createId(),
        level,
        message: typeof data.message === 'string' ? data.message : String(data.message),
        timestamp: new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };

      setConsoleEntries((prev) => [...prev.slice(-99), entry]);
      if (level === 'error') {
        if (dismissedRuntimeMessagesRef.current.has(entry.message)) {
          setDismissedRuntimeErrorId(entry.id);
        } else if (effectiveCanViewConsole) {
          setShowConsole(true);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [
    codingInPortuguese,
    effectiveCanViewConsole,
    effectiveCanVisualEdit,
    isActiveCodeLocked,
    isGuestLiveSession,
    pushVisualUndoSnapshot,
    queueLiveCodePatch,
    showToast,
  ]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAuthModalOpen(false);
      setIsAccountMenuOpen(false);
      showToast('Conta conectada');
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Login cancelado.'
          : 'Não foi possível entrar com sua conta Google. Tente novamente.';
      setAuthError(message);
      pendingSaveAfterAuthRef.current = false;
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setIsAccountMenuOpen(false);
    setIsSavedOpen(false);
    try {
      const currentLiveId = activeLiveSessionIdRef.current;
      if (currentLiveId && user) {
        await removeLiveParticipant(currentLiveId, user.uid);
        saveHostLiveSessionHint(user.uid, null);
      }
      await signOut(auth);
      setActiveSnippetId(null);
      setSnippets([]);
      if (isLiveOwner) {
        setActiveLiveSessionId(null);
        setLiveSession(null);
        setLiveParticipants([]);
      }
      showToast('Você saiu da conta');
    } catch {
      showToast('Erro ao sair da conta');
    }
  }, [isLiveOwner, showToast, user]);

  const handleSaveSnippet = useCallback(async () => {
    if (isGuestLiveSession && !effectiveCanExport) {
      showToast('O criador não liberou cópia ou exportação nesta sessão ao vivo.');
      return;
    }
    if (activeSavedSnippet?.isLocked) {
      showToast('Código trancado. Abra o cadeado para editar e salvar.');
      return;
    }

    if (!user) {
      pendingSaveAfterAuthRef.current = true;
      setAuthError(null);
      setIsAuthModalOpen(true);
      return;
    }

    const trimmedTitle = title.trim().slice(0, MAX_TITLE_LENGTH) || 'Sem título';
    setIsSaving(true);
    try {
      if (activeSavedSnippet) {
        await updateUserSnippet(user.uid, activeSavedSnippet.id, {
          title: trimmedTitle,
          mode: 'web',
          webTabs,
          html: effectiveHtml,
          css: effectiveCss,
          js: effectiveJs,
          ts: effectiveTs,
          react: effectiveReact,
        });
        setTitle(trimmedTitle);
        showToast('Alterações armazenadas');
      } else {
        const newId = createId();
        await createUserSnippet(user.uid, newId, {
          title: trimmedTitle,
          mode: 'web',
          webTabs,
          html: effectiveHtml,
          css: effectiveCss,
          js: effectiveJs,
          ts: effectiveTs,
          react: effectiveReact,
          isLocked: draftLocked,
          lockPasswordHash: draftLockPasswordHash,
        });
        setDraftLocked(false);
        setDraftLockPasswordHash('');
        setActiveSnippetId(newId);
        setTitle(trimmedTitle);
        showToast('Código armazenado na sua conta');
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSaving(false);
    }
  }, [
    isGuestLiveSession,
    effectiveCanExport,
    user,
    activeSavedSnippet,
    draftLocked,
    draftLockPasswordHash,
    title,
    webTabs,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
    effectiveTs,
    effectiveReact,
    showToast,
  ]);

  const handleChangeCode = useCallback(
    (tab: LanguageTab, value: string) => {
      if (isActiveCodeLocked) return;
      hasEditedSinceMountRef.current = true;
      const bounded = value.slice(0, MAX_CODE_LENGTH);
      if (tab === 'html') setHtml(bounded);
      else if (tab === 'css') setCss(bounded);
      else if (tab === 'js') setJs(bounded);
      else if (tab === 'ts') setTs(bounded);
      else setReact(bounded);
      queueLiveCodePatch([tab]);
    },
    [isActiveCodeLocked, queueLiveCodePatch]
  );

  const handleApplyVisualPatch = useCallback(
    (path: string, patch: VisualStylePatch, coalesceKey?: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }

      pushVisualUndoSnapshot(path, coalesceKey);

      let nextHtml = latestProjectRef.current.html;
      let nextCss = latestProjectRef.current.css;
      let htmlChanged = false;
      let cssChanged = false;

      if (typeof patch.text === 'string' && path !== 'body') {
        const updated = updateElementTextInHtml(nextHtml, path, patch.text).slice(
          0,
          MAX_CODE_LENGTH
        );
        if (updated !== nextHtml) {
          nextHtml = updated;
          htmlChanged = true;
        }
      }

      if (patch.attr && path !== 'body') {
        const updated = updateElementAttributeInHtml(
          nextHtml,
          path,
          patch.attr.name,
          patch.attr.value,
          codingInPortuguese
        ).slice(0, MAX_CODE_LENGTH);
        if (updated !== nextHtml) {
          nextHtml = updated;
          htmlChanged = true;
        }
      }

      if (patch.rawAttr && path !== 'body') {
        const updated = updateElementRawAttributeInHtml(
          nextHtml,
          path,
          patch.rawAttr.name,
          patch.rawAttr.value
        ).slice(0, MAX_CODE_LENGTH);
        if (updated !== nextHtml) {
          nextHtml = updated;
          htmlChanged = true;
        }
      }

      if (patch.styles) {
        if (path === 'body') {
          let tabsRestored = false;
          if (!latestProjectRef.current.webTabs.includes('css') && (!isGuestLiveSession || effectiveCanEditCode)) {
            const restoredTabs = ALL_WEB_TABS.filter(
              (t) => t === 'css' || latestProjectRef.current.webTabs.includes(t)
            );
            setWebTabs(restoredTabs);
            tabsRestored = true;
          }
          const updated = updateBodyStyleInCss(
            nextCss,
            patch.styles,
            codingInPortuguese
          ).slice(0, MAX_CODE_LENGTH);
          if (updated !== nextCss) {
            nextCss = updated;
            cssChanged = true;
          }
          if (tabsRestored) {
            queueLiveCodePatch(['webTabs']);
          }
        } else {
          const updated = updateElementInlineStyleInHtml(
            nextHtml,
            path,
            patch.styles,
            codingInPortuguese
          ).slice(0, MAX_CODE_LENGTH);
          if (updated !== nextHtml) {
            nextHtml = updated;
            htmlChanged = true;
          }
        }
      }

      if (htmlChanged || cssChanged) {
        latestProjectRef.current = {
          ...latestProjectRef.current,
          ...(htmlChanged ? {html: nextHtml} : {}),
          ...(cssChanged ? {css: nextCss} : {}),
        };
        skipNextLiveRebuildRef.current = true;
        if (htmlChanged) setHtml(nextHtml);
        if (cssChanged) setCss(nextCss);
        const changedFields: Array<keyof LiveSessionCodePatch> = [];
        if (htmlChanged) changedFields.push('html');
        if (cssChanged) changedFields.push('css');
        queueLiveCodePatch(changedFields, !coalesceKey);
      }

      if (typeof patch.text === 'string' || patch.attr || patch.rawAttr) {
        setSelectedVisualElement((prev) => {
          if (!prev || prev.path !== path) return prev;
          const nextRawAttrs = {...(prev.rawAttrs ?? {})};
          if (patch.rawAttr) {
            if (patch.rawAttr.value === null) delete nextRawAttrs[patch.rawAttr.name];
            else nextRawAttrs[patch.rawAttr.name] = patch.rawAttr.value;
          }
          return {
            ...prev,
            text: typeof patch.text === 'string' ? patch.text : prev.text,
            id: patch.rawAttr?.name === 'id' ? (patch.rawAttr.value ?? '') : prev.id,
            className:
              patch.rawAttr?.name === 'class' ? (patch.rawAttr.value ?? '') : prev.className,
            rawAttrs: nextRawAttrs,
            attrs: patch.attr
              ? {...prev.attrs, [patch.attr.name]: patch.attr.value}
              : prev.attrs,
          };
        });
      }

      const targetIframe = isVisualStudioOpenRef.current
        ? visualStudioIframeRef.current
        : pageRef.current === 'run'
        ? runIframeRef.current
        : previewIframeRef.current;
      targetIframe?.contentWindow?.postMessage(
        {
          source: 'traco-visual-cmd',
          runId: activeRunIdRef.current,
          type: 'apply-patch',
          path,
          patch,
        },
        '*'
      );
    },
    [
      codingInPortuguese,
      effectiveCanEditCode,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      queueLiveCodePatch,
      showToast,
    ]
  );

  const commitStructuralVisualHtml = useCallback(
    (nextHtml: string, nextSelectedPath: string | null, toastMessage?: string) => {
      const cur = latestProjectRef.current;
      const boundedHtml = nextHtml.slice(0, MAX_CODE_LENGTH);
      const hasHtmlTab = cur.webTabs.includes('html');
      const liveFields: Array<keyof LiveSessionCodePatch> = ['html'];
      if (!hasHtmlTab && (!isGuestLiveSession || effectiveCanEditCode)) {
        const restoredTabs = ALL_WEB_TABS.filter(
          (t) => t === 'html' || cur.webTabs.includes(t)
        );
        latestProjectRef.current = {...latestProjectRef.current, webTabs: restoredTabs};
        setWebTabs(restoredTabs);
        liveFields.push('webTabs');
      }

      if (studioIframeRebuildTimerRef.current !== null) {
        window.clearTimeout(studioIframeRebuildTimerRef.current);
        studioIframeRebuildTimerRef.current = null;
      }

      if (isSupportedViewport && boundedHtml !== cur.html) {
        skipNextLiveRebuildRef.current = true;
      }
      latestProjectRef.current = {...latestProjectRef.current, html: boundedHtml};
      setHtml(boundedHtml);
      queueLiveCodePatch(liveFields, true);

      if (!nextSelectedPath) {
        setSelectedVisualElement(null);
      }

      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedDoc(
        buildPreviewDocument(
          boundedHtml,
          cur.webTabs.includes('css') ? cur.css : '',
          cur.webTabs.includes('js') ? cur.js : '',
          runId,
          codingInPortuguese,
          {
            ts: cur.webTabs.includes('ts') ? cur.ts : '',
            react: cur.webTabs.includes('react') ? cur.react : '',
            visualEdit: true,
            initialSelectedPath: nextSelectedPath,
            hideNativeCursor: userCursorEnabledRef.current,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
      if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [
      codingInPortuguese,
      effectiveCanEditCode,
      isGuestLiveSession,
      isSupportedViewport,
      queueLiveCodePatch,
      showToast,
    ]
  );

  const handleInsertVisualElement = useCallback(
    (presetId: VisualInsertPresetId, targetPath: string, mode: 'inside' | 'after') => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }
      const preset = VISUAL_INSERT_PRESETS.find((item) => item.id === presetId);
      if (!preset) return;
      pushVisualUndoSnapshot(targetPath);
      const snippet = preset.buildSnippet(codingInPortuguese);
      const result = insertElementInHtml(
        latestProjectRef.current.html,
        targetPath,
        mode,
        snippet
      );
      commitStructuralVisualHtml(
        result.html,
        result.selectedPath,
        `${preset.label} adicionado`
      );
    },
    [
      codingInPortuguese,
      commitStructuralVisualHtml,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleDuplicateVisualElement = useCallback(
    (path: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = duplicateElementInHtml(latestProjectRef.current.html, path);
      commitStructuralVisualHtml(result.html, result.selectedPath, 'Item duplicado');
    },
    [
      commitStructuralVisualHtml,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleMoveVisualElement = useCallback(
    (path: string, direction: 'up' | 'down') => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = moveElementOrderInHtml(
        latestProjectRef.current.html,
        path,
        direction
      );
      commitStructuralVisualHtml(result.html, result.selectedPath);
    },
    [
      commitStructuralVisualHtml,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleDeleteVisualElement = useCallback(
    (path: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = deleteElementInHtml(latestProjectRef.current.html, path);
      const nextPath =
        result.selectedPath && result.selectedPath !== 'body'
          ? result.selectedPath
          : null;
      commitStructuralVisualHtml(result.html, nextPath, 'Item excluído');
    },
    [
      commitStructuralVisualHtml,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleConvertVisualLinkType = useCallback(
    (path: string, toTag: 'a' | 'button') => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) {
        showToast(
          isGuestLiveSession
            ? 'O criador não liberou edição na visualização.'
            : 'Código trancado. Abra o cadeado para editar.'
        );
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = convertElementLinkTypeInHtml(
        latestProjectRef.current.html,
        path,
        toTag,
        codingInPortuguese
      );
      commitStructuralVisualHtml(
        result.html,
        result.selectedPath,
        toTag === 'a' ? 'Link adicionado ao botão' : 'Convertido para botão simples'
      );
    },
    [
      codingInPortuguese,
      commitStructuralVisualHtml,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleUndoVisualEdit = useCallback(() => {
    if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit || visualUndoStack.length === 0) {
      return;
    }
    const last = visualUndoStack[visualUndoStack.length - 1];
    const cur = latestProjectRef.current;
    setVisualUndoStack((prev) => prev.slice(0, -1));
    setVisualRedoStack((prev) => [
      ...prev.slice(-39),
      {html: cur.html, css: cur.css, js: cur.js, ts: cur.ts, react: cur.react, path: last.path},
    ]);
    const runId = createId();
    activeRunIdRef.current = runId;
    const tabs = cur.webTabs;
    if (studioIframeRebuildTimerRef.current !== null) {
      window.clearTimeout(studioIframeRebuildTimerRef.current);
      studioIframeRebuildTimerRef.current = null;
    }
    latestProjectRef.current = {
      ...latestProjectRef.current,
      html: last.html,
      css: last.css,
      js: last.js,
      ts: last.ts,
      react: last.react,
    };
    skipNextLiveRebuildRef.current = true;
    setHtml(last.html);
    setCss(last.css);
    setJs(last.js);
    setTs(last.ts);
    setReact(last.react);
    queueLiveCodePatch(['html', 'css', 'js', 'ts', 'react'], true);
    if (isVisualStudioOpenRef.current || pageRef.current === 'run' || activeSplitVisualEdit) {
      setExecutedDoc(
        buildPreviewDocument(
          tabs.includes('html') ? last.html : '',
          tabs.includes('css') ? last.css : '',
          tabs.includes('js') ? last.js : '',
          runId,
          codingInPortuguese,
          {
            ts: tabs.includes('ts') ? last.ts : '',
            react: tabs.includes('react') ? last.react : '',
            visualEdit: true,
            initialSelectedPath: last.path,
            hideNativeCursor: userCursorEnabledRef.current,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
    }
    showToast('Alteração desfeita');
  }, [
    activeSplitVisualEdit,
    codingInPortuguese,
    effectiveCanVisualEdit,
    isActiveCodeLocked,
    queueLiveCodePatch,
    showToast,
    visualUndoStack,
  ]);

  const handleRedoVisualEdit = useCallback(() => {
    if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit || visualRedoStack.length === 0) {
      return;
    }
    const next = visualRedoStack[visualRedoStack.length - 1];
    const cur = latestProjectRef.current;
    setVisualRedoStack((prev) => prev.slice(0, -1));
    setVisualUndoStack((prev) => [
      ...prev.slice(-39),
      {
        html: cur.html,
        css: cur.css,
        js: cur.js,
        ts: cur.ts,
        react: cur.react,
        path: next.path,
        timestamp: Date.now(),
      },
    ]);
    const runId = createId();
    activeRunIdRef.current = runId;
    const tabs = cur.webTabs;
    if (studioIframeRebuildTimerRef.current !== null) {
      window.clearTimeout(studioIframeRebuildTimerRef.current);
      studioIframeRebuildTimerRef.current = null;
    }
    latestProjectRef.current = {
      ...latestProjectRef.current,
      html: next.html,
      css: next.css,
      js: next.js,
      ts: next.ts,
      react: next.react,
    };
    skipNextLiveRebuildRef.current = true;
    setHtml(next.html);
    setCss(next.css);
    setJs(next.js);
    setTs(next.ts);
    setReact(next.react);
    queueLiveCodePatch(['html', 'css', 'js', 'ts', 'react'], true);
    setExecutedDoc(
      buildPreviewDocument(
        tabs.includes('html') ? next.html : '',
        tabs.includes('css') ? next.css : '',
        tabs.includes('js') ? next.js : '',
        runId,
        codingInPortuguese,
        {
          ts: tabs.includes('ts') ? next.ts : '',
          react: tabs.includes('react') ? next.react : '',
          visualEdit: true,
          initialSelectedPath: next.path,
          hideNativeCursor: userCursorEnabledRef.current,
        }
      )
    );
    setRunCounter((prev) => prev + 1);
    showToast('Alteração refeita');
  }, [
    codingInPortuguese,
    effectiveCanVisualEdit,
    isActiveCodeLocked,
    queueLiveCodePatch,
    showToast,
    visualRedoStack,
  ]);

  const rebuildInlinePreviewNow = useCallback(
    (withVisualEdit: boolean) => {
      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedTitle(title);
      reselectVisualPathRef.current = null;
      setExecutedDoc(
        buildPreviewDocument(
          effectiveHtml,
          effectiveCss,
          effectiveJs,
          runId,
          codingInPortuguese,
          {
            ts: effectiveTs,
            react: effectiveReact,
            visualEdit: withVisualEdit,
            hideNativeCursor: userCursorEnabledRef.current,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
    },
    [
      codingInPortuguese,
      effectiveCss,
      effectiveHtml,
      effectiveJs,
      effectiveReact,
      effectiveTs,
      title,
    ]
  );

  const handleToggleSplitPreview = useCallback(() => {
    if (isGuestLiveSession && !effectiveCanViewCode) {
      showToast('Este link ao vivo mostra apenas a visualização.');
      return;
    }
    hasManualSplitToggleRef.current = true;
    if (isSplitPreviewOpen) {
      setIsSplitPreviewOpen(false);
      setSplitVisualEdit(false);
      setSelectedVisualElement(null);
      return;
    }
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(false);
    setIsSplitPreviewOpen(true);
  }, [effectiveCanViewCode, isGuestLiveSession, isSplitPreviewOpen, rebuildInlinePreviewNow, showToast]);

  const handleCloseSplitPreview = useCallback(() => {
    if (isFocusMode || (isGuestLiveSession && !effectiveCanViewCode)) return;
    hasManualSplitToggleRef.current = true;
    setIsSplitPreviewOpen(false);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
  }, [effectiveCanViewCode, isFocusMode, isGuestLiveSession]);

  const handleEnterFocusMode = useCallback(() => {
    setIsSavedOpen(false);
    setIsSettingsOpen(false);
    setIsAccountMenuOpen(false);
    setIsAiOpen(false);
    setShowConsole(false);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(false);
    setIsFocusMode(true);
  }, [rebuildInlinePreviewNow]);

  const handleExitFocusMode = useCallback(() => {
    setIsFocusMode(false);
  }, []);

  const handleOpenVisualStudio = useCallback(() => {
    if (!effectiveCanVisualEdit) {
      showToast('O criador não liberou edição na visualização.');
      return;
    }
    if (studioIframeRebuildTimerRef.current !== null) {
      window.clearTimeout(studioIframeRebuildTimerRef.current);
      studioIframeRebuildTimerRef.current = null;
    }
    setSplitVisualEdit(false);
    setRunVisualEditEnabled(false);
    setSelectedVisualElement(null);
    setVisualDomTree(null);
    setShowConsole(false);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(true);
    setIsVisualStudioOpen(true);
  }, [effectiveCanVisualEdit, rebuildInlinePreviewNow, showToast]);

  const handleCloseVisualStudio = useCallback(() => {
    if (studioIframeRebuildTimerRef.current !== null) {
      window.clearTimeout(studioIframeRebuildTimerRef.current);
      studioIframeRebuildTimerRef.current = null;
    }
    setIsVisualStudioOpen(false);
    setSelectedVisualElement(null);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(false);
  }, [rebuildInlinePreviewNow]);

  const handleToggleSplitVisualEdit = useCallback(() => {
    handleOpenVisualStudio();
  }, [handleOpenVisualStudio]);

  const handleToggleRunVisualEdit = useCallback(() => {
    if (!runUsesCurrentProject || !effectiveCanVisualEdit) {
      if (isGuestLiveSession && !effectiveCanVisualEdit) {
        showToast('O criador não liberou edição na visualização.');
      }
      return;
    }
    handleOpenVisualStudio();
  }, [effectiveCanVisualEdit, handleOpenVisualStudio, isGuestLiveSession, runUsesCurrentProject, showToast]);

  const sendVisualCommand = useCallback((type: string, extra?: Record<string, unknown>) => {
    const targetIframe = isVisualStudioOpenRef.current
      ? visualStudioIframeRef.current
      : pageRef.current === 'run'
      ? runIframeRef.current
      : previewIframeRef.current;
    targetIframe?.contentWindow?.postMessage(
      {
        source: 'traco-visual-cmd',
        runId: activeRunIdRef.current,
        type,
        ...extra,
      },
      '*'
    );
  }, []);

  const handleSetStudioInteractMode = useCallback(
    (interact: boolean) => sendVisualCommand('set-paused', {paused: interact}),
    [sendVisualCommand]
  );

  const handleSetStudioShowOutlines = useCallback(
    (show: boolean) => sendVisualCommand('set-show-outlines', {show}),
    [sendVisualCommand]
  );

  const handleSetStudioToolMode = useCallback(
    (mode: 'move' | 'text' | 'resize') => {
      setVisualStudioToolMode(mode);
      sendVisualCommand('set-tool-mode', {mode});
    },
    [sendVisualCommand]
  );

  const handleChangeVisualTag = useCallback(
    (path: string, nextTag: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) return;
      pushVisualUndoSnapshot(path);
      const res = changeElementTagInHtml(latestProjectRef.current.html, path, nextTag);
      commitStructuralVisualHtml(res.html, res.selectedPath, `Tag alterada para <${nextTag}>`);
    },
    [commitStructuralVisualHtml, effectiveCanVisualEdit, isActiveCodeLocked, pushVisualUndoSnapshot]
  );

  const handleInsertStudioSnippet = useCallback(
    (snippetId: string, targetPath: string, mode: 'inside' | 'after') => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) return;
      const preset = STUDIO_HTML_PRESETS.find((p) => p.id === snippetId);
      if (!preset) return;
      pushVisualUndoSnapshot(targetPath);
      const result = insertElementInHtml(
        latestProjectRef.current.html,
        targetPath,
        mode,
        preset.buildSnippet(codingInPortuguese)
      );
      commitStructuralVisualHtml(result.html, result.selectedPath, `${preset.label} adicionado`);
    },
    [codingInPortuguese, commitStructuralVisualHtml, effectiveCanVisualEdit, isActiveCodeLocked, pushVisualUndoSnapshot]
  );

  const handleUpdateStudioCode = useCallback(
    (tab: 'css' | 'js' | 'ts' | 'react', nextCode: string, toastMessage?: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) return;
      const selectedPath = selectedVisualElement?.path ?? 'body';
      pushVisualUndoSnapshot(selectedPath, `studio-${tab}`);
      const cur = latestProjectRef.current;
      const bounded = nextCode.slice(0, MAX_CODE_LENGTH);
      const addedTab = !cur.webTabs.includes(tab);
      const nextTabs = addedTab
        ? ALL_WEB_TABS.filter((t) => t === tab || cur.webTabs.includes(t))
        : cur.webTabs;
      latestProjectRef.current = {
        ...cur,
        webTabs: addedTab && (!isGuestLiveSession || effectiveCanEditCode) ? nextTabs : cur.webTabs,
        ...(tab === 'css'
          ? {css: bounded}
          : tab === 'js'
          ? {js: bounded}
          : tab === 'ts'
          ? {ts: bounded}
          : {react: bounded}),
      };
      if (addedTab && (!isGuestLiveSession || effectiveCanEditCode)) {
        setWebTabs(nextTabs);
      }
      if (tab === 'css') setCss(bounded);
      else if (tab === 'js') setJs(bounded);
      else if (tab === 'ts') setTs(bounded);
      else setReact(bounded);
      skipNextLiveRebuildRef.current = true;
      queueLiveCodePatch([tab, ...(addedTab ? (['webTabs'] as const) : [])], Boolean(toastMessage));

      const rebuild = () => {
        studioIframeRebuildTimerRef.current = null;
        if (!isVisualStudioOpenRef.current) return;
        const latest = latestProjectRef.current;
        const tabs = latest.webTabs;
        const runId = createId();
        activeRunIdRef.current = runId;
        setConsoleEntries([]);
        setExecutedDoc(
          buildPreviewDocument(
            tabs.includes('html') ? latest.html : '',
            tabs.includes('css') ? latest.css : '',
            tabs.includes('js') ? latest.js : '',
            runId,
            codingInPortuguese,
            {
              ts: tabs.includes('ts') ? latest.ts : '',
              react: tabs.includes('react') ? latest.react : '',
              visualEdit: true,
              initialSelectedPath: selectedPath !== 'body' ? selectedPath : null,
              hideNativeCursor: userCursorEnabledRef.current,
            }
          )
        );
        setRunCounter((prev) => prev + 1);
      };

      if (studioIframeRebuildTimerRef.current !== null) {
        window.clearTimeout(studioIframeRebuildTimerRef.current);
        studioIframeRebuildTimerRef.current = null;
      }

      if (toastMessage) {
        rebuild();
        showToast(toastMessage);
      } else {
        studioIframeRebuildTimerRef.current = window.setTimeout(rebuild, 260);
      }
    },
    [
      codingInPortuguese,
      effectiveCanEditCode,
      effectiveCanVisualEdit,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      queueLiveCodePatch,
      selectedVisualElement,
      showToast,
    ]
  );

  useEffect(() => {
    return () => {
      if (studioIframeRebuildTimerRef.current !== null) {
        window.clearTimeout(studioIframeRebuildTimerRef.current);
        studioIframeRebuildTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    visualShortcutHandlerRef.current = (action: string) => {
      if (!isVisualStudioOpenRef.current) return;
      if (action === 'escape') {
        handleCloseVisualStudio();
        return;
      }
      if (action === 'undo') {
        handleUndoVisualEdit();
        return;
      }
      if (action === 'redo') {
        handleRedoVisualEdit();
        return;
      }
      if (action === 'tool-move') {
        setVisualStudioToolMode('move');
        sendVisualCommand('set-tool-mode', {mode: 'move'});
        return;
      }
      if (action === 'tool-text') {
        setVisualStudioToolMode('text');
        sendVisualCommand('set-tool-mode', {mode: 'text'});
        return;
      }
      if (action === 'tool-resize') {
        setVisualStudioToolMode('resize');
        sendVisualCommand('set-tool-mode', {mode: 'resize'});
        return;
      }
      if (!selectedVisualElement || selectedVisualElement.isBody) return;
      const path = selectedVisualElement.path;
      if (action === 'delete') {
        handleDeleteVisualElement(path);
      } else if (action === 'duplicate') {
        handleDuplicateVisualElement(path);
      } else if (action === 'move-up') {
        handleMoveVisualElement(path, 'up');
      } else if (action === 'move-down') {
        handleMoveVisualElement(path, 'down');
      } else if (action === 'inline-edit') {
        sendVisualCommand('start-inline-edit', {path});
      }
    };
  }, [
    handleCloseVisualStudio,
    handleDeleteVisualElement,
    handleDuplicateVisualElement,
    handleMoveVisualElement,
    handleRedoVisualEdit,
    handleUndoVisualEdit,
    selectedVisualElement,
    sendVisualCommand,
  ]);

  const handleApplyStudioAnimationPreset = useCallback(
    (path: string, presetId: string) => {
      if ((isActiveCodeLocked && !effectiveCanVisualEdit) || !effectiveCanVisualEdit) return;
      const preset = CSS_ANIMATION_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const cur = latestProjectRef.current;
      let nextCss = cur.css;
      let cssChanged = false;
      if (preset.keyframes) {
        const withKeyframes = ensureCssKeyframes(cur.css, presetId).slice(0, MAX_CODE_LENGTH);
        if (withKeyframes !== cur.css) {
          nextCss = withKeyframes;
          cssChanged = true;
        }
      }
      if (!cssChanged) {
        handleApplyVisualPatch(path, {
          styles: {animation: preset.animation ? preset.animation : null},
        });
        return;
      }
      pushVisualUndoSnapshot(path, `studio-anim:${path}`);
      const nextHtml =
        path !== 'body'
          ? updateElementInlineStyleInHtml(
              cur.html,
              path,
              {animation: preset.animation ? preset.animation : null},
              codingInPortuguese
            ).slice(0, MAX_CODE_LENGTH)
          : cur.html;
      const addedCssTab = !cur.webTabs.includes('css');
      const nextTabs = addedCssTab
        ? ALL_WEB_TABS.filter((t) => t === 'css' || cur.webTabs.includes(t))
        : cur.webTabs;
      const liveFields: Array<keyof LiveSessionCodePatch> = ['css'];
      if (nextHtml !== cur.html) liveFields.push('html');
      if (addedCssTab && (!isGuestLiveSession || effectiveCanEditCode)) {
        liveFields.push('webTabs');
        setWebTabs(nextTabs);
      }
      latestProjectRef.current = {
        ...cur,
        webTabs: addedCssTab && (!isGuestLiveSession || effectiveCanEditCode) ? nextTabs : cur.webTabs,
        html: nextHtml,
        css: nextCss,
      };
      if (studioIframeRebuildTimerRef.current !== null) {
        window.clearTimeout(studioIframeRebuildTimerRef.current);
        studioIframeRebuildTimerRef.current = null;
      }
      skipNextLiveRebuildRef.current = true;
      setCss(nextCss);
      if (nextHtml !== cur.html) setHtml(nextHtml);
      queueLiveCodePatch(liveFields, true);

      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedDoc(
        buildPreviewDocument(
          nextTabs.includes('html') ? nextHtml : '',
          nextTabs.includes('css') ? nextCss : '',
          nextTabs.includes('js') ? cur.js : '',
          runId,
          codingInPortuguese,
          {
            ts: nextTabs.includes('ts') ? cur.ts : '',
            react: nextTabs.includes('react') ? cur.react : '',
            visualEdit: true,
            initialSelectedPath: path !== 'body' ? path : null,
            hideNativeCursor: userCursorEnabledRef.current,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
      showToast(`Animação "${preset.label}" aplicada`);
    },
    [
      codingInPortuguese,
      effectiveCanEditCode,
      effectiveCanVisualEdit,
      handleApplyVisualPatch,
      isActiveCodeLocked,
      isGuestLiveSession,
      pushVisualUndoSnapshot,
      queueLiveCodePatch,
      showToast,
    ]
  );

  const handleAddStudioResponsiveRule = useCallback(
    (maxWidthPx: number) => {
      const el = selectedVisualElement;
      const selector =
        el && !el.isBody
          ? el.id
            ? `#${el.id}`
            : el.className?.split(/\s+/)[0]
            ? `.${el.className.split(/\s+/)[0]}`
            : el.canonicalTag
          : 'body';
      const nextCss = appendCssMediaQueryRule(latestProjectRef.current.css, maxWidthPx, selector, {
        padding: maxWidthPx <= 480 ? '14px' : '18px',
        'font-size': maxWidthPx <= 480 ? '14px' : '15px',
      });
      handleUpdateStudioCode('css', nextCss, `Regra responsiva (≤${maxWidthPx}px) criada`);
    },
    [handleUpdateStudioCode, selectedVisualElement]
  );

  const handleFormatActiveCode = useCallback(() => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para formatar.');
      return;
    }
    const targetTab: LanguageTab = webTabs.includes(activeTab)
      ? activeTab
      : webTabs[0] ?? 'html';
    const currentValue =
      targetTab === 'html'
        ? html
        : targetTab === 'css'
        ? css
        : targetTab === 'js'
        ? js
        : targetTab === 'ts'
        ? ts
        : react;
    if (!currentValue.trim()) {
      showToast('Nada para formatar nesta aba');
      return;
    }
    const formatted = beautifyCode(currentValue, targetTab).slice(0, MAX_CODE_LENGTH);
    if (formatted === currentValue) {
      showToast('Código já está formatado');
      return;
    }
    handleChangeCode(targetTab, formatted);
    showToast('Código auto-formatado');
  }, [
    activeTab,
    css,
    handleChangeCode,
    html,
    isActiveCodeLocked,
    js,
    react,
    showToast,
    ts,
    webTabs,
  ]);

  const handleSplitHtmlCode = useCallback(() => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para separar.');
      return;
    }
    if (keepCssInHtml) {
      showToast(
        'Não separar CSS do HTML está ativo nas Configurações (desative para separar)'
      );
      return;
    }
    if (!html.trim()) {
      showToast('Cole um código HTML primeiro para separar.');
      return;
    }

    const result = splitAllInOneHtml({
      html,
      css,
      js,
      portugueseMode: codingInPortuguese,
    });

    if (
      !result.changed &&
      result.extractedCssCount === 0 &&
      result.extractedJsCount === 0
    ) {
      showToast('O HTML já está separado ou não tem <style> / <script> embutidos');
      return;
    }

    const nextTabs = ALL_WEB_TABS.filter(
      (tab) =>
        tab === 'html' ||
        webTabs.includes(tab) ||
        (tab === 'css' && (result.extractedCssCount > 0 || result.css.trim().length > 0)) ||
        (tab === 'js' && (result.extractedJsCount > 0 || result.js.trim().length > 0))
    );

    hasEditedSinceMountRef.current = true;
    setWebTabs(nextTabs);
    setHtml(result.html.slice(0, MAX_CODE_LENGTH));
    setCss(result.css.slice(0, MAX_CODE_LENGTH));
    setJs(result.js.slice(0, MAX_CODE_LENGTH));
    queueLiveCodePatch(['webTabs', 'html', 'css', 'js'], true);

    if (result.extractedCssCount > 0 && result.extractedJsCount > 0) {
      showToast('Código separado em HTML, CSS e JS');
    } else if (result.extractedCssCount > 0) {
      showToast('Código separado em HTML e CSS');
    } else if (result.extractedJsCount > 0) {
      showToast('Código separado em HTML e JS');
    } else {
      showToast('Estrutura HTML limpa e organizada');
    }
  }, [codingInPortuguese, css, html, isActiveCodeLocked, js, keepCssInHtml, queueLiveCodePatch, showToast, webTabs]);

  // Keyboard shortcuts registered after project action callbacks below

  const handleRemoveWebTab = (tab: WebTab) => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para alterar as abas.');
      return;
    }
    if (webTabs.length <= 1 || !webTabs.includes(tab)) {
      showToast('Mantenha pelo menos uma linguagem ativa no projeto');
      return;
    }
    const nextTabs = webTabs.filter((item) => item !== tab);
    setWebTabs(nextTabs);
    queueLiveCodePatch(['webTabs'], true);
    if (activeTab === tab) {
      setActiveTab(nextTabs[0]);
    }
    const names: Record<WebTab, string> = {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
      ts: 'TypeScript',
      react: 'React',
    };
    showToast(`${names[tab]} removido do projeto`);
  };

  const handleRestoreWebTab = (tab: WebTab) => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para alterar as abas.');
      return;
    }
    if (webTabs.includes(tab)) {
      setActiveTab(tab);
      return;
    }
    const nextTabs = ALL_WEB_TABS.filter((item) => item === tab || webTabs.includes(item));
    setWebTabs(nextTabs);
    queueLiveCodePatch(['webTabs'], true);
    setActiveTab(tab);
    const names: Record<WebTab, string> = {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
      ts: 'TypeScript',
      react: 'React',
    };
    showToast(`${names[tab]} adicionado ao projeto`);
  };

  const jumpToWebTab = useCallback(
    (tab: WebTab) => {
      if (!effectiveCanViewCode) return;
      const currentTabs = latestProjectRef.current.webTabs;
      if (currentTabs.includes(tab)) {
        setActiveTab(tab);
        return;
      }
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para ativar esta aba.');
        return;
      }
      const nextTabs = ALL_WEB_TABS.filter(
        (item) => item === tab || currentTabs.includes(item)
      );
      setWebTabs(nextTabs);
      queueLiveCodePatch(['webTabs'], true);
      setActiveTab(tab);
      const names: Record<WebTab, string> = {
        html: 'HTML',
        css: 'CSS',
        js: 'JavaScript',
        ts: 'TypeScript',
        react: 'React',
      };
      showToast(`${names[tab]} ativado`);
    },
    [effectiveCanViewCode, isActiveCodeLocked, queueLiveCodePatch, showToast]
  );

  const handleNewBlank = useCallback(() => {
    if (isGuestLiveSession) {
      handleLeaveGuestSession();
      return;
    }
    if (!activeSavedSnippet && draftLocked) {
      showToast('Rascunho trancado. Abra o cadeado antes de criar um novo.');
      return;
    }
    hasEditedSinceMountRef.current = true;
    setDraftLocked(false);
    setDraftLockPasswordHash('');
    setActiveSnippetId(null);
    setTitle('Sem título');
    setWebTabs([...DEFAULT_WEB_TABS]);
    setHtml('');
    setCss('');
    setJs('');
    setTs('');
    setReact('');
    setActiveTab('html');
    setSelectedVisualElement(null);
    setVisualUndoStack([]);
    queueLiveCodePatch(['title', 'webTabs', 'html', 'css', 'js', 'ts', 'react'], true);
    showToast('Novo rascunho criado');
  }, [activeSavedSnippet, draftLocked, handleLeaveGuestSession, isGuestLiveSession, queueLiveCodePatch, showToast]);

  const handleOpenSnippet = (snippet: Snippet, runImmediately = false) => {
    if (!runImmediately && isGuestLiveSession) {
      const prevSessionId = activeLiveSessionIdRef.current;
      if (prevSessionId && user) {
        void removeLiveParticipant(prevSessionId, user.uid);
      }
      preLiveSnapshotRef.current = null;
      lastRemoteSessionRef.current = null;
      setActiveLiveSessionId(null);
      setLiveSession(null);
      setLiveParticipants([]);
      setLiveRequiresAuthGate(false);
      setLiveMissingOrEnded(false);
      updateLiveUrlQuery(null);
    }
    if (!runImmediately && !activeSavedSnippet && draftLocked) {
      showToast('Rascunho trancado. Abra o cadeado antes de abrir outro projeto.');
      return;
    }
    const nextWebTabs = sanitizeWebTabs(snippet.webTabs);
    if (!runImmediately) {
      hasEditedSinceMountRef.current = true;
      setDraftLocked(false);
      setDraftLockPasswordHash('');
      setActiveSnippetId(snippet.id);
      setTitle(snippet.title);
      setWebTabs(nextWebTabs);
      setHtml(snippet.html);
      setCss(snippet.css);
      setJs(snippet.js);
      setTs(snippet.ts ?? '');
      setReact(snippet.react ?? '');
      setActiveTab(nextWebTabs[0]);
      setIsSavedOpen(false);
      setSelectedVisualElement(null);
      setVisualUndoStack([]);
      setPage('editor');
      if (isLiveOwner) {
        queueLiveCodePatch(['title', 'webTabs', 'html', 'css', 'js', 'ts', 'react'], true);
      }
      showToast(`Projeto "${snippet.title}" aberto`);
    } else {
      setIsSavedOpen(false);
      executeCode(
        {
          title: snippet.title,
          webTabs: nextWebTabs,
          html: snippet.html,
          css: snippet.css,
          js: snippet.js,
          ts: snippet.ts ?? '',
          react: snippet.react ?? '',
        },
        true
      );
    }
  };

  const handleDuplicateSnippet = async (snippet: Snippet) => {
    if (!user) return;
    try {
      const copyId = createId();
      const copyTitle = `${snippet.title} (cópia)`.slice(0, MAX_TITLE_LENGTH);
      await createUserSnippet(user.uid, copyId, {
        title: copyTitle,
        mode: 'web',
        webTabs: sanitizeWebTabs(snippet.webTabs),
        html: snippet.html,
        css: snippet.css,
        js: snippet.js,
        ts: snippet.ts ?? '',
        react: snippet.react ?? '',
      });
      showToast('Cópia armazenada');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleOpenSnippetLockModal = useCallback(
    (snippet: Snippet, unlockReason?: string | null) => {
      const isCurrentlyLocked = Boolean(snippet.isLocked);
      const storedHash = snippet.lockPasswordHash ?? '';
      setLockModalState({
        mode: isCurrentlyLocked ? 'unlock' : 'lock',
        targetType: 'snippet',
        snippetId: snippet.id,
        title: snippet.title || 'Sem título',
        hasPassword: hasLockPassword(storedHash),
        storedPasswordHash: storedHash,
        unlockReason: unlockReason ?? null,
      });
    },
    []
  );

  const handleToggleActiveLock = useCallback(() => {
    if (isGuestLiveSession) {
      showToast('Apenas o criador da sessão pode trancar o código.');
      return;
    }
    if (activeSavedSnippet) {
      handleOpenSnippetLockModal(activeSavedSnippet);
      return;
    }
    setLockModalState({
      mode: draftLocked ? 'unlock' : 'lock',
      targetType: 'draft',
      title: title.trim() || 'Sem título',
      hasPassword: hasLockPassword(draftLockPasswordHash),
      storedPasswordHash: draftLockPasswordHash,
      unlockReason: null,
    });
  }, [
    activeSavedSnippet,
    draftLocked,
    draftLockPasswordHash,
    handleOpenSnippetLockModal,
    isGuestLiveSession,
    showToast,
    title,
  ]);

  const handleDownloadCurrent = useCallback(() => {
    if (!effectiveCanExport) {
      showToast('O criador não liberou exportação neste link ao vivo.');
      return;
    }
    const content = buildStandaloneHtml(
      title,
      effectiveHtml,
      effectiveCss,
      effectiveJs,
      codingInPortuguese,
      {
        ts: effectiveTs,
        react: effectiveReact,
      }
    );
    triggerFileDownload(`${slugifyFilename(title)}.html`, content, 'text/html;charset=utf-8');
    showToast('Arquivo .html exportado');
  }, [
    codingInPortuguese,
    effectiveCanExport,
    effectiveCss,
    effectiveHtml,
    effectiveJs,
    effectiveReact,
    effectiveTs,
    showToast,
    title,
  ]);

  const handleClearAiConversation = useCallback(() => {
    setAiMessages((prev) => {
      for (const msg of prev) {
        for (const att of msg.attachments ?? []) {
          if (att.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(att.previewUrl);
          }
        }
      }
      return [];
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (isVisualStudioOpenRef.current) {
        return;
      }
      if (event.key === 'Escape') {
        if (isTermsOpen) {
          setIsTermsOpen(false);
        } else if (isLiveShareModalOpen) {
          setIsLiveShareModalOpen(false);
        } else if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else if (isAuthModalOpen) {
          setIsAuthModalOpen(false);
        } else if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else if (isAccountMenuOpen) {
          setIsAccountMenuOpen(false);
        } else if (isSavedOpen) {
          setIsSavedOpen(false);
        } else if (isAiOpen) {
          setIsAiOpen(false);
        } else if (page === 'run') {
          setPage('editor');
        } else if (isFocusMode) {
          handleExitFocusMode();
        }
        return;
      }

      if (
        isTermsOpen ||
        isLiveShareModalOpen ||
        isSettingsOpen ||
        isShortcutsOpen ||
        isAuthModalOpen ||
        lockModalState
      ) {
        if (isSettingsOpen && matchesShortcut(event, shortcuts.openSettings)) {
          event.preventDefault();
          setIsSettingsOpen(false);
        } else if (isShortcutsOpen && matchesShortcut(event, shortcuts.openShortcuts)) {
          event.preventDefault();
          setIsShortcutsOpen(false);
        }
        return;
      }

      if (matchesShortcut(event, shortcuts.save)) {
        event.preventDefault();
        if (isGuestLiveSession) {
          if (effectiveCanExport) {
            handleCloneGuestToDraft();
          } else {
            showToast('O criador não liberou salvar cópia neste link ao vivo.');
          }
        } else {
          void handleSaveSnippet();
        }
      } else if (matchesShortcut(event, shortcuts.run)) {
        event.preventDefault();
        executeCode();
      } else if (matchesShortcut(event, shortcuts.exportHtml)) {
        event.preventDefault();
        handleDownloadCurrent();
      } else if (matchesShortcut(event, shortcuts.openSaved)) {
        event.preventDefault();
        setIsSettingsOpen(false);
        setIsSavedOpen((prev) => !prev);
      } else if (matchesShortcut(event, shortcuts.openSettings)) {
        event.preventDefault();
        setIsSavedOpen(false);
        setIsSettingsOpen(true);
      } else if (matchesShortcut(event, shortcuts.openShortcuts)) {
        event.preventDefault();
        setIsSavedOpen(false);
        setIsSettingsOpen(false);
        setIsShortcutsOpen((prev) => !prev);
      } else if (matchesShortcut(event, shortcuts.toggleTheme)) {
        event.preventDefault();
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
      } else if (matchesShortcut(event, shortcuts.toggleConsole)) {
        event.preventDefault();
        if (!isSupportedViewport || !effectiveCanViewConsole) return;
        if (page === 'run') {
          setShowConsole((prev) => !prev);
        } else if (page === 'editor') {
          if (!showSplitPreviewPane) {
            setSplitVisualEdit(false);
            setIsSplitPreviewOpen(true);
            setShowConsole(true);
          } else {
            setShowConsole((prev) => !prev);
          }
        }
      } else if (matchesShortcut(event, shortcuts.toggleVisualEdit)) {
        event.preventDefault();
        if (!isSupportedViewport || isFocusMode || !effectiveCanVisualEdit) return;
        if (page === 'run') {
          handleToggleRunVisualEdit();
        } else if (page === 'editor') {
          if (showSplitPreviewPane) {
            handleToggleSplitVisualEdit();
          } else {
            setSplitVisualEdit(true);
            setSelectedVisualElement(null);
            setShowConsole(false);
            skipNextLiveRebuildRef.current = true;
            rebuildInlinePreviewNow(true);
            setIsSplitPreviewOpen(true);
            showToast('Clique na visualização para editar');
          }
        }
      } else if (page === 'editor' && !isSavedOpen) {
        if (matchesShortcut(event, shortcuts.toggleAi)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) {
            handleExitFocusMode();
          }
          setIsSavedOpen(false);
          setIsSettingsOpen(false);
          setIsAccountMenuOpen(false);
          setIsAiOpen((prev) => !prev);
        } else if (matchesShortcut(event, shortcuts.toggleAiEditMode)) {
          event.preventDefault();
          setAiAllowEdits((prev) => {
            const next = !prev;
            showToast(
              next
                ? 'Treks AI: edição direta no código ativada'
                : 'Treks AI: modo conversa ativado'
            );
            return next;
          });
        } else if (matchesShortcut(event, shortcuts.toggleAiVoiceRecord)) {
          event.preventDefault();
          if (isFocusMode) {
            handleExitFocusMode();
          }
          setIsSavedOpen(false);
          setIsSettingsOpen(false);
          setIsAccountMenuOpen(false);
          setIsAiOpen(true);
          setAiVoiceTrigger((prev) => prev + 1);
        } else if (matchesShortcut(event, shortcuts.clearAiChat)) {
          event.preventDefault();
          if (aiMessages.length > 0 && !isAiLoading) {
            handleClearAiConversation();
            showToast('Conversa do Treks AI limpa');
          }
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.toggleAiFloating)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('toggle-floating');
          showToast('Scott: alternado modo flutuante / acoplado');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.toggleAiMinimize)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('toggle-minimize');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.aiSizeMin)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('size-min');
          showToast('Scott: tamanho mínimo (280×280)');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.aiSizeDefault)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('size-default');
          showToast('Scott: tamanho padrão (370×540)');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.aiSizeWide)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('size-wide');
          showToast('Scott: tamanho amplo (480×660)');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.aiSnapLeft)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('snap-left');
          showToast('Scott encostado à esquerda');
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.aiSnapRight)) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          if (isFocusMode) handleExitFocusMode();
          triggerAiPanelAction('snap-right');
          showToast('Scott encostado à direita');
        } else if (matchesShortcut(event, shortcuts.dismissRuntimeError)) {
          event.preventDefault();
          handleDismissRuntimeError();
        } else if (matchesShortcut(event, shortcuts.newDraft)) {
          event.preventDefault();
          handleNewBlank();
        } else if (
          isSupportedViewport &&
          !isFocusMode &&
          matchesShortcut(event, shortcuts.toggleTripleLayout)
        ) {
          event.preventDefault();
          if (!effectiveCanViewCode) return;
          hasManualSplitToggleRef.current = true;
          if (isSplitPreviewOpen && isAiOpen) {
            setIsAiOpen(false);
            showToast('Tela tripla desativada');
          } else {
            setIsSplitPreviewOpen(true);
            setIsAiOpen(true);
            setAiForceDockedTrigger((n) => n + 1);
            showToast('Tela tripla ativada (código, visualização e Scott)');
          }
        } else if (
          isSupportedViewport &&
          !isFocusMode &&
          matchesShortcut(event, shortcuts.toggleSplitPreview)
        ) {
          event.preventDefault();
          handleToggleSplitPreview();
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.toggleFullscreen)) {
          event.preventDefault();
          if (isFocusMode) {
            handleExitFocusMode();
          } else {
            handleEnterFocusMode();
          }
        } else if (matchesShortcut(event, shortcuts.tabHtml)) {
          event.preventDefault();
          jumpToWebTab('html');
        } else if (matchesShortcut(event, shortcuts.tabCss)) {
          event.preventDefault();
          jumpToWebTab('css');
        } else if (matchesShortcut(event, shortcuts.tabJs)) {
          event.preventDefault();
          jumpToWebTab('js');
        } else if (matchesShortcut(event, shortcuts.tabTs)) {
          event.preventDefault();
          jumpToWebTab('ts');
        } else if (matchesShortcut(event, shortcuts.tabReact)) {
          event.preventDefault();
          jumpToWebTab('react');
        } else if (
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !isAccountMenuOpen &&
          !isEditableTarget(event.target)
        ) {
          const digitTabMap: Record<string, WebTab> = {
            '1': 'html',
            '2': 'css',
            '3': 'js',
            '4': 'ts',
            '5': 'react',
            Digit1: 'html',
            Digit2: 'css',
            Digit3: 'js',
            Digit4: 'ts',
            Digit5: 'react',
            Numpad1: 'html',
            Numpad2: 'css',
            Numpad3: 'js',
            Numpad4: 'ts',
            Numpad5: 'react',
          };
          const directTab = digitTabMap[event.key] ?? digitTabMap[event.code];
          if (directTab) {
            event.preventDefault();
            jumpToWebTab(directTab);
          }
        } else if (matchesShortcut(event, shortcuts.nextTab)) {
          event.preventDefault();
          if (webTabs.length > 1) {
            const currentIdx = webTabs.indexOf(activeTab);
            const nextIdx = (currentIdx + 1) % webTabs.length;
            setActiveTab(webTabs[nextIdx]);
          }
        } else if (matchesShortcut(event, shortcuts.prevTab)) {
          event.preventDefault();
          if (webTabs.length > 1) {
            const currentIdx = webTabs.indexOf(activeTab);
            const prevIdx = (currentIdx - 1 + webTabs.length) % webTabs.length;
            setActiveTab(webTabs[prevIdx]);
          }
        } else if (matchesShortcut(event, shortcuts.formatCode)) {
          event.preventDefault();
          handleFormatActiveCode();
        } else if (matchesShortcut(event, shortcuts.splitHtml)) {
          event.preventDefault();
          handleSplitHtmlCode();
        } else if (matchesShortcut(event, shortcuts.toggleLock)) {
          event.preventDefault();
          handleToggleActiveLock();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    handleSaveSnippet,
    handleFormatActiveCode,
    handleSplitHtmlCode,
    handleToggleActiveLock,
    handleNewBlank,
    handleToggleSplitPreview,
    handleEnterFocusMode,
    handleExitFocusMode,
    handleToggleSplitVisualEdit,
    handleToggleRunVisualEdit,
    handleDownloadCurrent,
    handleClearAiConversation,
    handleDismissRuntimeError,
    triggerAiPanelAction,
    isSplitPreviewOpen,
    rebuildInlinePreviewNow,
    jumpToWebTab,
    executeCode,
    showToast,
    shortcuts,
    page,
    webTabs,
    activeTab,
    aiMessages.length,
    isAiLoading,
    isSupportedViewport,
    showSplitPreviewPane,
    isFocusMode,
    isSavedOpen,
    isSettingsOpen,
    isShortcutsOpen,
    isAiOpen,
    isAuthModalOpen,
    isAccountMenuOpen,
    isLiveShareModalOpen,
    isTermsOpen,
    lockModalState,
    isGuestLiveSession,
    effectiveCanExport,
    effectiveCanViewConsole,
    effectiveCanVisualEdit,
    effectiveCanViewCode,
    handleCloneGuestToDraft,
  ]);

  const handleConfirmLockModal = useCallback(
    async (passwordHash: string) => {
      if (!lockModalState) return;
      if (lockModalState.targetType === 'snippet') {
        if (!user || !lockModalState.snippetId) return;
        try {
          await updateUserSnippetLock(user.uid, lockModalState.snippetId, true, passwordHash);
          setLockModalState(null);
          showToast(passwordHash ? 'Código trancado com senha' : 'Código trancado');
        } catch (err) {
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        }
        return;
      }

      setDraftLocked(true);
      setDraftLockPasswordHash(passwordHash);
      setLockModalState(null);
      showToast(passwordHash ? 'Código trancado com senha' : 'Código trancado');
    },
    [lockModalState, showToast, user]
  );

  const handleConfirmUnlockModal = useCallback(async () => {
    if (!lockModalState) return;
    if (lockModalState.targetType === 'snippet') {
      if (!user || !lockModalState.snippetId) return;
      try {
        await updateUserSnippetLock(user.uid, lockModalState.snippetId, false, '');
        setLockModalState(null);
        showToast('Cadeado aberto');
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    setDraftLocked(false);
    setDraftLockPasswordHash('');
    setLockModalState(null);
    showToast('Cadeado aberto');
  }, [lockModalState, showToast, user]);

  const handleDeleteSnippet = async (id: string) => {
    if (!user) return;
    const target = snippets.find((item) => item.id === id);
    if (target?.isLocked) {
      showToast('Código trancado. Abra o cadeado antes de excluir.');
      handleOpenSnippetLockModal(
        target,
        'Este código está trancado. Abra o cadeado caso realmente queira liberá-lo para exclusão.'
      );
      return;
    }
    try {
      await deleteUserSnippet(user.uid, id);
      if (activeSnippetId === id) {
        setActiveSnippetId(null);
      }
      showToast('Projeto removido');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDownloadCurrentZip = async () => {
    if (!effectiveCanExport) {
      showToast('O criador não liberou exportação neste link ao vivo.');
      return;
    }
    try {
      const blob = await buildProjectZipBlob({
        title,
        webTabs,
        html: effectiveHtml,
        css: effectiveCss,
        js: effectiveJs,
        ts: effectiveTs,
        react: effectiveReact,
        portugueseMode: codingInPortuguese,
      });
      triggerBlobDownload(`${slugifyFilename(title)}.zip`, blob);
      showToast('Projeto .zip exportado');
    } catch {
      showToast('Não foi possível gerar o arquivo .zip');
    }
  };

  const handleDownloadSnippet = (snippet: Snippet) => {
    const snippetTabs = sanitizeWebTabs(snippet.webTabs);
    const content = buildStandaloneHtml(
      snippet.title,
      snippetTabs.includes('html') ? snippet.html : '',
      snippetTabs.includes('css') ? snippet.css : '',
      snippetTabs.includes('js') ? snippet.js : '',
      codingInPortuguese,
      {
        ts: snippetTabs.includes('ts') ? snippet.ts ?? '' : '',
        react: snippetTabs.includes('react') ? snippet.react ?? '' : '',
      }
    );
    triggerFileDownload(
      `${slugifyFilename(snippet.title)}.html`,
      content,
      'text/html;charset=utf-8'
    );
    showToast('Arquivo .html exportado');
  };

  const handleDownloadSnippetZip = async (snippet: Snippet) => {
    const snippetTabs = sanitizeWebTabs(snippet.webTabs);
    try {
      const blob = await buildProjectZipBlob({
        title: snippet.title,
        webTabs: snippetTabs,
        html: snippetTabs.includes('html') ? snippet.html : '',
        css: snippetTabs.includes('css') ? snippet.css : '',
        js: snippetTabs.includes('js') ? snippet.js : '',
        ts: snippetTabs.includes('ts') ? snippet.ts ?? '' : '',
        react: snippetTabs.includes('react') ? snippet.react ?? '' : '',
        portugueseMode: codingInPortuguese,
      });
      triggerBlobDownload(`${slugifyFilename(snippet.title)}.zip`, blob);
      showToast('Projeto .zip exportado');
    } catch {
      showToast('Não foi possível gerar o arquivo .zip');
    }
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(snippets, null, 2);
    triggerFileDownload('treks-projetos-salvos.json', payload, 'application/json;charset=utf-8');
    showToast('Backup exportado');
  };

  const handleImportBackup = async (file: File) => {
    if (!user) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Arquivo de backup muito grande (máximo 5 MB)');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showToast('Arquivo JSON inválido');
        return;
      }

      const limitedItems = parsed.slice(0, 50);
      let importedCount = 0;
      for (const item of limitedItems) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof item.title === 'string' &&
          typeof item.html === 'string' &&
          typeof item.css === 'string' &&
          typeof item.js === 'string'
        ) {
          await createUserSnippet(user.uid, createId(), {
            title: item.title,
            mode: 'web',
            webTabs: sanitizeWebTabs(item.webTabs),
            html: item.html,
            css: item.css,
            js: item.js,
            ts: typeof item.ts === 'string' ? item.ts : '',
            react: typeof item.react === 'string' ? item.react : '',
          });
          importedCount += 1;
        }
      }

      if (importedCount === 0) {
        showToast('Nenhum projeto válido encontrado');
        return;
      }
      showToast(
        parsed.length > 50
          ? `${importedCount} projeto(s) importado(s) (limite de 50 por arquivo)`
          : `${importedCount} projeto(s) importado(s)`
      );
    } catch {
      showToast('Não foi possível ler ou importar o arquivo');
    }
  };

  const handleChangeSoundSettings = (next: SoundSettings) => {
    setSoundSettings(next);
    saveSoundSettings(next);
  };

  const handleChangeInitialEditorLayout = async (next: InitialEditorLayout) => {
    hasManualSplitToggleRef.current = false;
    setInitialEditorLayout(next);
    saveInitialEditorLayout(next, user?.uid ?? null);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    setIsSplitPreviewOpen(next === 'split' || next === 'triple');
    if (next === 'triple') {
      setIsAiOpen(true);
      setAiForceDockedTrigger((n) => n + 1);
    }
    showToast(
      next === 'triple'
        ? 'O site abrirá em tela tripla (código, visualização e IA)'
        : next === 'split'
        ? 'O site abrirá com a visualização dividida'
        : 'O site abrirá somente na parte de código'
    );

    if (user) {
      try {
        const persisted = await updateUserInitialEditorLayout(user, next);
        setUserProfile((prev) =>
          prev ? {...prev, initialEditorLayout: persisted} : prev
        );
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const applyAiEditedCode = useCallback(
    (edited: AiCodeEditPayload) => {
      hasEditedSinceMountRef.current = true;
      const currentTabs = latestProjectRef.current.webTabs;
      const editedTabs = ALL_WEB_TABS.filter((tab) => typeof edited[tab] === 'string');
      const requestedTabs = Array.isArray(edited.enableTabs)
        ? edited.enableTabs.filter((tab): tab is WebTab => ALL_WEB_TABS.includes(tab))
        : [];
      const nextTabsSet = new Set<WebTab>([...currentTabs, ...editedTabs, ...requestedTabs]);
      const nextTabs = ALL_WEB_TABS.filter((tab) => nextTabsSet.has(tab));
      const tabsChanged =
        nextTabs.length !== currentTabs.length ||
        nextTabs.some((tab, index) => currentTabs[index] !== tab);
      if (tabsChanged) {
        setWebTabs(nextTabs);
      }

      const safeFormat = (raw: string, tab: WebTab): string => {
        const sliced = raw.slice(0, MAX_CODE_LENGTH);
        if (!sliced.trim()) return '';
        try {
          return beautifyCode(sliced, tab).slice(0, MAX_CODE_LENGTH);
        } catch {
          return sliced;
        }
      };

      if (typeof edited.html === 'string') {
        setHtml(safeFormat(edited.html, 'html'));
      }
      if (typeof edited.css === 'string') {
        setCss(safeFormat(edited.css, 'css'));
      }
      if (typeof edited.js === 'string') {
        setJs(safeFormat(edited.js, 'js'));
      }
      if (typeof edited.ts === 'string') {
        setTs(safeFormat(edited.ts, 'ts'));
      }
      if (typeof edited.react === 'string') {
        setReact(safeFormat(edited.react, 'react'));
      }

      const activeWasEdited =
        ALL_WEB_TABS.includes(activeTab as WebTab) &&
        typeof edited[activeTab as WebTab] === 'string';

      if (!activeWasEdited) {
        const firstEdited = ALL_WEB_TABS.find(
          (tab) => typeof edited[tab] === 'string'
        );
        if (firstEdited) {
          setActiveTab(firstEdited);
        }
      }
      queueLiveCodePatch(
        tabsChanged
          ? ['webTabs', 'html', 'css', 'js', 'ts', 'react']
          : ['html', 'css', 'js', 'ts', 'react'],
        true
      );
    },
    [activeTab, queueLiveCodePatch]
  );

  const handleStopAi = useCallback(() => {
    if (!aiAbortControllerRef.current) return;
    aiCancelledByUserRef.current = true;
    aiAbortControllerRef.current.abort();
  }, []);

  const handleSendAiPrompt = useCallback(
    async (promptText: string, attachments: AiPendingAttachment[]): Promise<boolean> => {
      if (aiAbortControllerRef.current) {
        return false;
      }

      const promptCost = computePromptCreditCost(promptText, attachments.length);
      let currentCredits = userCreditsRef.current;
      if (
        currentCredits.creditsUsed > 0 &&
        typeof currentCredits.resetAt === 'number' &&
        Date.now() >= currentCredits.resetAt
      ) {
        if (user) {
          try {
            const refreshed = await ensureUserCredits(user, 0);
            currentCredits = refreshed;
            setUserCredits(refreshed);
          } catch {
            // Fall through to current cached balance
          }
        } else {
          const refreshed = loadGuestCredits();
          currentCredits = refreshed;
          setUserCredits(refreshed);
        }
      }
      if (currentCredits.creditsRemaining <= 0) {
        showToast(
          'Seus 500 créditos acabaram. Eles são renovados automaticamente a cada 24 horas.'
        );
        return false;
      }
      if (promptCost > currentCredits.creditsRemaining) {
        showToast(
          `Créditos insuficientes: faltam ${promptCost - currentCredits.creditsRemaining} créditos para enviar.`
        );
        return false;
      }

      if (aiCompletionSoundEnabled) {
        primeAiAudioContext();
      }

      const current = latestProjectRef.current;
      const normalizedHtml = current.html.replace(/\r\n/g, '\n').trim();
      const normalizedCss = current.css.replace(/\r\n/g, '\n').trim();
      const isLegacyBoilerplate =
        (normalizedHtml === '<main>\n  <h1>Olá</h1>\n</main>' ||
          normalizedHtml === '<h1>Olá</h1>') &&
        (normalizedCss === '' ||
          normalizedCss ===
            'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}') &&
        current.js.trim() === '';
      const snapshotBefore = {
        html: isLegacyBoilerplate ? '' : current.html,
        css: isLegacyBoilerplate ? '' : current.css,
        js: current.js,
        ts: current.ts,
        react: current.react,
        webTabs: [...current.webTabs],
      };

      const userMsgId = createId();
      const userMessage: AiChatMessage = {
        id: userMsgId,
        role: 'user',
        text: promptText,
        attachments: attachments.map((att) => ({
          id: att.id,
          kind: att.kind,
          name: att.name,
          mimeType: att.mimeType,
          previewUrl: att.previewUrl,
        })),
      };

      const historyPayload = aiMessages
        .filter((msg) => !msg.error && msg.text.trim().length > 0)
        .slice(-10)
        .map((msg) => ({
          role: msg.role,
          text: msg.text,
        }));

      const abortController = new AbortController();
      aiAbortControllerRef.current = abortController;
      aiCancelledByUserRef.current = false;

      setAiMessages((prev) => [...prev, userMessage]);
      const startedAt = Date.now();
      setAiStreamState(null);
      setAiProgressSteps([
        {
          id: 'connect',
          label: 'Conectando ao Agente Scott...',
          status: 'active',
        },
      ]);
      setAiRequestStartedAt(startedAt);
      setIsAiLoading(true);

      const canEditNow = aiAllowEdits && !isActiveCodeLocked && effectiveCanEditCode;

      try {
        const response = await fetch('/api/ai/code/stream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          signal: abortController.signal,
          body: JSON.stringify({
            prompt: promptText,
            allowEdits: canEditNow,
            creditsRemaining: currentCredits.creditsRemaining,
            useSearch: false,
            modelPreference: aiModelPreference,
            thinkingLevel: aiThinkingLevel,
            codingInPortuguese,
            keepCssInHtml,
            projectTitle: current.title,
            activeTab: activeTabRef.current,
            webTabs: current.webTabs,
            code: {
              html: isLegacyBoilerplate ? '' : current.html,
              css: isLegacyBoilerplate ? '' : current.css,
              js: current.js,
              ts: current.ts,
              react: current.react,
            },
            history: historyPayload,
            attachments: attachments.map((att) => ({
              kind: att.kind,
              name: att.name,
              mimeType: att.mimeType,
              dataBase64: att.dataBase64,
            })),
          }),
        });

        type AiStreamDonePayload = {
          error?: string;
          reply?: string;
          summary?: string;
          shouldEdit?: boolean;
          html?: string;
          css?: string;
          js?: string;
          ts?: string;
          react?: string;
          enableTabs?: WebTab[];
          sources?: AiGroundingSource[];
          searchFallback?: boolean;
          modelUsed?: AiResolvedModelId;
          fallbackUsed?: boolean;
          creditsCharged?: number;
          agentActions?: string[];
        };

        if (!response.ok) {
          const errText = await response.text();
          let errPayload: {error?: string} = {};
          if (errText) {
            try {
              errPayload = JSON.parse(errText) as {error?: string};
            } catch {
              errPayload = {};
            }
          }
          if (errPayload.error) {
            throw new Error(errPayload.error);
          }
          if (response.status === 404) {
            throw new Error(
              'Rota do Treks AI (/api/ai/code/stream) não encontrada no servidor. Recarregue a página para atualizar a conexão.'
            );
          }
          if (response.status === 413) {
            throw new Error(
              'Os arquivos enviados ultrapassaram o limite de tamanho aceito pelo servidor.'
            );
          }
          if (response.status >= 502) {
            throw new Error(
              'O servidor do Treks AI demorou para responder ou está reiniciando. Tente novamente em instantes.'
            );
          }
          throw new Error(
            `Erro ${response.status} ao consultar o Treks AI. Tente novamente em instantes.`
          );
        }

        let payload: AiStreamDonePayload = {};
        let parsedJsonOk = false;
        const contentType = (response.headers.get('content-type') || '').toLowerCase();

        if (response.body && !contentType.includes('application/json')) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let lineBuffer = '';
          let lastSwitchedLang: LanguageTab | null = null;

          const processStreamLine = (rawLine: string) => {
            const trimmed = rawLine.trim();
            if (!trimmed) return;
            const evt = JSON.parse(trimmed) as {
              type?: 'status' | 'delta' | 'done' | 'error';
              step?: {id?: string; label?: string};
              activeLang?: LanguageTab | null;
              code?: Partial<Record<LanguageTab, string>>;
              reply?: string;
              payload?: AiStreamDonePayload;
              error?: string;
            };

            if (evt.type === 'error') {
              throw new Error(
                evt.error || 'Falha ao gerar resposta em tempo real do Treks AI.'
              );
            }

            if (evt.type === 'status' && evt.step?.id && evt.step?.label) {
              const stepId = evt.step.id;
              const stepLabel = evt.step.label;
              setAiProgressSteps((prev) => {
                const completedPrev: AiProgressStep[] = prev.map((item) => ({
                  ...item,
                  status: 'done',
                }));
                const existingIdx = completedPrev.findIndex(
                  (item) => item.id === stepId
                );
                if (existingIdx !== -1) {
                  completedPrev[existingIdx] = {
                    id: stepId,
                    label: stepLabel,
                    status: 'active',
                  };
                  return completedPrev;
                }
                return [
                  ...completedPrev,
                  {id: stepId, label: stepLabel, status: 'active'},
                ];
              });
            } else if (evt.type === 'delta') {
              const incomingLang =
                evt.activeLang && ALL_WEB_TABS.includes(evt.activeLang)
                  ? evt.activeLang
                  : null;
              if (
                canEditNow &&
                incomingLang &&
                incomingLang !== lastSwitchedLang
              ) {
                lastSwitchedLang = incomingLang;
                setWebTabs((prev) =>
                  prev.includes(incomingLang)
                    ? prev
                    : ALL_WEB_TABS.filter((item) => item === incomingLang || prev.includes(item))
                );
                setActiveTab(incomingLang);
              }
              const filteredCode: Partial<Record<LanguageTab, string>> = {};
              if (evt.code) {
                for (const tab of ALL_WEB_TABS) {
                  const val = evt.code[tab];
                  if (typeof val === 'string') {
                    try {
                      filteredCode[tab] = val.trim() ? beautifyCode(val, tab) : val;
                    } catch {
                      filteredCode[tab] = val;
                    }
                  }
                }
              }
              setAiStreamState((prev) => ({
                reply: typeof evt.reply === 'string' ? evt.reply : prev?.reply,
                activeLang:
                  incomingLang !== null ? incomingLang : prev?.activeLang ?? null,
                code: {
                  ...(prev?.code ?? {}),
                  ...filteredCode,
                },
              }));
            } else if (evt.type === 'done' && evt.payload) {
              payload = evt.payload;
              parsedJsonOk = true;
            }
          };

          while (true) {
            const {value, done} = await reader.read();
            if (done) break;
            lineBuffer += decoder.decode(value, {stream: true});
            let nlIndex = lineBuffer.indexOf('\n');
            while (nlIndex !== -1) {
              const line = lineBuffer.slice(0, nlIndex);
              lineBuffer = lineBuffer.slice(nlIndex + 1);
              processStreamLine(line);
              nlIndex = lineBuffer.indexOf('\n');
            }
          }
          lineBuffer += decoder.decode();
          if (lineBuffer.trim()) {
            processStreamLine(lineBuffer);
          }
        } else {
          const rawResponseText = await response.text();
          if (rawResponseText) {
            try {
              payload = JSON.parse(rawResponseText) as AiStreamDonePayload;
              parsedJsonOk = true;
            } catch {
              payload = {};
            }
          }
        }

        if (!parsedJsonOk) {
          throw new Error(
            'A resposta do Treks AI veio em formato inválido. Tente enviar o pedido novamente.'
          );
        }

        const formatAiTab = (val: string, tab: WebTab): string => {
          const sliced = val.slice(0, MAX_CODE_LENGTH);
          if (!sliced.trim()) return '';
          try {
            return beautifyCode(sliced, tab).slice(0, MAX_CODE_LENGTH);
          } catch {
            return sliced;
          }
        };

        const editedCode: AiCodeEditPayload = {};
        if (typeof payload.html === 'string') {
          editedCode.html = formatAiTab(payload.html, 'html');
        }
        if (typeof payload.css === 'string') {
          editedCode.css = formatAiTab(payload.css, 'css');
        }
        if (typeof payload.js === 'string') {
          editedCode.js = formatAiTab(payload.js, 'js');
        }
        if (typeof payload.ts === 'string') {
          editedCode.ts = formatAiTab(payload.ts, 'ts');
        }
        if (typeof payload.react === 'string') {
          editedCode.react = formatAiTab(payload.react, 'react');
        }
        if (Array.isArray(payload.enableTabs)) {
          editedCode.enableTabs = payload.enableTabs.filter((t): t is WebTab =>
            ALL_WEB_TABS.includes(t)
          );
        }

        const hasCodeChanges =
          Boolean(payload.shouldEdit) &&
          (typeof editedCode.html === 'string' ||
            typeof editedCode.css === 'string' ||
            typeof editedCode.js === 'string' ||
            typeof editedCode.ts === 'string' ||
            typeof editedCode.react === 'string');

        let applied = false;
        if (hasCodeChanges && canEditNow) {
          applyAiEditedCode(editedCode);
          applied = true;
          showToast('Código atualizado pelo Treks AI');
        } else if (hasCodeChanges && isActiveCodeLocked) {
          showToast('Código trancado — sugestão salva no chat');
        } else if (hasCodeChanges && !aiAllowEdits) {
          showToast('Modo "Conversar" ativo — clique em Aplicar no código');
        }

        const sources = Array.isArray(payload.sources)
          ? payload.sources.filter(
              (src): src is AiGroundingSource =>
                Boolean(src) &&
                typeof src.title === 'string' &&
                typeof src.uri === 'string'
            )
          : undefined;

        const chargedCost =
          typeof payload.creditsCharged === 'number' && payload.creditsCharged > 0
            ? Math.min(500, Math.floor(payload.creditsCharged))
            : promptCost;

        if (chargedCost > 0) {
          if (user) {
            try {
              const updated = await deductUserCredits(user, chargedCost);
              setUserCredits(updated);
            } catch (creditErr) {
              console.error('Erro ao descontar créditos do usuário:', creditErr);
            }
          } else {
            const updatedGuest = consumeGuestCredits(chargedCost);
            setUserCredits(updatedGuest);
          }
        }

        const durationMs = Math.max(100, Date.now() - startedAt);
        const assistantMessage: AiChatMessage = {
          id: createId(),
          role: 'assistant',
          text:
            typeof payload.reply === 'string' && payload.reply.trim()
              ? payload.reply.trim()
              : hasCodeChanges
              ? 'Código gerado e aplicado nas linguagens disponíveis.'
              : 'Não recebi uma resposta completa do Agente Scott. Tente enviar novamente.',
          editSummary:
            typeof payload.summary === 'string' ? payload.summary.trim() : '',
          snapshotBefore: hasCodeChanges ? snapshotBefore : undefined,
          editedCode: hasCodeChanges ? editedCode : undefined,
          applied,
          sources: sources && sources.length > 0 ? sources : undefined,
          searchFallback: Boolean(payload.searchFallback),
          modelUsed: payload.modelUsed,
          fallbackUsed: Boolean(payload.fallbackUsed),
          durationMs,
          creditsCharged: chargedCost,
          agentActions: Array.isArray(payload.agentActions)
            ? payload.agentActions.filter((item): item is string => typeof item === 'string')
            : undefined,
        };

        setAiMessages((prev) => [...prev, assistantMessage]);
        if (aiCompletionSoundEnabled) {
          playAiCompletionSound(soundSettings.volume, false);
        }
        return true;
      } catch (err) {
        const durationMs = Math.max(100, Date.now() - startedAt);
        const wasAborted =
          aiCancelledByUserRef.current ||
          (err instanceof DOMException && err.name === 'AbortError') ||
          (err instanceof Error && err.name === 'AbortError');

        if (wasAborted) {
          setAiMessages((prev) => [
            ...prev,
            {
              id: createId(),
              role: 'assistant',
              text: 'Atividade interrompida por você.',
              durationMs,
            },
          ]);
          showToast('Treks AI interrompida');
          return true;
        }

        const message =
          err instanceof Error
            ? err.message
            : 'Falha ao consultar o Treks AI. Tente novamente.';
        setAiMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: 'assistant',
            text: message,
            error: true,
            durationMs,
          },
        ]);
        if (aiCompletionSoundEnabled) {
          playAiCompletionSound(soundSettings.volume, true);
        }
        return true;
      } finally {
        aiAbortControllerRef.current = null;
        aiCancelledByUserRef.current = false;
        setIsAiLoading(false);
        setAiRequestStartedAt(null);
        setAiStreamState(null);
        setAiProgressSteps([]);
      }
    },
    [
      aiAllowEdits,
      aiCompletionSoundEnabled,
      aiMessages,
      aiModelPreference,
      aiThinkingLevel,
      applyAiEditedCode,
      codingInPortuguese,
      effectiveCanEditCode,
      isActiveCodeLocked,
      showToast,
      soundSettings.volume,
      user,
    ]
  );

  const handleApplyAiMessageEdit = useCallback(
    (messageId: string) => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para aplicar.');
        return;
      }
      const target = aiMessages.find((item) => item.id === messageId);
      if (!target?.editedCode) return;

      const current = latestProjectRef.current;
      const freshSnapshot = {
        html: current.html,
        css: current.css,
        js: current.js,
        ts: current.ts,
        react: current.react,
        webTabs: [...current.webTabs],
      };

      applyAiEditedCode(target.editedCode);
      setAiMessages((prev) =>
        prev.map((item) =>
          item.id === messageId
            ? {...item, snapshotBefore: freshSnapshot, applied: true}
            : item
        )
      );
      showToast('Alteração do Treks AI aplicada no código');
    },
    [aiMessages, applyAiEditedCode, isActiveCodeLocked, showToast]
  );

  const handleUndoAiMessageEdit = useCallback(
    (messageId: string) => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para desfazer.');
        return;
      }
      const target = aiMessages.find((item) => item.id === messageId);
      if (!target?.snapshotBefore) return;

      const snap = target.snapshotBefore;
      const normalizedSnapHtml = snap.html.replace(/\r\n/g, '\n').trim();
      const normalizedSnapCss = snap.css.replace(/\r\n/g, '\n').trim();
      const isLegacySnapshot =
        (normalizedSnapHtml === '<main>\n  <h1>Olá</h1>\n</main>' ||
          normalizedSnapHtml === '<h1>Olá</h1>') &&
        (normalizedSnapCss === '' ||
          normalizedSnapCss ===
            'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}') &&
        snap.js.trim() === '';

      hasEditedSinceMountRef.current = true;
      setWebTabs(snap.webTabs.length > 0 ? snap.webTabs : [...DEFAULT_WEB_TABS]);
      setHtml(isLegacySnapshot ? '' : snap.html.slice(0, MAX_CODE_LENGTH));
      setCss(isLegacySnapshot ? '' : snap.css.slice(0, MAX_CODE_LENGTH));
      setJs(snap.js.slice(0, MAX_CODE_LENGTH));
      setTs((snap.ts ?? '').slice(0, MAX_CODE_LENGTH));
      setReact((snap.react ?? '').slice(0, MAX_CODE_LENGTH));
      queueLiveCodePatch(['webTabs', 'html', 'css', 'js', 'ts', 'react'], true);
      setAiMessages((prev) =>
        prev.map((item) =>
          item.id === messageId ? {...item, applied: false} : item
        )
      );
      showToast('Alteração do Treks AI desfeita');
    },
    [aiMessages, isActiveCodeLocked, queueLiveCodePatch, showToast]
  );

  const handleSaveProfile = async (nextName: string, nextPhoto: string) => {
    setAvatarFailed(false);
    const safePhoto = sanitizeSafeImageUrl(nextPhoto);
    if (!user) {
      const updatedGuest = {
        displayName: nextName.trim(),
        photoURL: safePhoto,
      };
      setGuestProfile(updatedGuest);
      saveGuestProfile(updatedGuest);
      showToast('Perfil salvo localmente');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateUserProfileDetails(user, {
        displayName: nextName,
        photoURL: safePhoto,
      });
      setUserProfile(updated);
      showToast('Perfil atualizado');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const activeSection = isSettingsOpen
    ? 'settings'
    : isSavedOpen
    ? 'saved'
    : 'studio';

  const handleMobileJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const extracted = extractLiveSessionIdFromInput(mobileJoinInput);
    if (!extracted) {
      setMobileJoinError('Cole um link (?live=...) ou código válido.');
      return;
    }
    setMobileJoinError(null);
    setMobileJoinInput('');
    handleJoinBySessionId(extracted);
  };

  return (
    <>
      {!isSupportedViewport ? (
        isMobilePreviewOnlyLive && liveSession ? (
          <div className="h-dvh w-screen flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
            <header className="h-12 shrink-0 px-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsTermsOpen(true)}
                  aria-label="Treks Code — Termos de Uso e Segurança"
                  data-tooltip="Termos e segurança"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
                >
                  <Code2 className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                    Treks Code
                  </span>
                </button>
                <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700 shrink-0">
                  ·
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {liveSession.title || 'Projeto ao vivo'}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    Ao vivo de {liveSession.ownerName} · Só tela
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => executeCode(undefined, false)}
                  aria-label="Atualizar visualização ao vivo"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                  aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                >
                  {theme === 'light' ? (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleLeaveGuestSession}
                  aria-label="Sair da sessão ao vivo"
                  className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </div>
            </header>

            <main className="flex-1 min-h-0 bg-white">
              <iframe
                ref={previewIframeRef}
                key={`mobile-live-${runCounter}`}
                title={liveSession.title ? `${liveSession.title} — Visualização ao vivo` : 'Visualização ao vivo'}
                sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
                srcDoc={executedDoc}
                className="w-full h-full border-0 bg-white block"
              />
            </main>
          </div>
        ) : (
          <div className="min-h-dvh w-screen flex items-center justify-center p-5 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
            <div className="max-w-sm w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center shadow-sm space-y-5">
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsTermsOpen(true)}
                  aria-label="Treks Code — Termos de Uso e Segurança"
                  className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Code2 className="w-5 h-5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  <span className="text-base font-bold tracking-tight">Treks Code</span>
                </button>
              </div>

              {liveMissingOrEnded ? (
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Sessão ao vivo encerrada ou não encontrada
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      O criador pode ter encerrado esta transmissão ou o link está incompleto.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="w-full min-h-[44px] px-4 text-xs font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              ) : liveRequiresAuthGate && !user ? (
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-full bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 inline-flex items-center justify-center">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Esta sessão ao vivo exige conta Google
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      O criador restringiu este link para visitantes autenticados. Entre com sua conta Google para assistir à tela ao vivo.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      disabled={isSigningIn}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 text-xs font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>{isSigningIn ? 'Entrando...' : 'Entrar com Google'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLeaveGuestSession}
                      className="w-full min-h-[44px] px-4 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              ) : guestSessionPaused ? (
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 inline-flex items-center justify-center">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Visualização pausada pelo criador
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      Assim que {liveSession?.ownerName || 'o criador'} retomar a sessão ao vivo, a página aparece automaticamente aqui.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="w-full min-h-[44px] px-4 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Sair da sessão
                  </button>
                </div>
              ) : activeLiveSessionId && !liveSession ? (
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-full bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 inline-flex items-center justify-center">
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Conectando à transmissão ao vivo...
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      Verificando as permissões da sala antes de exibir a tela.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="w-full min-h-[44px] px-4 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : liveSession ? (
                <div className="space-y-4">
                  <div className="inline-flex items-center justify-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                    <Monitor className="w-5 h-5" aria-hidden="true" />
                    <Tablet className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Modo com código ou edição exige computador ou tablet
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      No celular, a transmissão ao vivo funciona apenas quando o criador libera somente visualizar a tela. Peça para ele selecionar "Só visualizar a tela" ou abra este link em uma tela maior.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="w-full min-h-[44px] px-4 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Sair da sessão
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="inline-flex items-center justify-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                    <Monitor className="w-5 h-5" aria-hidden="true" />
                    <Tablet className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-base font-semibold tracking-tight">
                      Disponível para computador e tablet
                    </h1>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      O editor do Treks Code foi organizado para telas maiores. No celular, você pode assistir transmissões ao vivo no modo somente tela.
                    </p>
                  </div>

                  <form
                    onSubmit={handleMobileJoinSubmit}
                    className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-left space-y-2.5"
                  >
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        Assistir transmissão ao vivo (somente tela)
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={mobileJoinInput}
                          onChange={(e) => {
                            setMobileJoinInput(e.target.value);
                            if (mobileJoinError) setMobileJoinError(null);
                          }}
                          placeholder="?live=live-... ou código"
                          className="flex-1 min-w-0 min-h-[44px] px-3 text-xs font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-sky-500"
                        />
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 text-xs font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Assistir
                        </button>
                      </div>
                    </label>
                    {mobileJoinError && (
                      <p className="text-xs text-red-600 dark:text-red-400">{mobileJoinError}</p>
                    )}
                  </form>
                </div>
              )}

              <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
                <button
                  type="button"
                  onClick={() => setIsTermsOpen(true)}
                  className="min-h-[40px] px-3 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                >
                  Termos de uso, segurança e privacidade
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          <ScottCursorLayer
            settings={scottCursorSettings}
            isWorking={isAiLoading}
            isAiOpen={isAiOpen}
            activeTab={aiStreamState?.activeLang ?? activeTab}
          />
          <UserCursorLayer settings={userCursorSettings} profileName={profileName} />

      {isVisualStudioOpen ? (
        <VisualStudioPage
          title={executedTitle || title}
          srcDoc={executedDoc}
          runCounter={runCounter}
          viewport={viewport}
          consoleEntries={consoleEntries}
          showConsole={showConsole}
          iframeRef={visualStudioIframeRef}
          isCodeLocked={isActiveCodeLocked && !effectiveCanVisualEdit}
          canUndo={visualUndoStack.length > 0}
          canRedo={visualRedoStack.length > 0}
          cssCode={css}
          jsCode={js}
          tsCode={ts}
          reactCode={react}
          selectedElement={selectedVisualElement}
          domTree={visualDomTree}
          onExit={handleCloseVisualStudio}
          onRerun={() => rebuildInlinePreviewNow(true)}
          onChangeViewport={setViewport}
          onToggleConsole={() => setShowConsole((prev) => !prev)}
          onClearConsole={handleClearConsole}
          onUndo={handleUndoVisualEdit}
          onRedo={handleRedoVisualEdit}
          onSelectPath={(path) => sendVisualCommand('select-path', {path})}
          onStartInlineEdit={(path) => sendVisualCommand('start-inline-edit', {path})}
          onApplyPatch={handleApplyVisualPatch}
          onChangeTag={handleChangeVisualTag}
          onInsertSnippet={handleInsertStudioSnippet}
          onDuplicate={handleDuplicateVisualElement}
          onMoveOrder={handleMoveVisualElement}
          onDelete={handleDeleteVisualElement}
          onConvertLinkType={handleConvertVisualLinkType}
          onUpdateCss={(next, toastMsg) => handleUpdateStudioCode('css', next, toastMsg)}
          onUpdateJs={(next, toastMsg) => handleUpdateStudioCode('js', next, toastMsg)}
          onUpdateTs={(next, toastMsg) => handleUpdateStudioCode('ts', next, toastMsg)}
          onUpdateReact={(next, toastMsg) => handleUpdateStudioCode('react', next, toastMsg)}
          onApplyAnimationPreset={handleApplyStudioAnimationPreset}
          onAddResponsiveRule={handleAddStudioResponsiveRule}
          onSetInteractMode={handleSetStudioInteractMode}
          onSetShowOutlines={handleSetStudioShowOutlines}
          toolMode={visualStudioToolMode}
          onSetToolMode={handleSetStudioToolMode}
        />
      ) : page === 'run' ? (
        <RunPage
          title={executedTitle}
          srcDoc={executedDoc}
          runCounter={runCounter}
          viewport={viewport}
          consoleEntries={consoleEntries}
          showConsole={showConsole}
          iframeRef={runIframeRef}
          canVisualEdit={runUsesCurrentProject && effectiveCanVisualEdit}
          visualEditActive={runVisualEditEnabled && runUsesCurrentProject && effectiveCanVisualEdit}
          isCodeLocked={isActiveCodeLocked}
          canExport={effectiveCanExport}
          canViewConsole={effectiveCanViewConsole}
          selectedVisualElement={selectedVisualElement}
          canUndoVisual={visualUndoStack.length > 0}
          runShortcutLabel={formatShortcutText(shortcuts.run)}
          exportShortcutLabel={formatShortcutText(shortcuts.exportHtml)}
          consoleShortcutLabel={formatShortcutText(shortcuts.toggleConsole)}
          visualEditShortcutLabel={formatShortcutText(shortcuts.toggleVisualEdit)}
          onBackToEditor={() => {
            setRunVisualEditEnabled(false);
            setSelectedVisualElement(null);
            setPage('editor');
          }}
          onRerun={() => executeCode(undefined, true)}
          onExportHtml={handleDownloadCurrent}
          onExportZip={() => void handleDownloadCurrentZip()}
          onChangeViewport={setViewport}
          onToggleConsole={() => {
            if (effectiveCanViewConsole) {
              setShowConsole((prev) => !prev);
            }
          }}
          onClearConsole={handleClearConsole}
          dismissedRuntimeErrorId={dismissedRuntimeErrorId}
          onDismissRuntimeError={handleDismissRuntimeError}
          onToggleVisualEdit={handleToggleRunVisualEdit}
          onSelectVisualPath={(path) => {
            setShowConsole(false);
            sendVisualCommand('select-path', {path});
          }}
          onStartVisualInlineEdit={(path) => {
            sendVisualCommand('start-inline-edit', {path});
          }}
          onApplyVisualPatch={handleApplyVisualPatch}
          onUndoVisualEdit={handleUndoVisualEdit}
          onClearVisualSelection={() => {
            setSelectedVisualElement(null);
            sendVisualCommand('clear-selection');
          }}
          onInsertVisualElement={handleInsertVisualElement}
          onDuplicateVisualElement={handleDuplicateVisualElement}
          onMoveVisualElement={handleMoveVisualElement}
          onDeleteVisualElement={handleDeleteVisualElement}
          onConvertVisualLinkType={handleConvertVisualLinkType}
        />
      ) : (
        <div
          key="editor-view"
          className="anim-page-in h-dvh w-screen flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors duration-200"
        >
          {!isFocusMode && (
            <TopBar
              runShortcutLabel={formatShortcutText(shortcuts.run)}
              exportShortcutLabel={formatShortcutText(shortcuts.exportHtml)}
              canExport={effectiveCanExport}
              dimensions={workspaceDims}
              splitPercent={splitPercent}
              onChangeDimensions={handleChangeWorkspaceDims}
              onChangeSplitPercent={(val) => setSplitPercent(Math.min(80, Math.max(25, val)))}
              onResetDimensions={handleResetWorkspaceDims}
              onOpenTerms={() => setIsTermsOpen(true)}
              onExportHtml={handleDownloadCurrent}
              onExportZip={() => void handleDownloadCurrentZip()}
              onRun={() => executeCode()}
            />
          )}

          {/* Clean single-row workspace toolbar for computers and tablets */}
          {!isFocusMode && (
            <div
              style={{height: `${workspaceDims.toolbarHeight}px`}}
              className="flex shrink-0 px-4 lg:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 items-center justify-between gap-3 transition-colors duration-200"
            >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <FileCode2
              className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0"
              aria-hidden="true"
            />
            <input
              type="text"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              readOnly={isActiveCodeLocked}
              onChange={(e) => {
                if (!isActiveCodeLocked) {
                  hasEditedSinceMountRef.current = true;
                  setTitle(e.target.value);
                  queueLiveCodePatch(['title']);
                }
              }}
              aria-label="Nome do projeto"
              placeholder="Nome do projeto..."
              className="min-w-[110px] w-full max-w-[175px] xl:max-w-[230px] px-0.5 py-0.5 text-sm font-semibold bg-transparent border-0 border-b border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 dark:hover:border-neutral-500 focus:border-blue-600 dark:focus:border-sky-400 text-neutral-900 dark:text-neutral-100 focus:outline-none truncate transition-colors"
            />

            <span className="hidden 2xl:inline-flex items-center gap-1 text-xs whitespace-nowrap shrink-0">
              {!user ? (
                <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                  <HardDrive className="w-3 h-3" aria-hidden="true" />
                  <span>Modo local</span>
                </span>
              ) : activeSavedSnippet ? (
                isDirty ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>Alterações não salvas</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>Salvo na conta</span>
                  </span>
                )
              ) : null}
              {isActiveCodeLocked && (
                <button
                  type="button"
                  onClick={handleToggleActiveLock}
                  className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium hover:underline cursor-pointer"
                >
                  {(!user || Boolean(activeSavedSnippet)) && <span>·</span>}
                  <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Trancado</span>
                </button>
              )}
            </span>
          </div>

          <MagneticCluster
            className="flex items-center justify-end gap-1.5 shrink-0 overflow-visible"
            distance={96}
            maxScale={1.07}
            lift={2.5}
          >
            <MagneticButton
              onClick={() => {
                setIsSavedOpen(false);
                setIsSettingsOpen(false);
              }}
              activeIndicator={activeSection === 'studio'}
              aria-current={activeSection === 'studio' ? 'page' : undefined}
              aria-label="Editor"
              data-tooltip="Editor"
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'studio'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Editor</span>
            </MagneticButton>

            <MagneticButton
              onClick={() => {
                setIsSettingsOpen(false);
                setIsSavedOpen(true);
              }}
              activeIndicator={activeSection === 'saved'}
              aria-current={activeSection === 'saved' ? 'page' : undefined}
              aria-label={`Códigos salvos (${snippets.length})`}
              data-tooltip={`Códigos salvos (${formatShortcutText(shortcuts.openSaved)})`}
              className={`relative inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                activeSection === 'saved'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Salvos ({snippets.length})</span>
              {snippets.length > 0 && (
                <span className="xl:hidden absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 text-[9px] font-bold leading-[15px] text-center rounded-full bg-blue-600 text-white dark:bg-sky-400 dark:text-neutral-950 tabular-nums">
                  {snippets.length}
                </span>
              )}
            </MagneticButton>

            <MagneticButton
              onClick={() => {
                setIsSavedOpen(false);
                setIsSettingsOpen(true);
              }}
              activeIndicator={activeSection === 'settings'}
              aria-current={activeSection === 'settings' ? 'page' : undefined}
              aria-label="Configurações"
              data-tooltip={`Configurações (${formatShortcutText(shortcuts.openSettings)})`}
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'settings'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Configurações</span>
            </MagneticButton>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            <MagneticButton
              onClick={handleNewBlank}
              aria-label="Novo rascunho"
              data-tooltip={`Novo rascunho (${formatShortcutText(shortcuts.newDraft)})`}
              className="inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Novo</span>
            </MagneticButton>

            {!(isGuestLiveSession && !effectiveCanExport) && (
              <MagneticButton
                onClick={() => void handleSaveSnippet()}
                disabled={isSaving}
                aria-label="Salvar projeto"
                data-tooltip={`Salvar (${formatShortcutText(shortcuts.save)})`}
                className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border disabled:opacity-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  !user || isDirty || !activeSavedSnippet
                    ? 'border-blue-300 dark:border-sky-800/80 bg-blue-50 dark:bg-sky-950/50 text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-900/60'
                    : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                }`}
              >
                <Save className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">{isSaving ? 'Salvando...' : 'Salvar'}</span>
              </MagneticButton>
            )}

            {effectiveCanViewCode && (
              <MagneticButton
                onClick={() => {
                  setIsSavedOpen(false);
                  setIsSettingsOpen(false);
                  setIsAccountMenuOpen(false);
                  setIsAiOpen((prev) => !prev);
                }}
                activeIndicator={isAiOpen}
                aria-pressed={isAiOpen}
                aria-label={isAiOpen ? 'Fechar Treks AI' : 'Abrir Treks AI'}
                data-tooltip={`Treks AI (${formatShortcutText(shortcuts.toggleAi)})`}
                className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isAiOpen
                    ? 'border-blue-300 dark:border-sky-700 bg-blue-50 dark:bg-sky-950/60 text-blue-800 dark:text-sky-200 hover:bg-blue-100 dark:hover:bg-sky-900/60'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                <Sparkles
                  className={`w-3.5 h-3.5 shrink-0 ${isAiLoading ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden xl:inline">Treks AI</span>
              </MagneticButton>
            )}

            <MagneticButton
              onClick={() => setIsLiveShareModalOpen(true)}
              activeIndicator={Boolean(liveSession)}
              aria-pressed={Boolean(liveSession)}
              aria-label="Visualização em tempo real e compartilhamento"
              data-tooltip={liveSession ? 'Ao vivo' : 'Visualização ao vivo'}
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                liveSession
                  ? liveSession.isActive
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Ao vivo</span>
            </MagneticButton>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            {effectiveCanViewCode && (
              <MagneticButton
                onClick={handleToggleSplitPreview}
                activeIndicator={isSplitPreviewOpen}
                aria-pressed={isSplitPreviewOpen}
                aria-label={
                  isSplitPreviewOpen
                    ? 'Fechar tela dividida'
                    : 'Dividir tela com visualização'
                }
                data-tooltip={`Tela dividida (${formatShortcutText(shortcuts.toggleSplitPreview)})`}
                className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSplitPreviewOpen
                    ? 'border-blue-300 dark:border-sky-700 bg-blue-50 dark:bg-sky-950/60 text-blue-800 dark:text-sky-200 hover:bg-blue-100 dark:hover:bg-sky-900/60'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">Tela dividida</span>
              </MagneticButton>
            )}

            <MagneticButton
              onClick={handleEnterFocusMode}
              aria-label="Ativar modo foco"
              data-tooltip={`Modo foco (${formatShortcutText(shortcuts.toggleFullscreen)})`}
              className="inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Modo foco</span>
            </MagneticButton>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            {!isAuthReady ? (
              <div className="w-16 xl:w-20 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
            ) : !user ? (
              <MagneticButton
                onClick={() => void handleSignIn()}
                disabled={isSigningIn}
                aria-label="Entrar na conta"
                data-tooltip="Entrar com Google"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {isSigningIn ? 'Entrando...' : 'Entrar'}
                </span>
              </MagneticButton>
            ) : (
              <div ref={accountMenuRef} className="relative">
                <MagneticButton
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  activeIndicator={isAccountMenuOpen}
                  aria-expanded={isAccountMenuOpen}
                  aria-label="Conta do usuário"
                  data-tooltip={profileName ? `Conta · ${profileName}` : 'Conta'}
                  className="inline-flex items-center justify-center gap-2 h-8 px-1.5 xl:pr-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors duration-150 cursor-pointer"
                >
                  {profilePhoto && !avatarFailed ? (
                    <img
                      src={profilePhoto}
                      alt={profileName || 'Foto da conta'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="w-5 h-5 rounded-full bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[10px] font-semibold flex items-center justify-center shrink-0"
                    >
                      {getInitials(profileName || null, user.email)}
                    </span>
                  )}
                  <span className="hidden xl:inline text-xs font-medium text-neutral-800 dark:text-neutral-200 max-w-[96px] truncate">
                    {profileName?.split(' ')[0] || user.email}
                  </span>
                </MagneticButton>

                {accountMenuPresence.shouldRender && (
                  <div
                    className={`${
                      accountMenuPresence.state === 'closing'
                        ? 'anim-dropdown-out pointer-events-none'
                        : 'anim-dropdown-in'
                    } treks-glass-popover origin-top-right absolute right-0 mt-2 w-60 rounded-2xl border py-2 z-30`}
                  >
                    <div className="px-3.5 py-2 border-b border-black/[0.07] dark:border-white/[0.09]">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {profileName || 'Usuário'}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        setIsSavedOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Meus códigos ({snippets.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        setIsSettingsOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Configurações e perfil</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <UserRoundCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Trocar de conta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full px-3.5 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sair da conta</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <MagneticButton
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
              data-tooltip={`Alternar tema (${formatShortcutText(shortcuts.toggleTheme)})`}
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors duration-150 cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </MagneticButton>
          </MagneticCluster>
        </div>
      )}

          {liveSession && !isFocusMode && (
            <LiveSessionBanner
              session={liveSession}
              isOwner={isLiveOwner}
              user={user}
              participants={liveParticipants}
              isSyncing={isSyncingLiveCode}
              onOpenShareModal={() => setIsLiveShareModalOpen(true)}
              onTogglePause={
                isLiveOwner
                  ? () =>
                      void handleUpdateLivePermissions(liveSession.id, {
                        isActive: !liveSession.isActive,
                      })
                  : undefined
              }
              onSignInToEdit={() => void handleSignIn()}
              onCloneToMyDraft={handleCloneGuestToDraft}
              onLeaveOrEnd={() => {
                if (isLiveOwner) {
                  void handleEndLiveSession(liveSession.id);
                } else {
                  handleLeaveGuestSession();
                }
              }}
            />
          )}

          {/* Side-by-side code + real-time preview + AI assistant on computers and tablets */}
          <main className="anim-page-in flex-1 min-h-0 flex flex-row overflow-hidden relative">
            {liveMissingOrEnded ? (
              <div className="flex-1 flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950">
                <div className="max-w-md w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center space-y-4 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 inline-flex items-center justify-center">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Sessão ao vivo encerrada ou não encontrada
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      O criador pode ter encerrado este compartilhamento ou o link está incompleto.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors cursor-pointer"
                  >
                    Voltar para meu editor
                  </button>
                </div>
              </div>
            ) : liveRequiresAuthGate && !user ? (
              <div className="flex-1 flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950">
                <div className="max-w-md w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center space-y-4 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 inline-flex items-center justify-center">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Esta sessão ao vivo exige conta Google
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      O criador restringiu este link para visitantes autenticados. Entre com sua conta Google para visualizar ou colaborar.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      disabled={isSigningIn}
                      className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isSigningIn ? 'Entrando...' : 'Entrar com Google'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLeaveGuestSession}
                      className="h-9 px-3.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              </div>
            ) : guestSessionPaused ? (
              <div className="flex-1 flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950">
                <div className="max-w-md w-full rounded-xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-neutral-900 p-6 text-center space-y-4 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 inline-flex items-center justify-center">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Visualização pausada pelo criador
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Assim que {liveSession?.ownerName || 'o criador'} retomar a sessão ao vivo, a página volta a aparecer automaticamente aqui.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGuestSession}
                    className="h-9 px-4 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Sair da sessão
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div
                  ref={splitContainerRef}
                  className={`flex-1 min-w-0 min-h-0 flex overflow-hidden relative ${
                    workspaceDims.previewSide === 'left' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {effectiveCanViewCode && (
                    <div
                      style={
                        showSplitPreviewPane
                          ? {width: `${splitPercent}%`, flexBasis: `${splitPercent}%`}
                          : undefined
                      }
                      className={`${
                        showSplitPreviewPane
                          ? 'h-full shrink-0 grow-0 overflow-hidden'
                          : 'flex-1 h-full overflow-hidden'
                      } min-w-0 min-h-0`}
                    >
                      <CodeEditor
                        webTabs={webTabs}
                        activeTab={activeTab}
                        html={html}
                        css={css}
                        js={js}
                        ts={ts}
                        react={react}
                        diagnostics={diagnostics}
                        typingSoundEnabled={soundSettings.enabled}
                        typingSoundVolume={soundSettings.volume}
                        syntaxTheme={syntaxTheme}
                        appTheme={theme}
                        shortcuts={shortcuts}
                        portugueseMode={codingInPortuguese}
                        allowGlobalFindShortcut={
                          !isSavedOpen &&
                          !isSettingsOpen &&
                          !isShortcutsOpen &&
                          !isTermsOpen &&
                          !isAuthModalOpen &&
                          !isLiveShareModalOpen &&
                          !lockModalState &&
                          page === 'editor'
                        }
                        isLocked={isActiveCodeLocked}
                        isFocusMode={isFocusMode}
                        isAiWorking={isAiLoading}
                        isAiWritingCode={
                          isAiLoading &&
                          aiAllowEdits &&
                          !isActiveCodeLocked &&
                          effectiveCanEditCode
                        }
                        aiWorkingStartedAt={aiRequestStartedAt}
                        aiStepLabel={
                          aiProgressSteps.find((step) => step.status === 'active')
                            ?.label ??
                          aiProgressSteps[aiProgressSteps.length - 1]?.label ??
                          null
                        }
                        aiStreamActiveLang={aiStreamState?.activeLang ?? null}
                        aiStreamCode={aiStreamState?.code ?? null}
                        onStopAi={handleStopAi}
                        onExitFocusMode={isFocusMode ? handleExitFocusMode : undefined}
                        onToggleLock={handleToggleActiveLock}
                        onTabChange={setActiveTab}
                        onRemoveWebTab={handleRemoveWebTab}
                        onRestoreWebTab={handleRestoreWebTab}
                        onChangeCode={handleChangeCode}
                        onFormatCode={handleFormatActiveCode}
                        canSplitHtml={canSplitHtml && !keepCssInHtml}
                        onSplitHtmlCode={handleSplitHtmlCode}
                        onSaveShortcut={() => void handleSaveSnippet()}
                        onRunShortcut={() => executeCode()}
                      />
                    </div>
                  )}

                  {showSplitPreviewPane && (
                    <>
                      {effectiveCanViewCode && (
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          aria-label="Redimensionar editor e visualização"
                          data-treks-cursor="col-resize"
                          data-tooltip="Redimensionar visualização"
                          onPointerDown={() => setIsDraggingSplit(true)}
                          onDoubleClick={() => setSplitPercent(50)}
                          className={`group relative w-1 shrink-0 cursor-col-resize touch-none flex items-center justify-center transition-colors select-none before:content-[''] before:absolute before:inset-y-0 before:-inset-x-1 ${
                            isDraggingSplit
                              ? 'bg-neutral-300 dark:bg-neutral-700'
                              : 'bg-neutral-200/80 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-0.5 h-6 rounded-full bg-neutral-400/70 dark:bg-neutral-500/70 group-hover:bg-neutral-700 dark:group-hover:bg-neutral-200 transition-colors"
                          />
                          {isDraggingSplit && (
                            <span className="treks-glass-popover pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 px-2.5 py-0.5 rounded-lg border text-neutral-900 dark:text-neutral-100 text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap">
                              Visualização {Math.round(100 - splitPercent)}%
                            </span>
                          )}
                        </div>
                      )}

                      <div className="anim-page-in flex-1 h-full min-w-0 min-h-0 relative overflow-hidden">
                        {isDraggingSplit && (
                          <div
                            data-treks-cursor="col-resize"
                            className="absolute inset-0 z-30 cursor-col-resize"
                          />
                        )}
                        <LivePreviewPane
                          title={title}
                          srcDoc={executedDoc}
                          runCounter={runCounter}
                          viewport={viewport}
                          consoleEntries={consoleEntries}
                          showConsole={showConsole}
                          iframeRef={previewIframeRef}
                          isFocusMode={isFocusMode}
                          visualEditActive={activeSplitVisualEdit}
                          isCodeLocked={isActiveCodeLocked && !effectiveCanVisualEdit}
                          canViewConsole={effectiveCanViewConsole}
                          hideClosePreviewButton={isGuestLiveSession && !effectiveCanViewCode}
                          selectedVisualElement={selectedVisualElement}
                          canUndoVisual={visualUndoStack.length > 0}
                          consoleShortcutLabel={formatShortcutText(shortcuts.toggleConsole)}
                          visualEditShortcutLabel={formatShortcutText(shortcuts.toggleVisualEdit)}
                          fullscreenShortcutLabel={formatShortcutText(shortcuts.toggleFullscreen)}
                          onRerun={() => executeCode(undefined, false)}
                          onExpandFullPage={() => executeCode(undefined, true)}
                          onExitFocusMode={isFocusMode ? handleExitFocusMode : undefined}
                          onCloseSplitPreview={handleCloseSplitPreview}
                          onChangeViewport={setViewport}
                          onToggleConsole={() => {
                            if (effectiveCanViewConsole) {
                              setShowConsole((prev) => !prev);
                            }
                          }}
                          onClearConsole={handleClearConsole}
                          dismissedRuntimeErrorId={dismissedRuntimeErrorId}
                          onDismissRuntimeError={handleDismissRuntimeError}
                          onToggleSplitVisualEdit={
                            isFocusMode || !effectiveCanVisualEdit
                              ? undefined
                              : handleToggleSplitVisualEdit
                          }
                          onSelectVisualPath={(path) => {
                            setShowConsole(false);
                            sendVisualCommand('select-path', {path});
                          }}
                          onStartVisualInlineEdit={(path) => {
                            sendVisualCommand('start-inline-edit', {path});
                          }}
                          onApplyVisualPatch={handleApplyVisualPatch}
                          onUndoVisualEdit={handleUndoVisualEdit}
                          onClearVisualSelection={() => {
                            setSelectedVisualElement(null);
                            sendVisualCommand('clear-selection');
                          }}
                          onInsertVisualElement={handleInsertVisualElement}
                          onDuplicateVisualElement={handleDuplicateVisualElement}
                          onMoveVisualElement={handleMoveVisualElement}
                          onDeleteVisualElement={handleDeleteVisualElement}
                          onConvertVisualLinkType={handleConvertVisualLinkType}
                          previewSide={workspaceDims.previewSide}
                          onSwapPreviewSide={handleSwapPreviewSide}
                        />
                      </div>
                    </>
                  )}
                </div>

                {!isFocusMode && effectiveCanViewCode && (
                  <AiCodePanel
                    isOpen={isAiOpen}
                    messages={aiMessages}
                    isLoading={isAiLoading}
                    workingStartedAt={aiRequestStartedAt}
                    streamingReply={aiStreamState?.reply ?? null}
                    progressSteps={aiProgressSteps}
                    allowEdits={aiAllowEdits}
                    modelPreference={aiModelPreference}
                    thinkingLevel={aiThinkingLevel}
                    completionSoundEnabled={aiCompletionSoundEnabled}
                    quickSuggestionsEnabled={aiQuickSuggestionsEnabled}
                    isCodeLocked={isActiveCodeLocked}
                    codingInPortuguese={codingInPortuguese}
                    webTabs={webTabs}
                    htmlLength={html.length}
                    cssLength={css.length}
                    jsLength={js.length}
                    tsLength={ts.length}
                    reactLength={react.length}
                    creditsLimit={userCredits.creditsLimit}
                    creditsUsed={userCredits.creditsUsed}
                    creditsRemaining={userCredits.creditsRemaining}
                    creditsResetAt={userCredits.resetAt}
                    forceDockedTrigger={aiForceDockedTrigger}
                    panelAction={aiPanelAction}
                    shortcuts={shortcuts}
                    voiceRecordTrigger={aiVoiceTrigger}
                    onClose={() => setIsAiOpen(false)}
                    onStopAi={handleStopAi}
                    onChangeAllowEdits={setAiAllowEdits}
                    onChangeModelPreference={setAiModelPreference}
                    onChangeThinkingLevel={setAiThinkingLevel}
                    onToggleCompletionSound={() =>
                      setAiCompletionSoundEnabled((prev) => !prev)
                    }
                    onClearConversation={handleClearAiConversation}
                    onSendPrompt={handleSendAiPrompt}
                    onApplyMessageEdit={handleApplyAiMessageEdit}
                    onUndoMessageEdit={handleUndoAiMessageEdit}
                  />
                )}
              </>
            )}
          </main>

      <SavedDrawer
        isOpen={isSavedOpen}
        user={user}
        isAuthReady={isAuthReady}
        isLoadingSnippets={isLoadingSnippets}
        isSigningIn={isSigningIn}
        snippets={snippets}
        activeSnippetId={activeSnippetId}
        onClose={() => setIsSavedOpen(false)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onSaveCurrent={() => void handleSaveSnippet()}
        onOpenSnippet={handleOpenSnippet}
        onDuplicateSnippet={(snippet) => void handleDuplicateSnippet(snippet)}
        onDownloadHtml={handleDownloadSnippet}
        onDownloadZip={(snippet) => void handleDownloadSnippetZip(snippet)}
        onToggleLockSnippet={(snippet) => handleOpenSnippetLockModal(snippet)}
        onDeleteSnippet={(id) => void handleDeleteSnippet(id)}
        onExportBackup={handleExportBackup}
        onImportBackup={(file) => void handleImportBackup(file)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        user={user}
        profileName={profileName}
        profilePhoto={profilePhoto}
        isSavingProfile={isSavingProfile}
        soundSettings={soundSettings}
        codingInPortuguese={codingInPortuguese}
        keepCssInHtml={keepCssInHtml}
        initialEditorLayout={initialEditorLayout}
        aiAllowEdits={aiAllowEdits}
        aiModelPreference={aiModelPreference}
        aiThinkingLevel={aiThinkingLevel}
        aiCompletionSoundEnabled={aiCompletionSoundEnabled}
        aiQuickSuggestionsEnabled={aiQuickSuggestionsEnabled}
        aiCreditsLimit={userCredits.creditsLimit}
        aiCreditsUsed={userCredits.creditsUsed}
        aiCreditsRemaining={userCredits.creditsRemaining}
        aiCreditsResetAt={userCredits.resetAt}
        theme={theme}
        syntaxTheme={syntaxTheme}
        userCursorSettings={userCursorSettings}
        scottCursorSettings={scottCursorSettings}
        shortcuts={shortcuts}
        onClose={() => setIsSettingsOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSignIn={() => {
          setIsSettingsOpen(false);
          void handleSignIn();
        }}
        onChangeSoundSettings={handleChangeSoundSettings}
        onChangeCodingInPortuguese={(next) => {
          setCodingInPortuguese(next);
          if (isLiveOwner && liveSession && user) {
            void updateLiveSessionSettings(
              liveSession.id,
              user.uid,
              profileName || 'Criador',
              {codingInPortuguese: next}
            );
          }
          showToast(
            next
              ? 'Modo português ativado'
              : 'Modo português desativado'
          );
        }}
        onChangeKeepCssInHtml={(next) => {
          setKeepCssInHtml(next);
          showToast(
            next
              ? 'CSS permanecerá dentro do HTML (sem separar automaticamente)'
              : 'Separação de HTML para CSS liberada novamente'
          );
        }}
        onChangeInitialEditorLayout={(next) => void handleChangeInitialEditorLayout(next)}
        onChangeAiAllowEdits={(next) => {
          setAiAllowEdits(next);
          showToast(
            next
              ? 'Treks AI: edição de código ativada'
              : 'Treks AI: modo conversa ativado'
          );
        }}
        onChangeAiModelPreference={(next) => {
          setAiModelPreference(next);
          const labels: Record<AiModelPreference, string> = {
            auto: 'Automático',
            hydrogen: 'Gemini 4 Hydrogen',
            lite: 'Gemini 3.5 Flash Lite',
          };
          showToast(`Modelo da IA: ${labels[next]}`);
        }}
        onChangeAiThinkingLevel={(next) => {
          setAiThinkingLevel(next);
          const labels: Record<AiThinkingLevel, string> = {
            LOW: 'Baixo',
            MEDIUM: 'Médio',
            HIGH: 'Alto',
            XHIGH: 'Máximo',
          };
          showToast(`Raciocínio da IA: ${labels[next]}`);
        }}
        onChangeAiCompletionSoundEnabled={(next) => {
          setAiCompletionSoundEnabled(next);
          showToast(
            next
              ? 'Som ao concluir tarefa ativado'
              : 'Som ao concluir tarefa desativado'
          );
        }}
        onChangeAiQuickSuggestionsEnabled={(next) => {
          setAiQuickSuggestionsEnabled(next);
          showToast(
            next
              ? 'Sugestões rápidas ativadas'
              : 'Sugestões rápidas desativadas'
          );
        }}
        onOpenAi={() => {
          setIsSavedOpen(false);
          setIsSettingsOpen(false);
          setIsAiOpen(true);
        }}
        onChangeTheme={setTheme}
        onChangeSyntaxTheme={setSyntaxTheme}
        onChangeUserCursorSettings={setUserCursorSettings}
        onChangeScottCursorSettings={setScottCursorSettings}
        onChangeShortcuts={setShortcuts}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        shortcuts={shortcuts}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        isSigningIn={isSigningIn}
        errorMessage={authError}
        onClose={() => {
          pendingSaveAfterAuthRef.current = false;
          setIsAuthModalOpen(false);
        }}
        onSignIn={() => void handleSignIn()}
      />

      <CodeLockModal
        isOpen={Boolean(lockModalState)}
        mode={lockModalState?.mode ?? 'lock'}
        targetTitle={lockModalState?.title ?? 'Sem título'}
        hasPassword={lockModalState?.hasPassword ?? false}
        storedPasswordHash={lockModalState?.storedPasswordHash ?? ''}
        unlockReason={lockModalState?.unlockReason ?? null}
        onClose={() => setLockModalState(null)}
        onConfirmLock={handleConfirmLockModal}
        onConfirmUnlock={handleConfirmUnlockModal}
      />

      <LiveShareModal
        isOpen={isLiveShareModalOpen}
        user={user}
        isSigningIn={isSigningIn}
        projectTitle={title}
        hostSession={isLiveOwner ? liveSession : null}
        guestSession={isGuestLiveSession ? liveSession : null}
        participants={liveParticipants}
        ownerSessions={ownerLiveSessions}
        isLoadingOwnerSessions={isLoadingOwnerSessions}
        isCreatingSession={isCreatingLiveSession}
        isUpdatingPermissions={isUpdatingLivePermissions}
        onClose={() => setIsLiveShareModalOpen(false)}
        onSignIn={() => void handleSignIn()}
        onStartLiveSession={handleStartLiveSession}
        onResumeOwnerSession={handleResumeOwnerSession}
        onUpdatePermissions={handleUpdateLivePermissions}
        onEndLiveSession={handleEndLiveSession}
        onJoinBySessionId={handleJoinBySessionId}
        onLeaveGuestSession={handleLeaveGuestSession}
      />
        </div>
      )}
        </>
      )}

      <TermsSecurityModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
      />

      {toastPresence.shouldRender && renderedToast && (
        <div
          role="status"
          aria-live="polite"
          className={`treks-glass-popover fixed bottom-4 right-4 z-50 px-3.5 py-2.5 rounded-xl border text-neutral-900 dark:text-neutral-100 text-xs font-medium ${
            toastPresence.state === 'closing' ? 'anim-toast-out' : 'anim-slide-up'
          }`}
        >
          {renderedToast}
        </div>
      )}
    </>
  );
}
