export interface PtCompletionSeed {
  label: string;
  target: string;
  detail: string;
  insertText?: string;
  boost?: number;
}

export function normalizePtKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function stripPtAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const PT_HTML_TAG_MAP: Record<string, string> = {
  caixa: 'div',
  bloco: 'div',
  divisao: 'div',
  trecho: 'span',
  pedaco: 'span',
  paragrafo: 'p',
  texto: 'p',
  titulo: 'h1',
  titulo1: 'h1',
  titulo2: 'h2',
  subtitulo: 'h2',
  titulo3: 'h3',
  titulo4: 'h4',
  titulo5: 'h5',
  titulo6: 'h6',
  botao: 'button',
  ancora: 'a',
  ligacao: 'a',
  imagem: 'img',
  foto: 'img',
  entrada: 'input',
  campo: 'input',
  rotulo: 'label',
  etiqueta: 'label',
  formulario: 'form',
  areatexto: 'textarea',
  caixatexto: 'textarea',
  'area-texto': 'textarea',
  selecao: 'select',
  escolher: 'select',
  opcao: 'option',
  lista: 'ul',
  'lista-ordenada': 'ol',
  'lista-numerada': 'ol',
  listaordenada: 'ol',
  item: 'li',
  'item-lista': 'li',
  principal: 'main',
  cabecalho: 'header',
  topo: 'header',
  navegacao: 'nav',
  secao: 'section',
  artigo: 'article',
  lateral: 'aside',
  rodape: 'footer',
  negrito: 'strong',
  forte: 'strong',
  enfase: 'em',
  italico: 'em',
  sublinhado: 'u',
  codigo: 'code',
  preformatado: 'pre',
  quebra: 'br',
  'quebra-linha': 'br',
  quebralinha: 'br',
  linha: 'hr',
  divisor: 'hr',
  tabela: 'table',
  'cabecalho-tabela': 'thead',
  'corpo-tabela': 'tbody',
  'linha-tabela': 'tr',
  'celula-cabecalho': 'th',
  celula: 'td',
  tela: 'canvas',
  pintura: 'canvas',
  video: 'video',
  audio: 'audio',
  som: 'audio',
  'quadro-embutido': 'iframe',
  dialogo: 'dialog',
  modal: 'dialog',
  detalhes: 'details',
  resumo: 'summary',
  estilo: 'style',
  roteiro: 'script',
  programa: 'script',
  vinculo: 'link',
  metadado: 'meta',
  'titulo-pagina': 'title',
  cabeca: 'head',
  corpo: 'body',
  citacao: 'blockquote',
  figura: 'figure',
  legenda: 'figcaption',
  progresso: 'progress',
  'barra-progresso': 'progress',
};

const PT_HTML_ATTR_MAP: Record<string, string> = {
  classe: 'class',
  identificador: 'id',
  estilo: 'style',
  dica: 'title',
  titulo: 'title',
  oculto: 'hidden',
  escondido: 'hidden',
  tipo: 'type',
  marcador: 'placeholder',
  'texto-guia': 'placeholder',
  'dica-campo': 'placeholder',
  valor: 'value',
  nome: 'name',
  obrigatorio: 'required',
  desabilitado: 'disabled',
  desativado: 'disabled',
  'somente-leitura': 'readonly',
  marcado: 'checked',
  selecionado: 'selected',
  origem: 'src',
  fonte: 'src',
  caminho: 'src',
  destino: 'href',
  endereco: 'href',
  alvo: 'target',
  relacao: 'rel',
  alternativo: 'alt',
  descricao: 'alt',
  largura: 'width',
  altura: 'height',
  minimo: 'min',
  maximo: 'max',
  passo: 'step',
  linhas: 'rows',
  colunas: 'cols',
  acao: 'action',
  metodo: 'method',
  para: 'for',
  controles: 'controls',
  'reproduzir-auto': 'autoplay',
  repetir: 'loop',
  mudo: 'muted',
  'sem-som': 'muted',
  carregamento: 'loading',
  'ao-clicar': 'onclick',
  aoclicar: 'onclick',
  'ao-digitar': 'oninput',
  aodigitar: 'oninput',
  'ao-mudar': 'onchange',
  aomudar: 'onchange',
  'ao-enviar': 'onsubmit',
  aoenviar: 'onsubmit',
  'ao-passar': 'onmouseover',
  aberto: 'open',
  idioma: 'lang',
};

const PT_HTML_ATTR_VALUE_MAP: Record<string, Record<string, string>> = {
  type: {
    texto: 'text',
    botao: 'button',
    enviar: 'submit',
    limpar: 'reset',
    reiniciar: 'reset',
    senha: 'password',
    numero: 'number',
    caixaselecao: 'checkbox',
    'caixa-selecao': 'checkbox',
    marcar: 'checkbox',
    escolha: 'radio',
    unico: 'radio',
    data: 'date',
    faixa: 'range',
    controle: 'range',
    cor: 'color',
    arquivo: 'file',
    busca: 'search',
    pesquisa: 'search',
    oculto: 'hidden',
    escondido: 'hidden',
    email: 'email',
  },
  target: {
    'nova-aba': '_blank',
    '_nova-aba': '_blank',
    'mesma-aba': '_self',
    '_mesma-aba': '_self',
  },
  loading: {
    preguicoso: 'lazy',
    'sob-demanda': 'lazy',
    imediato: 'eager',
  },
  method: {
    enviar: 'post',
    buscar: 'get',
  },
};

const PT_CSS_AT_RULES: Record<string, string> = {
  midia: 'media',
  quadros: 'keyframes',
  animacao: 'keyframes',
  importar: 'import',
  suporta: 'supports',
  camada: 'layer',
  'fonte-externa': 'font-face',
  pagina: 'page',
};

const PT_CSS_PSEUDOS: Record<string, string> = {
  'ao-passar': 'hover',
  aopassar: 'hover',
  passar: 'hover',
  sobre: 'hover',
  foco: 'focus',
  focado: 'focus',
  'foco-visivel': 'focus-visible',
  ativo: 'active',
  pressionado: 'active',
  raiz: 'root',
  'primeiro-filho': 'first-child',
  'ultimo-filho': 'last-child',
  'enesimo-filho': 'nth-child',
  nao: 'not',
  marcado: 'checked',
  desabilitado: 'disabled',
  desativado: 'disabled',
  antes: 'before',
  depois: 'after',
  marcador: 'placeholder',
};

const PT_CSS_PROPERTIES: Record<string, string> = {
  exibicao: 'display',
  mostrar: 'display',
  posicao: 'position',
  flexivel: 'flex',
  'direcao-flex': 'flex-direction',
  'quebra-flex': 'flex-wrap',
  'justificar-conteudo': 'justify-content',
  'alinhar-principal': 'justify-content',
  'alinhar-itens': 'align-items',
  'alinhar-cruzado': 'align-items',
  'alinhar-conteudo': 'align-content',
  'alinhar-proprio': 'align-self',
  espaco: 'gap',
  espacamento: 'gap',
  vao: 'gap',
  'espaco-linha': 'row-gap',
  'espaco-coluna': 'column-gap',
  grade: 'grid',
  'colunas-grade': 'grid-template-columns',
  'grade-colunas': 'grid-template-columns',
  'linhas-grade': 'grid-template-rows',
  'grade-linhas': 'grid-template-rows',
  'alinhar-lugar': 'place-items',
  largura: 'width',
  altura: 'height',
  'largura-min': 'min-width',
  'largura-minima': 'min-width',
  'largura-max': 'max-width',
  'largura-maxima': 'max-width',
  'altura-min': 'min-height',
  'altura-minima': 'min-height',
  'altura-max': 'max-height',
  'altura-maxima': 'max-height',
  margem: 'margin',
  'margem-topo': 'margin-top',
  'margem-superior': 'margin-top',
  'margem-direita': 'margin-right',
  'margem-baixo': 'margin-bottom',
  'margem-inferior': 'margin-bottom',
  'margem-esquerda': 'margin-left',
  preenchimento: 'padding',
  'espaco-interno': 'padding',
  recuo: 'padding',
  'preenchimento-topo': 'padding-top',
  'preenchimento-superior': 'padding-top',
  'preenchimento-direita': 'padding-right',
  'preenchimento-baixo': 'padding-bottom',
  'preenchimento-inferior': 'padding-bottom',
  'preenchimento-esquerda': 'padding-left',
  cor: 'color',
  fundo: 'background',
  'cor-fundo': 'background-color',
  'cor-de-fundo': 'background-color',
  'imagem-fundo': 'background-image',
  'imagem-de-fundo': 'background-image',
  'tamanho-fundo': 'background-size',
  'posicao-fundo': 'background-position',
  'repetir-fundo': 'background-repeat',
  fonte: 'font-family',
  'familia-fonte': 'font-family',
  'tamanho-fonte': 'font-size',
  'tamanho-da-fonte': 'font-size',
  'peso-fonte': 'font-weight',
  'espessura-fonte': 'font-weight',
  'estilo-fonte': 'font-style',
  'altura-linha': 'line-height',
  'espaco-letras': 'letter-spacing',
  'alinhar-texto': 'text-align',
  'alinhamento-texto': 'text-align',
  'decoracao-texto': 'text-decoration',
  'transformar-texto': 'text-transform',
  'espaco-branco': 'white-space',
  borda: 'border',
  'raio-borda': 'border-radius',
  'borda-arredondada': 'border-radius',
  arredondamento: 'border-radius',
  'cor-borda': 'border-color',
  'largura-borda': 'border-width',
  'espessura-borda': 'border-width',
  'estilo-borda': 'border-style',
  'borda-topo': 'border-top',
  'borda-superior': 'border-top',
  'borda-baixo': 'border-bottom',
  'borda-inferior': 'border-bottom',
  'borda-esquerda': 'border-left',
  'borda-direita': 'border-right',
  contorno: 'outline',
  sombra: 'box-shadow',
  'sombra-caixa': 'box-shadow',
  'sombra-texto': 'text-shadow',
  'tamanho-caixa': 'box-sizing',
  'modelo-caixa': 'box-sizing',
  opacidade: 'opacity',
  transparencia: 'opacity',
  transbordar: 'overflow',
  excesso: 'overflow',
  'transbordar-x': 'overflow-x',
  'transbordar-y': 'overflow-y',
  cursor: 'cursor',
  ponteiro: 'cursor',
  camada: 'z-index',
  'ordem-z': 'z-index',
  'indice-z': 'z-index',
  topo: 'top',
  superior: 'top',
  direita: 'right',
  baixo: 'bottom',
  inferior: 'bottom',
  esquerda: 'left',
  deslocamento: 'inset',
  transformar: 'transform',
  transicao: 'transition',
  'atraso-transicao': 'transition-delay',
  'duracao-transicao': 'transition-duration',
  animacao: 'animation',
  'atraso-animacao': 'animation-delay',
  'duracao-animacao': 'animation-duration',
  filtro: 'filter',
  'filtro-fundo': 'backdrop-filter',
  'ajuste-objeto': 'object-fit',
  proporcao: 'aspect-ratio',
  'eventos-ponteiro': 'pointer-events',
  'selecao-usuario': 'user-select',
  visibilidade: 'visibility',
  'estilo-lista': 'list-style',
  'comportamento-rolagem': 'scroll-behavior',
  'cor-destaque': 'accent-color',
  conteudo: 'content',
  flutuar: 'float',
};

const PT_CSS_VALUES: Record<string, string> = {
  flexivel: 'flex',
  grade: 'grid',
  bloco: 'block',
  'em-linha': 'inline',
  'bloco-em-linha': 'inline-block',
  'flex-em-linha': 'inline-flex',
  nenhum: 'none',
  nada: 'none',
  sem: 'none',
  oculto: 'hidden',
  escondido: 'hidden',
  visivel: 'visible',
  relativo: 'relative',
  absoluto: 'absolute',
  fixo: 'fixed',
  grudento: 'sticky',
  estatico: 'static',
  centro: 'center',
  centralizado: 'center',
  esquerda: 'left',
  direita: 'right',
  justificado: 'justify',
  inicio: 'flex-start',
  fim: 'flex-end',
  'espaco-entre': 'space-between',
  entre: 'space-between',
  'espaco-ao-redor': 'space-around',
  'ao-redor': 'space-around',
  'espaco-igual': 'space-evenly',
  uniforme: 'space-evenly',
  esticar: 'stretch',
  coluna: 'column',
  linha: 'row',
  'coluna-reversa': 'column-reverse',
  'linha-reversa': 'row-reverse',
  quebrar: 'wrap',
  'nao-quebrar': 'nowrap',
  mao: 'pointer',
  maozinha: 'pointer',
  clicavel: 'pointer',
  padrao: 'default',
  proibido: 'not-allowed',
  texto: 'text',
  negrito: 'bold',
  italico: 'italic',
  sublinhado: 'underline',
  riscado: 'line-through',
  maiusculas: 'uppercase',
  minusculas: 'lowercase',
  capitalizar: 'capitalize',
  solido: 'solid',
  solida: 'solid',
  tracejado: 'dashed',
  tracejada: 'dashed',
  pontilhado: 'dotted',
  pontilhada: 'dotted',
  tudo: 'all',
  rolagem: 'scroll',
  rolar: 'scroll',
  cobrir: 'cover',
  conter: 'contain',
  preencher: 'fill',
  'caixa-borda': 'border-box',
  'caixa-conteudo': 'content-box',
  herdar: 'inherit',
  inicial: 'initial',
  'cor-atual': 'currentColor',
  'pre-quebra': 'pre-wrap',
  // Portuguese CSS colors
  vermelho: 'red',
  azul: 'blue',
  verde: 'green',
  amarelo: 'yellow',
  preto: 'black',
  branco: 'white',
  cinza: 'gray',
  'cinza-claro': 'lightgray',
  'cinza-escuro': 'darkgray',
  'azul-claro': 'lightblue',
  'azul-escuro': 'darkblue',
  'verde-claro': 'lightgreen',
  'verde-escuro': 'darkgreen',
  'vermelho-escuro': 'darkred',
  roxo: 'purple',
  violeta: 'violet',
  laranja: 'orange',
  rosa: 'pink',
  ciano: 'cyan',
  marrom: 'brown',
  dourado: 'gold',
  prata: 'silver',
  transparente: 'transparent',
  bege: 'beige',
  coral: 'coral',
  indigo: 'indigo',
  lima: 'lime',
  magenta: 'magenta',
  oliva: 'olive',
  turquesa: 'turquoise',
};

const PT_CSS_FUNCTIONS: Record<string, string> = {
  variavel: 'var',
  calcular: 'calc',
  limitar: 'clamp',
  'gradiente-linear': 'linear-gradient',
  'gradiente-radial': 'radial-gradient',
  desfoque: 'blur',
  brilho: 'brightness',
  contraste: 'contrast',
  escala: 'scale',
  girar: 'rotate',
  mover: 'translate',
  moverx: 'translateX',
  movery: 'translateY',
  minimo: 'min',
  maximo: 'max',
};

const PT_JS_KEYWORD_MAP: Record<string, string> = {
  constante: 'const',
  variavel: 'let',
  funcao: 'function',
  assincrona: 'async',
  assincrono: 'async',
  aguardar: 'await',
  se: 'if',
  senao: 'else',
  enquanto: 'while',
  faca: 'do',
  para: 'for',
  retornar: 'return',
  devolver: 'return',
  parar: 'break',
  interromper: 'break',
  continuar: 'continue',
  escolha: 'switch',
  caso: 'case',
  padrao: 'default',
  tentar: 'try',
  capturar: 'catch',
  finalmente: 'finally',
  lancar: 'throw',
  novo: 'new',
  nova: 'new',
  classe: 'class',
  estende: 'extends',
  este: 'this',
  estatico: 'static',
  tipode: 'typeof',
  tipoDe: 'typeof',
  instanciade: 'instanceof',
  instanciaDe: 'instanceof',
  deletar: 'delete',
  apagar: 'delete',
  importar: 'import',
  exportar: 'export',
};

const PT_JS_CONSTANT_MAP: Record<string, string> = {
  verdadeiro: 'true',
  verdade: 'true',
  falso: 'false',
  nulo: 'null',
  indefinido: 'undefined',
  Infinito: 'Infinity',
  NaoNumero: 'NaN',
};

const PT_JS_GLOBAL_MAP: Record<string, string> = {
  mostrar: 'console.log',
  exibir: 'console.log',
  escrever: 'console.log',
  imprimir: 'console.log',
  avisar: 'console.warn',
  mostrarErro: 'console.error',
  documento: 'document',
  janela: 'window',
  Matematica: 'Math',
  Lista: 'Array',
  Objeto: 'Object',
  Texto: 'String',
  Numero: 'Number',
  Booleano: 'Boolean',
  Data: 'Date',
  Promessa: 'Promise',
  Conjunto: 'Set',
  Mapa: 'Map',
  armazenamentoLocal: 'localStorage',
  armazenamentoSessao: 'sessionStorage',
  buscar: 'fetch',
  alerta: 'alert',
  confirmar: 'confirm',
  perguntar: 'prompt',
  esperar: 'setTimeout',
  agendar: 'setTimeout',
  repetir: 'setInterval',
  aCada: 'setInterval',
  pararEspera: 'clearTimeout',
  cancelarAgendamento: 'clearTimeout',
  pararRepeticao: 'clearInterval',
  cancelarRepeticao: 'clearInterval',
  proximoQuadro: 'requestAnimationFrame',
  paraInteiro: 'parseInt',
  paraDecimal: 'parseFloat',
  ehNaN: 'isNaN',
  ehFinito: 'isFinite',
};

// Build accent-normalized lookup tables for case-sensitive JS words so both
// `Matematica` and `Matemática` or `Numero` and `Número` resolve seamlessly.
const PT_JS_KEYWORD_NORMALIZED = new Map<string, string>(
  Object.entries(PT_JS_KEYWORD_MAP).map(([k, v]) => [stripPtAccents(k), v])
);
const PT_JS_CONSTANT_NORMALIZED = new Map<string, string>(
  Object.entries(PT_JS_CONSTANT_MAP).map(([k, v]) => [stripPtAccents(k), v])
);
const PT_JS_GLOBAL_NORMALIZED = new Map<string, string>(
  Object.entries(PT_JS_GLOBAL_MAP).map(([k, v]) => [stripPtAccents(k), v])
);

const PT_JS_MEMBER_MAP: Record<string, string> = {
  selecionar: 'querySelector',
  selecionarTodos: 'querySelectorAll',
  obterPorId: 'getElementById',
  pegarPorId: 'getElementById',
  criarElemento: 'createElement',
  adicionarEvento: 'addEventListener',
  ouvir: 'addEventListener',
  removerEvento: 'removeEventListener',
  corpo: 'body',
  cabeca: 'head',
  titulo: 'title',
  conteudoTexto: 'textContent',
  textoInterno: 'innerText',
  htmlInterno: 'innerHTML',
  valor: 'value',
  classes: 'classList',
  listaClasses: 'classList',
  estilo: 'style',
  adicionar: 'add',
  remover: 'remove',
  alternar: 'toggle',
  contem: 'contains',
  definirAtributo: 'setAttribute',
  obterAtributo: 'getAttribute',
  pegarAtributo: 'getAttribute',
  removerAtributo: 'removeAttribute',
  adicionarFilho: 'appendChild',
  anexar: 'appendChild',
  anexarElementos: 'append',
  elementoPai: 'parentElement',
  filhos: 'children',
  focar: 'focus',
  desfocar: 'blur',
  clicar: 'click',
  prevenirPadrao: 'preventDefault',
  alvo: 'target',
  tecla: 'key',
  codigo: 'code',
  marcado: 'checked',
  desabilitado: 'disabled',
  // style properties
  cor: 'color',
  corFundo: 'backgroundColor',
  corDeFundo: 'backgroundColor',
  fundo: 'background',
  exibicao: 'display',
  largura: 'width',
  altura: 'height',
  opacidade: 'opacity',
  transformacao: 'transform',
  transicao: 'transition',
  borda: 'border',
  raioBorda: 'borderRadius',
  margem: 'margin',
  preenchimento: 'padding',
  tamanhoFonte: 'fontSize',
  visibilidade: 'visibility',
  posicao: 'position',
  // console
  registrar: 'log',
  escrever: 'log',
  mostrar: 'log',
  avisar: 'warn',
  erro: 'error',
  informar: 'info',
  tabela: 'table',
  limpar: 'clear',
  // array & string
  tamanho: 'length',
  comprimento: 'length',
  empurrar: 'push',
  inserir: 'push',
  tirarUltimo: 'pop',
  removerUltimo: 'pop',
  tirarPrimeiro: 'shift',
  mapear: 'map',
  filtrar: 'filter',
  paraCada: 'forEach',
  encontrar: 'find',
  encontrarIndice: 'findIndex',
  reduzir: 'reduce',
  algum: 'some',
  todos: 'every',
  inclui: 'includes',
  indiceDe: 'indexOf',
  juntar: 'join',
  dividir: 'split',
  fatiar: 'slice',
  emendar: 'splice',
  ordenar: 'sort',
  inverter: 'reverse',
  aparar: 'trim',
  substituir: 'replace',
  substituirTodos: 'replaceAll',
  minusculas: 'toLowerCase',
  paraMinusculas: 'toLowerCase',
  maiusculas: 'toUpperCase',
  paraMaiusculas: 'toUpperCase',
  comecaCom: 'startsWith',
  terminaCom: 'endsWith',
  repetirTexto: 'repeat',
  fixarCasas: 'toFixed',
  de: 'from',
  ehLista: 'isArray',
  // Math
  arredondarBaixo: 'floor',
  piso: 'floor',
  arredondarCima: 'ceil',
  teto: 'ceil',
  arredondar: 'round',
  aleatorio: 'random',
  maximo: 'max',
  minimo: 'min',
  absoluto: 'abs',
  potencia: 'pow',
  raiz: 'sqrt',
  raizQuadrada: 'sqrt',
  seno: 'sin',
  cosseno: 'cos',
  // JSON / Object / Storage / Promise
  analisar: 'parse',
  lerJson: 'parse',
  paraTexto: 'stringify',
  paraJson: 'stringify',
  chaves: 'keys',
  valores: 'values',
  entradas: 'entries',
  atribuir: 'assign',
  pegarItem: 'getItem',
  obterItem: 'getItem',
  salvarItem: 'setItem',
  definirItem: 'setItem',
  removerItem: 'removeItem',
  entao: 'then',
  capturar: 'catch',
  finalmente: 'finally',
};

const PT_JS_MEMBER_NORMALIZED = new Map<string, string>(
  Object.entries(PT_JS_MEMBER_MAP).map(([k, v]) => [stripPtAccents(k), v])
);

const PT_JS_EVENTS: Record<string, string> = {
  clique: 'click',
  duploclique: 'dblclick',
  entrada: 'input',
  digitacao: 'input',
  mudanca: 'change',
  alteracao: 'change',
  envio: 'submit',
  enviar: 'submit',
  teclabaixo: 'keydown',
  teclacima: 'keyup',
  carregar: 'load',
  conteudocarregado: 'DOMContentLoaded',
  domcarregado: 'DOMContentLoaded',
  passarmouse: 'mouseenter',
  mouseentrar: 'mouseenter',
  sairmouse: 'mouseleave',
  mousesair: 'mouseleave',
  movermouse: 'mousemove',
  foco: 'focus',
  desfoque: 'blur',
  rolagem: 'scroll',
  rolar: 'scroll',
  redimensionar: 'resize',
};

export const PT_JS_KEYWORD_SET = new Set<string>(Object.keys(PT_JS_KEYWORD_MAP));
export const PT_JS_CONSTANT_SET = new Set<string>(Object.keys(PT_JS_CONSTANT_MAP));
export const PT_JS_GLOBAL_SET = new Set<string>(Object.keys(PT_JS_GLOBAL_MAP));
export const PT_CSS_VALUE_KEYWORD_SET = new Set<string>([
  ...Object.keys(PT_CSS_VALUES),
  'suave',
  'macio',
]);

export function isPtJsKeyword(word: string): boolean {
  return PT_JS_KEYWORD_NORMALIZED.has(stripPtAccents(word));
}

export function isPtJsConstant(word: string): boolean {
  return PT_JS_CONSTANT_NORMALIZED.has(stripPtAccents(word));
}

export function isPtJsGlobal(word: string): boolean {
  return PT_JS_GLOBAL_NORMALIZED.has(stripPtAccents(word));
}

export function isPtCssValueKeyword(word: string): boolean {
  const norm = normalizePtKey(word);
  return PT_CSS_VALUE_KEYWORD_SET.has(norm);
}

export function resolvePtCssPropToEnglish(propName: string): string {
  const norm = normalizePtKey(propName);
  return PT_CSS_PROPERTIES[norm] ?? norm;
}

export function resolvePtHtmlAttrToEnglish(attrName: string): string {
  const norm = normalizePtKey(attrName);
  return PT_HTML_ATTR_MAP[norm] ?? norm;
}

export function resolvePtHtmlTagToEnglish(tagName: string): string {
  const norm = normalizePtKey(tagName);
  return PT_HTML_TAG_MAP[norm] ?? norm;
}

export function resolvePtJsReceiverToEnglish(receiverName: string): string {
  const clean = stripPtAccents(receiverName);
  if (clean === 'classes' || clean === 'listaClasses') return 'classList';
  if (clean === 'estilo') return 'style';
  return PT_JS_GLOBAL_NORMALIZED.get(clean) ?? receiverName;
}

// ---------- Safe Translators (preserving strings, comments & line breaks) ----------

function isLatinLetter(ch: string): boolean {
  return /[a-zA-Z\u00C0-\u024F]/.test(ch);
}

function isIdentStartChar(ch: string): boolean {
  return /[a-zA-Z\u00C0-\u024F_$]/.test(ch);
}

function isIdentPartChar(ch: string): boolean {
  return /[a-zA-Z\u00C0-\u024F0-9_$]/.test(ch);
}

function translateCssSelectorChunk(selectorText: string, insideKeyframes: boolean): string {
  // Replace @at-rules, ::pseudo-elements, :pseudo-classes, and bare tag names
  // while leaving .classNames, #idNames, [attrs], and strings untouched.
  let out = '';
  let i = 0;

  while (i < selectorText.length) {
    const ch = selectorText[i];

    // Quoted attribute values inside selectors like [tipo="texto"]
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < selectorText.length) {
        if (selectorText[j] === '\\') {
          j += 2;
          continue;
        }
        if (selectorText[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      out += selectorText.slice(i, j);
      i = j;
      continue;
    }

    // Comment
    if (ch === '/' && selectorText[i + 1] === '*') {
      const close = selectorText.indexOf('*/', i + 2);
      const end = close === -1 ? selectorText.length : close + 2;
      out += selectorText.slice(i, end);
      i = end;
      continue;
    }

    // @at-rule
    if (ch === '@') {
      let j = i + 1;
      while (j < selectorText.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(selectorText[j])) {
        j += 1;
      }
      const rawRule = selectorText.slice(i + 1, j);
      const mapped = PT_CSS_AT_RULES[normalizePtKey(rawRule)] ?? rawRule;
      out += '@' + mapped;
      i = j;
      continue;
    }

    // .class or #id -> keep verbatim
    if (ch === '.' || ch === '#') {
      let j = i + 1;
      while (j < selectorText.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(selectorText[j])) {
        j += 1;
      }
      out += selectorText.slice(i, j);
      i = j;
      continue;
    }

    // :pseudo or ::pseudo
    if (ch === ':') {
      const prefix = selectorText[i + 1] === ':' ? '::' : ':';
      let j = i + prefix.length;
      while (j < selectorText.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(selectorText[j])) {
        j += 1;
      }
      const rawPseudo = selectorText.slice(i + prefix.length, j);
      const mapped = PT_CSS_PSEUDOS[normalizePtKey(rawPseudo)] ?? rawPseudo;
      out += prefix + mapped;
      i = j;
      continue;
    }

    // Attribute selector [classe="..."] or [tipo="..."]
    if (ch === '[') {
      let j = i + 1;
      while (j < selectorText.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(selectorText[j])) {
        j += 1;
      }
      const rawAttr = selectorText.slice(i + 1, j);
      const mappedAttr = PT_HTML_ATTR_MAP[normalizePtKey(rawAttr)] ?? rawAttr;
      out += '[' + mappedAttr;
      i = j;
      continue;
    }

    // Identifier: could be bare tag selector OR inside @media (...) feature like (largura-max: 768px)
    if (isLatinLetter(ch)) {
      let j = i + 1;
      while (j < selectorText.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(selectorText[j])) {
        j += 1;
      }
      const word = selectorText.slice(i, j);
      const norm = normalizePtKey(word);

      // Check if followed by `:` inside parentheses (e.g. `@midia (largura-max: 700px)`)
      let lookAhead = j;
      while (
        lookAhead < selectorText.length &&
        (selectorText[lookAhead] === ' ' || selectorText[lookAhead] === '\t')
      ) {
        lookAhead += 1;
      }

      if (selectorText[lookAhead] === ':') {
        out += PT_CSS_PROPERTIES[norm] ?? word;
      } else if (insideKeyframes && (norm === 'de' || norm === 'inicio')) {
        out += 'from';
      } else if (insideKeyframes && (norm === 'para' || norm === 'fim')) {
        out += 'to';
      } else {
        out += PT_HTML_TAG_MAP[norm] ?? word;
      }
      i = j;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function translateCssValueChunk(rawValue: string, englishProp: string): string {
  let out = '';
  let i = 0;

  while (i < rawValue.length) {
    const ch = rawValue[i];

    // Quoted strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < rawValue.length) {
        if (rawValue[j] === '\\') {
          j += 2;
          continue;
        }
        if (rawValue[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      out += rawValue.slice(i, j);
      i = j;
      continue;
    }

    // Comments inside values
    if (ch === '/' && rawValue[i + 1] === '*') {
      const close = rawValue.indexOf('*/', i + 2);
      const end = close === -1 ? rawValue.length : close + 2;
      out += rawValue.slice(i, end);
      i = end;
      continue;
    }

    // !importante -> !important
    if (ch === '!') {
      let j = i + 1;
      while (j < rawValue.length && /[a-zA-Z\u00C0-\u024F-]/.test(rawValue[j])) j += 1;
      const bangWord = rawValue.slice(i + 1, j);
      if (normalizePtKey(bangWord) === 'importante') {
        out += '!important';
      } else {
        out += rawValue.slice(i, j);
      }
      i = j;
      continue;
    }

    // Custom property reference --meu-valor stays untouched
    if (ch === '-' && rawValue[i + 1] === '-') {
      let j = i + 2;
      while (j < rawValue.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(rawValue[j])) j += 1;
      out += rawValue.slice(i, j);
      i = j;
      continue;
    }

    // Numbers & units (e.g., 10px, 1.5rem, 100%)
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < rawValue.length && /[0-9.a-zA-Z%]/.test(rawValue[j])) j += 1;
      out += rawValue.slice(i, j);
      i = j;
      continue;
    }

    // Word or function name
    if (isLatinLetter(ch)) {
      let j = i + 1;
      while (j < rawValue.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(rawValue[j])) j += 1;
      const word = rawValue.slice(i, j);
      const norm = normalizePtKey(word);

      // Keep url(...) argument untouched
      if (norm === 'url' && rawValue[j] === '(') {
        let depth = 1;
        let k = j + 1;
        while (k < rawValue.length && depth > 0) {
          if (rawValue[k] === '(') depth += 1;
          else if (rawValue[k] === ')') depth -= 1;
          k += 1;
        }
        out += rawValue.slice(i, k);
        i = k;
        continue;
      }

      if (rawValue[j] === '(') {
        out += PT_CSS_FUNCTIONS[norm] ?? word;
        i = j;
        continue;
      }

      if (norm === 'suave' || norm === 'macio') {
        out += englishProp === 'scroll-behavior' ? 'smooth' : 'ease';
        i = j;
        continue;
      }

      if (englishProp === 'animation' || englishProp === 'animation-name') {
        // Only translate known easing/keyword tokens; keep user @keyframes names intact
        const mapped = PT_CSS_VALUES[norm];
        out += mapped ?? word;
        i = j;
        continue;
      }

      out += PT_CSS_VALUES[norm] ?? word;
      i = j;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

export function translatePortugueseCss(css: string): string {
  if (!css) return css;

  let out = '';
  let i = 0;
  const blockStack: {isAtContainer: boolean; isKeyframes: boolean}[] = [];

  const isInsideDeclarationBlock = () =>
    blockStack.length > 0 && !blockStack[blockStack.length - 1].isAtContainer;
  const isInsideKeyframesBlock = () =>
    blockStack.length > 0 && blockStack[blockStack.length - 1].isKeyframes;

  let lastSelectorBuffer = '';

  while (i < css.length) {
    // Expecting selectors or @rules when outside declaration block
    if (!isInsideDeclarationBlock()) {
      const segStart = i;
      while (i < css.length && css[i] !== '{' && css[i] !== '}') {
        if (css[i] === '/' && css[i + 1] === '*') {
          const close = css.indexOf('*/', i + 2);
          i = close === -1 ? css.length : close + 2;
          continue;
        }
        if (css[i] === '"' || css[i] === "'") {
          const q = css[i];
          i += 1;
          while (i < css.length) {
            if (css[i] === '\\') {
              i += 2;
              continue;
            }
            if (css[i] === q) {
              i += 1;
              break;
            }
            i += 1;
          }
          continue;
        }
        if (css[i] === ';' && blockStack.length === 0) {
          i += 1;
          break;
        }
        i += 1;
      }

      const rawHeader = css.slice(segStart, i);
      const translatedHeader = translateCssSelectorChunk(rawHeader, isInsideKeyframesBlock());
      out += translatedHeader;
      lastSelectorBuffer = translatedHeader.trim();

      if (i < css.length && css[i] === '{') {
        out += '{';
        const lowerHeader = lastSelectorBuffer.toLowerCase();
        const isKeyframes = /^@(?:keyframes|quadros|animacao|-webkit-keyframes)\b/.test(
          lowerHeader
        );
        const isAtContainer =
          isKeyframes ||
          /^@(?:media|supports|layer|container|document)\b/.test(lowerHeader);
        blockStack.push({isAtContainer, isKeyframes});
        i += 1;
      } else if (i < css.length && css[i] === '}') {
        out += '}';
        blockStack.pop();
        i += 1;
      }
      continue;
    }

    // Inside declaration block `{ prop: value; ... }`
    let inValue = false;
    let currentEnglishProp = '';

    while (i < css.length) {
      const ch = css[i];

      if (ch === '}') {
        out += '}';
        blockStack.pop();
        i += 1;
        break;
      }

      // Comment
      if (ch === '/' && css[i + 1] === '*') {
        const close = css.indexOf('*/', i + 2);
        const end = close === -1 ? css.length : close + 2;
        out += css.slice(i, end);
        i = end;
        continue;
      }

      if (ch === ';') {
        out += ';';
        inValue = false;
        currentEnglishProp = '';
        i += 1;
        continue;
      }

      if (!inValue) {
        if (ch === ':') {
          out += ':';
          inValue = true;
          i += 1;
          continue;
        }
        // Custom property `--var` stays untouched
        if (ch === '-' && css[i + 1] === '-') {
          let j = i + 2;
          while (j < css.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(css[j])) j += 1;
          const customProp = css.slice(i, j);
          out += customProp;
          currentEnglishProp = customProp;
          i = j;
          continue;
        }
        // Property name
        if (isLatinLetter(ch) || ch === '-') {
          let j = i + 1;
          while (j < css.length && /[a-zA-Z\u00C0-\u024F0-9_-]/.test(css[j])) j += 1;
          const rawProp = css.slice(i, j);
          const mapped = PT_CSS_PROPERTIES[normalizePtKey(rawProp)] ?? rawProp;
          out += mapped;
          currentEnglishProp = mapped.toLowerCase();
          i = j;
          continue;
        }
        out += ch;
        i += 1;
      } else {
        // Read until `;`, `}`, or `\n` inside comments? No, read declaration value up to `;` or `}`
        const valStart = i;
        while (i < css.length && css[i] !== ';' && css[i] !== '}') {
          if (css[i] === '/' && css[i + 1] === '*') {
            const close = css.indexOf('*/', i + 2);
            i = close === -1 ? css.length : close + 2;
            continue;
          }
          if (css[i] === '"' || css[i] === "'") {
            const q = css[i];
            i += 1;
            while (i < css.length) {
              if (css[i] === '\\') {
                i += 2;
                continue;
              }
              if (css[i] === q) {
                i += 1;
                break;
              }
              i += 1;
            }
            continue;
          }
          i += 1;
        }
        const rawVal = css.slice(valStart, i);
        out += translateCssValueChunk(rawVal, currentEnglishProp);
      }
    }
  }

  return out;
}

function collectPtUserDeclarations(js: string): Set<string> {
  const declared = new Set<string>();
  const patterns = [
    /\b(?:constante|variavel|var|const|let|funcao|function\*?|classe|class)\s+([a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$]*)/g,
  ];
  for (const regex of patterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(js)) !== null) {
      declared.add(stripPtAccents(m[1]));
    }
  }
  // Function params
  const fnParamRegex =
    /\b(?:funcao|function)\s*\*?\s*(?:[a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$]*)?\s*\(([^()]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = fnParamRegex.exec(js)) !== null) {
    for (const part of m[1].split(',')) {
      const cleaned = part.split('=')[0].replace(/[{}[\].\s]/g, '');
      if (cleaned) declared.add(stripPtAccents(cleaned));
    }
  }
  return declared;
}

function translateEventNameString(quoted: string): string {
  if (quoted.length < 2) return quoted;
  const quote = quoted[0];
  const inner = quoted.slice(1, -1);
  const mapped = PT_JS_EVENTS[normalizePtKey(inner)];
  return mapped ? `${quote}${mapped}${quote}` : quoted;
}

function translateSelectorString(quoted: string, tagOnly: boolean): string {
  if (quoted.length < 2) return quoted;
  const quote = quoted[0];
  const inner = quoted.slice(1, -1);
  if (tagOnly) {
    const mapped = PT_HTML_TAG_MAP[normalizePtKey(inner)];
    return mapped ? `${quote}${mapped}${quote}` : quoted;
  }
  const translated = translateCssSelectorChunk(inner, false);
  return `${quote}${translated}${quote}`;
}

export function translatePortugueseJs(js: string): string {
  if (!js) return js;

  const userDeclared = collectPtUserDeclarations(js);
  let out = '';
  let i = 0;
  let prevSignificant = '';
  let recentCallName = '';
  let callParenDepth = 0;
  let expectingForHeader = false;
  let forParenDepth = 0;
  let forSawDeclarationOrVar = false;

  while (i < js.length) {
    const ch = js[i];

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      out += ch;
      i += 1;
      continue;
    }

    // Line comment
    if (ch === '/' && js[i + 1] === '/') {
      const nl = js.indexOf('\n', i + 2);
      const end = nl === -1 ? js.length : nl;
      out += js.slice(i, end);
      i = end;
      continue;
    }

    // Block comment
    if (ch === '/' && js[i + 1] === '*') {
      const close = js.indexOf('*/', i + 2);
      const end = close === -1 ? js.length : close + 2;
      out += js.slice(i, end);
      i = end;
      continue;
    }

    // Quoted strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < js.length) {
        if (js[j] === '\\') {
          j += 2;
          continue;
        }
        if (js[j] === quote) {
          j += 1;
          break;
        }
        if (js[j] === '\n') break;
        j += 1;
      }
      let strToken = js.slice(i, j);
      if (callParenDepth === 1 && prevSignificant === '(') {
        if (
          recentCallName === 'addEventListener' ||
          recentCallName === 'removeEventListener'
        ) {
          strToken = translateEventNameString(strToken);
        } else if (recentCallName === 'createElement') {
          strToken = translateSelectorString(strToken, true);
        } else if (
          recentCallName === 'querySelector' ||
          recentCallName === 'querySelectorAll'
        ) {
          strToken = translateSelectorString(strToken, false);
        }
      }
      out += strToken;
      i = j;
      prevSignificant = 'string';
      continue;
    }

    // Template literal (recursively translate ${...} expressions)
    if (ch === '`') {
      out += '`';
      let j = i + 1;
      while (j < js.length) {
        if (js[j] === '\\') {
          out += js.slice(j, j + 2);
          j += 2;
          continue;
        }
        if (js[j] === '$' && js[j + 1] === '{') {
          out += '${';
          j += 2;
          const exprStart = j;
          let depth = 1;
          while (j < js.length && depth > 0) {
            const inner = js[j];
            if (inner === '\\') {
              j += 2;
              continue;
            }
            if (inner === '"' || inner === "'" || inner === '`') {
              const q = inner;
              j += 1;
              while (j < js.length) {
                if (js[j] === '\\') {
                  j += 2;
                  continue;
                }
                if (js[j] === q) {
                  j += 1;
                  break;
                }
                j += 1;
              }
              continue;
            }
            if (inner === '{') depth += 1;
            else if (inner === '}') depth -= 1;
            if (depth > 0) j += 1;
          }
          out += translatePortugueseJs(js.slice(exprStart, j));
          if (j < js.length && js[j] === '}') {
            out += '}';
            j += 1;
          }
          continue;
        }
        if (js[j] === '`') {
          out += '`';
          j += 1;
          break;
        }
        out += js[j];
        j += 1;
      }
      i = j;
      prevSignificant = 'string';
      continue;
    }

    // Regex literal heuristic
    if (
      ch === '/' &&
      js[i + 1] !== '/' &&
      js[i + 1] !== '*' &&
      (prevSignificant === '' ||
        '=([,:!&|?{};+-*%^~<>'.includes(prevSignificant) ||
        prevSignificant === 'return' ||
        prevSignificant === 'typeof')
    ) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < js.length) {
        const c = js[j];
        if (c === '\n') break;
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          j += 1;
          while (j < js.length && /[gimsuy]/.test(js[j])) j += 1;
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed) {
        out += js.slice(i, j);
        i = j;
        prevSignificant = 'regex';
        continue;
      }
    }

    // Track parens for special call strings & `for (... de/em ...)` headers
    if (ch === '(') {
      if (expectingForHeader && forParenDepth === 0) {
        forParenDepth = 1;
        forSawDeclarationOrVar = false;
      } else if (forParenDepth > 0) {
        forParenDepth += 1;
      }
      if (recentCallName && callParenDepth === 0) {
        callParenDepth = 1;
      } else if (callParenDepth > 0) {
        callParenDepth += 1;
      }
      expectingForHeader = false;
      out += '(';
      i += 1;
      prevSignificant = '(';
      continue;
    }

    if (ch === ')') {
      if (forParenDepth > 0) {
        forParenDepth -= 1;
        if (forParenDepth === 0) forSawDeclarationOrVar = false;
      }
      if (callParenDepth > 0) {
        callParenDepth -= 1;
        if (callParenDepth === 0) recentCallName = '';
      }
      out += ')';
      i += 1;
      prevSignificant = ')';
      continue;
    }

    // Identifier / keyword
    if (isIdentStartChar(ch)) {
      let j = i + 1;
      while (j < js.length && isIdentPartChar(js[j])) j += 1;
      const rawWord = js.slice(i, j);
      const unaccented = stripPtAccents(rawWord);

      let k = j;
      while (k < js.length && (js[k] === ' ' || js[k] === '\t')) k += 1;
      const followedByParen = js[k] === '(';

      let mappedWord = rawWord;

      if (prevSignificant === '.') {
        if (unaccented === 'texto' && followedByParen) {
          mappedWord = 'text';
        } else if (unaccented === 'texto') {
          mappedWord = 'textContent';
        } else {
          mappedWord = PT_JS_MEMBER_NORMALIZED.get(unaccented) ?? rawWord;
        }
        if (followedByParen) {
          recentCallName = mappedWord;
          callParenDepth = 0;
        }
      } else {
        // Check contextual `for (constante x de lista)` / `for (variavel k em obj)`
        if (
          forParenDepth === 1 &&
          forSawDeclarationOrVar &&
          (unaccented === 'de' || unaccented === 'em')
        ) {
          mappedWord = unaccented === 'de' ? 'of' : 'in';
          forSawDeclarationOrVar = false;
        } else if (PT_JS_KEYWORD_NORMALIZED.has(unaccented)) {
          mappedWord = PT_JS_KEYWORD_NORMALIZED.get(unaccented)!;
        } else if (PT_JS_CONSTANT_NORMALIZED.has(unaccented)) {
          mappedWord = PT_JS_CONSTANT_NORMALIZED.get(unaccented)!;
        } else if (
          PT_JS_GLOBAL_NORMALIZED.has(unaccented) &&
          !userDeclared.has(unaccented)
        ) {
          mappedWord = PT_JS_GLOBAL_NORMALIZED.get(unaccented)!;
        }

        if (mappedWord === 'for') {
          expectingForHeader = true;
        } else {
          expectingForHeader = false;
        }

        if (forParenDepth === 1) {
          if (
            mappedWord !== 'const' &&
            mappedWord !== 'let' &&
            mappedWord !== 'var' &&
            mappedWord !== 'of' &&
            mappedWord !== 'in'
          ) {
            forSawDeclarationOrVar = true;
          } else if (mappedWord === 'of' || mappedWord === 'in') {
            forSawDeclarationOrVar = false;
          }
        }

        if (followedByParen) {
          recentCallName = mappedWord;
          callParenDepth = 0;
        } else if (!['(', ',', ';'].includes(prevSignificant)) {
          recentCallName = '';
        }
      }

      out += mappedWord;
      i = j;
      prevSignificant = mappedWord;
      continue;
    }

    if (ch === ';' && forParenDepth === 1) {
      forSawDeclarationOrVar = false;
    }

    if (js.startsWith('?.', i)) {
      out += '?.';
      i += 2;
      prevSignificant = '.';
      continue;
    }

    out += ch;
    prevSignificant = ch;
    i += 1;
  }

  return out;
}

function translateHtmlOpeningTagAttrs(rawAttrPart: string): string {
  let out = '';
  let i = 0;

  while (i < rawAttrPart.length) {
    const ch = rawAttrPart[i];

    if (/\s/.test(ch)) {
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '/' || ch === '>') {
      out += ch;
      i += 1;
      continue;
    }

    // Attribute name
    if (isLatinLetter(ch) || ch === '_' || ch === ':' || ch === '@') {
      let j = i + 1;
      while (j < rawAttrPart.length && /[a-zA-Z\u00C0-\u024F0-9_.:-]/.test(rawAttrPart[j])) {
        j += 1;
      }
      const rawAttr = rawAttrPart.slice(i, j);
      const normAttr = normalizePtKey(rawAttr);
      const englishAttr = PT_HTML_ATTR_MAP[normAttr] ?? rawAttr;
      out += englishAttr;
      i = j;

      // Preserve whitespace before '='
      while (i < rawAttrPart.length && /\s/.test(rawAttrPart[i])) {
        out += rawAttrPart[i];
        i += 1;
      }

      if (rawAttrPart[i] === '=') {
        out += '=';
        i += 1;
        while (i < rawAttrPart.length && /\s/.test(rawAttrPart[i])) {
          out += rawAttrPart[i];
          i += 1;
        }
        const quote = rawAttrPart[i];
        if (quote === '"' || quote === "'") {
          let vEnd = i + 1;
          while (vEnd < rawAttrPart.length && rawAttrPart[vEnd] !== quote) {
            vEnd += 1;
          }
          const rawVal = rawAttrPart.slice(i + 1, vEnd);
          let translatedVal = rawVal;

          const valueMap = PT_HTML_ATTR_VALUE_MAP[englishAttr.toLowerCase()];
          if (valueMap) {
            const mapped = valueMap[normalizePtKey(rawVal.trim())];
            if (mapped) translatedVal = mapped;
          } else if (englishAttr.toLowerCase() === 'style') {
            translatedVal = translateCssValueChunkForInlineStyle(rawVal);
          } else if (englishAttr.toLowerCase().startsWith('on')) {
            translatedVal = translatePortugueseJs(rawVal);
          }

          out += quote + translatedVal;
          if (vEnd < rawAttrPart.length && rawAttrPart[vEnd] === quote) {
            out += quote;
            i = vEnd + 1;
          } else {
            i = vEnd;
          }
        }
      }
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function translateCssValueChunkForInlineStyle(styleText: string): string {
  const decls = styleText.split(';');
  return decls
    .map((decl) => {
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) return decl;
      const rawProp = decl.slice(0, colonIdx);
      const trimmedProp = rawProp.trim();
      const englishProp = PT_CSS_PROPERTIES[normalizePtKey(trimmedProp)] ?? trimmedProp;
      const mappedProp = rawProp.replace(trimmedProp, englishProp);
      const rawVal = decl.slice(colonIdx + 1);
      return `${mappedProp}:${translateCssValueChunk(rawVal, englishProp.toLowerCase())}`;
    })
    .join(';');
}

export function translatePortugueseHtml(html: string): string {
  if (!html) return html;

  let out = '';
  let i = 0;

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      out += html.slice(i);
      break;
    }

    out += html.slice(i, lt);

    // HTML comment <!-- ... -->
    if (html.startsWith('<!--', lt)) {
      const close = html.indexOf('-->', lt + 4);
      const end = close === -1 ? html.length : close + 3;
      out += html.slice(lt, end);
      i = end;
      continue;
    }

    // <!DOCTYPE ...>
    if (/^<!doctype/i.test(html.slice(lt, lt + 10))) {
      const gt = html.indexOf('>', lt);
      const end = gt === -1 ? html.length : gt + 1;
      out += html.slice(lt, end);
      i = end;
      continue;
    }

    const isClosing = html[lt + 1] === '/';
    const nameStart = lt + (isClosing ? 2 : 1);
    let nameEnd = nameStart;
    while (nameEnd < html.length && /[a-zA-Z\u00C0-\u024F0-9:-]/.test(html[nameEnd])) {
      nameEnd += 1;
    }

    if (nameEnd === nameStart) {
      out += '<';
      i = lt + 1;
      continue;
    }

    const rawTag = html.slice(nameStart, nameEnd);
    const englishTag = PT_HTML_TAG_MAP[normalizePtKey(rawTag)] ?? rawTag;
    const lowerEnglishTag = englishTag.toLowerCase();

    // Scan until tag end `>` respecting quotes
    let j = nameEnd;
    let inQuote: '"' | "'" | null = null;
    while (j < html.length) {
      const ch = html[j];
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
        j += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQuote = ch;
        j += 1;
        continue;
      }
      if (ch === '>') {
        j += 1;
        break;
      }
      j += 1;
    }

    const restOfTag = html.slice(nameEnd, j);
    const selfClosing = /\/\s*>$/.test(restOfTag);
    const translatedRest = isClosing ? restOfTag : translateHtmlOpeningTagAttrs(restOfTag);

    out += (isClosing ? '</' : '<') + englishTag + translatedRest;

    // Embedded <estilo>/<style> or <roteiro>/<script>
    if (
      !isClosing &&
      !selfClosing &&
      (lowerEnglishTag === 'style' || lowerEnglishTag === 'script')
    ) {
      const rawTagEscaped = rawTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const closePattern = new RegExp(
        `</(?:${rawTagEscaped}|${lowerEnglishTag})\\s*>`,
        'i'
      );
      const closeMatch = closePattern.exec(html.slice(j));
      const contentEnd = closeMatch ? j + closeMatch.index : html.length;
      const innerCode = html.slice(j, contentEnd);
      out +=
        lowerEnglishTag === 'style'
          ? translatePortugueseCss(innerCode)
          : translatePortugueseJs(innerCode);
      if (closeMatch) {
        out += `</${lowerEnglishTag}>`;
        i = contentEnd + closeMatch[0].length;
      } else {
        i = contentEnd;
      }
      continue;
    }

    i = j;
  }

  return out;
}

export function translatePortugueseCode(
  html: string,
  css: string,
  js: string
): {html: string; css: string; js: string} {
  return {
    html: translatePortugueseHtml(html),
    css: translatePortugueseCss(css),
    js: translatePortugueseJs(js),
  };
}

// ---------- Autocomplete Seeds for Portuguese Mode ----------

export const PT_HTML_TAG_SEEDS: PtCompletionSeed[] = [
  {label: 'caixa', target: 'div', detail: 'Equivale a <div> (bloco contêiner)', insertText: '<caixa>$0</caixa>', boost: 22},
  {label: 'trecho', target: 'span', detail: 'Equivale a <span> (em linha)', insertText: '<trecho>$0</trecho>', boost: 17},
  {label: 'parágrafo', target: 'p', detail: 'Equivale a <p> (parágrafo)', insertText: '<parágrafo>$0</parágrafo>', boost: 20},
  {label: 'título', target: 'h1', detail: 'Equivale a <h1> (título principal)', insertText: '<título>$0</título>', boost: 21},
  {label: 'subtítulo', target: 'h2', detail: 'Equivale a <h2> (subtítulo)', insertText: '<subtítulo>$0</subtítulo>', boost: 18},
  {label: 'título3', target: 'h3', detail: 'Equivale a <h3> (título nível 3)', insertText: '<título3>$0</título3>', boost: 14},
  {label: 'botão', target: 'button', detail: 'Equivale a <button> (botão)', insertText: '<botão tipo="botão">$0</botão>', boost: 22},
  {label: 'âncora', target: 'a', detail: 'Equivale a <a> (link)', insertText: '<âncora destino="$0"></âncora>', boost: 18},
  {label: 'imagem', target: 'img', detail: 'Equivale a <img> (imagem)', insertText: '<imagem origem="$0" alternativo="">', boost: 18},
  {label: 'entrada', target: 'input', detail: 'Equivale a <input> (campo)', insertText: '<entrada tipo="$0">', boost: 19},
  {label: 'rótulo', target: 'label', detail: 'Equivale a <label>', insertText: '<rótulo>$0</rótulo>', boost: 14},
  {label: 'formulário', target: 'form', detail: 'Equivale a <form>', insertText: '<formulário>\n  $0\n</formulário>', boost: 15},
  {label: 'seleção', target: 'select', detail: 'Equivale a <select>', insertText: '<seleção>\n  <opção valor="$0"></opção>\n</seleção>', boost: 13},
  {label: 'opção', target: 'option', detail: 'Equivale a <option>', insertText: '<opção valor="$0"></opção>', boost: 12},
  {label: 'lista', target: 'ul', detail: 'Equivale a <ul> (lista)', insertText: '<lista>\n  <item>$0</item>\n</lista>', boost: 17},
  {label: 'lista-ordenada', target: 'ol', detail: 'Equivale a <ol> (numerada)', insertText: '<lista-ordenada>\n  <item>$0</item>\n</lista-ordenada>', boost: 13},
  {label: 'item', target: 'li', detail: 'Equivale a <li> (item de lista)', insertText: '<item>$0</item>', boost: 17},
  {label: 'principal', target: 'main', detail: 'Equivale a <main>', insertText: '<principal>\n  $0\n</principal>', boost: 17},
  {label: 'cabeçalho', target: 'header', detail: 'Equivale a <header>', insertText: '<cabeçalho>\n  $0\n</cabeçalho>', boost: 17},
  {label: 'navegação', target: 'nav', detail: 'Equivale a <nav>', insertText: '<navegação>\n  $0\n</navegação>', boost: 15},
  {label: 'seção', target: 'section', detail: 'Equivale a <section>', insertText: '<seção>\n  $0\n</seção>', boost: 17},
  {label: 'artigo', target: 'article', detail: 'Equivale a <article>', insertText: '<artigo>\n  $0\n</artigo>', boost: 13},
  {label: 'rodapé', target: 'footer', detail: 'Equivale a <footer>', insertText: '<rodapé>\n  $0\n</rodapé>', boost: 15},
  {label: 'negrito', target: 'strong', detail: 'Equivale a <strong>', insertText: '<negrito>$0</negrito>', boost: 13},
  {label: 'itálico', target: 'em', detail: 'Equivale a <em>', insertText: '<itálico>$0</itálico>', boost: 12},
  {label: 'quebra', target: 'br', detail: 'Equivale a <br>', insertText: '<quebra>', boost: 13},
  {label: 'linha', target: 'hr', detail: 'Equivale a <hr>', insertText: '<linha>', boost: 12},
  {label: 'tabela', target: 'table', detail: 'Equivale a <table>', insertText: '<tabela>\n  <linha-tabela>\n    <célula>$0</célula>\n  </linha-tabela>\n</tabela>', boost: 11},
  {label: 'tela', target: 'canvas', detail: 'Equivale a <canvas>', insertText: '<tela identificador="$0"></tela>', boost: 12},
  {label: 'diálogo', target: 'dialog', detail: 'Equivale a <dialog>', insertText: '<diálogo>\n  $0\n</diálogo>', boost: 11},
  {label: 'estilo', target: 'style', detail: 'Equivale a <style>', insertText: '<estilo>\n  $0\n</estilo>', boost: 13},
  {label: 'roteiro', target: 'script', detail: 'Equivale a <script>', insertText: '<roteiro>\n  $0\n</roteiro>', boost: 13},
];

export const PT_HTML_ATTR_SEEDS: PtCompletionSeed[] = [
  {label: 'classe', target: 'class', detail: 'Equivale a class=""', insertText: 'classe="$0"', boost: 24},
  {label: 'identificador', target: 'id', detail: 'Equivale a id=""', insertText: 'identificador="$0"', boost: 23},
  {label: 'estilo', target: 'style', detail: 'Equivale a style=""', insertText: 'estilo="$0"', boost: 18},
  {label: 'tipo', target: 'type', detail: 'Equivale a type=""', insertText: 'tipo="$0"', boost: 21},
  {label: 'valor', target: 'value', detail: 'Equivale a value=""', insertText: 'valor="$0"', boost: 18},
  {label: 'marcador', target: 'placeholder', detail: 'Equivale a placeholder=""', insertText: 'marcador="$0"', boost: 19},
  {label: 'nome', target: 'name', detail: 'Equivale a name=""', insertText: 'nome="$0"', boost: 17},
  {label: 'origem', target: 'src', detail: 'Equivale a src=""', insertText: 'origem="$0"', boost: 20},
  {label: 'destino', target: 'href', detail: 'Equivale a href=""', insertText: 'destino="$0"', boost: 20},
  {label: 'alternativo', target: 'alt', detail: 'Equivale a alt=""', insertText: 'alternativo="$0"', boost: 18},
  {label: 'alvo', target: 'target', detail: 'Equivale a target=""', insertText: 'alvo="$0"', boost: 15},
  {label: 'oculto', target: 'hidden', detail: 'Equivale a hidden', insertText: 'oculto', boost: 13},
  {label: 'desabilitado', target: 'disabled', detail: 'Equivale a disabled', insertText: 'desabilitado', boost: 14},
  {label: 'obrigatório', target: 'required', detail: 'Equivale a required', insertText: 'obrigatório', boost: 14},
  {label: 'ao-clicar', target: 'onclick', detail: 'Equivale a onclick=""', insertText: 'ao-clicar="$0"', boost: 15},
  {label: 'ao-digitar', target: 'oninput', detail: 'Equivale a oninput=""', insertText: 'ao-digitar="$0"', boost: 13},
  {label: 'ao-mudar', target: 'onchange', detail: 'Equivale a onchange=""', insertText: 'ao-mudar="$0"', boost: 13},
  {label: 'para', target: 'for', detail: 'Equivale a for=""', insertText: 'para="$0"', boost: 14},
];

export const PT_CSS_PROPERTY_SEEDS: PtCompletionSeed[] = [
  {label: 'exibição', target: 'display', detail: 'display (flexível, grade, bloco...)', boost: 24},
  {label: 'posição', target: 'position', detail: 'position (relativo, absoluto...)', boost: 22},
  {label: 'direção-flex', target: 'flex-direction', detail: 'flex-direction (coluna, linha)', boost: 20},
  {label: 'justificar-conteudo', target: 'justify-content', detail: 'justify-content (centro, espaco-entre)', boost: 21},
  {label: 'alinhar-itens', target: 'align-items', detail: 'align-items (centro, inicio, fim)', boost: 21},
  {label: 'espaço', target: 'gap', detail: 'gap (espaçamento entre itens)', boost: 21},
  {label: 'colunas-grade', target: 'grid-template-columns', detail: 'grid-template-columns', boost: 18},
  {label: 'largura', target: 'width', detail: 'width (largura)', boost: 23},
  {label: 'altura', target: 'height', detail: 'height (altura)', boost: 23},
  {label: 'largura-max', target: 'max-width', detail: 'max-width', boost: 17},
  {label: 'altura-min', target: 'min-height', detail: 'min-height', boost: 17},
  {label: 'margem', target: 'margin', detail: 'margin (margem externa)', boost: 23},
  {label: 'preenchimento', target: 'padding', detail: 'padding (espaço interno)', boost: 23},
  {label: 'cor', target: 'color', detail: 'color (cor do texto)', boost: 24},
  {label: 'fundo', target: 'background', detail: 'background (cor ou gradiente)', boost: 22},
  {label: 'cor-fundo', target: 'background-color', detail: 'background-color (cor de fundo)', boost: 23},
  {label: 'fonte', target: 'font-family', detail: 'font-family (família da fonte)', boost: 19},
  {label: 'tamanho-fonte', target: 'font-size', detail: 'font-size (tamanho da fonte)', boost: 22},
  {label: 'peso-fonte', target: 'font-weight', detail: 'font-weight (negrito / 600...)', boost: 19},
  {label: 'alinhar-texto', target: 'text-align', detail: 'text-align (centro, esquerda...)', boost: 20},
  {label: 'borda', target: 'border', detail: 'border (1px solida ...)', boost: 22},
  {label: 'raio-borda', target: 'border-radius', detail: 'border-radius (cantos arredondados)', boost: 22},
  {label: 'sombra', target: 'box-shadow', detail: 'box-shadow (sombra da caixa)', boost: 19},
  {label: 'opacidade', target: 'opacity', detail: 'opacity (0 a 1)', boost: 18},
  {label: 'transbordar', target: 'overflow', detail: 'overflow (oculto, rolar, auto)', boost: 17},
  {label: 'cursor', target: 'cursor', detail: 'cursor (mão, padrão...)', boost: 19},
  {label: 'transição', target: 'transition', detail: 'transition (tudo 200ms suave)', boost: 20},
  {label: 'transformar', target: 'transform', detail: 'transform (escala, girar...)', boost: 19},
  {label: 'animação', target: 'animation', detail: 'animation (@quadros)', boost: 16},
  {label: 'camada', target: 'z-index', detail: 'z-index (ordem de camadas)', boost: 16},
];

export const PT_CSS_VALUES_BY_PROP: Record<string, string[]> = {
  display: ['flexível', 'grade', 'bloco', 'bloco-em-linha', 'em-linha', 'nenhum'],
  position: ['relativo', 'absoluto', 'fixo', 'grudento', 'estatico'],
  'flex-direction': ['coluna', 'linha', 'coluna-reversa', 'linha-reversa'],
  'flex-wrap': ['quebrar', 'nao-quebrar'],
  'justify-content': ['centro', 'espaço-entre', 'espaço-ao-redor', 'espaço-igual', 'inicio', 'fim'],
  'align-items': ['centro', 'inicio', 'fim', 'esticar'],
  'text-align': ['centro', 'esquerda', 'direita', 'justificado'],
  'text-decoration': ['nenhum', 'sublinhado', 'riscado'],
  'text-transform': ['maiusculas', 'minusculas', 'capitalizar', 'nenhum'],
  'font-weight': ['400', '500', '600', '700', 'negrito', 'normal'],
  cursor: ['mao', 'padrao', 'proibido', 'texto'],
  overflow: ['oculto', 'auto', 'rolagem', 'visivel'],
  'scroll-behavior': ['suave', 'auto'],
  color: ['branco', 'preto', 'vermelho', 'azul', 'verde', 'cinza', 'transparente', '#$0'],
  'background-color': ['transparente', 'branco', 'preto', 'azul', 'verde', 'vermelho', 'cinza', '#$0'],
  background: ['transparente', 'nenhum', 'gradiente-linear($0)', '#$0'],
  border: ['1px solida $0', 'nenhum'],
  transition: ['tudo 200ms suave', 'opacidade 200ms suave'],
  transform: ['moverY($0)', 'escala($0)', 'girar($0deg)'],
};

export const PT_CSS_PSEUDO_SEEDS: PtCompletionSeed[] = [
  {label: ':ao-passar', target: ':hover', detail: 'Equivale a :hover (mouse em cima)', boost: 22},
  {label: ':foco', target: ':focus', detail: 'Equivale a :focus (quando focado)', boost: 20},
  {label: ':ativo', target: ':active', detail: 'Equivale a :active (pressionado)', boost: 18},
  {label: ':raiz', target: ':root', detail: 'Equivale a :root (variáveis CSS)', boost: 17},
  {label: ':primeiro-filho', target: ':first-child', detail: 'Equivale a :first-child', boost: 15},
  {label: ':ultimo-filho', target: ':last-child', detail: 'Equivale a :last-child', boost: 15},
  {label: '::antes', target: '::before', detail: 'Equivale a ::before', boost: 16},
  {label: '::depois', target: '::after', detail: 'Equivale a ::after', boost: 16},
];

export const PT_CSS_AT_RULE_SEEDS: PtCompletionSeed[] = [
  {label: '@mídia', target: '@media', detail: 'Equivale a @media (responsividade)', insertText: '@mídia (largura-max: 768px) {\n  $0\n}', boost: 22},
  {label: '@quadros', target: '@keyframes', detail: 'Equivale a @keyframes (animação)', insertText: '@quadros $0 {\n  de {\n    opacidade: 0;\n  }\n  para {\n    opacidade: 1;\n  }\n}', boost: 20},
  {label: '@importar', target: '@import', detail: 'Equivale a @import', insertText: "@importar url('$0');", boost: 15},
];

export const PT_JS_TOP_LEVEL_SEEDS: PtCompletionSeed[] = [
  {label: 'mostrar', target: 'console.log', detail: 'Equivale a console.log(...)', insertText: 'mostrar($0);', boost: 28},
  {label: 'constante', target: 'const', detail: 'Equivale a const', insertText: 'constante $0 = ', boost: 26},
  {label: 'variável', target: 'let', detail: 'Equivale a let', insertText: 'variável $0 = ', boost: 25},
  {label: 'função', target: 'function', detail: 'Equivale a function', insertText: 'função $0() {\n  \n}', boost: 25},
  {label: 'se', target: 'if', detail: 'Equivale a if (...) { ... }', insertText: 'se ($0) {\n  \n}', boost: 25},
  {label: 'senão', target: 'else', detail: 'Equivale a else { ... }', insertText: 'senão {\n  $0\n}', boost: 21},
  {label: 'para', target: 'for', detail: 'Equivale a for (laço)', insertText: 'para (variável i = 0; i < $0; i++) {\n  \n}', boost: 22},
  {label: 'enquanto', target: 'while', detail: 'Equivale a while', insertText: 'enquanto ($0) {\n  \n}', boost: 19},
  {label: 'retornar', target: 'return', detail: 'Equivale a return', insertText: 'retornar $0;', boost: 22},
  {label: 'tentar', target: 'try', detail: 'Equivale a try/catch', insertText: 'tentar {\n  $0\n} capturar (erro) {\n  mostrarErro(erro);\n}', boost: 19},
  {label: 'documento.selecionar', target: 'document.querySelector', detail: 'Equivale a document.querySelector', insertText: "documento.selecionar('$0')", boost: 26},
  {label: 'documento.obterPorId', target: 'document.getElementById', detail: 'Equivale a document.getElementById', insertText: "documento.obterPorId('$0')", boost: 25},
  {label: 'documento.criarElemento', target: 'document.createElement', detail: 'Equivale a document.createElement', insertText: "documento.criarElemento('$0')", boost: 22},
  {label: 'documento', target: 'document', detail: 'Equivale a document (página)', insertText: 'documento', boost: 24},
  {label: 'janela', target: 'window', detail: 'Equivale a window', insertText: 'janela', boost: 18},
  {label: 'Matemática', target: 'Math', detail: 'Equivale a Math', insertText: 'Matemática', boost: 20},
  {label: 'buscar', target: 'fetch', detail: 'Equivale a fetch(...)', insertText: "buscar('$0')", boost: 21},
  {label: 'esperar', target: 'setTimeout', detail: 'Equivale a setTimeout', insertText: 'esperar(() => {\n  $0\n}, 1000);', boost: 22},
  {label: 'repetir', target: 'setInterval', detail: 'Equivale a setInterval', insertText: 'repetir(() => {\n  $0\n}, 1000);', boost: 20},
  {label: 'alerta', target: 'alert', detail: 'Equivale a alert(...)', insertText: 'alerta($0);', boost: 16},
  {label: 'verdadeiro', target: 'true', detail: 'Equivale a true', insertText: 'verdadeiro', boost: 18},
  {label: 'falso', target: 'false', detail: 'Equivale a false', insertText: 'falso', boost: 18},
  {label: 'nulo', target: 'null', detail: 'Equivale a null', insertText: 'nulo', boost: 16},
  {label: 'aguardar', target: 'await', detail: 'Equivale a await', insertText: 'aguardar $0', boost: 18},
  {label: 'assíncrona', target: 'async', detail: 'Equivale a async function', insertText: 'assíncrona função $0() {\n  \n}', boost: 17},
  {label: 'classe', target: 'class', detail: 'Equivale a class', insertText: 'classe $0 {\n  constructor() {\n    \n  }\n}', boost: 16},
];

export const PT_JS_MEMBER_SEEDS_BY_RECEIVER: Record<string, PtCompletionSeed[]> = {
  document: [
    {label: 'selecionar', target: 'querySelector', detail: 'Equivale a querySelector', insertText: "selecionar('$0')", boost: 26},
    {label: 'selecionarTodos', target: 'querySelectorAll', detail: 'Equivale a querySelectorAll', insertText: "selecionarTodos('$0')", boost: 23},
    {label: 'obterPorId', target: 'getElementById', detail: 'Equivale a getElementById', insertText: "obterPorId('$0')", boost: 25},
    {label: 'criarElemento', target: 'createElement', detail: 'Equivale a createElement', insertText: "criarElemento('$0')", boost: 22},
    {label: 'adicionarEvento', target: 'addEventListener', detail: 'Equivale a addEventListener', insertText: "adicionarEvento('$0', (e) => {\n  \n})", boost: 19},
    {label: 'corpo', target: 'body', detail: 'Equivale a document.body', insertText: 'corpo', boost: 17},
    {label: 'título', target: 'title', detail: 'Equivale a document.title', insertText: 'título', boost: 15},
  ],
  console: [
    {label: 'registrar', target: 'log', detail: 'Equivale a console.log', insertText: 'registrar($0)', boost: 27},
    {label: 'avisar', target: 'warn', detail: 'Equivale a console.warn', insertText: 'avisar($0)', boost: 19},
    {label: 'erro', target: 'error', detail: 'Equivale a console.error', insertText: 'erro($0)', boost: 20},
    {label: 'limpar', target: 'clear', detail: 'Equivale a console.clear', insertText: 'limpar()', boost: 14},
  ],
  Math: [
    {label: 'arredondar', target: 'round', detail: 'Equivale a Math.round', insertText: 'arredondar($0)', boost: 22},
    {label: 'arredondarBaixo', target: 'floor', detail: 'Equivale a Math.floor', insertText: 'arredondarBaixo($0)', boost: 22},
    {label: 'arredondarCima', target: 'ceil', detail: 'Equivale a Math.ceil', insertText: 'arredondarCima($0)', boost: 19},
    {label: 'aleatório', target: 'random', detail: 'Equivale a Math.random', insertText: 'aleatório()', boost: 24},
    {label: 'máximo', target: 'max', detail: 'Equivale a Math.max', insertText: 'máximo($0)', boost: 19},
    {label: 'mínimo', target: 'min', detail: 'Equivale a Math.min', insertText: 'mínimo($0)', boost: 19},
    {label: 'raiz', target: 'sqrt', detail: 'Equivale a Math.sqrt', insertText: 'raiz($0)', boost: 17},
  ],
  classList: [
    {label: 'adicionar', target: 'add', detail: 'Equivale a classList.add', insertText: "adicionar('$0')", boost: 25},
    {label: 'remover', target: 'remove', detail: 'Equivale a classList.remove', insertText: "remover('$0')", boost: 23},
    {label: 'alternar', target: 'toggle', detail: 'Equivale a classList.toggle', insertText: "alternar('$0')", boost: 24},
    {label: 'contém', target: 'contains', detail: 'Equivale a classList.contains', insertText: "contém('$0')", boost: 19},
  ],
  style: [
    {label: 'cor', target: 'color', detail: 'Equivale a style.color', insertText: "cor = '$0'", boost: 22},
    {label: 'corFundo', target: 'backgroundColor', detail: 'Equivale a style.backgroundColor', insertText: "corFundo = '$0'", boost: 22},
    {label: 'exibição', target: 'display', detail: 'Equivale a style.display', insertText: "exibição = '$0'", boost: 20},
    {label: 'opacidade', target: 'opacity', detail: 'Equivale a style.opacity', insertText: "opacidade = '$0'", boost: 17},
  ],
};

export const PT_JS_GENERIC_MEMBER_SEEDS: PtCompletionSeed[] = [
  {label: 'adicionarEvento', target: 'addEventListener', detail: 'Equivale a addEventListener', insertText: "adicionarEvento('clique', (evento) => {\n  $0\n})", boost: 24},
  {label: 'texto', target: 'textContent', detail: 'Equivale a textContent', insertText: 'texto', boost: 22},
  {label: 'htmlInterno', target: 'innerHTML', detail: 'Equivale a innerHTML', insertText: 'htmlInterno', boost: 20},
  {label: 'valor', target: 'value', detail: 'Equivale a value', insertText: 'valor', boost: 21},
  {label: 'classes', target: 'classList', detail: 'Equivale a classList', insertText: 'classes', boost: 20},
  {label: 'estilo', target: 'style', detail: 'Equivale a style', insertText: 'estilo', boost: 19},
  {label: 'tamanho', target: 'length', detail: 'Equivale a length', insertText: 'tamanho', boost: 22},
  {label: 'mapear', target: 'map', detail: 'Equivale a .map()', insertText: 'mapear((item) => $0)', boost: 21},
  {label: 'filtrar', target: 'filter', detail: 'Equivale a .filter()', insertText: 'filtrar((item) => $0)', boost: 20},
  {label: 'paraCada', target: 'forEach', detail: 'Equivale a .forEach()', insertText: 'paraCada((item) => {\n  $0\n})', boost: 20},
  {label: 'empurrar', target: 'push', detail: 'Equivale a .push()', insertText: 'empurrar($0)', boost: 19},
  {label: 'inclui', target: 'includes', detail: 'Equivale a .includes()', insertText: 'inclui($0)', boost: 18},
  {label: 'juntar', target: 'join', detail: 'Equivale a .join()', insertText: "juntar('$0')", boost: 16},
  {label: 'dividir', target: 'split', detail: 'Equivale a .split()', insertText: "dividir('$0')", boost: 17},
  {label: 'aparar', target: 'trim', detail: 'Equivale a .trim()', insertText: 'aparar()', boost: 16},
  {label: 'remover', target: 'remove', detail: 'Equivale a .remove()', insertText: 'remover()', boost: 15},
  {label: 'focar', target: 'focus', detail: 'Equivale a .focus()', insertText: 'focar()', boost: 15},
];

// ---------- Bilingual Dictionary (PT ↔ EN) ----------

export type DictionaryCategory = 'html' | 'css' | 'js';

export interface PortugueseDictionaryEntry {
  id: string;
  category: DictionaryCategory;
  group: string;
  pt: string;
  en: string;
  note?: string;
}

export const PT_DICTIONARY_ENTRIES: PortugueseDictionaryEntry[] = [
  // HTML — Tags
  {id: 'html-div', category: 'html', group: 'Tags', pt: '<caixa>', en: '<div>', note: 'Bloco contêiner (também: <bloco>, <divisão>)'},
  {id: 'html-span', category: 'html', group: 'Tags', pt: '<trecho>', en: '<span>', note: 'Trecho em linha (também: <pedaço>)'},
  {id: 'html-p', category: 'html', group: 'Tags', pt: '<parágrafo>', en: '<p>', note: 'Parágrafo de texto (também: <texto>)'},
  {id: 'html-h1', category: 'html', group: 'Tags', pt: '<título>', en: '<h1>', note: 'Título principal (também: <título1>)'},
  {id: 'html-h2', category: 'html', group: 'Tags', pt: '<subtítulo>', en: '<h2>', note: 'Subtítulo (também: <título2> até <título6>)'},
  {id: 'html-button', category: 'html', group: 'Tags', pt: '<botão>', en: '<button>', note: 'Botão clicável'},
  {id: 'html-a', category: 'html', group: 'Tags', pt: '<âncora>', en: '<a>', note: 'Link (também: <ligação>)'},
  {id: 'html-img', category: 'html', group: 'Tags', pt: '<imagem>', en: '<img>', note: 'Imagem (também: <foto>)'},
  {id: 'html-input', category: 'html', group: 'Tags', pt: '<entrada>', en: '<input>', note: 'Campo de formulário (também: <campo>)'},
  {id: 'html-label', category: 'html', group: 'Tags', pt: '<rótulo>', en: '<label>', note: 'Rótulo de campo (também: <etiqueta>)'},
  {id: 'html-form', category: 'html', group: 'Tags', pt: '<formulário>', en: '<form>', note: 'Formulário'},
  {id: 'html-textarea', category: 'html', group: 'Tags', pt: '<área-texto>', en: '<textarea>', note: 'Área de texto multilinha'},
  {id: 'html-select', category: 'html', group: 'Tags', pt: '<seleção>', en: '<select>', note: 'Lista suspensa (também: <escolher>)'},
  {id: 'html-option', category: 'html', group: 'Tags', pt: '<opção>', en: '<option>', note: 'Item de seleção'},
  {id: 'html-ul', category: 'html', group: 'Tags', pt: '<lista>', en: '<ul>', note: 'Lista com marcadores'},
  {id: 'html-ol', category: 'html', group: 'Tags', pt: '<lista-ordenada>', en: '<ol>', note: 'Lista numerada'},
  {id: 'html-li', category: 'html', group: 'Tags', pt: '<item>', en: '<li>', note: 'Item de lista'},
  {id: 'html-main', category: 'html', group: 'Tags', pt: '<principal>', en: '<main>', note: 'Conteúdo principal'},
  {id: 'html-header', category: 'html', group: 'Tags', pt: '<cabeçalho>', en: '<header>', note: 'Cabeçalho (também: <topo>)'},
  {id: 'html-nav', category: 'html', group: 'Tags', pt: '<navegação>', en: '<nav>', note: 'Menu de navegação'},
  {id: 'html-section', category: 'html', group: 'Tags', pt: '<seção>', en: '<section>', note: 'Seção da página'},
  {id: 'html-article', category: 'html', group: 'Tags', pt: '<artigo>', en: '<article>', note: 'Artigo independente'},
  {id: 'html-aside', category: 'html', group: 'Tags', pt: '<lateral>', en: '<aside>', note: 'Conteúdo lateral'},
  {id: 'html-footer', category: 'html', group: 'Tags', pt: '<rodapé>', en: '<footer>', note: 'Rodapé da página'},
  {id: 'html-strong', category: 'html', group: 'Tags', pt: '<negrito>', en: '<strong>', note: 'Texto em negrito (também: <forte>)'},
  {id: 'html-em', category: 'html', group: 'Tags', pt: '<itálico>', en: '<em>', note: 'Texto em itálico (também: <ênfase>)'},
  {id: 'html-br', category: 'html', group: 'Tags', pt: '<quebra>', en: '<br>', note: 'Quebra de linha'},
  {id: 'html-hr', category: 'html', group: 'Tags', pt: '<linha>', en: '<hr>', note: 'Linha divisória (também: <divisor>)'},
  {id: 'html-table', category: 'html', group: 'Tags', pt: '<tabela>', en: '<table>', note: 'Tabela (com <linha-tabela>, <célula>)'},
  {id: 'html-canvas', category: 'html', group: 'Tags', pt: '<tela>', en: '<canvas>', note: 'Área de desenho (também: <pintura>)'},
  {id: 'html-dialog', category: 'html', group: 'Tags', pt: '<diálogo>', en: '<dialog>', note: 'Janela modal'},

  // HTML — Atributos
  {id: 'html-attr-class', category: 'html', group: 'Atributos', pt: 'classe="..."', en: 'class="..."', note: 'Define classes CSS'},
  {id: 'html-attr-id', category: 'html', group: 'Atributos', pt: 'identificador="..."', en: 'id="..."', note: 'Identificador único'},
  {id: 'html-attr-style', category: 'html', group: 'Atributos', pt: 'estilo="..."', en: 'style="..."', note: 'Estilo CSS inline'},
  {id: 'html-attr-type', category: 'html', group: 'Atributos', pt: 'tipo="..."', en: 'type="..."', note: 'Valores: texto, botão, enviar, senha, número, data, cor'},
  {id: 'html-attr-placeholder', category: 'html', group: 'Atributos', pt: 'marcador="..."', en: 'placeholder="..."', note: 'Texto-guia do campo'},
  {id: 'html-attr-value', category: 'html', group: 'Atributos', pt: 'valor="..."', en: 'value="..."', note: 'Valor do campo'},
  {id: 'html-attr-src', category: 'html', group: 'Atributos', pt: 'origem="..."', en: 'src="..."', note: 'Endereço da imagem/mídia (também: fonte)'},
  {id: 'html-attr-href', category: 'html', group: 'Atributos', pt: 'destino="..."', en: 'href="..."', note: 'URL do link (também: endereço)'},
  {id: 'html-attr-alt', category: 'html', group: 'Atributos', pt: 'alternativo="..."', en: 'alt="..."', note: 'Texto alternativo da imagem'},
  {id: 'html-attr-target', category: 'html', group: 'Atributos', pt: 'alvo="nova-aba"', en: 'target="_blank"', note: 'Abrir link em nova aba'},
  {id: 'html-attr-required', category: 'html', group: 'Atributos', pt: 'obrigatório', en: 'required', note: 'Campo obrigatório'},
  {id: 'html-attr-disabled', category: 'html', group: 'Atributos', pt: 'desabilitado', en: 'disabled', note: 'Desativa botão ou campo'},
  {id: 'html-attr-onclick', category: 'html', group: 'Atributos', pt: 'ao-clicar="..."', en: 'onclick="..."', note: 'Também: ao-digitar, ao-mudar, ao-enviar'},

  // CSS — Propriedades
  {id: 'css-display', category: 'css', group: 'Layout e Exibição', pt: 'exibição', en: 'display', note: 'Valores: flexível, grade, bloco, em-linha, nenhum'},
  {id: 'css-position', category: 'css', group: 'Layout e Exibição', pt: 'posição', en: 'position', note: 'Valores: relativo, absoluto, fixo, grudento'},
  {id: 'css-flex-dir', category: 'css', group: 'Layout e Exibição', pt: 'direção-flex', en: 'flex-direction', note: 'Valores: linha, coluna'},
  {id: 'css-justify', category: 'css', group: 'Layout e Exibição', pt: 'justificar-conteudo', en: 'justify-content', note: 'Valores: centro, espaço-entre, espaço-ao-redor'},
  {id: 'css-align', category: 'css', group: 'Layout e Exibição', pt: 'alinhar-itens', en: 'align-items', note: 'Valores: centro, inicio, fim, esticar'},
  {id: 'css-gap', category: 'css', group: 'Layout e Exibição', pt: 'espaço', en: 'gap', note: 'Espaçamento entre itens (também: espaçamento)'},
  {id: 'css-grid-cols', category: 'css', group: 'Layout e Exibição', pt: 'colunas-grade', en: 'grid-template-columns', note: 'Colunas do Grid'},
  {id: 'css-width', category: 'css', group: 'Dimensões e Espaçamento', pt: 'largura', en: 'width', note: 'Também: largura-min, largura-max'},
  {id: 'css-height', category: 'css', group: 'Dimensões e Espaçamento', pt: 'altura', en: 'height', note: 'Também: altura-min, altura-max'},
  {id: 'css-margin', category: 'css', group: 'Dimensões e Espaçamento', pt: 'margem', en: 'margin', note: 'Também: margem-topo, margem-baixo, margem-esquerda, margem-direita'},
  {id: 'css-padding', category: 'css', group: 'Dimensões e Espaçamento', pt: 'preenchimento', en: 'padding', note: 'Espaço interno (também: preenchimento-topo, etc.)'},
  {id: 'css-color', category: 'css', group: 'Cores e Tipografia', pt: 'cor', en: 'color', note: 'Cor do texto'},
  {id: 'css-bg', category: 'css', group: 'Cores e Tipografia', pt: 'fundo', en: 'background', note: 'Fundo ou gradiente-linear(...)'},
  {id: 'css-bgcolor', category: 'css', group: 'Cores e Tipografia', pt: 'cor-fundo', en: 'background-color', note: 'Cor de fundo (também: cor-de-fundo)'},
  {id: 'css-font-family', category: 'css', group: 'Cores e Tipografia', pt: 'fonte', en: 'font-family', note: 'Família da fonte'},
  {id: 'css-font-size', category: 'css', group: 'Cores e Tipografia', pt: 'tamanho-fonte', en: 'font-size', note: 'Tamanho do texto'},
  {id: 'css-font-weight', category: 'css', group: 'Cores e Tipografia', pt: 'peso-fonte', en: 'font-weight', note: 'Espessura (ex.: negrito, 600)'},
  {id: 'css-text-align', category: 'css', group: 'Cores e Tipografia', pt: 'alinhar-texto', en: 'text-align', note: 'Valores: centro, esquerda, direita, justificado'},
  {id: 'css-border', category: 'css', group: 'Bordas e Efeitos', pt: 'borda', en: 'border', note: 'Ex.: 1px sólida preto'},
  {id: 'css-radius', category: 'css', group: 'Bordas e Efeitos', pt: 'raio-borda', en: 'border-radius', note: 'Cantos arredondados (também: arredondamento)'},
  {id: 'css-shadow', category: 'css', group: 'Bordas e Efeitos', pt: 'sombra', en: 'box-shadow', note: 'Sombra da caixa (também: sombra-texto)'},
  {id: 'css-opacity', category: 'css', group: 'Bordas e Efeitos', pt: 'opacidade', en: 'opacity', note: 'Transparência de 0 a 1'},
  {id: 'css-overflow', category: 'css', group: 'Bordas e Efeitos', pt: 'transbordar', en: 'overflow', note: 'Valores: oculto, rolagem, auto'},
  {id: 'css-cursor', category: 'css', group: 'Bordas e Efeitos', pt: 'cursor', en: 'cursor', note: 'Valores: mão, padrão, proibido'},
  {id: 'css-transition', category: 'css', group: 'Bordas e Efeitos', pt: 'transição', en: 'transition', note: 'Ex.: tudo 200ms suave'},
  {id: 'css-transform', category: 'css', group: 'Bordas e Efeitos', pt: 'transformar', en: 'transform', note: 'Funções: escala(), girar(), mover(), moverY()'},
  {id: 'css-animation', category: 'css', group: 'Bordas e Efeitos', pt: 'animação', en: 'animation', note: 'Animação com @quadros'},
  {id: 'css-zindex', category: 'css', group: 'Layout e Exibição', pt: 'camada', en: 'z-index', note: 'Ordem de sobreposição'},

  // CSS — Valores, Cores, Pseudos e Regras
  {id: 'css-val-flex', category: 'css', group: 'Valores e Cores', pt: 'flexível / grade', en: 'flex / grid', note: 'Modos de exibição'},
  {id: 'css-val-center', category: 'css', group: 'Valores e Cores', pt: 'centro / espaço-entre', en: 'center / space-between', note: 'Alinhamento e espaçamento'},
  {id: 'css-val-pointer', category: 'css', group: 'Valores e Cores', pt: 'mão / sólido / oculto', en: 'pointer / solid / hidden', note: 'Palavras-chave de estilo'},
  {id: 'css-val-colors', category: 'css', group: 'Valores e Cores', pt: 'vermelho, azul, verde, preto, branco, cinza, roxo, laranja, transparente', en: 'red, blue, green, black, white, gray, purple, orange, transparent', note: 'Nomes de cores em português'},
  {id: 'css-pseudo-hover', category: 'css', group: 'Seletores e @Regras', pt: ':ao-passar', en: ':hover', note: 'Mouse em cima (também: :foco, :ativo, ::antes, ::depois)'},
  {id: 'css-at-media', category: 'css', group: 'Seletores e @Regras', pt: '@mídia', en: '@media', note: 'Responsividade (ex.: @mídia (largura-max: 768px))'},
  {id: 'css-at-keyframes', category: 'css', group: 'Seletores e @Regras', pt: '@quadros', en: '@keyframes', note: 'Use "de { ... } para { ... }"'},

  // JavaScript — Palavras-chave e Constantes
  {id: 'js-const', category: 'js', group: 'Palavras-chave', pt: 'constante', en: 'const', note: 'Declara constante'},
  {id: 'js-let', category: 'js', group: 'Palavras-chave', pt: 'variável', en: 'let', note: 'Declara variável mutável'},
  {id: 'js-fn', category: 'js', group: 'Palavras-chave', pt: 'função', en: 'function', note: 'Declara função'},
  {id: 'js-async', category: 'js', group: 'Palavras-chave', pt: 'assíncrona / aguardar', en: 'async / await', note: 'Funções assíncronas'},
  {id: 'js-if-else', category: 'js', group: 'Palavras-chave', pt: 'se / senão', en: 'if / else', note: 'Estrutura condicional'},
  {id: 'js-for-while', category: 'js', group: 'Palavras-chave', pt: 'para / enquanto', en: 'for / while', note: 'Laços de repetição (suporta "de" → of e "em" → in)'},
  {id: 'js-return', category: 'js', group: 'Palavras-chave', pt: 'retornar', en: 'return', note: 'Retorna valor da função'},
  {id: 'js-try-catch', category: 'js', group: 'Palavras-chave', pt: 'tentar / capturar', en: 'try / catch', note: 'Tratamento de erros (e finalmente)'},
  {id: 'js-bool', category: 'js', group: 'Palavras-chave', pt: 'verdadeiro / falso / nulo', en: 'true / false / null', note: 'Valores lógicos e nulo (também: indefinido)'},
  {id: 'js-class', category: 'js', group: 'Palavras-chave', pt: 'classe / novo / este', en: 'class / new / this', note: 'Orientação a objetos'},

  // JavaScript — Globais, Console, DOM e Métodos
  {id: 'js-log', category: 'js', group: 'Console e Globais', pt: 'mostrar(...)', en: 'console.log(...)', note: 'Também: exibir, escrever, avisar, mostrarErro'},
  {id: 'js-alert', category: 'js', group: 'Console e Globais', pt: 'alerta / confirmar / perguntar', en: 'alert / confirm / prompt', note: 'Diálogos do navegador'},
  {id: 'js-timers', category: 'js', group: 'Console e Globais', pt: 'esperar / repetir', en: 'setTimeout / setInterval', note: 'Temporizadores (pararEspera / pararRepeticao)'},
  {id: 'js-fetch', category: 'js', group: 'Console e Globais', pt: 'buscar(...)', en: 'fetch(...)', note: 'Requisição HTTP'},
  {id: 'js-math', category: 'js', group: 'Console e Globais', pt: 'Matemática.aleatório()', en: 'Math.random()', note: 'Também: arredondar, arredondarBaixo, arredondarCima, máximo, mínimo, raiz'},
  {id: 'js-doc-qs', category: 'js', group: 'DOM e Eventos', pt: 'documento.selecionar(...)', en: 'document.querySelector(...)', note: 'Seleciona elemento (também: selecionarTodos, obterPorId, criarElemento)'},
  {id: 'js-add-ev', category: 'js', group: 'DOM e Eventos', pt: 'adicionarEvento(\'clique\', ...)', en: 'addEventListener(\'click\', ...)', note: 'Eventos: clique, entrada, mudança, envio, teclabaixo'},
  {id: 'js-text', category: 'js', group: 'DOM e Eventos', pt: 'texto / htmlInterno / valor', en: 'textContent / innerHTML / value', note: 'Conteúdo e valor de elementos'},
  {id: 'js-classes', category: 'js', group: 'DOM e Eventos', pt: 'classes.adicionar / alternar / remover', en: 'classList.add / toggle / remove', note: 'Manipulação de classes CSS'},
  {id: 'js-style', category: 'js', group: 'DOM e Eventos', pt: 'estilo.cor / estilo.corFundo', en: 'style.color / style.backgroundColor', note: 'Estilos via JavaScript'},
  {id: 'js-array', category: 'js', group: 'Listas e Textos', pt: 'tamanho / mapear / filtrar / paraCada', en: 'length / map / filter / forEach', note: 'Também: empurrar, inclui, juntar, dividir, aparar, substituir'},
];

