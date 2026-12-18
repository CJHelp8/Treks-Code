import {LanguageTab} from '../types/snippet';
import {extractHtmlClasses, extractHtmlIds} from './diagnostics';
import {
  PT_CSS_AT_RULE_SEEDS,
  PT_CSS_PROPERTY_SEEDS,
  PT_CSS_PSEUDO_SEEDS,
  PT_CSS_VALUES_BY_PROP,
  PT_HTML_ATTR_SEEDS,
  PT_HTML_TAG_SEEDS,
  PT_JS_GENERIC_MEMBER_SEEDS,
  PT_JS_MEMBER_SEEDS_BY_RECEIVER,
  PT_JS_TOP_LEVEL_SEEDS,
  normalizePtKey,
  resolvePtCssPropToEnglish,
  resolvePtHtmlAttrToEnglish,
  resolvePtHtmlTagToEnglish,
  resolvePtJsReceiverToEnglish,
} from './portugueseCode';

export type CompletionKind =
  | 'tag'
  | 'attr'
  | 'prop'
  | 'value'
  | 'fn'
  | 'method'
  | 'keyword'
  | 'snippet'
  | 'var';

export interface AutocompleteItem {
  id: string;
  label: string;
  kind: CompletionKind;
  detail: string;
  insertText: string;
  score: number;
}

export interface AutocompleteResult {
  items: AutocompleteItem[];
  replaceStart: number;
  replaceEnd: number;
  query: string;
}

interface RawSuggestion {
  label: string;
  kind: CompletionKind;
  detail: string;
  insertText: string;
  baseBoost?: number;
}

const HTML_VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const HTML_TAG_SUGGESTIONS: RawSuggestion[] = [
  {label: 'div', kind: 'tag', detail: 'Contêiner genérico de bloco', insertText: '<div>$0</div>', baseBoost: 18},
  {label: 'span', kind: 'tag', detail: 'Contêiner em linha', insertText: '<span>$0</span>', baseBoost: 15},
  {label: 'p', kind: 'tag', detail: 'Parágrafo de texto', insertText: '<p>$0</p>', baseBoost: 16},
  {label: 'h1', kind: 'tag', detail: 'Título principal', insertText: '<h1>$0</h1>', baseBoost: 16},
  {label: 'h2', kind: 'tag', detail: 'Subtítulo nível 2', insertText: '<h2>$0</h2>', baseBoost: 14},
  {label: 'h3', kind: 'tag', detail: 'Subtítulo nível 3', insertText: '<h3>$0</h3>', baseBoost: 12},
  {label: 'button', kind: 'tag', detail: 'Botão interativo', insertText: '<button type="button">$0</button>', baseBoost: 17},
  {label: 'a', kind: 'tag', detail: 'Link de navegação', insertText: '<a href="$0"></a>', baseBoost: 16},
  {label: 'img', kind: 'tag', detail: 'Imagem', insertText: '<img src="$0" alt="">', baseBoost: 15},
  {label: 'input', kind: 'tag', detail: 'Campo de entrada', insertText: '<input type="$0">', baseBoost: 16},
  {label: 'label', kind: 'tag', detail: 'Rótulo de formulário', insertText: '<label>$0</label>', baseBoost: 11},
  {label: 'form', kind: 'tag', detail: 'Formulário', insertText: '<form>\n  $0\n</form>', baseBoost: 13},
  {label: 'textarea', kind: 'tag', detail: 'Área de texto multilinha', insertText: '<textarea>$0</textarea>', baseBoost: 10},
  {label: 'select', kind: 'tag', detail: 'Lista suspensa', insertText: '<select>\n  <option value="$0"></option>\n</select>', baseBoost: 10},
  {label: 'option', kind: 'tag', detail: 'Opção de select', insertText: '<option value="$0"></option>', baseBoost: 9},
  {label: 'ul', kind: 'tag', detail: 'Lista não ordenada', insertText: '<ul>\n  <li>$0</li>\n</ul>', baseBoost: 14},
  {label: 'ol', kind: 'tag', detail: 'Lista ordenada', insertText: '<ol>\n  <li>$0</li>\n</ol>', baseBoost: 11},
  {label: 'li', kind: 'tag', detail: 'Item de lista', insertText: '<li>$0</li>', baseBoost: 14},
  {label: 'main', kind: 'tag', detail: 'Conteúdo principal', insertText: '<main>\n  $0\n</main>', baseBoost: 14},
  {label: 'header', kind: 'tag', detail: 'Cabeçalho da página/seção', insertText: '<header>\n  $0\n</header>', baseBoost: 14},
  {label: 'nav', kind: 'tag', detail: 'Barra de navegação', insertText: '<nav>\n  $0\n</nav>', baseBoost: 12},
  {label: 'section', kind: 'tag', detail: 'Seção temática', insertText: '<section>\n  $0\n</section>', baseBoost: 14},
  {label: 'article', kind: 'tag', detail: 'Conteúdo independente', insertText: '<article>\n  $0\n</article>', baseBoost: 10},
  {label: 'aside', kind: 'tag', detail: 'Conteúdo lateral', insertText: '<aside>\n  $0\n</aside>', baseBoost: 9},
  {label: 'footer', kind: 'tag', detail: 'Rodapé', insertText: '<footer>\n  $0\n</footer>', baseBoost: 12},
  {label: 'strong', kind: 'tag', detail: 'Texto com ênfase forte', insertText: '<strong>$0</strong>', baseBoost: 10},
  {label: 'em', kind: 'tag', detail: 'Texto enfatizado', insertText: '<em>$0</em>', baseBoost: 9},
  {label: 'code', kind: 'tag', detail: 'Trecho de código', insertText: '<code>$0</code>', baseBoost: 9},
  {label: 'pre', kind: 'tag', detail: 'Texto pré-formatado', insertText: '<pre>$0</pre>', baseBoost: 8},
  {label: 'br', kind: 'tag', detail: 'Quebra de linha', insertText: '<br>', baseBoost: 11},
  {label: 'hr', kind: 'tag', detail: 'Linha divisória', insertText: '<hr>', baseBoost: 10},
  {label: 'table', kind: 'tag', detail: 'Tabela', insertText: '<table>\n  <tr>\n    <td>$0</td>\n  </tr>\n</table>', baseBoost: 9},
  {label: 'thead', kind: 'tag', detail: 'Cabeçalho da tabela', insertText: '<thead>\n  $0\n</thead>', baseBoost: 7},
  {label: 'tbody', kind: 'tag', detail: 'Corpo da tabela', insertText: '<tbody>\n  $0\n</tbody>', baseBoost: 7},
  {label: 'tr', kind: 'tag', detail: 'Linha da tabela', insertText: '<tr>\n  <td>$0</td>\n</tr>', baseBoost: 8},
  {label: 'th', kind: 'tag', detail: 'Célula de cabeçalho', insertText: '<th>$0</th>', baseBoost: 7},
  {label: 'td', kind: 'tag', detail: 'Célula da tabela', insertText: '<td>$0</td>', baseBoost: 8},
  {label: 'canvas', kind: 'tag', detail: 'Área de desenho 2D/3D', insertText: '<canvas id="$0"></canvas>', baseBoost: 10},
  {label: 'svg', kind: 'tag', detail: 'Gráfico vetorial SVG', insertText: '<svg viewBox="0 0 24 24">\n  $0\n</svg>', baseBoost: 10},
  {label: 'video', kind: 'tag', detail: 'Reprodutor de vídeo', insertText: '<video src="$0" controls></video>', baseBoost: 9},
  {label: 'audio', kind: 'tag', detail: 'Reprodutor de áudio', insertText: '<audio src="$0" controls></audio>', baseBoost: 8},
  {label: 'iframe', kind: 'tag', detail: 'Quadro embutido', insertText: '<iframe src="$0"></iframe>', baseBoost: 8},
  {label: 'dialog', kind: 'tag', detail: 'Caixa de diálogo modal', insertText: '<dialog>\n  $0\n</dialog>', baseBoost: 8},
  {label: 'details', kind: 'tag', detail: 'Bloco expansível', insertText: '<details>\n  <summary>$0</summary>\n</details>', baseBoost: 8},
  {label: 'script', kind: 'tag', detail: 'Script embutido', insertText: '<script>\n  $0\n</script>', baseBoost: 10},
  {label: 'style', kind: 'tag', detail: 'Estilos embutidos', insertText: '<style>\n  $0\n</style>', baseBoost: 10},
  {label: 'link', kind: 'tag', detail: 'Vínculo externo (CSS/ícone)', insertText: '<link rel="stylesheet" href="$0">', baseBoost: 9},
  {label: 'meta', kind: 'tag', detail: 'Metadado do documento', insertText: '<meta name="$0" content="">', baseBoost: 8},
  {label: 'title', kind: 'tag', detail: 'Título da aba', insertText: '<title>$0</title>', baseBoost: 8},
  {label: 'head', kind: 'tag', detail: 'Cabeçalho do documento', insertText: '<head>\n  $0\n</head>', baseBoost: 7},
  {label: 'body', kind: 'tag', detail: 'Corpo do documento', insertText: '<body>\n  $0\n</body>', baseBoost: 7},
  {label: 'html', kind: 'tag', detail: 'Raiz do documento HTML', insertText: '<html lang="pt-BR">\n  $0\n</html>', baseBoost: 7},
  {
    label: '!',
    kind: 'snippet',
    detail: 'Estrutura básica HTML5',
    insertText:
      '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Documento</title>\n</head>\n<body>\n  $0\n</body>\n</html>',
    baseBoost: 20,
  },
];

const HTML_GLOBAL_ATTRS: RawSuggestion[] = [
  {label: 'class', kind: 'attr', detail: 'Classes CSS do elemento', insertText: 'class="$0"', baseBoost: 20},
  {label: 'id', kind: 'attr', detail: 'Identificador único', insertText: 'id="$0"', baseBoost: 19},
  {label: 'style', kind: 'attr', detail: 'Estilo inline CSS', insertText: 'style="$0"', baseBoost: 15},
  {label: 'title', kind: 'attr', detail: 'Texto de dica ao passar o mouse', insertText: 'title="$0"', baseBoost: 12},
  {label: 'hidden', kind: 'attr', detail: 'Ocultar elemento', insertText: 'hidden', baseBoost: 10},
  {label: 'tabindex', kind: 'attr', detail: 'Ordem de foco pelo teclado', insertText: 'tabindex="$0"', baseBoost: 9},
  {label: 'aria-label', kind: 'attr', detail: 'Rótulo de acessibilidade', insertText: 'aria-label="$0"', baseBoost: 11},
  {label: 'role', kind: 'attr', detail: 'Função semântica ARIA', insertText: 'role="$0"', baseBoost: 10},
  {label: 'data-', kind: 'attr', detail: 'Atributo personalizado data-*', insertText: 'data-$0=""', baseBoost: 11},
  {label: 'onclick', kind: 'attr', detail: 'Evento ao clicar', insertText: 'onclick="$0"', baseBoost: 11},
  {label: 'oninput', kind: 'attr', detail: 'Evento ao digitar', insertText: 'oninput="$0"', baseBoost: 9},
  {label: 'onchange', kind: 'attr', detail: 'Evento ao alterar valor', insertText: 'onchange="$0"', baseBoost: 9},
];

const HTML_TAG_ATTRS: Record<string, RawSuggestion[]> = {
  a: [
    {label: 'href', kind: 'attr', detail: 'URL de destino do link', insertText: 'href="$0"', baseBoost: 24},
    {label: 'target', kind: 'attr', detail: 'Onde abrir o link', insertText: 'target="$0"', baseBoost: 18},
    {label: 'rel', kind: 'attr', detail: 'Relação do link', insertText: 'rel="$0"', baseBoost: 14},
    {label: 'download', kind: 'attr', detail: 'Baixar arquivo vinculado', insertText: 'download="$0"', baseBoost: 12},
  ],
  img: [
    {label: 'src', kind: 'attr', detail: 'Caminho ou URL da imagem', insertText: 'src="$0"', baseBoost: 24},
    {label: 'alt', kind: 'attr', detail: 'Texto alternativo descritivo', insertText: 'alt="$0"', baseBoost: 22},
    {label: 'width', kind: 'attr', detail: 'Largura em pixels', insertText: 'width="$0"', baseBoost: 14},
    {label: 'height', kind: 'attr', detail: 'Altura em pixels', insertText: 'height="$0"', baseBoost: 14},
    {label: 'loading', kind: 'attr', detail: 'Carregamento (lazy / eager)', insertText: 'loading="$0"', baseBoost: 13},
  ],
  input: [
    {label: 'type', kind: 'attr', detail: 'Tipo do campo', insertText: 'type="$0"', baseBoost: 25},
    {label: 'placeholder', kind: 'attr', detail: 'Texto de exemplo', insertText: 'placeholder="$0"', baseBoost: 22},
    {label: 'value', kind: 'attr', detail: 'Valor inicial', insertText: 'value="$0"', baseBoost: 18},
    {label: 'name', kind: 'attr', detail: 'Nome do campo no formulário', insertText: 'name="$0"', baseBoost: 18},
    {label: 'required', kind: 'attr', detail: 'Campo obrigatório', insertText: 'required', baseBoost: 16},
    {label: 'disabled', kind: 'attr', detail: 'Desabilitar campo', insertText: 'disabled', baseBoost: 14},
    {label: 'min', kind: 'attr', detail: 'Valor mínimo', insertText: 'min="$0"', baseBoost: 11},
    {label: 'max', kind: 'attr', detail: 'Valor máximo', insertText: 'max="$0"', baseBoost: 11},
  ],
  button: [
    {label: 'type', kind: 'attr', detail: 'button, submit ou reset', insertText: 'type="$0"', baseBoost: 24},
    {label: 'disabled', kind: 'attr', detail: 'Desabilitar botão', insertText: 'disabled', baseBoost: 16},
  ],
  label: [
    {label: 'for', kind: 'attr', detail: 'ID do campo associado', insertText: 'for="$0"', baseBoost: 24},
  ],
  form: [
    {label: 'action', kind: 'attr', detail: 'URL de envio', insertText: 'action="$0"', baseBoost: 20},
    {label: 'method', kind: 'attr', detail: 'Método HTTP (get / post)', insertText: 'method="$0"', baseBoost: 18},
    {label: 'onsubmit', kind: 'attr', detail: 'Evento ao enviar', insertText: 'onsubmit="$0"', baseBoost: 16},
  ],
  link: [
    {label: 'rel', kind: 'attr', detail: 'Relação (stylesheet, icon...)', insertText: 'rel="$0"', baseBoost: 24},
    {label: 'href', kind: 'attr', detail: 'URL do recurso', insertText: 'href="$0"', baseBoost: 24},
  ],
  script: [
    {label: 'src', kind: 'attr', detail: 'URL do script externo', insertText: 'src="$0"', baseBoost: 24},
    {label: 'type', kind: 'attr', detail: 'Tipo (module)', insertText: 'type="$0"', baseBoost: 18},
    {label: 'defer', kind: 'attr', detail: 'Executar após HTML', insertText: 'defer', baseBoost: 16},
  ],
  textarea: [
    {label: 'rows', kind: 'attr', detail: 'Número de linhas visíveis', insertText: 'rows="$0"', baseBoost: 20},
    {label: 'placeholder', kind: 'attr', detail: 'Texto de exemplo', insertText: 'placeholder="$0"', baseBoost: 20},
    {label: 'name', kind: 'attr', detail: 'Nome do campo', insertText: 'name="$0"', baseBoost: 16},
  ],
  video: [
    {label: 'src', kind: 'attr', detail: 'URL do vídeo', insertText: 'src="$0"', baseBoost: 24},
    {label: 'controls', kind: 'attr', detail: 'Exibir controles', insertText: 'controls', baseBoost: 22},
    {label: 'autoplay', kind: 'attr', detail: 'Reproduzir automaticamente', insertText: 'autoplay', baseBoost: 14},
    {label: 'loop', kind: 'attr', detail: 'Repetir vídeo', insertText: 'loop', baseBoost: 14},
    {label: 'muted', kind: 'attr', detail: 'Iniciar sem som', insertText: 'muted', baseBoost: 14},
  ],
  audio: [
    {label: 'src', kind: 'attr', detail: 'URL do áudio', insertText: 'src="$0"', baseBoost: 24},
    {label: 'controls', kind: 'attr', detail: 'Exibir controles', insertText: 'controls', baseBoost: 22},
  ],
};

const HTML_ATTR_VALUES: Record<string, string[]> = {
  type: ['text', 'button', 'submit', 'email', 'password', 'number', 'checkbox', 'radio', 'date', 'range', 'color', 'file', 'search', 'hidden'],
  target: ['_blank', '_self', '_parent', '_top'],
  rel: ['stylesheet', 'noopener noreferrer', 'icon', 'preconnect'],
  loading: ['lazy', 'eager'],
  method: ['post', 'get'],
};

const CSS_PROPERTY_ITEMS: {name: string; detail: string; defaultVal?: string; boost?: number}[] = [
  {name: 'display', detail: 'Tipo de exibição (flex, grid, block...)', boost: 22},
  {name: 'position', detail: 'Posicionamento (relative, absolute...)', boost: 20},
  {name: 'flex', detail: 'Crescimento e encolhimento flex', boost: 17},
  {name: 'flex-direction', detail: 'Direção dos itens flex', boost: 19},
  {name: 'flex-wrap', detail: 'Quebra de linha em flex', boost: 15},
  {name: 'justify-content', detail: 'Alinhamento no eixo principal', boost: 20},
  {name: 'align-items', detail: 'Alinhamento no eixo cruzado', boost: 20},
  {name: 'align-self', detail: 'Alinhamento individual do item', boost: 14},
  {name: 'gap', detail: 'Espaçamento entre itens flex/grid', boost: 20},
  {name: 'grid-template-columns', detail: 'Colunas do Grid', boost: 18},
  {name: 'grid-template-rows', detail: 'Linhas do Grid', boost: 14},
  {name: 'place-items', detail: 'Alinha itens nos dois eixos', boost: 15},
  {name: 'width', detail: 'Largura do elemento', boost: 21},
  {name: 'height', detail: 'Altura do elemento', boost: 21},
  {name: 'min-width', detail: 'Largura mínima', boost: 14},
  {name: 'max-width', detail: 'Largura máxima', boost: 16},
  {name: 'min-height', detail: 'Altura mínima', boost: 15},
  {name: 'max-height', detail: 'Altura máxima', boost: 14},
  {name: 'margin', detail: 'Margem externa', boost: 21},
  {name: 'margin-top', detail: 'Margem superior', boost: 15},
  {name: 'margin-right', detail: 'Margem direita', boost: 14},
  {name: 'margin-bottom', detail: 'Margem inferior', boost: 15},
  {name: 'margin-left', detail: 'Margem esquerda', boost: 14},
  {name: 'padding', detail: 'Espaçamento interno', boost: 21},
  {name: 'padding-top', detail: 'Espaçamento interno superior', boost: 14},
  {name: 'padding-right', detail: 'Espaçamento interno direito', boost: 13},
  {name: 'padding-bottom', detail: 'Espaçamento interno inferior', boost: 14},
  {name: 'padding-left', detail: 'Espaçamento interno esquerdo', boost: 13},
  {name: 'color', detail: 'Cor do texto', boost: 22},
  {name: 'background', detail: 'Fundo (cor, gradiente ou imagem)', boost: 20},
  {name: 'background-color', detail: 'Cor de fundo', boost: 21},
  {name: 'background-image', detail: 'Imagem ou gradiente de fundo', boost: 15},
  {name: 'background-size', detail: 'Tamanho da imagem de fundo', boost: 13},
  {name: 'background-position', detail: 'Posição da imagem de fundo', boost: 12},
  {name: 'font-family', detail: 'Família tipográfica', boost: 18},
  {name: 'font-size', detail: 'Tamanho da fonte', boost: 20},
  {name: 'font-weight', detail: 'Peso/espessura da fonte', boost: 18},
  {name: 'font-style', detail: 'Estilo da fonte (normal, italic)', boost: 12},
  {name: 'line-height', detail: 'Altura da linha', boost: 16},
  {name: 'letter-spacing', detail: 'Espaçamento entre letras', boost: 13},
  {name: 'text-align', detail: 'Alinhamento do texto', boost: 18},
  {name: 'text-decoration', detail: 'Decoração do texto (underline, none...)', boost: 15},
  {name: 'text-transform', detail: 'Transformação (uppercase, capitalize...)', boost: 13},
  {name: 'text-overflow', detail: 'Comportamento ao exceder linha', boost: 11},
  {name: 'white-space', detail: 'Tratamento de espaços/quebras', boost: 12},
  {name: 'border', detail: 'Borda completa (espessura estilo cor)', boost: 20},
  {name: 'border-radius', detail: 'Arredondamento dos cantos', boost: 20},
  {name: 'border-color', detail: 'Cor da borda', boost: 14},
  {name: 'border-width', detail: 'Espessura da borda', boost: 13},
  {name: 'border-style', detail: 'Estilo da borda', boost: 12},
  {name: 'border-top', detail: 'Borda superior', boost: 12},
  {name: 'border-bottom', detail: 'Borda inferior', boost: 12},
  {name: 'outline', detail: 'Contorno externo (foco)', boost: 14},
  {name: 'box-shadow', detail: 'Sombra da caixa', boost: 18},
  {name: 'box-sizing', detail: 'Modelo de cálculo de largura/altura', boost: 16},
  {name: 'opacity', detail: 'Transparência (0 a 1)', boost: 17},
  {name: 'overflow', detail: 'Comportamento ao transbordar', boost: 17},
  {name: 'overflow-x', detail: 'Transbordamento horizontal', boost: 12},
  {name: 'overflow-y', detail: 'Transbordamento vertical', boost: 12},
  {name: 'cursor', detail: 'Cursor do mouse', boost: 18},
  {name: 'z-index', detail: 'Ordem de empilhamento', boost: 16},
  {name: 'top', detail: 'Deslocamento superior', boost: 15},
  {name: 'right', detail: 'Deslocamento direito', boost: 14},
  {name: 'bottom', detail: 'Deslocamento inferior', boost: 14},
  {name: 'left', detail: 'Deslocamento esquerdo', boost: 15},
  {name: 'inset', detail: 'Atalho top/right/bottom/left', boost: 14},
  {name: 'transform', detail: 'Transformações 2D/3D', boost: 18},
  {name: 'transition', detail: 'Transição animada de propriedades', boost: 19},
  {name: 'animation', detail: 'Animação com @keyframes', boost: 15},
  {name: 'filter', detail: 'Filtros visuais (blur, brightness...)', boost: 13},
  {name: 'backdrop-filter', detail: 'Filtro no fundo atrás do elemento', boost: 13},
  {name: 'object-fit', detail: 'Ajuste de mídia (cover, contain...)', boost: 14},
  {name: 'aspect-ratio', detail: 'Proporção largura/altura', boost: 14},
  {name: 'pointer-events', detail: 'Interação com ponteiro (none, auto)', boost: 13},
  {name: 'user-select', detail: 'Permissão de seleção de texto', boost: 12},
  {name: 'visibility', detail: 'Visibilidade (visible, hidden)', boost: 12},
  {name: 'list-style', detail: 'Marcador de lista (none, disc...)', boost: 12},
  {name: 'scroll-behavior', detail: 'Rolagem suave (smooth, auto)', boost: 12},
  {name: 'accent-color', detail: 'Cor de destaque de inputs nativos', boost: 11},
];

const CSS_STANDARD_COLORS = [
  'white',
  'black',
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'purple',
  'pink',
  'gray',
  'cyan',
  'teal',
  'indigo',
  'violet',
  'coral',
  'gold',
  'silver',
  'transparent',
  'currentColor',
  'inherit',
];

const PT_CSS_STANDARD_COLORS = [
  'branco',
  'preto',
  'vermelho',
  'azul',
  'verde',
  'amarelo',
  'laranja',
  'roxo',
  'rosa',
  'cinza',
  'ciano',
  'dourado',
  'prata',
  'transparente',
];

const CSS_VALUES_BY_PROP: Record<string, string[]> = {
  display: ['flex', 'grid', 'block', 'inline-block', 'inline-flex', 'inline', 'none', 'contents'],
  position: ['relative', 'absolute', 'fixed', 'sticky', 'static'],
  'flex-direction': ['column', 'row', 'column-reverse', 'row-reverse'],
  'flex-wrap': ['wrap', 'nowrap', 'wrap-reverse'],
  'justify-content': ['center', 'space-between', 'space-around', 'space-evenly', 'flex-start', 'flex-end'],
  'align-items': ['center', 'flex-start', 'flex-end', 'stretch', 'baseline'],
  'align-self': ['center', 'flex-start', 'flex-end', 'stretch', 'auto'],
  'place-items': ['center', 'start', 'end', 'stretch'],
  width: ['100%', 'auto', 'fit-content', 'max-content', 'min-content', '100vw', '0'],
  height: ['100%', 'auto', '100vh', '100dvh', 'fit-content', '0'],
  'min-width': ['0', '100%', 'fit-content', 'max-content'],
  'max-width': ['100%', 'none', '1200px', '800px', '600px'],
  'min-height': ['100vh', '100dvh', '100%', '0'],
  'max-height': ['100%', '100vh', 'none'],
  margin: ['0 auto', '0', 'auto', '16px', '8px', '24px'],
  'margin-top': ['0', 'auto', '8px', '16px', '24px'],
  'margin-right': ['0', 'auto', '8px', '16px'],
  'margin-bottom': ['0', 'auto', '8px', '16px', '24px'],
  'margin-left': ['0', 'auto', '8px', '16px'],
  padding: ['16px', '12px 16px', '8px 16px', '0', '24px'],
  'padding-top': ['0', '8px', '12px', '16px', '24px'],
  'padding-right': ['0', '8px', '12px', '16px'],
  'padding-bottom': ['0', '8px', '12px', '16px', '24px'],
  'padding-left': ['0', '8px', '12px', '16px'],
  gap: ['8px', '12px', '16px', '24px', '0'],
  'grid-template-columns': ['repeat(2, 1fr)', 'repeat(3, 1fr)', 'repeat(auto-fit, minmax(220px, 1fr))', '1fr 1fr'],
  'font-family': ['system-ui, sans-serif', 'Arial, sans-serif', 'monospace', 'serif', 'sans-serif'],
  'font-size': ['16px', '14px', '18px', '24px', '32px', '1rem', '1.25rem'],
  'text-align': ['center', 'left', 'right', 'justify'],
  'text-decoration': ['none', 'underline', 'line-through'],
  'text-transform': ['uppercase', 'lowercase', 'capitalize', 'none'],
  'font-weight': ['400', '500', '600', '700', 'bold', 'normal'],
  'font-style': ['italic', 'normal'],
  'line-height': ['1.5', '1.4', '1.6', '1', 'normal'],
  'box-sizing': ['border-box', 'content-box'],
  cursor: ['pointer', 'default', 'not-allowed', 'grab', 'text', 'move'],
  overflow: ['hidden', 'auto', 'scroll', 'visible', 'clip'],
  'overflow-x': ['hidden', 'auto', 'scroll', 'visible'],
  'overflow-y': ['hidden', 'auto', 'scroll', 'visible'],
  'object-fit': ['cover', 'contain', 'fill', 'none', 'scale-down'],
  'pointer-events': ['none', 'auto'],
  'user-select': ['none', 'text', 'all', 'auto'],
  visibility: ['hidden', 'visible', 'collapse'],
  'list-style': ['none', 'disc', 'decimal'],
  'scroll-behavior': ['smooth', 'auto'],
  'white-space': ['nowrap', 'pre', 'pre-wrap', 'normal'],
  'border-style': ['solid', 'dashed', 'dotted', 'none'],
  'border-radius': ['8px', '12px', '9999px', '50%', '4px', '0'],
  'box-shadow': ['0 4px 12px rgba(0, 0, 0, 0.12)', '0 8px 24px rgba(0, 0, 0, 0.16)', 'none'],
  opacity: ['0', '0.5', '0.8', '1'],
  'z-index': ['1', '10', '50', '100', 'auto'],
  top: ['0', '50%', 'auto', '16px'],
  right: ['0', '50%', 'auto', '16px'],
  bottom: ['0', '50%', 'auto', '16px'],
  left: ['0', '50%', 'auto', '16px'],
  inset: ['0', 'auto'],
  color: [...CSS_STANDARD_COLORS, '#$0', 'rgb($0)', 'rgba($0)', 'hsl($0)'],
  'background-color': [...CSS_STANDARD_COLORS, '#$0', 'rgb($0)', 'rgba($0)', 'hsl($0)'],
  'border-color': [...CSS_STANDARD_COLORS, '#$0', 'rgb($0)', 'hsl($0)'],
  'outline-color': [...CSS_STANDARD_COLORS, '#$0', 'rgb($0)'],
  'accent-color': [...CSS_STANDARD_COLORS, '#$0', 'auto'],
  background: ['transparent', 'none', 'linear-gradient($0)', 'radial-gradient($0)', ...CSS_STANDARD_COLORS, '#$0'],
  border: ['1px solid $0', '2px solid $0', 'solid', 'dashed', 'dotted', 'none', ...CSS_STANDARD_COLORS],
  outline: ['none', '2px solid $0', '1px solid $0'],
  transition: ['all 200ms ease', 'transform 200ms ease, opacity 200ms ease', 'all 300ms ease-in-out', 'none'],
  transform: ['translateY($0)', 'translateX($0)', 'scale($0)', 'rotate($0deg)', 'none'],
  filter: ['blur($0px)', 'brightness($0)', 'contrast($0)', 'none'],
  'backdrop-filter': ['blur($0px)', 'none'],
  animation: ['$0 1s ease infinite', 'none'],
};

const CSS_GENERIC_VALUES: RawSuggestion[] = [
  {label: 'var(--)', kind: 'value', detail: 'Variável CSS', insertText: 'var(--$0)', baseBoost: 12},
  {label: 'calc()', kind: 'value', detail: 'Cálculo de medida CSS', insertText: 'calc($0)', baseBoost: 12},
  {label: 'clamp()', kind: 'value', detail: 'Valor limitado (min, ideal, max)', insertText: 'clamp($0)', baseBoost: 10},
  {label: 'rgb()', kind: 'value', detail: 'Cor RGB', insertText: 'rgb($0)', baseBoost: 10},
  {label: 'rgba()', kind: 'value', detail: 'Cor RGBA com transparência', insertText: 'rgba($0)', baseBoost: 10},
  {label: 'linear-gradient()', kind: 'value', detail: 'Gradiente linear', insertText: 'linear-gradient($0)', baseBoost: 10},
  {label: 'auto', kind: 'value', detail: 'Valor automático', insertText: 'auto', baseBoost: 9},
  {label: 'inherit', kind: 'value', detail: 'Herdar do elemento pai', insertText: 'inherit', baseBoost: 8},
  {label: 'none', kind: 'value', detail: 'Sem valor / desativado', insertText: 'none', baseBoost: 9},
  {label: '100%', kind: 'value', detail: 'Cem por cento', insertText: '100%', baseBoost: 8},
];

const CSS_AT_RULES: RawSuggestion[] = [
  {label: '@media', kind: 'snippet', detail: 'Regra responsiva por tela', insertText: '@media (max-width: 768px) {\n  $0\n}', baseBoost: 20},
  {label: '@keyframes', kind: 'snippet', detail: 'Definir animação CSS', insertText: '@keyframes $0 {\n  from {\n    opacity: 0;\n  }\n  to {\n    opacity: 1;\n  }\n}', baseBoost: 18},
  {label: '@import', kind: 'keyword', detail: 'Importar folha de estilo', insertText: "@import url('$0');", baseBoost: 14},
  {label: '@supports', kind: 'snippet', detail: 'Verificar suporte do navegador', insertText: '@supports ($0) {\n  \n}', baseBoost: 12},
  {label: '@layer', kind: 'snippet', detail: 'Camada de cascata CSS', insertText: '@layer $0 {\n  \n}', baseBoost: 10},
];

const CSS_PSEUDOS: RawSuggestion[] = [
  {label: ':hover', kind: 'keyword', detail: 'Ao passar o mouse', insertText: ':hover', baseBoost: 20},
  {label: ':focus', kind: 'keyword', detail: 'Quando focado', insertText: ':focus', baseBoost: 18},
  {label: ':focus-visible', kind: 'keyword', detail: 'Foco via teclado', insertText: ':focus-visible', baseBoost: 16},
  {label: ':active', kind: 'keyword', detail: 'Enquanto pressionado', insertText: ':active', baseBoost: 16},
  {label: ':first-child', kind: 'keyword', detail: 'Primeiro filho', insertText: ':first-child', baseBoost: 14},
  {label: ':last-child', kind: 'keyword', detail: 'Último filho', insertText: ':last-child', baseBoost: 14},
  {label: ':nth-child()', kind: 'keyword', detail: 'Filho na posição N', insertText: ':nth-child($0)', baseBoost: 13},
  {label: ':not()', kind: 'keyword', detail: 'Negação de seletor', insertText: ':not($0)', baseBoost: 12},
  {label: ':root', kind: 'keyword', detail: 'Raiz do documento (variáveis)', insertText: ':root', baseBoost: 15},
  {label: '::before', kind: 'keyword', detail: 'Pseudo-elemento antes', insertText: '::before', baseBoost: 15},
  {label: '::after', kind: 'keyword', detail: 'Pseudo-elemento depois', insertText: '::after', baseBoost: 15},
];

const JS_MEMBER_MAP: Record<string, RawSuggestion[]> = {
  document: [
    {label: 'querySelector', kind: 'method', detail: 'document.querySelector(seletor)', insertText: "querySelector('$0')", baseBoost: 25},
    {label: 'querySelectorAll', kind: 'method', detail: 'document.querySelectorAll(seletor)', insertText: "querySelectorAll('$0')", baseBoost: 22},
    {label: 'getElementById', kind: 'method', detail: 'document.getElementById(id)', insertText: "getElementById('$0')", baseBoost: 24},
    {label: 'createElement', kind: 'method', detail: 'document.createElement(tag)', insertText: "createElement('$0')", baseBoost: 21},
    {label: 'addEventListener', kind: 'method', detail: 'Ouvir evento no documento', insertText: "addEventListener('$0', (e) => {\n  \n})", baseBoost: 18},
    {label: 'body', kind: 'var', detail: 'Elemento <body> do documento', insertText: 'body', baseBoost: 16},
    {label: 'head', kind: 'var', detail: 'Elemento <head> do documento', insertText: 'head', baseBoost: 12},
    {label: 'title', kind: 'var', detail: 'Título da página', insertText: 'title', baseBoost: 14},
  ],
  console: [
    {label: 'log', kind: 'method', detail: 'Exibir mensagem no console', insertText: 'log($0)', baseBoost: 26},
    {label: 'warn', kind: 'method', detail: 'Exibir aviso no console', insertText: 'warn($0)', baseBoost: 18},
    {label: 'error', kind: 'method', detail: 'Exibir erro no console', insertText: 'error($0)', baseBoost: 20},
    {label: 'info', kind: 'method', detail: 'Exibir informação no console', insertText: 'info($0)', baseBoost: 15},
    {label: 'table', kind: 'method', detail: 'Exibir dados em tabela', insertText: 'table($0)', baseBoost: 14},
    {label: 'clear', kind: 'method', detail: 'Limpar console', insertText: 'clear()', baseBoost: 12},
  ],
  Math: [
    {label: 'floor', kind: 'method', detail: 'Arredondar para baixo', insertText: 'floor($0)', baseBoost: 22},
    {label: 'ceil', kind: 'method', detail: 'Arredondar para cima', insertText: 'ceil($0)', baseBoost: 18},
    {label: 'round', kind: 'method', detail: 'Arredondar para o mais próximo', insertText: 'round($0)', baseBoost: 20},
    {label: 'random', kind: 'method', detail: 'Número aleatório entre 0 e 1', insertText: 'random()', baseBoost: 23},
    {label: 'max', kind: 'method', detail: 'Maior valor', insertText: 'max($0)', baseBoost: 18},
    {label: 'min', kind: 'method', detail: 'Menor valor', insertText: 'min($0)', baseBoost: 18},
    {label: 'abs', kind: 'method', detail: 'Valor absoluto', insertText: 'abs($0)', baseBoost: 16},
    {label: 'pow', kind: 'method', detail: 'Potência (base, expoente)', insertText: 'pow($0)', baseBoost: 14},
    {label: 'sqrt', kind: 'method', detail: 'Raiz quadrada', insertText: 'sqrt($0)', baseBoost: 15},
    {label: 'PI', kind: 'var', detail: 'Constante π (3.14159...)', insertText: 'PI', baseBoost: 16},
  ],
  JSON: [
    {label: 'parse', kind: 'method', detail: 'Converter texto JSON em objeto', insertText: 'parse($0)', baseBoost: 24},
    {label: 'stringify', kind: 'method', detail: 'Converter objeto em texto JSON', insertText: 'stringify($0)', baseBoost: 24},
  ],
  Object: [
    {label: 'keys', kind: 'method', detail: 'Chaves de um objeto', insertText: 'keys($0)', baseBoost: 22},
    {label: 'values', kind: 'method', detail: 'Valores de um objeto', insertText: 'values($0)', baseBoost: 20},
    {label: 'entries', kind: 'method', detail: 'Pares [chave, valor]', insertText: 'entries($0)', baseBoost: 20},
    {label: 'assign', kind: 'method', detail: 'Combinar propriedades', insertText: 'assign($0)', baseBoost: 14},
  ],
  Array: [
    {label: 'from', kind: 'method', detail: 'Criar array a partir de iterável', insertText: 'from($0)', baseBoost: 20},
    {label: 'isArray', kind: 'method', detail: 'Verificar se é um array', insertText: 'isArray($0)', baseBoost: 18},
  ],
  localStorage: [
    {label: 'getItem', kind: 'method', detail: 'Ler item salvo', insertText: "getItem('$0')", baseBoost: 24},
    {label: 'setItem', kind: 'method', detail: 'Salvar item', insertText: "setItem('$0', '')", baseBoost: 24},
    {label: 'removeItem', kind: 'method', detail: 'Remover item', insertText: "removeItem('$0')", baseBoost: 18},
    {label: 'clear', kind: 'method', detail: 'Limpar armazenamento', insertText: 'clear()', baseBoost: 14},
  ],
  classList: [
    {label: 'add', kind: 'method', detail: 'Adicionar classe CSS', insertText: "add('$0')", baseBoost: 24},
    {label: 'remove', kind: 'method', detail: 'Remover classe CSS', insertText: "remove('$0')", baseBoost: 22},
    {label: 'toggle', kind: 'method', detail: 'Alternar classe CSS', insertText: "toggle('$0')", baseBoost: 23},
    {label: 'contains', kind: 'method', detail: 'Verificar se possui classe', insertText: "contains('$0')", baseBoost: 18},
  ],
  style: [
    {label: 'color', kind: 'var', detail: 'Cor do texto', insertText: "color = '$0'", baseBoost: 20},
    {label: 'backgroundColor', kind: 'var', detail: 'Cor de fundo', insertText: "backgroundColor = '$0'", baseBoost: 20},
    {label: 'display', kind: 'var', detail: 'Modo de exibição', insertText: "display = '$0'", baseBoost: 19},
    {label: 'opacity', kind: 'var', detail: 'Opacidade do elemento', insertText: "opacity = '$0'", baseBoost: 16},
    {label: 'transform', kind: 'var', detail: 'Transformação CSS', insertText: "transform = '$0'", baseBoost: 16},
    {label: 'width', kind: 'var', detail: 'Largura CSS', insertText: "width = '$0'", baseBoost: 15},
    {label: 'height', kind: 'var', detail: 'Altura CSS', insertText: "height = '$0'", baseBoost: 15},
  ],
};

const JS_GENERIC_MEMBERS: RawSuggestion[] = [
  {label: 'addEventListener', kind: 'method', detail: 'Adicionar ouvinte de evento', insertText: "addEventListener('$0', (event) => {\n  \n})", baseBoost: 22},
  {label: 'textContent', kind: 'var', detail: 'Texto interno do elemento', insertText: 'textContent', baseBoost: 20},
  {label: 'innerHTML', kind: 'var', detail: 'HTML interno do elemento', insertText: 'innerHTML', baseBoost: 19},
  {label: 'value', kind: 'var', detail: 'Valor do campo de entrada', insertText: 'value', baseBoost: 20},
  {label: 'classList', kind: 'var', detail: 'Manipular classes CSS', insertText: 'classList', baseBoost: 19},
  {label: 'style', kind: 'var', detail: 'Estilos inline do elemento', insertText: 'style', baseBoost: 18},
  {label: 'setAttribute', kind: 'method', detail: 'Definir atributo HTML', insertText: "setAttribute('$0', '')", baseBoost: 15},
  {label: 'getAttribute', kind: 'method', detail: 'Ler atributo HTML', insertText: "getAttribute('$0')", baseBoost: 15},
  {label: 'appendChild', kind: 'method', detail: 'Inserir elemento filho', insertText: 'appendChild($0)', baseBoost: 16},
  {label: 'remove', kind: 'method', detail: 'Remover elemento do DOM', insertText: 'remove()', baseBoost: 14},
  {label: 'focus', kind: 'method', detail: 'Focar elemento', insertText: 'focus()', baseBoost: 14},
  {label: 'length', kind: 'var', detail: 'Quantidade de itens/caracteres', insertText: 'length', baseBoost: 21},
  {label: 'map', kind: 'method', detail: 'Transformar cada item do array', insertText: 'map((item) => $0)', baseBoost: 21},
  {label: 'filter', kind: 'method', detail: 'Filtrar itens do array', insertText: 'filter((item) => $0)', baseBoost: 20},
  {label: 'forEach', kind: 'method', detail: 'Percorrer cada item', insertText: 'forEach((item) => {\n  $0\n})', baseBoost: 20},
  {label: 'find', kind: 'method', detail: 'Encontrar primeiro item', insertText: 'find((item) => $0)', baseBoost: 17},
  {label: 'reduce', kind: 'method', detail: 'Reduzir array a um valor', insertText: 'reduce((acc, item) => $0, 0)', baseBoost: 15},
  {label: 'push', kind: 'method', detail: 'Adicionar ao final do array', insertText: 'push($0)', baseBoost: 18},
  {label: 'includes', kind: 'method', detail: 'Verificar se contém valor', insertText: 'includes($0)', baseBoost: 17},
  {label: 'join', kind: 'method', detail: 'Juntar itens em string', insertText: "join('$0')", baseBoost: 15},
  {label: 'split', kind: 'method', detail: 'Dividir string em array', insertText: "split('$0')", baseBoost: 16},
  {label: 'trim', kind: 'method', detail: 'Remover espaços das pontas', insertText: 'trim()', baseBoost: 16},
  {label: 'replace', kind: 'method', detail: 'Substituir trecho de texto', insertText: "replace('$0', '')", baseBoost: 15},
  {label: 'slice', kind: 'method', detail: 'Extrair fatia', insertText: 'slice($0)', baseBoost: 14},
  {label: 'toLowerCase', kind: 'method', detail: 'Converter para minúsculas', insertText: 'toLowerCase()', baseBoost: 14},
  {label: 'toUpperCase', kind: 'method', detail: 'Converter para maiúsculas', insertText: 'toUpperCase()', baseBoost: 14},
  {label: 'then', kind: 'method', detail: 'Tratar resultado da Promise', insertText: 'then(($0) => {\n  \n})', baseBoost: 16},
  {label: 'catch', kind: 'method', detail: 'Capturar erro da Promise', insertText: 'catch((erro) => {\n  $0\n})', baseBoost: 15},
];

const JS_TOP_LEVEL: RawSuggestion[] = [
  {label: 'console.log', kind: 'fn', detail: 'Imprimir no console', insertText: 'console.log($0);', baseBoost: 26},
  {label: 'document.querySelector', kind: 'fn', detail: 'Selecionar primeiro elemento CSS', insertText: "document.querySelector('$0')", baseBoost: 24},
  {label: 'document.querySelectorAll', kind: 'fn', detail: 'Selecionar todos os elementos', insertText: "document.querySelectorAll('$0')", baseBoost: 20},
  {label: 'document.getElementById', kind: 'fn', detail: 'Selecionar elemento por id', insertText: "document.getElementById('$0')", baseBoost: 23},
  {label: 'document.createElement', kind: 'fn', detail: 'Criar novo elemento HTML', insertText: "document.createElement('$0')", baseBoost: 20},
  {label: 'document', kind: 'var', detail: 'Objeto DOM da página', insertText: 'document', baseBoost: 22},
  {label: 'window', kind: 'var', detail: 'Janela global do navegador', insertText: 'window', baseBoost: 17},
  {label: 'console', kind: 'var', detail: 'Console de depuração', insertText: 'console', baseBoost: 21},
  {label: 'fetch', kind: 'fn', detail: 'Fazer requisição HTTP (Promise)', insertText: "fetch('$0')", baseBoost: 20},
  {label: 'setTimeout', kind: 'fn', detail: 'Executar função após atraso', insertText: 'setTimeout(() => {\n  $0\n}, 1000);', baseBoost: 21},
  {label: 'setInterval', kind: 'fn', detail: 'Executar função repetidamente', insertText: 'setInterval(() => {\n  $0\n}, 1000);', baseBoost: 19},
  {label: 'clearTimeout', kind: 'fn', detail: 'Cancelar temporizador setTimeout', insertText: 'clearTimeout($0);', baseBoost: 13},
  {label: 'clearInterval', kind: 'fn', detail: 'Cancelar repetição setInterval', insertText: 'clearInterval($0);', baseBoost: 13},
  {label: 'requestAnimationFrame', kind: 'fn', detail: 'Agendar atualização de quadro', insertText: 'requestAnimationFrame($0)', baseBoost: 14},
  {label: 'parseInt', kind: 'fn', detail: 'Converter string para inteiro', insertText: 'parseInt($0, 10)', baseBoost: 17},
  {label: 'parseFloat', kind: 'fn', detail: 'Converter string para decimal', insertText: 'parseFloat($0)', baseBoost: 16},
  {label: 'Number', kind: 'fn', detail: 'Converter valor para número', insertText: 'Number($0)', baseBoost: 16},
  {label: 'String', kind: 'fn', detail: 'Converter valor para texto', insertText: 'String($0)', baseBoost: 15},
  {label: 'Boolean', kind: 'fn', detail: 'Converter valor para booleano', insertText: 'Boolean($0)', baseBoost: 12},
  {label: 'Math', kind: 'var', detail: 'Funções e constantes matemáticas', insertText: 'Math', baseBoost: 18},
  {label: 'JSON', kind: 'var', detail: 'Manipulação de JSON', insertText: 'JSON', baseBoost: 18},
  {label: 'Array', kind: 'var', detail: 'Construtor e utilitários de Array', insertText: 'Array', baseBoost: 15},
  {label: 'Object', kind: 'var', detail: 'Utilitários de Objeto', insertText: 'Object', baseBoost: 15},
  {label: 'Date', kind: 'fn', detail: 'Data e hora atual', insertText: 'new Date($0)', baseBoost: 15},
  {label: 'Promise', kind: 'fn', detail: 'Operação assíncrona', insertText: 'new Promise((resolve, reject) => {\n  $0\n})', baseBoost: 14},
  {label: 'localStorage', kind: 'var', detail: 'Armazenamento local do navegador', insertText: 'localStorage', baseBoost: 16},
  {label: 'alert', kind: 'fn', detail: 'Exibir caixa de alerta', insertText: 'alert($0);', baseBoost: 14},
  {label: 'const', kind: 'keyword', detail: 'Declarar constante', insertText: 'const $0 = ', baseBoost: 24},
  {label: 'let', kind: 'keyword', detail: 'Declarar variável mutável', insertText: 'let $0 = ', baseBoost: 22},
  {label: 'function', kind: 'snippet', detail: 'Declarar função', insertText: 'function $0() {\n  \n}', baseBoost: 22},
  {label: 'async function', kind: 'snippet', detail: 'Declarar função assíncrona', insertText: 'async function $0() {\n  \n}', baseBoost: 18},
  {label: 'if', kind: 'snippet', detail: 'Condição if', insertText: 'if ($0) {\n  \n}', baseBoost: 22},
  {label: 'else', kind: 'snippet', detail: 'Bloco else', insertText: 'else {\n  $0\n}', baseBoost: 18},
  {label: 'else if', kind: 'snippet', detail: 'Condição else if', insertText: 'else if ($0) {\n  \n}', baseBoost: 17},
  {label: 'for', kind: 'snippet', detail: 'Laço for clássico', insertText: 'for (let i = 0; i < $0; i++) {\n  \n}', baseBoost: 20},
  {label: 'forof', kind: 'snippet', detail: 'Laço for...of sobre iterável', insertText: 'for (const item of $0) {\n  \n}', baseBoost: 17},
  {label: 'while', kind: 'snippet', detail: 'Laço while', insertText: 'while ($0) {\n  \n}', baseBoost: 16},
  {label: 'try', kind: 'snippet', detail: 'Tratamento de erro try/catch', insertText: 'try {\n  $0\n} catch (erro) {\n  console.error(erro);\n}', baseBoost: 17},
  {label: 'switch', kind: 'snippet', detail: 'Estrutura switch/case', insertText: 'switch ($0) {\n  case :\n    break;\n  default:\n    break;\n}', baseBoost: 14},
  {label: 'class', kind: 'snippet', detail: 'Definir classe', insertText: 'class $0 {\n  constructor() {\n    \n  }\n}', baseBoost: 15},
  {label: 'return', kind: 'keyword', detail: 'Retornar valor da função', insertText: 'return $0;', baseBoost: 20},
  {label: 'await', kind: 'keyword', detail: 'Aguardar Promise', insertText: 'await $0', baseBoost: 18},
];

function scoreCandidate(label: string, query: string, baseBoost = 0): number | null {
  if (!query) {
    return 50 + baseBoost;
  }
  const exactBonus = label.toLowerCase().startsWith(query.toLowerCase()) ? 2 : 0;
  const lowerLabel = normalizePtKey(label);
  const lowerQuery = normalizePtKey(query);

  if (lowerLabel === lowerQuery) {
    return 200 + baseBoost + exactBonus;
  }
  if (lowerLabel.startsWith(lowerQuery)) {
    return 140 - Math.min(25, label.length - query.length) + baseBoost + exactBonus;
  }
  const idx = lowerLabel.indexOf(lowerQuery);
  if (idx !== -1) {
    const boundaryBonus = idx > 0 && /[-_.\s]/.test(lowerLabel[idx - 1]) ? 20 : 0;
    return 90 + boundaryBonus - idx + baseBoost + exactBonus;
  }

  // Fuzzy subsequence match for longer queries
  let qIdx = 0;
  for (let i = 0; i < lowerLabel.length && qIdx < lowerQuery.length; i += 1) {
    if (lowerLabel[i] === lowerQuery[qIdx]) {
      qIdx += 1;
    }
  }
  if (qIdx === lowerQuery.length) {
    return 55 - (lowerLabel.length - lowerQuery.length) + baseBoost;
  }
  return null;
}

function rankSuggestions(
  candidates: RawSuggestion[],
  query: string,
  replaceStart: number,
  replaceEnd: number,
  limit = 12
): AutocompleteResult | null {
  const seen = new Set<string>();
  const scored: AutocompleteItem[] = [];

  for (const item of candidates) {
    const dedupKey = `${item.kind}:${item.label}`;
    if (seen.has(dedupKey)) continue;
    const score = scoreCandidate(item.label, query, item.baseBoost ?? 0);
    if (score === null) continue;
    seen.add(dedupKey);
    scored.push({
      id: dedupKey,
      label: item.label,
      kind: item.kind,
      detail: item.detail,
      insertText: item.insertText,
      score,
    });
  }

  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return {
    items: scored.slice(0, limit),
    replaceStart,
    replaceEnd,
    query,
  };
}

function isHtmlVoidOrPtVoid(tagName: string, portugueseMode: boolean): boolean {
  const lower = tagName.toLowerCase();
  if (HTML_VOID_TAGS.has(lower)) return true;
  if (!portugueseMode) return false;
  return HTML_VOID_TAGS.has(resolvePtHtmlTagToEnglish(lower));
}

function getUnclosedHtmlTagsBefore(source: string, portugueseMode: boolean): string[] {
  const stack: string[] = [];
  const masked = source.replace(/<!--[\s\S]*?-->/g, ' ');
  const tagRegex =
    /<\/?([a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F0-9-]*)(?:\s+(?:"[^"]*"|'[^']*'|[^>"'])*)?(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRegex.exec(masked)) !== null) {
    const full = m[0];
    const tag = m[1].toLowerCase();
    const isClosing = full.startsWith('</');
    const isSelf = m[2] === '/' || isHtmlVoidOrPtVoid(tag, portugueseMode);
    if (isSelf) continue;
    if (isClosing) {
      const idx = stack.lastIndexOf(tag);
      if (idx !== -1) {
        stack.splice(idx);
      }
    } else {
      stack.push(tag);
    }
  }
  return stack;
}

function findEmbeddedTagBlockBefore(
  before: string,
  tagNames: string[]
): {innerStart: number; innerCode: string} | null {
  const lowerBefore = before.toLowerCase();
  let bestOpenEnd = -1;

  for (const tag of tagNames) {
    const openNeedle = `<${tag}`;
    let searchFrom = 0;
    while (true) {
      const idx = lowerBefore.indexOf(openNeedle, searchFrom);
      if (idx === -1) break;
      const afterNameChar = lowerBefore[idx + openNeedle.length] ?? '';
      if (afterNameChar === '>' || /\s/.test(afterNameChar)) {
        const gtIdx = lowerBefore.indexOf('>', idx + openNeedle.length);
        if (gtIdx !== -1) {
          const closePattern = `</${tag}`;
          const closeIdx = lowerBefore.indexOf(closePattern, gtIdx + 1);
          if (closeIdx === -1 && gtIdx + 1 > bestOpenEnd) {
            bestOpenEnd = gtIdx + 1;
          }
        }
      }
      searchFrom = idx + openNeedle.length;
    }
  }

  if (bestOpenEnd === -1) return null;
  return {
    innerStart: bestOpenEnd,
    innerCode: before.slice(bestOpenEnd),
  };
}

function getHtmlSuggestions(
  code: string,
  cursorPos: number,
  manual: boolean,
  portugueseMode: boolean
): AutocompleteResult | null {
  const before = code.slice(0, cursorPos);

  const styleBlock = findEmbeddedTagBlockBefore(
    before,
    portugueseMode ? ['style', 'estilo'] : ['style']
  );
  if (styleBlock) {
    const afterCursor = code.slice(cursorPos);
    const closeMatch = afterCursor.match(/<\/(?:style|estilo)\s*>/i);
    const innerAfter = closeMatch ? afterCursor.slice(0, closeMatch.index) : '';
    const cssResult = getCssSuggestions(
      styleBlock.innerCode + innerAfter,
      styleBlock.innerCode.length,
      code,
      manual,
      portugueseMode
    );
    if (!cssResult) return null;
    return {
      ...cssResult,
      replaceStart: styleBlock.innerStart + cssResult.replaceStart,
      replaceEnd: styleBlock.innerStart + cssResult.replaceEnd,
    };
  }

  const scriptBlock = findEmbeddedTagBlockBefore(
    before,
    portugueseMode ? ['script', 'roteiro', 'programa'] : ['script']
  );
  if (scriptBlock) {
    const afterCursor = code.slice(cursorPos);
    const closeMatch = afterCursor.match(/<\/(?:script|roteiro|programa)\s*>/i);
    const innerAfter = closeMatch ? afterCursor.slice(0, closeMatch.index) : '';
    const jsResult = getJsSuggestions(
      scriptBlock.innerCode + innerAfter,
      scriptBlock.innerCode.length,
      code,
      manual,
      portugueseMode
    );
    if (!jsResult) return null;
    return {
      ...jsResult,
      replaceStart: scriptBlock.innerStart + jsResult.replaceStart,
      replaceEnd: scriptBlock.innerStart + jsResult.replaceEnd,
    };
  }

  const lineStart = before.lastIndexOf('\n') + 1;
  const lineBefore = before.slice(lineStart);

  const tagPool: RawSuggestion[] = portugueseMode
    ? [
        ...PT_HTML_TAG_SEEDS.map((s) => ({
          label: s.label,
          kind: 'tag' as const,
          detail: s.detail,
          insertText: s.insertText ?? `<${s.label}>$0</${s.label}>`,
          baseBoost: (s.boost ?? 16) + 4,
        })),
        ...HTML_TAG_SUGGESTIONS,
      ]
    : HTML_TAG_SUGGESTIONS;

  // 1) Closing tag after </
  const closeMatch = before.match(/<\/([a-zA-Z\u00C0-\u024F0-9-]*)$/);
  if (closeMatch) {
    const query = closeMatch[1];
    const replaceStart = cursorPos - closeMatch[0].length;
    const unclosed = getUnclosedHtmlTagsBefore(
      before.slice(0, replaceStart),
      portugueseMode
    ).reverse();
    const candidates: RawSuggestion[] = unclosed.map((tag, index) => ({
      label: `</${tag}>`,
      kind: 'tag',
      detail: index === 0 ? 'Fechar tag aberta mais recente' : 'Fechar tag aberta',
      insertText: `</${tag}>`,
      baseBoost: 40 - index * 4,
    }));
    for (const t of tagPool) {
      if (t.kind === 'tag' && !isHtmlVoidOrPtVoid(t.label, portugueseMode)) {
        candidates.push({
          label: `</${t.label}>`,
          kind: 'tag',
          detail: `Fechar tag <${t.label}>`,
          insertText: `</${t.label}>`,
          baseBoost: 5,
        });
      }
    }
    return rankSuggestions(candidates, query ? `</${query}` : '</', replaceStart, cursorPos);
  }

  // 2) Inside an open HTML tag (<div ... |)
  const lastOpenAngle = before.lastIndexOf('<');
  const lastCloseAngle = before.lastIndexOf('>');
  if (lastOpenAngle > lastCloseAngle) {
    const insideTag = before.slice(lastOpenAngle + 1);

    // 2a) Tag name right after `<` (e.g. `<`, `<di`, `<ca`)
    const tagNameMatch = insideTag.match(/^([a-zA-Z\u00C0-\u024F0-9-]*|!)$/);
    if (tagNameMatch) {
      const query = tagNameMatch[1];
      const replaceStart = lastOpenAngle;
      return rankSuggestions(tagPool, query, replaceStart, cursorPos);
    }

    // 2b) Attribute value inside quotes: <input type="te
    const attrValMatch = insideTag.match(
      /^([a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F0-9-]*)\b[\s\S]*\s([a-zA-Z\u00C0-\u024F-]+)\s*=\s*(?:"([^"]*)|'([^']*))$/
    );
    if (attrValMatch) {
      const rawAttrName = attrValMatch[2].toLowerCase();
      const resolvedAttr = portugueseMode
        ? resolvePtHtmlAttrToEnglish(rawAttrName)
        : rawAttrName;
      const valQuery = attrValMatch[3] ?? attrValMatch[4] ?? '';
      const values = HTML_ATTR_VALUES[resolvedAttr];
      if (values) {
        const ptTypeHints =
          portugueseMode && resolvedAttr === 'type'
            ? ['texto', 'botão', 'enviar', 'senha', 'número', 'caixa-selecao', 'data', 'cor', 'busca']
            : [];
        const allValues = [...ptTypeHints, ...values];
        const replaceStart = cursorPos - valQuery.length;
        const candidates: RawSuggestion[] = allValues.map((val, idx) => ({
          label: val,
          kind: 'value',
          detail: `Valor para ${rawAttrName}`,
          insertText: val,
          baseBoost: 24 - idx,
        }));
        return rankSuggestions(candidates, valQuery, replaceStart, cursorPos);
      }
      return null;
    }

    // 2c) Attribute name inside tag: <div cla
    const attrNameMatch = insideTag.match(
      /^([a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F0-9-]*)\b[\s\S]*?\s([a-zA-Z\u00C0-\u024F-]*)$/
    );
    if (attrNameMatch) {
      const rawTagName = attrNameMatch[1].toLowerCase();
      const englishTag = portugueseMode
        ? resolvePtHtmlTagToEnglish(rawTagName)
        : rawTagName;
      const query = attrNameMatch[2];
      if (!query && !manual) return null;
      const replaceStart = cursorPos - query.length;
      const tagSpecific = HTML_TAG_ATTRS[englishTag] ?? [];
      const ptAttrs: RawSuggestion[] = portugueseMode
        ? PT_HTML_ATTR_SEEDS.map((s) => ({
            label: s.label,
            kind: 'attr',
            detail: s.detail,
            insertText: s.insertText ?? `${s.label}="$0"`,
            baseBoost: (s.boost ?? 16) + 3,
          }))
        : [];
      return rankSuggestions(
        [...ptAttrs, ...tagSpecific, ...HTML_GLOBAL_ATTRS],
        query,
        replaceStart,
        cursorPos
      );
    }

    return null;
  }

  // 3) Emmet-like bare tag or `!` snippet on a clean indented line: `  di` or `!`
  const bareLineMatch = lineBefore.match(/^[ \t]*(!|[a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F0-9-]*)$/);
  if (bareLineMatch) {
    const token = bareLineMatch[1];
    if (token === '!' || token.length >= 2 || manual) {
      const replaceStart = cursorPos - token.length;
      return rankSuggestions(tagPool, token, replaceStart, cursorPos);
    }
  } else if (manual) {
    const wordMatch = lineBefore.match(/([a-zA-Z\u00C0-\u024F0-9-]*)$/);
    const query = wordMatch ? wordMatch[1] : '';
    return rankSuggestions(tagPool, query, cursorPos - query.length, cursorPos);
  }

  return null;
}

interface CssCursorContext {
  inCommentOrString: boolean;
  maskedBefore: string;
  topScope: 'top' | 'at-container' | 'rule';
  inKeyframesContainer: boolean;
  inAtRuleConditionParens: boolean;
}

function analyzeCssCursorContext(before: string): CssCursorContext {
  let masked = '';
  const blockStack: {type: 'at-container' | 'rule'; isKeyframes: boolean}[] = [];
  let i = 0;

  while (i < before.length) {
    const ch = before[i];

    // CSS comment /* ... */
    if (ch === '/' && before[i + 1] === '*') {
      const closeIdx = before.indexOf('*/', i + 2);
      if (closeIdx === -1) {
        return {
          inCommentOrString: true,
          maskedBefore: masked,
          topScope: 'top',
          inKeyframesContainer: false,
          inAtRuleConditionParens: false,
        };
      }
      const commentLen = closeIdx + 2 - i;
      for (let k = 0; k < commentLen; k += 1) {
        masked += before[i + k] === '\n' ? '\n' : ' ';
      }
      i = closeIdx + 2;
      continue;
    }

    // Quoted strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      masked += ' ';
      i += 1;
      let closed = false;
      while (i < before.length) {
        if (before[i] === '\\') {
          masked += ' ';
          if (i + 1 < before.length) {
            masked += before[i + 1] === '\n' ? '\n' : ' ';
          }
          i += 2;
          continue;
        }
        if (before[i] === quote) {
          masked += ' ';
          i += 1;
          closed = true;
          break;
        }
        masked += before[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (!closed) {
        return {
          inCommentOrString: true,
          maskedBefore: masked,
          topScope: 'top',
          inKeyframesContainer: false,
          inAtRuleConditionParens: false,
        };
      }
      continue;
    }

    if (ch === '{') {
      const lastHeaderDelim = Math.max(
        masked.lastIndexOf('{'),
        masked.lastIndexOf('}'),
        masked.lastIndexOf(';')
      );
      const header = masked.slice(lastHeaderDelim + 1).trim().toLowerCase();
      const isKeyframes = /^@(?:keyframes|quadros|animacao|animação|-webkit-keyframes)\b/.test(
        header
      );
      const isAtContainer =
        isKeyframes ||
        /^@(?:media|midia|mídia|supports|suporta|layer|camada|container|document)\b/.test(
          header
        );
      blockStack.push({
        type: isAtContainer ? 'at-container' : 'rule',
        isKeyframes,
      });
      masked += '{';
      i += 1;
      continue;
    }

    if (ch === '}') {
      if (blockStack.length > 0) {
        blockStack.pop();
      }
      masked += '}';
      i += 1;
      continue;
    }

    masked += ch;
    i += 1;
  }

  const top = blockStack[blockStack.length - 1];
  const topScope: 'top' | 'at-container' | 'rule' = top ? top.type : 'top';
  const inKeyframesContainer = Boolean(top && top.type === 'at-container' && top.isKeyframes);

  let inAtRuleConditionParens = false;
  if (topScope !== 'rule') {
    const lastHeaderDelim = Math.max(
      masked.lastIndexOf('{'),
      masked.lastIndexOf('}'),
      masked.lastIndexOf(';')
    );
    const headerTail = masked.slice(lastHeaderDelim + 1);
    if (/^@(?:media|midia|mídia|supports|suporta|container)\b/i.test(headerTail.trimStart())) {
      const openParens = (headerTail.match(/\(/g) || []).length;
      const closeParens = (headerTail.match(/\)/g) || []).length;
      inAtRuleConditionParens = openParens > closeParens;
    }
  }

  return {
    inCommentOrString: false,
    maskedBefore: masked,
    topScope,
    inKeyframesContainer,
    inAtRuleConditionParens,
  };
}

function getCurrentCssDeclarationStatement(maskedBefore: string): string {
  const lastDelim = Math.max(
    maskedBefore.lastIndexOf('{'),
    maskedBefore.lastIndexOf(';'),
    maskedBefore.lastIndexOf('}')
  );
  const rawStatement = maskedBefore.slice(lastDelim + 1);
  if (!rawStatement.includes('\n')) {
    return rawStatement;
  }

  const lines = rawStatement.split('\n');
  const currentLine = lines[lines.length - 1];
  if (currentLine.includes(':')) {
    return currentLine;
  }

  // Check if any previous line inside this statement already had `:` (missing semicolon)
  // while making sure we are not inside unclosed `(...)` like multi-line linear-gradient(...)
  const beforeCurrentLine = lines.slice(0, -1).join('\n');
  if (beforeCurrentLine.includes(':')) {
    const openParens = (beforeCurrentLine.match(/\(/g) || []).length;
    const closeParens = (beforeCurrentLine.match(/\)/g) || []).length;
    if (openParens <= closeParens) {
      return currentLine;
    }
  }

  return rawStatement;
}

const CSS_SELECTOR_TAG_POOL: RawSuggestion[] = HTML_TAG_SUGGESTIONS.filter(
  (t) => t.kind === 'tag' && t.label !== '!'
).map((t) => ({
  label: t.label,
  kind: 'tag',
  detail: `Seletor de tag <${t.label}>`,
  insertText: `${t.label} {\n  $0\n}`,
  baseBoost: (t.baseBoost ?? 10) + 4,
}));

const CSS_MEDIA_FEATURE_SUGGESTIONS: RawSuggestion[] = [
  {label: 'max-width', kind: 'prop', detail: 'Largura máxima da tela', insertText: 'max-width: $0', baseBoost: 24},
  {label: 'min-width', kind: 'prop', detail: 'Largura mínima da tela', insertText: 'min-width: $0', baseBoost: 22},
  {label: 'max-height', kind: 'prop', detail: 'Altura máxima da tela', insertText: 'max-height: $0', baseBoost: 16},
  {label: 'min-height', kind: 'prop', detail: 'Altura mínima da tela', insertText: 'min-height: $0', baseBoost: 15},
  {label: 'prefers-color-scheme', kind: 'prop', detail: 'Tema claro/escuro do sistema', insertText: 'prefers-color-scheme: $0', baseBoost: 18},
  {label: 'orientation', kind: 'prop', detail: 'portrait ou landscape', insertText: 'orientation: $0', baseBoost: 14},
];

function getCssSuggestions(
  code: string,
  cursorPos: number,
  htmlCode: string,
  manual: boolean,
  portugueseMode: boolean
): AutocompleteResult | null {
  const before = code.slice(0, cursorPos);
  const after = code.slice(cursorPos);
  const ctx = analyzeCssCursorContext(before);

  if (ctx.inCommentOrString) {
    return null;
  }

  const lineStart = before.lastIndexOf('\n') + 1;
  const lineBefore = before.slice(lineStart);
  const hasTrailingColonOrSemi = /^[ \t]*[:;]/.test(after);

  const ptPropCandidates: RawSuggestion[] = portugueseMode
    ? PT_CSS_PROPERTY_SEEDS.map((prop) => ({
        label: prop.label,
        kind: 'prop',
        detail: prop.detail,
        insertText: hasTrailingColonOrSemi ? prop.label : `${prop.label}: $0;`,
        baseBoost: (prop.boost ?? 16) + 3,
      }))
    : [];

  const enPropCandidates: RawSuggestion[] = CSS_PROPERTY_ITEMS.map((prop) => ({
    label: prop.name,
    kind: 'prop',
    detail: prop.detail,
    insertText: hasTrailingColonOrSemi ? prop.name : `${prop.name}: $0;`,
    baseBoost: prop.boost ?? 10,
  }));

  const allPropCandidates = [...ptPropCandidates, ...enPropCandidates];

  const atRulesPool: RawSuggestion[] = portugueseMode
    ? [
        ...PT_CSS_AT_RULE_SEEDS.map((s) => ({
          label: s.label,
          kind: 'snippet' as const,
          detail: s.detail,
          insertText: s.insertText ?? s.label,
          baseBoost: (s.boost ?? 16) + 3,
        })),
        ...CSS_AT_RULES,
      ]
    : CSS_AT_RULES;

  const pseudoPool: RawSuggestion[] = portugueseMode
    ? [
        ...PT_CSS_PSEUDO_SEEDS.map((s) => ({
          label: s.label,
          kind: 'keyword' as const,
          detail: s.detail,
          insertText: s.insertText ?? s.label,
          baseBoost: (s.boost ?? 16) + 3,
        })),
        ...CSS_PSEUDOS,
      ]
    : CSS_PSEUDOS;

  if (ctx.topScope !== 'rule') {
    // Inside @media (...) or @supports (...) condition parens
    if (ctx.inAtRuleConditionParens) {
      const parenMatch = lineBefore.match(/\(([a-zA-Z\u00C0-\u024F-]*)$/);
      if (parenMatch) {
        const query = parenMatch[1];
        const ptMediaProps: RawSuggestion[] = portugueseMode
          ? [
              {label: 'largura-max', kind: 'prop', detail: 'max-width', insertText: 'largura-max: $0', baseBoost: 26},
              {label: 'largura-min', kind: 'prop', detail: 'min-width', insertText: 'largura-min: $0', baseBoost: 24},
            ]
          : [];
        return rankSuggestions(
          [...ptMediaProps, ...CSS_MEDIA_FEATURE_SUGGESTIONS],
          query,
          cursorPos - query.length,
          cursorPos
        );
      }
    }

    // Inside @keyframes { ... }
    if (ctx.inKeyframesContainer) {
      const kfMatch = lineBefore.match(/([a-zA-Z0-9%]*)$/);
      const query = kfMatch ? kfMatch[1] : '';
      if (query || manual) {
        const kfCandidates: RawSuggestion[] = [
          ...(portugueseMode
            ? [
                {label: 'de', kind: 'keyword' as const, detail: 'Estado inicial (from)', insertText: 'de {\n  $0\n}', baseBoost: 26},
                {label: 'para', kind: 'keyword' as const, detail: 'Estado final (to)', insertText: 'para {\n  $0\n}', baseBoost: 25},
              ]
            : []),
          {label: 'from', kind: 'keyword', detail: 'Início da animação (0%)', insertText: 'from {\n  $0\n}', baseBoost: 22},
          {label: 'to', kind: 'keyword', detail: 'Fim da animação (100%)', insertText: 'to {\n  $0\n}', baseBoost: 21},
          {label: '0%', kind: 'keyword', detail: 'Quadro inicial', insertText: '0% {\n  $0\n}', baseBoost: 16},
          {label: '50%', kind: 'keyword', detail: 'Meio da animação', insertText: '50% {\n  $0\n}', baseBoost: 16},
          {label: '100%', kind: 'keyword', detail: 'Quadro final', insertText: '100% {\n  $0\n}', baseBoost: 16},
        ];
        return rankSuggestions(kfCandidates, query, cursorPos - query.length, cursorPos);
      }
    }

    // At-rule after @
    const atMatch = lineBefore.match(/@([a-zA-Z\u00C0-\u024F-]*)$/);
    if (atMatch) {
      const replaceStart = cursorPos - atMatch[0].length;
      return rankSuggestions(atRulesPool, `@${atMatch[1]}`, replaceStart, cursorPos);
    }

    // Pseudo-class / pseudo-element after :
    const pseudoMatch = lineBefore.match(/(::?[a-zA-Z\u00C0-\u024F-]*)$/);
    if (pseudoMatch) {
      const replaceStart = cursorPos - pseudoMatch[1].length;
      return rankSuggestions(pseudoPool, pseudoMatch[1], replaceStart, cursorPos);
    }

    const hasTrailingBrace = /^[ \t]*[\{,:]/.test(after);

    // Class selector `.className` from HTML
    const classMatch = lineBefore.match(/\.([a-zA-Z\u00C0-\u024F0-9_-]*)$/);
    if (classMatch) {
      const htmlClasses = Array.from(extractHtmlClasses(htmlCode, portugueseMode));
      if (htmlClasses.length > 0) {
        const replaceStart = cursorPos - classMatch[0].length;
        const candidates: RawSuggestion[] = htmlClasses.map((cls) => ({
          label: `.${cls}`,
          kind: 'var',
          detail: 'Classe encontrada no HTML',
          insertText: hasTrailingBrace ? `.${cls}` : `.${cls} {\n  $0\n}`,
          baseBoost: 24,
        }));
        return rankSuggestions(candidates, `.${classMatch[1]}`, replaceStart, cursorPos);
      }
    }

    // ID selector `#idName` from HTML
    const idMatch = lineBefore.match(/#([a-zA-Z\u00C0-\u024F0-9_-]*)$/);
    if (idMatch) {
      const htmlIds = Array.from(extractHtmlIds(htmlCode, portugueseMode));
      if (htmlIds.length > 0) {
        const replaceStart = cursorPos - idMatch[0].length;
        const candidates: RawSuggestion[] = htmlIds.map((id) => ({
          label: `#${id}`,
          kind: 'var',
          detail: 'ID encontrado no HTML',
          insertText: hasTrailingBrace ? `#${id}` : `#${id} {\n  $0\n}`,
          baseBoost: 24,
        }));
        return rankSuggestions(candidates, `#${idMatch[1]}`, replaceStart, cursorPos);
      }
    }

    // Bare word at top-level / @media level: suggest tag selectors + CSS properties
    const bareMatch = lineBefore.match(/(?:^|[\s,>+~])([a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F0-9-]*)$/);
    if (bareMatch) {
      const query = bareMatch[1];
      if (query.length >= 2 || manual) {
        const replaceStart = cursorPos - query.length;
        const ptTagSelectors: RawSuggestion[] = portugueseMode
          ? PT_HTML_TAG_SEEDS.map((s) => ({
              label: s.label,
              kind: 'tag' as const,
              detail: `Seletor em português (${s.target})`,
              insertText: hasTrailingBrace ? s.label : `${s.label} {\n  $0\n}`,
              baseBoost: (s.boost ?? 14) + 5,
            }))
          : [];
        const tagSelectors: RawSuggestion[] = CSS_SELECTOR_TAG_POOL.map((t) => ({
          ...t,
          insertText: hasTrailingBrace ? t.label : t.insertText,
          baseBoost: (t.baseBoost ?? 14) + 2,
        }));
        const fallbackProps: RawSuggestion[] = allPropCandidates.map((p) => ({
          ...p,
          baseBoost: Math.max(2, (p.baseBoost ?? 10) - 8),
        }));
        return rankSuggestions(
          [...ptTagSelectors, ...tagSelectors, ...fallbackProps],
          query,
          replaceStart,
          cursorPos
        );
      }
    }

    if (manual) {
      const tokenMatch = lineBefore.match(/([a-zA-Z\u00C0-\u024F@.:#-]*)$/);
      const query = tokenMatch ? tokenMatch[1] : '';
      const htmlClasses = Array.from(extractHtmlClasses(htmlCode, portugueseMode)).map(
        (cls): RawSuggestion => ({
          label: `.${cls}`,
          kind: 'var',
          detail: 'Classe encontrada no HTML',
          insertText: hasTrailingBrace ? `.${cls}` : `.${cls} {\n  $0\n}`,
          baseBoost: 24,
        })
      );
      const htmlIds = Array.from(extractHtmlIds(htmlCode, portugueseMode)).map(
        (id): RawSuggestion => ({
          label: `#${id}`,
          kind: 'var',
          detail: 'ID encontrado no HTML',
          insertText: hasTrailingBrace ? `#${id}` : `#${id} {\n  $0\n}`,
          baseBoost: 22,
        })
      );
      return rankSuggestions(
        [...htmlClasses, ...htmlIds, ...CSS_SELECTOR_TAG_POOL, ...atRulesPool, ...pseudoPool],
        query,
        cursorPos - query.length,
        cursorPos
      );
    }
    return null;
  }

  // Inside `{ ... }` declaration block
  const statementBefore = getCurrentCssDeclarationStatement(ctx.maskedBefore);
  const colonIdx = statementBefore.indexOf(':');

  if (colonIdx !== -1) {
    // Property value completion
    const rawPropName = statementBefore.slice(0, colonIdx).trim().toLowerCase();
    const resolvedProp = portugueseMode
      ? resolvePtCssPropToEnglish(rawPropName)
      : rawPropName;
    const afterColon = statementBefore.slice(colonIdx + 1);
    const valMatch = afterColon.match(/([a-zA-Z\u00C0-\u024F0-9#.-]*)$/);
    const valQuery = valMatch ? valMatch[1] : '';
    const rightAfterColonNoSpace = afterColon === '';
    const afterSpaceOrComma = /[\s,]$/.test(afterColon);

    if (!valQuery && !manual && !rightAfterColonNoSpace && !afterSpaceOrComma) {
      return null;
    }

    const ptSpecificValues = portugueseMode
      ? PT_CSS_VALUES_BY_PROP[resolvedProp] ?? []
      : [];
    const specificValues = CSS_VALUES_BY_PROP[resolvedProp] ?? [];
    const ptColorValues =
      portugueseMode &&
      (resolvedProp === 'color' ||
        resolvedProp === 'background-color' ||
        resolvedProp === 'background' ||
        resolvedProp === 'border-color' ||
        resolvedProp === 'border')
        ? PT_CSS_STANDARD_COLORS
        : [];
    const leadingSpace = rightAfterColonNoSpace ? ' ' : '';

    const candidates: RawSuggestion[] = [
      ...ptSpecificValues.map((val, idx) => ({
        label: val.replace('$0', ''),
        kind: 'value' as const,
        detail: `Valor em português para ${rawPropName}`,
        insertText: `${leadingSpace}${val}`,
        baseBoost: 34 - idx,
      })),
      ...ptColorValues.map((val, idx) => ({
        label: val,
        kind: 'value' as const,
        detail: `Cor em português`,
        insertText: `${leadingSpace}${val}`,
        baseBoost: 28 - idx,
      })),
      ...specificValues.map((val, idx) => ({
        label: val.replace('$0', ''),
        kind: 'value' as const,
        detail: `Valor de ${rawPropName}`,
        insertText: `${leadingSpace}${val}`,
        baseBoost: 24 - idx,
      })),
      ...CSS_GENERIC_VALUES.map((item) => ({
        ...item,
        insertText: `${leadingSpace}${item.insertText}`,
      })),
    ];
    return rankSuggestions(
      candidates,
      valQuery,
      cursorPos - valQuery.length,
      cursorPos
    );
  }

  // Property name completion
  const propMatch = statementBefore.match(/([a-zA-Z\u00C0-\u024F-]+)$/);
  const propQuery = propMatch ? propMatch[1] : '';
  if (!propQuery && !manual) return null;

  return rankSuggestions(
    allPropCandidates,
    propQuery,
    cursorPos - propQuery.length,
    cursorPos
  );
}

function extractDeclaredJsSymbols(js: string): string[] {
  const symbols = new Set<string>();
  const declRegex =
    /(?:constante|vari[aá]vel|fun[cç][aã]o\*?|classe|const|let|var|function\*?|class)\s+([a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$]*)/g;
  let m: RegExpExecArray | null;
  while ((m = declRegex.exec(js)) !== null) {
    symbols.add(m[1]);
  }
  return Array.from(symbols);
}

const TS_EXTRA_SUGGESTIONS: RawSuggestion[] = [
  {label: 'interface', kind: 'snippet', detail: 'Definir interface TypeScript', insertText: 'interface $0 {\n  \n}', baseBoost: 26},
  {label: 'type', kind: 'snippet', detail: 'Definir type alias TypeScript', insertText: 'type $0 = ', baseBoost: 25},
  {label: 'enum', kind: 'snippet', detail: 'Definir enum TypeScript', insertText: 'enum $0 {\n  \n}', baseBoost: 18},
  {label: 'string', kind: 'keyword', detail: 'Tipo texto TypeScript', insertText: 'string', baseBoost: 20},
  {label: 'number', kind: 'keyword', detail: 'Tipo numérico TypeScript', insertText: 'number', baseBoost: 20},
  {label: 'boolean', kind: 'keyword', detail: 'Tipo booleano TypeScript', insertText: 'boolean', baseBoost: 19},
  {label: 'unknown', kind: 'keyword', detail: 'Tipo seguro desconhecido', insertText: 'unknown', baseBoost: 15},
  {label: 'Record', kind: 'var', detail: 'Mapa tipado Record<K, V>', insertText: 'Record<$0, unknown>', baseBoost: 18},
  {label: 'Partial', kind: 'var', detail: 'Torna propriedades opcionais', insertText: 'Partial<$0>', baseBoost: 16},
  {label: 'HTMLElement', kind: 'var', detail: 'Elemento DOM tipado', insertText: 'HTMLElement', baseBoost: 17},
  {label: 'as const', kind: 'keyword', detail: 'Asserção literal imutável', insertText: 'as const', baseBoost: 15},
  {label: 'import', kind: 'snippet', detail: 'Importar módulo ES', insertText: "import { $0 } from '';", baseBoost: 22},
  {label: 'export', kind: 'keyword', detail: 'Exportar símbolo', insertText: 'export ', baseBoost: 19},
];

const REACT_EXTRA_SUGGESTIONS: RawSuggestion[] = [
  {
    label: 'component',
    kind: 'snippet',
    detail: 'Componente funcional React (export default)',
    insertText: 'export default function App() {\n  return (\n    <div>\n      $0\n    </div>\n  );\n}',
    baseBoost: 28,
  },
  {
    label: 'import React + Motion',
    kind: 'snippet',
    detail: 'Importar hooks React e Framer Motion',
    insertText: "import { useState } from 'react';\nimport { motion, AnimatePresence } from 'motion/react';\n$0",
    baseBoost: 27,
  },
  {
    label: 'useState',
    kind: 'fn',
    detail: 'Hook de estado React',
    insertText: 'const [$0, setState] = useState();',
    baseBoost: 26,
  },
  {
    label: 'useEffect',
    kind: 'fn',
    detail: 'Hook de efeito colateral React',
    insertText: 'useEffect(() => {\n  $0\n}, []);',
    baseBoost: 25,
  },
  {
    label: 'useRef',
    kind: 'fn',
    detail: 'Hook de referência DOM/valor',
    insertText: 'const ref = useRef<$0 | null>(null);',
    baseBoost: 22,
  },
  {
    label: 'useMemo',
    kind: 'fn',
    detail: 'Memorizar cálculo derivado',
    insertText: 'useMemo(() => $0, [])',
    baseBoost: 18,
  },
  {
    label: 'useCallback',
    kind: 'fn',
    detail: 'Memorizar função callback',
    insertText: 'useCallback(($0) => {\n  \n}, [])',
    baseBoost: 18,
  },
  {
    label: 'motion.div',
    kind: 'snippet',
    detail: 'Elemento animado Motion / Framer Motion',
    insertText: '<motion.div\n  initial={{ opacity: 0, y: 16 }}\n  animate={{ opacity: 1, y: 0 }}\n  transition={{ duration: 0.4 }}\n>\n  $0\n</motion.div>',
    baseBoost: 27,
  },
  {
    label: 'AnimatePresence',
    kind: 'snippet',
    detail: 'Animar entrada e saída de componentes',
    insertText: '<AnimatePresence mode="wait">\n  $0\n</AnimatePresence>',
    baseBoost: 23,
  },
  {
    label: 'useScroll',
    kind: 'fn',
    detail: 'Hook de progresso de rolagem (motion/react)',
    insertText: 'const { scrollYProgress } = useScroll();$0',
    baseBoost: 19,
  },
  {
    label: 'useTransform',
    kind: 'fn',
    detail: 'Mapear MotionValue entre intervalos',
    insertText: 'useTransform($0, [0, 1], [0, 100])',
    baseBoost: 18,
  },
  {
    label: 'useSpring',
    kind: 'fn',
    detail: 'Animação física com mola',
    insertText: 'useSpring($0, { stiffness: 260, damping: 24 })',
    baseBoost: 18,
  },
  {
    label: 'createRoot',
    kind: 'fn',
    detail: 'Montar aplicação React manualmente',
    insertText: "createRoot(document.getElementById('root')!).render(<App />);$0",
    baseBoost: 16,
  },
  {
    label: 'ReactNode',
    kind: 'var',
    detail: 'Tipo de filhos React',
    insertText: 'ReactNode',
    baseBoost: 15,
  },
];

const REACT_JSX_ATTR_SUGGESTIONS: RawSuggestion[] = [
  {label: 'className', kind: 'attr', detail: 'Classes CSS do elemento JSX', insertText: 'className="$0"', baseBoost: 26},
  {label: 'initial', kind: 'attr', detail: 'Estado inicial da animação (Motion)', insertText: 'initial={{ opacity: 0$0 }}', baseBoost: 25},
  {label: 'animate', kind: 'attr', detail: 'Estado animado alvo (Motion)', insertText: 'animate={{ opacity: 1$0 }}', baseBoost: 25},
  {label: 'exit', kind: 'attr', detail: 'Estado ao desmontar (AnimatePresence)', insertText: 'exit={{ opacity: 0$0 }}', baseBoost: 22},
  {label: 'whileHover', kind: 'attr', detail: 'Animação ao passar o mouse', insertText: 'whileHover={{ scale: 1.04$0 }}', baseBoost: 23},
  {label: 'whileTap', kind: 'attr', detail: 'Animação ao clicar', insertText: 'whileTap={{ scale: 0.96$0 }}', baseBoost: 22},
  {label: 'whileInView', kind: 'attr', detail: 'Animar ao entrar na tela', insertText: 'whileInView={{ opacity: 1, y: 0$0 }}', baseBoost: 21},
  {label: 'viewport', kind: 'attr', detail: 'Configuração de viewport (once: true)', insertText: 'viewport={{ once: true$0 }}', baseBoost: 18},
  {label: 'transition', kind: 'attr', detail: 'Duração, delay ou mola da transição', insertText: 'transition={{ duration: 0.35$0 }}', baseBoost: 24},
  {label: 'layout', kind: 'attr', detail: 'Animação automática de layout (Motion)', insertText: 'layout', baseBoost: 20},
  {label: 'layoutId', kind: 'attr', detail: 'Transição compartilhada entre elementos', insertText: 'layoutId="$0"', baseBoost: 18},
  {label: 'variants', kind: 'attr', detail: 'Objeto de variantes de animação', insertText: 'variants={$0}', baseBoost: 18},
  {label: 'onClick', kind: 'attr', detail: 'Evento de clique JSX', insertText: 'onClick={() => $0}', baseBoost: 24},
  {label: 'onChange', kind: 'attr', detail: 'Evento de mudança JSX', insertText: 'onChange={(e) => $0}', baseBoost: 21},
  {label: 'onSubmit', kind: 'attr', detail: 'Evento de envio de formulário', insertText: 'onSubmit={(e) => {\n  e.preventDefault();\n  $0\n}}', baseBoost: 19},
  {label: 'style', kind: 'attr', detail: 'Estilos inline JSX (objeto)', insertText: 'style={{ $0 }}', baseBoost: 20},
  {label: 'key', kind: 'attr', detail: 'Chave única em listas React', insertText: 'key={$0}', baseBoost: 22},
  {label: 'ref', kind: 'attr', detail: 'Referência useRef', insertText: 'ref={$0}', baseBoost: 18},
];

const EXTRA_MEMBER_MAP: Record<string, RawSuggestion[]> = {
  motion: [
    {label: 'div', kind: 'tag', detail: 'Contêiner <div> animado', insertText: 'div', baseBoost: 28},
    {label: 'button', kind: 'tag', detail: 'Botão animado', insertText: 'button', baseBoost: 24},
    {label: 'section', kind: 'tag', detail: 'Seção animada', insertText: 'section', baseBoost: 22},
    {label: 'span', kind: 'tag', detail: 'Span animado', insertText: 'span', baseBoost: 20},
    {label: 'h1', kind: 'tag', detail: 'Título animado', insertText: 'h1', baseBoost: 19},
    {label: 'p', kind: 'tag', detail: 'Parágrafo animado', insertText: 'p', baseBoost: 19},
    {label: 'ul', kind: 'tag', detail: 'Lista animada', insertText: 'ul', baseBoost: 17},
    {label: 'li', kind: 'tag', detail: 'Item de lista animado', insertText: 'li', baseBoost: 18},
    {label: 'article', kind: 'tag', detail: 'Cartão/artigo animado', insertText: 'article', baseBoost: 17},
    {label: 'img', kind: 'tag', detail: 'Imagem animada', insertText: 'img', baseBoost: 17},
    {label: 'svg', kind: 'tag', detail: 'SVG animado', insertText: 'svg', baseBoost: 16},
    {label: 'path', kind: 'tag', detail: 'Path SVG animado', insertText: 'path', baseBoost: 16},
  ],
  React: [
    {label: 'useState', kind: 'fn', detail: 'Estado local do componente', insertText: 'useState($0)', baseBoost: 26},
    {label: 'useEffect', kind: 'fn', detail: 'Efeito após renderização', insertText: 'useEffect(() => {\n  $0\n}, []);', baseBoost: 24},
    {label: 'useRef', kind: 'fn', detail: 'Referência mutável', insertText: 'useRef($0)', baseBoost: 20},
    {label: 'useMemo', kind: 'fn', detail: 'Valor memorizado', insertText: 'useMemo(() => $0, [])', baseBoost: 18},
    {label: 'Fragment', kind: 'var', detail: 'Agrupador sem nó extra no DOM', insertText: 'Fragment', baseBoost: 16},
  ],
};

function getJsSuggestions(
  code: string,
  cursorPos: number,
  htmlCode: string,
  manual: boolean,
  portugueseMode: boolean,
  variant: 'js' | 'ts' | 'react' = 'js'
): AutocompleteResult | null {
  const before = code.slice(0, cursorPos);
  const lineStart = before.lastIndexOf('\n') + 1;
  const lineBefore = before.slice(lineStart);
  const isTs = variant === 'ts' || variant === 'react';
  const isReact = variant === 'react';
  const effectivePortuguese = variant === 'js' && portugueseMode;

  // Ignore inside // line comment
  if (/\/\/[^\n]*$/.test(lineBefore)) {
    return null;
  }

  // JSX attribute completions inside <Tag ... >
  if (isReact) {
    const insideJsxTagMatch = before.match(/<[a-zA-Z_$][a-zA-Z0-9_.:-]*\s+[^<>]*$/);
    if (insideJsxTagMatch && !/\{[^}]*$/.test(insideJsxTagMatch[0])) {
      const attrMatch = lineBefore.match(/\s([a-zA-Z0-9_-]*)$/);
      if (attrMatch) {
        const query = attrMatch[1];
        if (query.length >= 1 || manual) {
          return rankSuggestions(
            REACT_JSX_ATTR_SUGGESTIONS,
            query,
            cursorPos - query.length,
            cursorPos
          );
        }
      }
    }
  }

  // 1) HTML ID completion inside getElementById/obterPorId or querySelector/selecionar('#...')
  const domIdMatch = lineBefore.match(
    /(?:(?:getElementById|obterPorId|pegarPorId)\(\s*['"]|(?:querySelector(?:All)?|selecionar(?:Todos)?)\(\s*['"]#)([a-zA-Z\u00C0-\u024F0-9_-]*)$/
  );
  if (domIdMatch) {
    const query = domIdMatch[1];
    const htmlIds = Array.from(extractHtmlIds(htmlCode, effectivePortuguese));
    if (htmlIds.length > 0) {
      const candidates: RawSuggestion[] = htmlIds.map((id) => ({
        label: id,
        kind: 'var',
        detail: 'ID encontrado no HTML',
        insertText: id,
        baseBoost: 30,
      }));
      return rankSuggestions(
        candidates,
        query,
        cursorPos - query.length,
        cursorPos
      );
    }
    return null;
  }

  // 2) Member completion after `.` (e.g. `document.qu` or `motion.div`)
  const memberMatch = lineBefore.match(
    /([a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$]*)\s*\.\s*([a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$]*)?$/
  );
  if (memberMatch) {
    const rawReceiver = memberMatch[1];
    const resolvedReceiver = effectivePortuguese
      ? resolvePtJsReceiverToEnglish(rawReceiver)
      : rawReceiver;
    const query = memberMatch[2] ?? '';
    const replaceStart = cursorPos - query.length;
    const mapped =
      (isReact ? EXTRA_MEMBER_MAP[resolvedReceiver] : undefined) ??
      JS_MEMBER_MAP[resolvedReceiver];
    const ptMapped = effectivePortuguese
      ? (PT_JS_MEMBER_SEEDS_BY_RECEIVER[resolvedReceiver] ?? []).map((s) => ({
          label: s.label,
          kind: 'method' as const,
          detail: s.detail,
          insertText: s.insertText ?? s.label,
          baseBoost: (s.boost ?? 18) + 4,
        }))
      : [];
    const ptGeneric = effectivePortuguese
      ? PT_JS_GENERIC_MEMBER_SEEDS.map((s) => ({
          label: s.label,
          kind: 'method' as const,
          detail: s.detail,
          insertText: s.insertText ?? s.label,
          baseBoost: (s.boost ?? 16) + 2,
        }))
      : [];
    const candidates = [
      ...ptMapped,
      ...(mapped ?? []),
      ...ptGeneric,
      ...JS_GENERIC_MEMBERS,
    ];
    return rankSuggestions(candidates, query, replaceStart, cursorPos);
  }

  // 3) Identifier / keyword / snippet completion
  const identMatch = lineBefore.match(
    /([a-zA-Z\u00C0-\u024F_$][a-zA-Z\u00C0-\u024F0-9_$.]*)$/
  );
  const query = identMatch ? identMatch[1] : '';
  if (!manual && query.length < 2) {
    return null;
  }

  const declared = extractDeclaredJsSymbols(code);
  const localCandidates: RawSuggestion[] = declared
    .filter((name) => name !== query)
    .map((name) => ({
      label: name,
      kind: 'var',
      detail: 'Declarado neste arquivo',
      insertText: name,
      baseBoost: 18,
    }));

  const ptTopLevel: RawSuggestion[] = effectivePortuguese
    ? PT_JS_TOP_LEVEL_SEEDS.map((s) => ({
        label: s.label,
        kind:
          s.target === 'if' || s.target === 'for' || s.target === 'while' || s.target === 'try' || s.target === 'class' || s.target === 'function'
            ? 'snippet'
            : s.target === 'const' || s.target === 'let' || s.target === 'return' || s.target === 'else' || s.target === 'await' || s.target === 'async'
            ? 'keyword'
            : s.insertText?.includes('(')
            ? 'fn'
            : 'var',
        detail: s.detail,
        insertText: s.insertText ?? s.label,
        baseBoost: (s.boost ?? 18) + 3,
      }))
    : [];

  return rankSuggestions(
    [
      ...localCandidates,
      ...(isReact ? REACT_EXTRA_SUGGESTIONS : []),
      ...(isTs ? TS_EXTRA_SUGGESTIONS : []),
      ...ptTopLevel,
      ...JS_TOP_LEVEL,
    ],
    query,
    cursorPos - query.length,
    cursorPos
  );
}

export function getAutocompleteSuggestions(
  tab: LanguageTab,
  code: string,
  cursorPos: number,
  htmlCode = '',
  manual = false,
  portugueseMode = false
): AutocompleteResult | null {
  if (cursorPos < 0 || cursorPos > code.length) return null;

  if (tab === 'html') {
    return getHtmlSuggestions(code, cursorPos, manual, portugueseMode);
  }
  if (tab === 'css') {
    return getCssSuggestions(code, cursorPos, htmlCode, manual, portugueseMode);
  }
  if (tab === 'ts') {
    return getJsSuggestions(code, cursorPos, htmlCode, manual, false, 'ts');
  }
  if (tab === 'react') {
    return getJsSuggestions(code, cursorPos, htmlCode, manual, false, 'react');
  }
  return getJsSuggestions(code, cursorPos, htmlCode, manual, portugueseMode, 'js');
}

export function applyAutocompleteInsertion(
  code: string,
  replaceStart: number,
  replaceEnd: number,
  insertText: string
): {value: string; cursorPos: number} {
  const lineStart = code.lastIndexOf('\n', replaceStart - 1) + 1;
  const lineIndentMatch = code.slice(lineStart, replaceStart).match(/^[ ]*/);
  const baseIndent = lineIndentMatch ? lineIndentMatch[0] : '';

  const indentedText = insertText.includes('\n')
    ? insertText.replace(/\n/g, `\n${baseIndent}`)
    : insertText;

  const markerIdx = indentedText.indexOf('$0');
  const cleanText =
    markerIdx === -1 ? indentedText : indentedText.replace('$0', '');
  const nextCursor =
    replaceStart + (markerIdx === -1 ? cleanText.length : markerIdx);

  const value = code.slice(0, replaceStart) + cleanText + code.slice(replaceEnd);
  return {value, cursorPos: nextCursor};
}
