export type WebTab = 'html' | 'css' | 'js' | 'ts' | 'react';

export type LanguageTab = WebTab;

export type AiThinkingLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export type AiModelPreference = 'auto' | 'hydrogen' | 'lite';

export type AiResolvedModelId = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

export interface AiProgressStep {
  id: string;
  label: string;
  status: 'done' | 'active';
}

export type AppPage = 'editor' | 'run';

export type InitialEditorLayout = 'code-only' | 'split' | 'triple';

export type ViewportMode = 'full' | 'tablet' | 'mobile';

export type SyntaxThemeId =
  | 'treks-auto'
  | 'monokai'
  | 'dracula'
  | 'github-light'
  | 'github-dark'
  | 'one-dark'
  | 'solarized-light';

export type ShortcutActionId =
  | 'newDraft'
  | 'save'
  | 'run'
  | 'exportHtml'
  | 'openSaved'
  | 'openSettings'
  | 'openShortcuts'
  | 'toggleAi'
  | 'toggleAiEditMode'
  | 'toggleAiVoiceRecord'
  | 'clearAiChat'
  | 'toggleAiFloating'
  | 'toggleAiMinimize'
  | 'aiSizeMin'
  | 'aiSizeDefault'
  | 'aiSizeWide'
  | 'aiSnapLeft'
  | 'aiSnapRight'
  | 'toggleSplitPreview'
  | 'toggleTripleLayout'
  | 'toggleConsole'
  | 'dismissRuntimeError'
  | 'toggleFullscreen'
  | 'toggleVisualEdit'
  | 'toggleTheme'
  | 'tabHtml'
  | 'tabCss'
  | 'tabJs'
  | 'tabTs'
  | 'tabReact'
  | 'nextTab'
  | 'prevTab'
  | 'formatCode'
  | 'splitHtml'
  | 'toggleLock'
  | 'autocomplete'
  | 'find'
  | 'replace';

export type AiPanelActionType =
  | 'toggle-floating'
  | 'toggle-minimize'
  | 'size-min'
  | 'size-default'
  | 'size-wide'
  | 'snap-left'
  | 'snap-right';

export interface KeyBinding {
  key: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
}

export type ShortcutMap = Record<ShortcutActionId, KeyBinding>;

export interface Snippet {
  id: string;
  ownerId?: string;
  title: string;
  mode?: 'web' | 'python';
  webTabs?: WebTab[];
  html: string;
  css: string;
  js: string;
  ts?: string;
  react?: string;
  python?: string;
  isLocked?: boolean;
  lockPasswordHash?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  initialEditorLayout?: InitialEditorLayout;
}

export interface UserCreditsState {
  creditsLimit: number;
  creditsUsed: number;
  creditsRemaining: number;
  lastPromptChars?: number;
  windowStartedAt?: number;
  resetAt?: number;
}

export interface SoundSettings {
  enabled: boolean;
  volume: number;
}

export type UserCursorNameMode = 'custom' | 'profile' | 'hidden';

export type UserCursorEffect = 'none' | 'tilt' | 'trail' | 'magnetic-glow';

export interface UserCursorSettings {
  enabled: boolean;
  nameMode: UserCursorNameMode;
  customName: string;
  color: string;
  size: number;
  smoothing: number;
  speed: number;
  tiltStrength: number;
  pressScale: number;
  effect: UserCursorEffect;
}

export interface ScottCursorSettings {
  enabled: boolean;
  name: string;
  color: string;
  size: number;
  smoothing: number;
  speed: number;
  tiltStrength: number;
  pressScale: number;
  effect: UserCursorEffect;
}

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error' | 'info';
  message: string;
  timestamp: string;
}

export type LiveSharePreset = 'view-preview' | 'view-code' | 'edit' | 'custom';

export interface LiveSessionPermissions {
  canViewCode: boolean;
  canEditCode: boolean;
  canVisualEdit: boolean;
  canViewConsole: boolean;
  canExport: boolean;
  requireSignInToView: boolean;
}

export interface LiveSession extends LiveSessionPermissions {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  webTabs: WebTab[];
  html: string;
  css: string;
  js: string;
  ts: string;
  react: string;
  codingInPortuguese: boolean;
  isActive: boolean;
  lastEditedByUid: string;
  lastEditedByName: string;
  createdAt: number;
  updatedAt: number;
}

export interface LiveParticipant {
  uid: string;
  displayName: string;
  color: string;
  role: 'owner' | 'editor' | 'viewer';
  activeTab: WebTab;
  joinedAt: number;
  lastSeenAt: number;
}
