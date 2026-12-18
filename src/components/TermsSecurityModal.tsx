import {useEffect, useRef, useState} from 'react';
import {
  Code2,
  Database,
  Eye,
  FileText,
  KeyRound,
  Lock,
  Radio,
  ShieldCheck,
  X,
} from 'lucide-react';
import {Highlight} from '@animate-ui/react/primitives/effects/highlight';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';

type LegalTab = 'terms' | 'security' | 'privacy';

interface TermsSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TAB_ITEMS: Array<{
  id: LegalTab;
  label: string;
  Icon: typeof FileText;
}> = [
  {id: 'terms', label: 'Termos de Uso', Icon: FileText},
  {id: 'security', label: 'Segurança', Icon: ShieldCheck},
  {id: 'privacy', label: 'Privacidade', Icon: Lock},
];

export function TermsSecurityModal({isOpen, onClose}: TermsSecurityModalProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>('terms');
  const [tabSwitchAnim, setTabSwitchAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);
  const prevTabRef = useRef<LegalTab>('terms');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  const handleSelectTab = (nextTab: LegalTab) => {
    const order: LegalTab[] = ['terms', 'security', 'privacy'];
    if (nextTab !== prevTabRef.current) {
      const kind =
        order.indexOf(nextTab) >= order.indexOf(prevTabRef.current) ? 'next' : 'prev';
      setTabSwitchAnim((prev) => ({kind, parity: prev?.parity === 1 ? 0 : 1}));
      prevTabRef.current = nextTab;
    }
    setActiveTab(nextTab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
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

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-security-title"
    >
      <div
        className={`treks-glass-backdrop fixed inset-0 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`treks-glass-surface relative z-10 w-full max-w-2xl max-h-[88dvh] rounded-2xl border text-neutral-900 dark:text-neutral-100 flex flex-col overflow-hidden ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        <div className="treks-glass-subtle px-5 sm:px-6 pt-5 pb-4 border-b flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 inline-flex items-center justify-center shrink-0 mt-0.5">
              <Code2 className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="terms-security-title"
                className="text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100"
              >
                Treks Code
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Termos de uso · Segurança · Privacidade · Dezembro de 2026
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-tooltip="Fechar (Esc)"
            aria-label="Fechar termos de uso e segurança"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-2.5 border-b border-black/[0.07] dark:border-white/[0.08] shrink-0">
          <Highlight
            mode="parent"
            value={activeTab}
            onValueChange={(val) => {
              if (val === 'terms' || val === 'security' || val === 'privacy') {
                handleSelectTab(val);
              }
            }}
            containerClassName="treks-shuttle-track grid grid-cols-3 gap-1 p-1 rounded-xl border border-black/[0.06] dark:border-white/[0.08]"
            className="treks-shuttle-thumb rounded-lg"
            transition={{type: 'tween', ease: [0.35, 0.8, 0.5, 1], duration: 0.24}}
          >
            {TAB_ITEMS.map(({id, label, Icon}) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  data-value={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectTab(id)}
                  className={`treks-no-neon treks-shuttle-item inline-flex items-center justify-center gap-1.5 min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'text-neutral-950 dark:text-white'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </Highlight>
        </div>

        <div
          ref={scrollContainerRef}
          className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 sm:px-6 py-5 space-y-5 text-xs sm:text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300"
        >
          {waterSweepClass && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 ${waterSweepClass} treks-liquid-wave`}
            />
          )}
          {activeTab === 'terms' && (
            <div key="terms-panel" role="tabpanel" className={`${tabPanelAnimClass} space-y-5`}>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  01. Finalidade do Treks Code
                </h3>
                <p>
                  O Treks Code é um ambiente web para escrever, compilar, editar visualmente e compartilhar projetos em HTML, CSS, JavaScript, TypeScript e React diretamente no navegador, com suporte opcional ao modo de codificação em português.
                </p>
              </section>

              <div className="h-px bg-neutral-200/80 dark:bg-neutral-800" />

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  02. Autoria e responsabilidade pelo código
                </h3>
                <p>
                  Todo código escrito, importado, exportado ou compartilhado por você permanece sob sua autoria e responsabilidade. Ao utilizar o Treks Code, você concorda em não criar, armazenar ou transmitir páginas destinadas a golpes, captura indevida de credenciais, distribuição de código malicioso ou violação de direitos de terceiros.
                </p>
              </section>

              <div className="h-px bg-neutral-200/80 dark:bg-neutral-800" />

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  03. Transmissão Ao Vivo e permissões
                </h3>
                <p>
                  Ao gerar um link <strong>Ao vivo</strong>, você define o nível de acesso dos convidados (somente tela, leitura de código, edição em tempo real, console ou exportação). O criador pode alterar permissões, pausar ou encerrar a sessão a qualquer instante. No celular, convidados acessam apenas sessões configuradas para visualização exclusiva da tela.
                </p>
              </section>

              <div className="h-px bg-neutral-200/80 dark:bg-neutral-800" />

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  04. Recursos de Inteligência Artificial e disponibilidade
                </h3>
                <p>
                  O assistente Treks AI auxilia na geração e análise de código a partir de texto, imagens e áudio, sujeito a limites técnicos e cotas de uso justo para manter a estabilidade do serviço. O editor é fornecido no estado em que se encontra; recomendamos manter backups exportados em <span className="font-mono">.html</span>, <span className="font-mono">.zip</span> ou <span className="font-mono">.json</span> para projetos críticos.
                </p>
              </section>
            </div>
          )}

          {activeTab === 'security' && (
            <div key="security-panel" role="tabpanel" className={`${tabPanelAnimClass} space-y-4`}>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  <Eye className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Execução isolada em sandbox</span>
                </div>
                <p>
                  Cada pré-visualização e transmissão ao vivo executa o código HTML, CSS, JS, TypeScript e React dentro de um quadro isolado (<span className="font-mono">iframe sandbox</span>), separado da origem principal do site, impedindo acesso direto à sua sessão ou ao seu armazenamento local.
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  <Radio className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Regras de acesso no servidor e banco de dados</span>
                </div>
                <p>
                  Perfis e projetos salvos exigem conta Google com e-mail verificado e só podem ser lidos ou alterados pelo próprio dono. Nas sessões <strong>Ao vivo</strong>, as regras do banco de dados validam cada campo e bloqueiam gravações de convidados quando o acesso está pausado ou restrito à visualização.
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  <KeyRound className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Chaves protegidas, validação e cabeçalhos HTTP</span>
                </div>
                <p>
                  As credenciais da IA permanecem exclusivamente no servidor (nunca enviadas ao navegador), os envios passam por controle de taxa e validação de tamanho/formato, URLs inseguras em edição visual são bloqueadas e o servidor aplica cabeçalhos de proteção contra leitura indevida de tipo de arquivo e vazamento de origem.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div key="privacy-panel" role="tabpanel" className={`${tabPanelAnimClass} space-y-5`}>
              <section className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  <Database className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Dados armazenados localmente no dispositivo</span>
                </div>
                <p>
                  Para evitar perda de código em recarregamentos acidentais, o editor salva automaticamente no <span className="font-mono">localStorage</span> do seu navegador o rascunho atual, o tema claro/escuro, atalhos personalizados, preferências de cursor e o modo português.
                </p>
              </section>

              <div className="h-px bg-neutral-200/80 dark:bg-neutral-800" />

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Dados salvos na nuvem com conta Google
                </h3>
                <p>
                  Ao entrar com sua conta Google, armazenamos seu identificador, nome de exibição, e-mail, foto de perfil e os projetos que você salvar explicitamente. Nos links <strong>Ao vivo</strong>, apenas o título, código do projeto, permissões e nome de exibição dos participantes são compartilhados — seu e-mail nunca é exposto no link público.
                </p>
              </section>

              <div className="h-px bg-neutral-200/80 dark:bg-neutral-800" />

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Imagens, áudio e controle do usuário
                </h3>
                <p>
                  Gravações de voz no Treks AI só acontecem quando você aciona o botão de microfone e autoriza o navegador. Imagens e áudios anexados são enviados apenas durante a análise da sua solicitação. Você pode exportar ou excluir seus projetos e encerrar sessões ao vivo a qualquer momento.
                </p>
              </section>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Ao continuar utilizando o Treks Code, você concorda com estes termos.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
