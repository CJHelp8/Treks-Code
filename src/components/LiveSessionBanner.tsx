import {useState} from 'react';
import {User} from 'firebase/auth';
import {
  Check,
  Copy,
  CopyPlus,
  LogIn,
  LogOut,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {buildLiveShareUrl, describeLivePermissions} from '../services/liveShare';
import {LiveParticipant, LiveSession} from '../types/snippet';

interface LiveSessionBannerProps {
  session: LiveSession;
  isOwner: boolean;
  user: User | null;
  participants: LiveParticipant[];
  isSyncing: boolean;
  onOpenShareModal: () => void;
  onTogglePause?: () => void;
  onSignInToEdit: () => void;
  onCloneToMyDraft: () => void;
  onLeaveOrEnd: () => void;
}

export function LiveSessionBanner({
  session,
  isOwner,
  user,
  participants,
  isSyncing,
  onOpenShareModal,
  onTogglePause,
  onSignInToEdit,
  onCloneToMyDraft,
  onLeaveOrEnd,
}: LiveSessionBannerProps) {
  const [copied, setCopied] = useState(false);

  const canAttemptEdit = session.canEditCode || session.canVisualEdit;
  const needsSignInForEdit = !isOwner && !user && canAttemptEdit && session.isActive;
  const permissionSummary = describeLivePermissions(session);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildLiveShareUrl(session.id));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="status"
      aria-label="Barra de sessão ao vivo"
      className={`anim-slide-down shrink-0 px-5 lg:px-6 py-1.5 border-b flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs ${
        session.isActive
          ? 'border-blue-200 dark:border-sky-900 bg-blue-50 dark:bg-sky-950 text-neutral-900 dark:text-neutral-100'
          : 'border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 text-neutral-900 dark:text-neutral-100'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-wrap">
        <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-sky-300 whitespace-nowrap">
          <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isOwner ? 'Ao vivo' : `Ao vivo de ${session.ownerName}`}</span>
        </span>

        <span aria-hidden="true" className="text-neutral-400">
          ·
        </span>

        <span className="inline-flex items-center gap-1 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-neutral-500 shrink-0" aria-hidden="true" />
          <span>{permissionSummary}</span>
        </span>

        {participants.length > 0 && (
          <>
            <span aria-hidden="true" className="text-neutral-400">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 tabular-nums whitespace-nowrap">
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{participants.length} conectado(s)</span>
            </span>
          </>
        )}

        <span aria-hidden="true" className="text-neutral-400">
          ·
        </span>
        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
          {isSyncing
            ? 'Sincronizando...'
            : session.lastEditedByName
            ? `Última atualização por ${session.lastEditedByName}`
            : 'Conectado em tempo real'}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
        {isOwner ? (
          <>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border border-blue-300 dark:border-sky-800 bg-white dark:bg-neutral-900 text-blue-800 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>Copiar link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenShareModal}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
              <span>Permissões</span>
            </button>

            {onTogglePause && (
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {session.isActive ? (
                  <>
                    <Pause className="w-3 h-3" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Retomar</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onLeaveOrEnd}
              className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-red-200 dark:border-red-900/60 bg-white dark:bg-neutral-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Encerrar</span>
            </button>
          </>
        ) : (
          <>
            {needsSignInForEdit && (
              <button
                type="button"
                onClick={onSignInToEdit}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-semibold rounded-md bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3 h-3" aria-hidden="true" />
                <span>Entrar com Google para editar</span>
              </button>
            )}

            {session.canExport && session.isActive && (
              <button
                type="button"
                onClick={onCloneToMyDraft}
                data-tooltip="Copiar para mim"
                className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <CopyPlus className="w-3 h-3" aria-hidden="true" />
                <span>Copiar para mim</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLeaveOrEnd}
              className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3 h-3" aria-hidden="true" />
              <span>Sair da sessão</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
