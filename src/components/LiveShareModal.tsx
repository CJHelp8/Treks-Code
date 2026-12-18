import {FormEvent, useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  KeyRound,
  Link2,
  LogIn,
  MousePointerClick,
  Pause,
  PencilLine,
  Play,
  Radio,
  ShieldCheck,
  Terminal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  LIVE_PERMISSION_PRESETS,
  buildLiveShareUrl,
  describeLivePermissions,
  detectLivePermissionPreset,
  extractLiveSessionIdFromInput,
} from '../services/liveShare';
import {
  LiveParticipant,
  LiveSession,
  LiveSessionPermissions,
  LiveSharePreset,
} from '../types/snippet';
import {Highlight} from '@animate-ui/react/primitives/effects/highlight';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';

interface LiveShareModalProps {
  isOpen: boolean;
  user: User | null;
  isSigningIn: boolean;
  projectTitle: string;
  hostSession: LiveSession | null;
  guestSession: LiveSession | null;
  participants: LiveParticipant[];
  ownerSessions: LiveSession[];
  isLoadingOwnerSessions: boolean;
  isCreatingSession: boolean;
  isUpdatingPermissions: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onStartLiveSession: (permissions: LiveSessionPermissions) => Promise<void>;
  onResumeOwnerSession: (session: LiveSession) => void;
  onUpdatePermissions: (
    sessionId: string,
    patch: Partial<LiveSessionPermissions> & {isActive?: boolean}
  ) => Promise<void>;
  onEndLiveSession: (sessionId: string) => Promise<void>;
  onJoinBySessionId: (sessionId: string) => void;
  onLeaveGuestSession: () => void;
}

const PRESET_CARDS: Array<{
  id: Exclude<LiveSharePreset, 'custom'>;
  title: string;
  description: string;
  Icon: typeof Eye;
}> = [
  {
    id: 'view-preview',
    title: 'Só visualizar a tela',
    description: 'Amigo vê a página ao vivo no computador, tablet ou celular (sem ver ou alterar o código).',
    Icon: Eye,
  },
  {
    id: 'view-code',
    title: 'Ver código e tela',
    description: 'Amigo acompanha HTML, CSS, JS, TS e React em modo somente leitura.',
    Icon: Code2,
  },
  {
    id: 'edit',
    title: 'Editar em tempo real',
    description: 'Amigo pode escrever no código e editar elementos na tela com você.',
    Icon: PencilLine,
  },
];

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function LiveShareModal({
  isOpen,
  user,
  isSigningIn,
  projectTitle,
  hostSession,
  guestSession,
  participants,
  ownerSessions,
  isLoadingOwnerSessions,
  isCreatingSession,
  isUpdatingPermissions,
  onClose,
  onSignIn,
  onStartLiveSession,
  onResumeOwnerSession,
  onUpdatePermissions,
  onEndLiveSession,
  onJoinBySessionId,
  onLeaveGuestSession,
}: LiveShareModalProps) {
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);
  const [modalMode, setModalMode] = useState<'host' | 'join'>('host');
  const [modeSwitchAnim, setModeSwitchAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);
  const prevModeRef = useRef<'host' | 'join'>('host');
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [draftPermissions, setDraftPermissions] = useState<LiveSessionPermissions>(
    LIVE_PERMISSION_PRESETS['view-preview']
  );
  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setJoinError(null);
    setCopiedType(null);
    setModeSwitchAnim(null);
    if (guestSession && !hostSession) {
      prevModeRef.current = 'join';
      setModalMode('join');
    } else {
      prevModeRef.current = 'host';
      setModalMode('host');
    }
  }, [isOpen, guestSession, hostSession]);

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  const handleSelectModalMode = (nextMode: 'host' | 'join') => {
    if (nextMode !== prevModeRef.current) {
      const kind = nextMode === 'join' ? 'next' : 'prev';
      setModeSwitchAnim((prev) => ({kind, parity: prev?.parity === 1 ? 0 : 1}));
      prevModeRef.current = nextMode;
    }
    setModalMode(nextMode);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  };

  const modeAnimClass = modeSwitchAnim
    ? modeSwitchAnim.kind === 'next'
      ? modeSwitchAnim.parity === 0
        ? 'anim-tab-next-a'
        : 'anim-tab-next-b'
      : modeSwitchAnim.parity === 0
      ? 'anim-tab-prev-a'
      : 'anim-tab-prev-b'
    : 'anim-content-in';

  const waterSweepClass = modeSwitchAnim
    ? modeSwitchAnim.kind === 'next'
      ? modeSwitchAnim.parity === 0
        ? 'anim-water-sweep-next-a'
        : 'anim-water-sweep-next-b'
      : modeSwitchAnim.parity === 0
      ? 'anim-water-sweep-prev-a'
      : 'anim-water-sweep-prev-b'
    : '';
  const activePermissions: LiveSessionPermissions = hostSession
    ? {
        canViewCode: hostSession.canViewCode,
        canEditCode: hostSession.canEditCode,
        canVisualEdit: hostSession.canVisualEdit,
        canViewConsole: hostSession.canViewConsole,
        canExport: hostSession.canExport,
        requireSignInToView: hostSession.requireSignInToView,
      }
    : draftPermissions;

  const activePreset = detectLivePermissionPreset(activePermissions);
  const shareUrl = hostSession ? buildLiveShareUrl(hostSession.id) : '';

  const applyPermissionChange = (next: LiveSessionPermissions) => {
    if (hostSession) {
      void onUpdatePermissions(hostSession.id, next);
    } else {
      setDraftPermissions(next);
    }
  };

  const handleSelectPreset = (presetId: Exclude<LiveSharePreset, 'custom'>) => {
    applyPermissionChange({...LIVE_PERMISSION_PRESETS[presetId]});
  };

  const handleTogglePermission = (key: keyof LiveSessionPermissions) => {
    const next: LiveSessionPermissions = {
      ...activePermissions,
      [key]: !activePermissions[key],
    };
    if (key === 'canEditCode' && next.canEditCode) {
      next.canViewCode = true;
    }
    if (key === 'canViewCode' && !next.canViewCode) {
      next.canEditCode = false;
    }
    applyPermissionChange(next);
  };

  const handleCopyText = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => {
        setCopiedType((prev) => (prev === type ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    const extracted = extractLiveSessionIdFromInput(joinInput);
    if (!extracted) {
      setJoinError('Cole um link válido (?live=...) ou o código da sessão.');
      return;
    }
    setJoinError(null);
    onJoinBySessionId(extracted);
    onClose();
  };

  const permissionToggles: Array<{
    key: keyof LiveSessionPermissions;
    label: string;
    description: string;
    Icon: typeof Code2;
  }> = [
    {
      key: 'canViewCode',
      label: 'Ver abas de código',
      description: 'Permite visualizar HTML, CSS, JavaScript, TS e React.',
      Icon: Code2,
    },
    {
      key: 'canEditCode',
      label: 'Editar código em tempo real',
      description: 'Seu amigo pode alterar o código e sincronizar ao vivo (exige conta Google).',
      Icon: PencilLine,
    },
    {
      key: 'canVisualEdit',
      label: 'Editar na visualização',
      description: 'Permite clicar nos elementos da página para ajustar textos, cores e posição.',
      Icon: MousePointerClick,
    },
    {
      key: 'canViewConsole',
      label: 'Abrir console de logs',
      description: 'Exibe erros e console.log da execução para seu amigo.',
      Icon: Terminal,
    },
    {
      key: 'canExport',
      label: 'Baixar e copiar projeto',
      description: 'Libera exportação em HTML/ZIP e cópia para o editor pessoal.',
      Icon: Download,
    },
    {
      key: 'requireSignInToView',
      label: 'Exigir conta Google para abrir',
      description: 'Bloqueia o link para visitantes sem login Google.',
      Icon: KeyRound,
    },
  ];

  const otherPreviousSessions = ownerSessions.filter(
    (item) => !hostSession || item.id !== hostSession.id
  );

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Visualização em tempo real e compartilhamento"
    >
      <div
        className={`treks-glass-backdrop fixed inset-0 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`treks-glass-surface relative z-10 w-full max-w-2xl max-h-[88dvh] flex flex-col border rounded-2xl overflow-hidden ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        <div className="treks-glass-subtle px-5 py-4 border-b flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-blue-500/12 dark:bg-sky-400/15 text-blue-700 dark:text-sky-300 border border-blue-400/25 dark:border-sky-400/25 inline-flex items-center justify-center shrink-0">
              <Radio className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                Visualização em tempo real
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                Compartilhe por link com as permissões que você escolher
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-tooltip="Fechar (Esc)"
            aria-label="Fechar"
            className="h-8 w-8 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center gap-2 shrink-0">
          <Highlight
            mode="parent"
            value={modalMode}
            onValueChange={(val) => {
              if (val === 'host' || val === 'join') {
                handleSelectModalMode(val);
              }
            }}
            containerClassName="treks-shuttle-track inline-flex items-center gap-1 p-1 rounded-xl border border-black/[0.06] dark:border-white/[0.08]"
            className="treks-shuttle-thumb rounded-lg"
            transition={{type: 'tween', ease: [0.35, 0.8, 0.5, 1], duration: 0.24}}
          >
            <button
              type="button"
              data-value="host"
              role="tab"
              aria-selected={modalMode === 'host'}
              onClick={() => handleSelectModalMode('host')}
              className={`treks-no-neon treks-shuttle-item px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                modalMode === 'host'
                  ? 'text-neutral-950 dark:text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Compartilhar meu projeto
            </button>
            <button
              type="button"
              data-value="join"
              role="tab"
              aria-selected={modalMode === 'join'}
              onClick={() => handleSelectModalMode('join')}
              className={`treks-no-neon treks-shuttle-item px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                modalMode === 'join'
                  ? 'text-neutral-950 dark:text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Entrar no link de um amigo
            </button>
          </Highlight>
        </div>

        <div
          ref={scrollBodyRef}
          className="relative flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 space-y-5"
        >
          {waterSweepClass && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 ${waterSweepClass} treks-liquid-wave`}
            />
          )}
          {modalMode === 'join' ? (
            <div key="live-join-panel" className={`${modeAnimClass} space-y-4`}>
              {guestSession && (
                <div className="rounded-lg border border-blue-200 dark:border-sky-900/70 bg-blue-50/70 dark:bg-sky-950/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      Conectado em: {guestSession.title}
                    </p>
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                      Dono: {guestSession.ownerName} · {describeLivePermissions(guestSession)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLeaveGuestSession();
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sair da sessão
                  </button>
                </div>
              )}

              <form onSubmit={handleJoinSubmit} className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Cole o link da sessão ou o código da sala
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={joinInput}
                      onChange={(e) => {
                        setJoinInput(e.target.value);
                        if (joinError) setJoinError(null);
                      }}
                      placeholder="https://.../?live=live-xxxx ou live-xxxx"
                      className="flex-1 min-w-0 h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-sky-500"
                    />
                    <button
                      type="submit"
                      className="h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Entrar ao vivo
                    </button>
                  </div>
                </label>

                {joinError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{joinError}</p>
                )}

                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Quando você entra na sessão de um amigo, seu rascunho pessoal fica guardado e volta intacto quando você sair da transmissão.
                </p>
              </form>
            </div>
          ) : (
            <div key="live-host-panel" className={`${modeAnimClass} space-y-5`}>
              {!user ? (
                <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      Entre com Google para criar seu link ao vivo
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      Assim só você controla quem pode visualizar, editar ou pausar o link do projeto "{projectTitle || 'Sem título'}".
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={isSigningIn}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSigningIn ? 'Entrando...' : 'Entrar com Google'}</span>
                  </button>
                </div>
              ) : null}

              {hostSession && (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {hostSession.isActive
                          ? 'Link ao vivo ativo'
                          : 'Link pausado no momento'}
                      </p>
                      <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                        {describeLivePermissions(hostSession)} ·{' '}
                        <span className="tabular-nums">
                          {participants.length} conectado(s)
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isUpdatingPermissions}
                        onClick={() =>
                          void onUpdatePermissions(hostSession.id, {
                            isActive: !hostSession.isActive,
                          })
                        }
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {hostSession.isActive ? (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pausar</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Retomar</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void onEndLiveSession(hostSession.id)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Encerrar</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                      <Link2
                        className="w-3.5 h-3.5 text-neutral-400 shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        aria-label="Link da sessão ao vivo"
                        className="flex-1 min-w-0 bg-transparent text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none truncate"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(shareUrl, 'link')}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {copiedType === 'link' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Link copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiar link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyText(hostSession.id, 'code')}
                        data-tooltip="Copiar código"
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {copiedType === 'code' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            <span>Código copiado</span>
                          </>
                        ) : (
                          <span>Copiar código</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Nível de permissão do link</span>
                  </span>
                  {activePreset === 'custom' && (
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      Personalizado
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PRESET_CARDS.map((card) => {
                    const Icon = card.Icon;
                    const selected = activePreset === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isUpdatingPermissions}
                        onClick={() => handleSelectPreset(card.id)}
                        className={`text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-60 ${
                          selected
                            ? 'border-blue-600 dark:border-sky-500 bg-blue-50/70 dark:bg-sky-950/35'
                            : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selected
                                ? 'text-blue-700 dark:text-sky-400'
                                : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            {card.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                          {card.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Permissões detalhadas (atualizam na hora)
                </p>

                <div className="divide-y divide-neutral-100 dark:divide-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800">
                  {permissionToggles.map((item) => {
                    const Icon = item.Icon;
                    const enabled = activePermissions[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40 cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Icon
                            className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="block text-xs font-medium text-neutral-900 dark:text-neutral-100">
                              {item.label}
                            </span>
                            <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">
                              {item.description}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          disabled={isUpdatingPermissions}
                          onClick={() => handleTogglePermission(item.key)}
                          className={`relative w-9 h-5 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                            enabled
                              ? 'bg-blue-600 dark:bg-sky-500'
                              : 'bg-neutral-300 dark:bg-neutral-700'
                          }`}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                              enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </label>
                    );
                  })}
                </div>
              </div>

              {hostSession && participants.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                    <span>Conectados agora ({participants.length})</span>
                  </p>
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800">
                    {participants.map((person) => (
                      <div
                        key={person.uid}
                        className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{backgroundColor: person.color}}
                            className="w-6 h-6 rounded-full text-[10px] font-bold text-white inline-flex items-center justify-center shrink-0"
                          >
                            {getInitials(person.displayName)}
                          </span>
                          <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {person.displayName}
                          </span>
                        </div>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                          {person.role === 'owner'
                            ? 'Criador'
                            : person.role === 'editor'
                            ? 'Editando'
                            : 'Visualizando'}
                          {' · '}
                          {person.activeTab.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!hostSession && user && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Qualquer alteração no código aparece ao vivo na tela de quem estiver com o link.
                  </p>
                  <button
                    type="button"
                    disabled={isCreatingSession}
                    onClick={() => void onStartLiveSession(draftPermissions)}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isCreatingSession
                        ? 'Gerando link...'
                        : 'Iniciar visualização ao vivo'}
                    </span>
                  </button>
                </div>
              )}

              {!hostSession && user && (isLoadingOwnerSessions || otherPreviousSessions.length > 0) && (
                <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-900">
                  <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Suas sessões ao vivo recentes
                  </p>
                  {isLoadingOwnerSessions ? (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Carregando sessões...
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800">
                      {otherPreviousSessions.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                              {describeLivePermissions(item)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onResumeOwnerSession(item)}
                              className="h-7 px-2.5 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                              Retomar
                            </button>
                            <button
                              type="button"
                              onClick={() => void onEndLiveSession(item.id)}
                              aria-label={`Encerrar sessão ${item.title}`}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
