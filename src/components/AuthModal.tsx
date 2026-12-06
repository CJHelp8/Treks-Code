import {LogIn, X} from 'lucide-react';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';

interface AuthModalProps {
  isOpen: boolean;
  isSigningIn: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSignIn: () => void;
}

export function AuthModal({
  isOpen,
  isSigningIn,
  errorMessage,
  onClose,
  onSignIn,
}: AuthModalProps) {
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Entrar na sua conta"
    >
      <div
        className={`fixed inset-0 bg-neutral-950/35 dark:bg-black/65 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full max-w-sm bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-lg ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        <div className="flex items-start justify-between gap-4 mb-3">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Entrar para salvar códigos
          </h2>
          <button
            type="button"
            onClick={onClose}
            data-tooltip="Fechar janela"
            aria-label="Fechar"
            className="h-8 w-8 inline-flex items-center justify-center -mr-1.5 -mt-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-5">
          Entre com sua conta Google para armazenar seus projetos apenas na sua conta e acessá-los de qualquer dispositivo.
        </p>

        {errorMessage && (
          <p className="text-xs text-red-600 dark:text-red-400 mb-4 leading-relaxed">
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            data-tooltip="Cancelar login"
            className="inline-flex items-center justify-center h-9 sm:h-auto px-3.5 sm:py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            data-tooltip="Entrar com sua conta Google"
            className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-auto px-3 sm:px-4 sm:py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 disabled:opacity-50 transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isSigningIn ? 'Entrando...' : 'Entrar com Google'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
