import {PortugueseDictionaryEntry} from './portugueseCode';

export interface DictionaryWordDetails {
  summary: string;
  explanation: string[];
  syntax: {
    pt: string;
    en: string;
  };
  example: {
    title: string;
    pt: string;
    en: string;
    resultDescription: string;
  };
  aliases?: string[];
  tips: string[];
  relatedIds?: string[];
}

export const DICTIONARY_WORD_DETAILS: Record<string, DictionaryWordDetails> = {
  // ---------------- HTML: TAGS ----------------
  'html-div': {
    summary: 'Contêiner genérico em bloco usado para agrupar elementos e organizar o layout.',
    explanation: [
      'A tag <caixa> (equivalente a <div>) funciona como uma caixa invisível que agrupa outros elementos HTML — como títulos, textos, imagens e botões — para que você consiga estilizá-los ou posicioná-los juntos no CSS.',
      'Por padrão, ela ocupa toda a largura disponível da linha (comportamento de bloco) e inicia em uma nova linha, sem adicionar aparência visual própria até que você aplique classes ou estilos.',
    ],
    syntax: {
      pt: '<caixa classe="nome-da-classe">\n  <!-- conteúdo aqui -->\n</caixa>',
      en: '<div class="nome-da-classe">\n  <!-- conteúdo aqui -->\n</div>',
    },
    example: {
      title: 'Cartão de apresentação agrupado',
      pt: '<caixa classe="cartao">\n  <título>Olá!</título>\n  <parágrafo>Bem-vindo ao projeto.</parágrafo>\n</caixa>',
      en: '<div class="cartao">\n  <h1>Olá!</h1>\n  <p>Bem-vindo ao projeto.</p>\n</div>',
      resultDescription: 'Agrupa o título e o parágrafo dentro de um único bloco que pode receber borda, sombra e fundo.',
    },
    aliases: ['<bloco>', '<divisão>'],
    tips: [
      'Prefira tags semânticas como <cabeçalho>, <seção>, <principal> ou <rodapé> quando a região tiver um papel específico na página.',
      'Use <caixa> principalmente para estruturar layouts com Flexbox ou Grid.',
    ],
    relatedIds: ['html-span', 'html-section', 'css-display'],
  },
  'html-span': {
    summary: 'Contêiner em linha usado para destacar ou estilizar um trecho dentro de um texto.',
    explanation: [
      'A tag <trecho> (equivalente a <span>) agrupa pequenas partes de conteúdo na mesma linha, sem quebrar o parágrafo ao redor.',
      'Ela é ideal quando você quer mudar a cor, o peso ou o comportamento em JavaScript de apenas uma palavra ou número dentro de uma frase.',
    ],
    syntax: {
      pt: '<parágrafo>Total: <trecho classe="destaque">R$ 50,00</trecho></parágrafo>',
      en: '<p>Total: <span class="destaque">R$ 50,00</span></p>',
    },
    example: {
      title: 'Destacar preço dentro de um texto',
      pt: '<parágrafo>Status: <trecho identificador="status">Ativo</trecho></parágrafo>',
      en: '<p>Status: <span id="status">Ativo</span></p>',
      resultDescription: 'Mantém "Ativo" na mesma linha do parágrafo, permitindo trocar sua cor ou texto via CSS e JS.',
    },
    aliases: ['<pedaço>'],
    tips: [
      'Diferente de <caixa>, o <trecho> não aceita largura e altura fixas enquanto estiver em exibição "em-linha".',
      'Excelente para badges, ícones inline e valores dinâmicos atualizados pelo JavaScript.',
    ],
    relatedIds: ['html-div', 'html-p', 'js-text'],
  },
  'html-p': {
    summary: 'Define um parágrafo de texto comum na página.',
    explanation: [
      'A tag <parágrafo> (equivalente a <p>) representa um bloco de texto corrido. Os navegadores adicionam automaticamente um pequeno espaçamento vertical acima e abaixo de cada parágrafo para facilitar a leitura.',
      'Você pode combinar <parágrafo> com tags inline como <negrito>, <itálico>, <âncora> e <trecho>.',
    ],
    syntax: {
      pt: '<parágrafo>Seu texto aqui.</parágrafo>',
      en: '<p>Seu texto aqui.</p>',
    },
    example: {
      title: 'Parágrafo com palavra em destaque',
      pt: '<parágrafo>Aprenda <negrito>HTML e CSS</negrito> na prática.</parágrafo>',
      en: '<p>Aprenda <strong>HTML e CSS</strong> na prática.</p>',
      resultDescription: 'Exibe uma frase com espaçamento padrão de parágrafo e "HTML e CSS" em negrito.',
    },
    aliases: ['<texto>'],
    tips: [
      'Evite usar vários <quebra> seguidos para criar espaços; prefira separar o conteúdo em múltiplos <parágrafo> e ajustar a margem no CSS.',
    ],
    relatedIds: ['html-h1', 'html-strong', 'html-br'],
  },
  'html-h1': {
    summary: 'Título principal da página ou da seção mais importante.',
    explanation: [
      'A tag <título> (equivalente a <h1>) indica o cabeçalho de maior hierarquia da página. Leitores de tela e mecanismos de busca usam os títulos para entender a estrutura do conteúdo.',
      'Os títulos vão de <título1> (<h1>) até <título6> (<h6>), diminuindo gradualmente de importância.',
    ],
    syntax: {
      pt: '<título>Título principal do site</título>',
      en: '<h1>Título principal do site</h1>',
    },
    example: {
      title: 'Cabeçalho principal com subtítulo',
      pt: '<título>Loja Tech</título>\n<subtítulo>Ofertas da semana</subtítulo>',
      en: '<h1>Loja Tech</h1>\n<h2>Ofertas da semana</h2>',
      resultDescription: 'Exibe o nome da loja em destaque maior e o subtítulo logo abaixo.',
    },
    aliases: ['<título1>'],
    tips: [
      'Recomenda-se manter apenas um <título> (<h1>) principal por página para boa acessibilidade.',
      'Nunca escolha o nível do título apenas pelo tamanho da fonte — o tamanho visual deve ser ajustado com CSS (tamanho-fonte).',
    ],
    relatedIds: ['html-h2', 'html-p', 'css-font-size'],
  },
  'html-h2': {
    summary: 'Subtítulo de segundo nível para dividir o conteúdo em seções.',
    explanation: [
      'A tag <subtítulo> (equivalente a <h2>) organiza grandes blocos ou capítulos abaixo do <título> principal.',
      'Também existem os níveis <título3> até <título6> para subtópicos cada vez mais específicos.',
    ],
    syntax: {
      pt: '<subtítulo>Sobre o projeto</subtítulo>',
      en: '<h2>Sobre o projeto</h2>',
    },
    example: {
      title: 'Seção com subtítulo e texto',
      pt: '<seção>\n  <subtítulo>Recursos</subtítulo>\n  <parágrafo>Rápido e responsivo.</parágrafo>\n</seção>',
      en: '<section>\n  <h2>Recursos</h2>\n  <p>Rápido e responsivo.</p>\n</section>',
      resultDescription: 'Cria uma seção clara com título secundário e descrição.',
    },
    aliases: ['<título2>', '<título3>', '<título4>', '<título5>', '<título6>'],
    tips: [
      'Siga a ordem hierárquica: use <h1>, depois <h2>, depois <h3> sem pular níveis sem necessidade.',
    ],
    relatedIds: ['html-h1', 'html-section'],
  },
  'html-button': {
    summary: 'Cria um botão interativo clicável pelo usuário.',
    explanation: [
      'A tag <botão> (equivalente a <button>) é o elemento correto para disparar ações na página — como enviar formulários, abrir modais ou executar funções JavaScript.',
      'Diferente de um link (<âncora>), que leva o usuário a outro endereço, o botão executa uma ação na própria interface.',
    ],
    syntax: {
      pt: '<botão tipo="botão" identificador="btnSalvar">Salvar</botão>',
      en: '<button type="button" id="btnSalvar">Salvar</button>',
    },
    example: {
      title: 'Botão que dispara um clique',
      pt: '<botão tipo="botão" ao-clicar="alerta(\'Salvo!\')">Salvar dados</botão>',
      en: '<button type="button" onclick="alert(\'Salvo!\')">Salvar dados</button>',
      resultDescription: 'Renderiza um botão clicável que exibe um alerta ao ser pressionado.',
    },
    tips: [
      'Dentro de um <formulário>, use tipo="botão" se o botão NÃO deve enviar o formulário, pois o padrão dentro de formulários é tipo="enviar" (submit).',
      'Use cursor: mão; no CSS para deixar claro que o botão é clicável.',
    ],
    relatedIds: ['html-attr-onclick', 'html-attr-type', 'js-add-ev'],
  },
  'html-a': {
    summary: 'Cria um hiperlink clicável para outra página, seção ou arquivo.',
    explanation: [
      'A tag <âncora> (equivalente a <a>) conecta sua página a endereços externos, outras páginas do site, âncoras internas (#secao) ou links de e-mail e telefone.',
      'O atributo essencial dela é destino="..." (href), que informa para onde o usuário será levado ao clicar.',
    ],
    syntax: {
      pt: '<âncora destino="https://exemplo.com" alvo="nova-aba">Visitar site</âncora>',
      en: '<a href="https://exemplo.com" target="_blank">Visitar site</a>',
    },
    example: {
      title: 'Link abrindo em nova aba',
      pt: '<âncora destino="https://developer.mozilla.org" alvo="nova-aba">Ler documentação</âncora>',
      en: '<a href="https://developer.mozilla.org" target="_blank">Ler documentação</a>',
      resultDescription: 'Exibe um link sublinhado que abre a página em uma nova aba do navegador.',
    },
    aliases: ['<ligação>'],
    tips: [
      'Sempre escreva textos descritivos no link (evite apenas "clique aqui") para melhorar a acessibilidade.',
      'Para rolar até um elemento da mesma página, use destino="#id-do-elemento".',
    ],
    relatedIds: ['html-attr-href', 'html-attr-target', 'html-button'],
  },
  'html-img': {
    summary: 'Insere uma imagem na página a partir de uma URL ou arquivo.',
    explanation: [
      'A tag <imagem> (equivalente a <img>) exibe fotos, ilustrações ou ícones. Ela é uma tag vazia (não precisa de tag de fechamento </imagem>).',
      'Precisa de dois atributos principais: origem="..." (src) com o caminho da imagem, e alternativo="..." (alt) descrevendo a imagem para leitores de tela e casos em que a imagem não carregue.',
    ],
    syntax: {
      pt: '<imagem origem="caminho/foto.jpg" alternativo="Descrição da imagem">',
      en: '<img src="caminho/foto.jpg" alt="Descrição da imagem">',
    },
    example: {
      title: 'Imagem com largura controlada',
      pt: '<imagem origem="https://picsum.photos/300/200" alternativo="Paisagem aleatória" largura="300">',
      en: '<img src="https://picsum.photos/300/200" alt="Paisagem aleatória" width="300">',
      resultDescription: 'Mostra a imagem carregada com 300px de largura e texto alternativo configurado.',
    },
    aliases: ['<foto>'],
    tips: [
      'Use ajuste-objeto: cobrir; (object-fit: cover) no CSS para evitar que a foto fique esticada ou distorcida.',
      'Se a imagem for puramente decorativa, deixe alternativo="" vazio.',
    ],
    relatedIds: ['html-attr-src', 'html-attr-alt', 'css-width'],
  },
  'html-input': {
    summary: 'Campo interativo para o usuário digitar textos, números, senhas, datas ou marcar opções.',
    explanation: [
      'A tag <entrada> (equivalente a <input>) é o bloco básico para entrada de dados. Ela não usa tag de fechamento e muda completamente de formato conforme o atributo tipo="..." (type).',
      'Pode ser um campo de texto, senha, caixa de seleção (checkbox), seletor de cor, controle deslizante (range) e muito mais.',
    ],
    syntax: {
      pt: '<entrada tipo="texto" marcador="Digite seu nome">',
      en: '<input type="text" placeholder="Digite seu nome">',
    },
    example: {
      title: 'Campo de e-mail obrigatório',
      pt: '<rótulo para="email">E-mail</rótulo>\n<entrada identificador="email" tipo="email" marcador="voce@exemplo.com" obrigatório>',
      en: '<label for="email">E-mail</label>\n<input id="email" type="email" placeholder="voce@exemplo.com" required>',
      resultDescription: 'Cria um campo com rótulo associado que valida formato de e-mail antes do envio.',
    },
    aliases: ['<campo>'],
    tips: [
      'Associe sempre um <rótulo> usando para="id-do-campo" para que clicar no texto também foque o campo.',
      'No JavaScript, leia o que foi digitado usando elemento.valor (element.value).',
    ],
    relatedIds: ['html-label', 'html-attr-type', 'html-attr-placeholder'],
  },
  'html-label': {
    summary: 'Etiqueta descritiva vinculada a um campo de formulário.',
    explanation: [
      'A tag <rótulo> (equivalente a <label>) identifica o que deve ser preenchido em um <entrada>, <seleção> ou <área-texto>.',
      'Quando ligada ao campo pelo atributo para="..." (for) com o mesmo identificador (id) do campo, clicar no rótulo ativa o campo automaticamente — ótimo para checkboxes e telas pequenas.',
    ],
    syntax: {
      pt: '<rótulo para="nome">Nome completo</rótulo>\n<entrada identificador="nome" tipo="texto">',
      en: '<label for="nome">Nome completo</label>\n<input id="nome" type="text">',
    },
    example: {
      title: 'Checkbox com rótulo clicável',
      pt: '<rótulo para="aceito">\n  <entrada identificador="aceito" tipo="caixa-selecao"> Aceito os termos\n</rótulo>',
      en: '<label for="aceito">\n  <input id="aceito" type="checkbox"> Aceito os termos\n</label>',
      resultDescription: 'Permite marcar ou desmarcar a caixinha clicando tanto no quadrado quanto na frase.',
    },
    aliases: ['<etiqueta>'],
    tips: [
      'Nunca substitua o <rótulo> apenas pelo marcador (placeholder), pois o placeholder desaparece assim que o usuário começa a digitar.',
    ],
    relatedIds: ['html-input', 'html-attr-id', 'html-form'],
  },
  'html-form': {
    summary: 'Agrupa campos de entrada para envio ou validação conjunta de dados.',
    explanation: [
      'A tag <formulário> (equivalente a <form>) envolve inputs, selects e botões de envio. Ela permite validar campos obrigatórios nativamente e capturar o evento de envio (ao-enviar / submit) no JavaScript.',
    ],
    syntax: {
      pt: '<formulário identificador="cadastro">\n  <entrada tipo="texto" obrigatório>\n  <botão tipo="enviar">Enviar</botão>\n</formulário>',
      en: '<form id="cadastro">\n  <input type="text" required>\n  <button type="submit">Enviar</button>\n</form>',
    },
    example: {
      title: 'Formulário tratado sem recarregar a página',
      pt: '<formulário identificador="formLogin">\n  <entrada tipo="texto" marcador="Usuário" obrigatório>\n  <botão tipo="enviar">Entrar</botão>\n</formulário>',
      en: '<form id="formLogin">\n  <input type="text" placeholder="Usuário" required>\n  <button type="submit">Entrar</button>\n</form>',
      resultDescription: 'Ao clicar em Entrar ou apertar Enter, o navegador valida os campos obrigatórios e dispara o evento submit.',
    },
    tips: [
      'No JavaScript, use evento.prevenirPadrao() (event.preventDefault()) dentro do evento "envio" para impedir que a página recarregue.',
    ],
    relatedIds: ['html-input', 'html-attr-required', 'js-add-ev'],
  },
  'html-textarea': {
    summary: 'Caixa de texto com várias linhas para mensagens ou descrições longas.',
    explanation: [
      'A tag <área-texto> (equivalente a <textarea>) permite que o usuário digite textos extensos com quebras de linha, diferente do <entrada> comum que aceita apenas uma linha.',
    ],
    syntax: {
      pt: '<área-texto linhas="4" marcador="Escreva sua mensagem..."></área-texto>',
      en: '<textarea rows="4" placeholder="Escreva sua mensagem..."></textarea>',
    },
    example: {
      title: 'Campo de comentário',
      pt: '<rótulo para="obs">Observações</rótulo>\n<área-texto identificador="obs" linhas="3" marcador="Detalhes adicionais"></área-texto>',
      en: '<label for="obs">Observações</label>\n<textarea id="obs" rows="3" placeholder="Detalhes adicionais"></textarea>',
      resultDescription: 'Exibe uma caixa de texto com 3 linhas de altura inicial e redimensionável.',
    },
    aliases: ['<areatexto>', '<caixatexto>'],
    tips: [
      'Diferente do <entrada>, <área-texto> precisa obrigatoriamente de tag de fechamento </área-texto>.',
    ],
    relatedIds: ['html-input', 'html-form'],
  },
  'html-select': {
    summary: 'Cria um menu suspenso (dropdown) para escolher uma opção da lista.',
    explanation: [
      'A tag <seleção> (equivalente a <select>) exibe uma lista fechada que abre opções (<opção>) quando clicada, economizando espaço na tela quando há várias escolhas predefinidas.',
    ],
    syntax: {
      pt: '<seleção identificador="cidade">\n  <opção valor="sp">São Paulo</opção>\n  <opção valor="rj">Rio de Janeiro</opção>\n</seleção>',
      en: '<select id="cidade">\n  <option value="sp">São Paulo</option>\n  <option value="rj">Rio de Janeiro</option>\n</select>',
    },
    example: {
      title: 'Seletor de prioridade',
      pt: '<seleção identificador="nivel">\n  <opção valor="baixa">Baixa</opção>\n  <opção valor="alta" selecionado>Alta</opção>\n</seleção>',
      en: '<select id="nivel">\n  <option value="baixa">Baixa</option>\n  <option value="alta" selected>Alta</option>\n</select>',
      resultDescription: 'Mostra um seletor já iniciando com a opção "Alta" escolhida.',
    },
    aliases: ['<escolher>'],
    tips: [
      'Use o evento "mudanca" (change) no JavaScript para reagir assim que o usuário trocar a opção.',
    ],
    relatedIds: ['html-option', 'html-input', 'html-attr-value'],
  },
  'html-option': {
    summary: 'Representa um item selecionável dentro de uma tag <seleção>.',
    explanation: [
      'Cada <opção> (equivalente a <option>) define um item do menu suspenso. O texto entre as tags aparece para o usuário, enquanto o atributo valor="..." (value) guarda o código enviado para o JavaScript ou servidor.',
    ],
    syntax: {
      pt: '<opção valor="br">Brasil</opção>',
      en: '<option value="br">Brasil</option>',
    },
    example: {
      title: 'Lista de idiomas',
      pt: '<seleção>\n  <opção valor="pt">Português</opção>\n  <opção valor="en">Inglês</opção>\n</seleção>',
      en: '<select>\n  <option value="pt">Português</option>\n  <option value="en">Inglês</option>\n</select>',
      resultDescription: 'Ao escolher "Português", o valor capturado pelo código será "pt".',
    },
    tips: [
      'Adicione o atributo selecionado (selected) para definir qual opção vem marcada inicialmente.',
    ],
    relatedIds: ['html-select', 'html-attr-value'],
  },
  'html-ul': {
    summary: 'Lista não ordenada com marcadores (bolinhas) por padrão.',
    explanation: [
      'A tag <lista> (equivalente a <ul>, de Unordered List) agrupa itens onde a ordem numérica não importa — como menus de navegação, listas de compras ou benefícios.',
      'Seus filhos diretos devem ser tags <item> (<li>).',
    ],
    syntax: {
      pt: '<lista>\n  <item>Primeiro item</item>\n  <item>Segundo item</item>\n</lista>',
      en: '<ul>\n  <li>Primeiro item</li>\n  <li>Segundo item</li>\n</ul>',
    },
    example: {
      title: 'Lista de recursos',
      pt: '<lista>\n  <item>Rápido</item>\n  <item>Seguro</item>\n  <item>Gratuito</item>\n</lista>',
      en: '<ul>\n  <li>Rápido</li>\n  <li>Seguro</li>\n  <li>Gratuito</li>\n</ul>',
      resultDescription: 'Exibe três tópicos com marcadores alinhados verticalmente.',
    },
    tips: [
      'Para remover as bolinhas da lista em menus, use estilo-lista: nenhum; (list-style: none;) no CSS.',
    ],
    relatedIds: ['html-ol', 'html-li', 'html-nav'],
  },
  'html-ol': {
    summary: 'Lista ordenada com numeração automática (1, 2, 3...).',
    explanation: [
      'A tag <lista-ordenada> (equivalente a <ol>, de Ordered List) serve para passos em sequência, rankings ou instruções onde a ordem faz diferença.',
    ],
    syntax: {
      pt: '<lista-ordenada>\n  <item>Abrir o editor</item>\n  <item>Escrever o código</item>\n</lista-ordenada>',
      en: '<ol>\n  <li>Abrir o editor</li>\n  <li>Escrever o código</li>\n</ol>',
    },
    example: {
      title: 'Passo a passo numerado',
      pt: '<lista-ordenada>\n  <item>Ferva a água</item>\n  <item>Adicione o café</item>\n</lista-ordenada>',
      en: '<ol>\n  <li>Ferva a água</li>\n  <li>Adicione o café</li>\n</ol>',
      resultDescription: 'Exibe automaticamente os números 1 e 2 antes de cada instrução.',
    },
    aliases: ['<lista-numerada>', '<listaordenada>'],
    tips: [
      'Não digite "1." ou "2." manualmente dentro do <item>; o navegador gera a contagem sozinho.',
    ],
    relatedIds: ['html-ul', 'html-li'],
  },
  'html-li': {
    summary: 'Define um único item dentro de <lista> ou <lista-ordenada>.',
    explanation: [
      'A tag <item> (equivalente a <li>, de List Item) representa cada linha ou entrada individual de uma lista HTML.',
    ],
    syntax: {
      pt: '<item>Conteúdo do item</item>',
      en: '<li>Conteúdo do item</li>',
    },
    example: {
      title: 'Item com link dentro de menu',
      pt: '<lista>\n  <item><âncora destino="#inicio">Início</âncora></item>\n  <item><âncora destino="#contato">Contato</âncora></item>\n</lista>',
      en: '<ul>\n  <li><a href="#inicio">Início</a></li>\n  <li><a href="#contato">Contato</a></li>\n</ul>',
      resultDescription: 'Cria dois itens de menu navegáveis.',
    },
    aliases: ['<item-lista>'],
    tips: [
      'Sempre coloque <item> diretamente dentro de <lista> (<ul>) ou <lista-ordenada> (<ol>).',
    ],
    relatedIds: ['html-ul', 'html-ol'],
  },
  'html-main': {
    summary: 'Marca o conteúdo central e único da página.',
    explanation: [
      'A tag <principal> (equivalente a <main>) envolve o assunto principal do documento, deixando de fora cabeçalhos repetidos, menus laterais e rodapés.',
      'Ajuda leitores de tela a pular direto para o conteúdo mais importante.',
    ],
    syntax: {
      pt: '<principal>\n  <título>Conteúdo da página</título>\n</principal>',
      en: '<main>\n  <h1>Conteúdo da página</h1>\n</main>',
    },
    example: {
      title: 'Estrutura básica com cabeçalho e principal',
      pt: '<cabeçalho>Logo</cabeçalho>\n<principal>\n  <título>Artigo do dia</título>\n</principal>',
      en: '<header>Logo</header>\n<main>\n  <h1>Artigo do dia</h1>\n</main>',
      resultDescription: 'Separa semanticamente a barra superior do conteúdo central.',
    },
    tips: [
      'Deve existir apenas um <principal> visível por página.',
    ],
    relatedIds: ['html-header', 'html-section', 'html-footer'],
  },
  'html-header': {
    summary: 'Cabeçalho da página ou da parte superior de uma seção.',
    explanation: [
      'A tag <cabeçalho> (equivalente a <header>) costuma conter logotipo, título da página, barra de busca ou menu de navegação.',
    ],
    syntax: {
      pt: '<cabeçalho>\n  <título>Meu Site</título>\n</cabeçalho>',
      en: '<header>\n  <h1>Meu Site</h1>\n</header>',
    },
    example: {
      title: 'Cabeçalho com menu',
      pt: '<cabeçalho classe="topo">\n  <trecho>MinhaMarca</trecho>\n  <navegação><âncora destino="#sobre">Sobre</âncora></navegação>\n</cabeçalho>',
      en: '<header class="topo">\n  <span>MinhaMarca</span>\n  <nav><a href="#sobre">Sobre</a></nav>\n</header>',
      resultDescription: 'Agrupa marca e navegação no topo da interface.',
    },
    aliases: ['<topo>'],
    tips: [
      'Não confunda <cabeçalho> (<header>, conteúdo visível no topo) com <cabeça> (<head>, metadados invisíveis da página).',
    ],
    relatedIds: ['html-nav', 'html-main', 'html-footer'],
  },
  'html-nav': {
    summary: 'Seção dedicada aos links principais de navegação do site.',
    explanation: [
      'A tag <navegação> (equivalente a <nav>) agrupa conjuntos de links importantes — como o menu superior, barra lateral de seções ou paginação.',
    ],
    syntax: {
      pt: '<navegação>\n  <âncora destino="#home">Início</âncora>\n  <âncora destino="#contato">Contato</âncora>\n</navegação>',
      en: '<nav>\n  <a href="#home">Início</a>\n  <a href="#contato">Contato</a>\n</nav>',
    },
    example: {
      title: 'Menu horizontal simples',
      pt: '<navegação classe="menu">\n  <âncora destino="#cursos">Cursos</âncora>\n  <âncora destino="#planos">Planos</âncora>\n</navegação>',
      en: '<nav class="menu">\n  <a href="#cursos">Cursos</a>\n  <a href="#planos">Planos</a>\n</nav>',
      resultDescription: 'Define uma área semântica de navegação que pode ser alinhada lado a lado com CSS Flex.',
    },
    tips: [
      'Nem todo link precisa estar dentro de <navegação>; reserve essa tag para blocos principais de navegação.',
    ],
    relatedIds: ['html-header', 'html-a', 'html-ul'],
  },
  'html-section': {
    summary: 'Divide a página em blocos temáticos com significado próprio.',
    explanation: [
      'A tag <seção> (equivalente a <section>) representa uma divisão temática do conteúdo — por exemplo, "Recursos", "Depoimentos" ou "Perguntas Frequentes". Normalmente ela começa com um subtítulo.',
    ],
    syntax: {
      pt: '<seção>\n  <subtítulo>Nossos serviços</subtítulo>\n  <parágrafo>Descrição...</parágrafo>\n</seção>',
      en: '<section>\n  <h2>Nossos serviços</h2>\n  <p>Descrição...</p>\n</section>',
    },
    example: {
      title: 'Seção de destaque',
      pt: '<seção identificador="sobre">\n  <subtítulo>Quem somos</subtítulo>\n  <parágrafo>Criamos interfaces modernas.</parágrafo>\n</seção>',
      en: '<section id="sobre">\n  <h2>Quem somos</h2>\n  <p>Criamos interfaces modernas.</p>\n</section>',
      resultDescription: 'Cria uma seção identificável para estilização e links âncora (#sobre).',
    },
    tips: [
      'Se precisar apenas agrupar caixas por estética CSS sem sentido de capítulo, prefira <caixa> (<div>).',
    ],
    relatedIds: ['html-article', 'html-div', 'html-h2'],
  },
  'html-article': {
    summary: 'Bloco de conteúdo independente que faz sentido por si só.',
    explanation: [
      'A tag <artigo> (equivalente a <article>) é ideal para postagens de blog, notícias, cartões de produto ou comentários — qualquer conteúdo que poderia ser lido separadamente do resto do site.',
    ],
    syntax: {
      pt: '<artigo>\n  <subtítulo>Novidade da versão</subtítulo>\n  <parágrafo>Confira o que mudou...</parágrafo>\n</artigo>',
      en: '<article>\n  <h2>Novidade da versão</h2>\n  <p>Confira o que mudou...</p>\n</article>',
    },
    example: {
      title: 'Cartão de notícia',
      pt: '<artigo classe="post">\n  <subtítulo>Guia de CSS Grid</subtítulo>\n  <parágrafo>Aprenda a criar grades responsivas.</parágrafo>\n</artigo>',
      en: '<article class="post">\n  <h2>Guia de CSS Grid</h2>\n  <p>Aprenda a criar grades responsivas.</p>\n</article>',
      resultDescription: 'Estrutura uma postagem independente pronta para estilização em cartão.',
    },
    tips: [
      'Uma <seção> pode conter vários <artigo> dentro dela (como uma seção "Últimas notícias" com vários cards).',
    ],
    relatedIds: ['html-section', 'html-aside'],
  },
  'html-aside': {
    summary: 'Conteúdo complementar ou barra lateral ligado ao assunto principal.',
    explanation: [
      'A tag <lateral> (equivalente a <aside>) guarda informações relacionadas, mas secundárias — como barras laterais, caixas de "Saiba mais", anúncios ou links relacionados.',
    ],
    syntax: {
      pt: '<lateral>\n  <subtítulo>Links úteis</subtítulo>\n</lateral>',
      en: '<aside>\n  <h2>Links úteis</h2>\n</aside>',
    },
    example: {
      title: 'Nota lateral informativa',
      pt: '<lateral classe="dica">\n  <parágrafo>Dica: pressione Shift+Alt+F para formatar.</parágrafo>\n</lateral>',
      en: '<aside class="dica">\n  <p>Dica: pressione Shift+Alt+F para formatar.</p>\n</aside>',
      resultDescription: 'Destaca uma caixa complementar separada do fluxo principal.',
    },
    tips: [
      'Apesar do nome <lateral>, você controla pelo CSS se ela fica na lateral ou abaixo do conteúdo.',
    ],
    relatedIds: ['html-main', 'html-article'],
  },
  'html-footer': {
    summary: 'Rodapé da página ou do final de uma seção.',
    explanation: [
      'A tag <rodapé> (equivalente a <footer>) fecha a página ou um bloco, trazendo informações de direitos autorais, links de contato, redes sociais ou autor.',
    ],
    syntax: {
      pt: '<rodapé>\n  <parágrafo>© 2026 Meu Projeto</parágrafo>\n</rodapé>',
      en: '<footer>\n  <p>© 2026 Meu Projeto</p>\n</footer>',
    },
    example: {
      title: 'Rodapé simples com link',
      pt: '<rodapé>\n  <parágrafo>Feito com carinho · <âncora destino="#topo">Voltar ao topo</âncora></parágrafo>\n</rodapé>',
      en: '<footer>\n  <p>Feito com carinho · <a href="#topo">Voltar ao topo</a></p>\n</footer>',
      resultDescription: 'Adiciona um fechamento organizado na base da página.',
    },
    tips: [
      'Combine com margem-topo: auto; dentro de um layout flexível em coluna para fixar o rodapé sempre no fim da tela.',
    ],
    relatedIds: ['html-header', 'html-main'],
  },
  'html-strong': {
    summary: 'Destaca um texto com forte importância (exibido em negrito).',
    explanation: [
      'A tag <negrito> (equivalente a <strong>) não apenas deixa a fonte mais grossa visualmente, mas também informa aos leitores de tela que aquele trecho possui grande importância ou urgência.',
    ],
    syntax: {
      pt: '<parágrafo>Aviso: <negrito>não apague</negrito> este arquivo.</parágrafo>',
      en: '<p>Aviso: <strong>não apague</strong> este arquivo.</p>',
    },
    example: {
      title: 'Palavra em destaque no aviso',
      pt: '<parágrafo>Prazo final: <negrito>sexta-feira</negrito>.</parágrafo>',
      en: '<p>Prazo final: <strong>sexta-feira</strong>.</p>',
      resultDescription: 'Destaca "sexta-feira" em negrito dentro da frase.',
    },
    aliases: ['<forte>'],
    tips: [
      'Se quiser deixar um título ou parágrafo inteiro mais grosso apenas por estética, use peso-fonte: negrito; (font-weight: bold) no CSS.',
    ],
    relatedIds: ['html-em', 'css-font-weight'],
  },
  'html-em': {
    summary: 'Dá ênfase a uma palavra ou expressão (exibido em itálico).',
    explanation: [
      'A tag <itálico> (equivalente a <em>, de Emphasis) altera o tom da leitura de um trecho da frase e o renderiza inclinado por padrão.',
    ],
    syntax: {
      pt: '<parágrafo>Você <itálico>realmente</itálico> precisa testar isso.</parágrafo>',
      en: '<p>Você <em>realmente</em> precisa testar isso.</p>',
    },
    example: {
      title: 'Ênfase em palavra-chave',
      pt: '<parágrafo>Use <itálico>sempre</itálico> senhas fortes.</parágrafo>',
      en: '<p>Use <em>sempre</em> senhas fortes.</p>',
      resultDescription: 'Renderiza "sempre" em itálico dentro da frase.',
    },
    aliases: ['<ênfase>'],
    tips: [
      'Leitores de voz mudam a entonação nas palavras marcadas com <em>.',
    ],
    relatedIds: ['html-strong', 'html-p'],
  },
  'html-br': {
    summary: 'Insere uma quebra de linha simples dentro de um texto.',
    explanation: [
      'A tag <quebra> (equivalente a <br>, de Line Break) força o texto seguinte a descer para a próxima linha sem iniciar um novo parágrafo. Não possui tag de fechamento.',
    ],
    syntax: {
      pt: 'Linha um<quebra>Linha dois',
      en: 'Linha um<br>Linha dois',
    },
    example: {
      title: 'Endereço em linhas separadas',
      pt: '<parágrafo>Rua das Flores, 100<quebra>São Paulo - SP</parágrafo>',
      en: '<p>Rua das Flores, 100<br>São Paulo - SP</p>',
      resultDescription: 'Mostra rua e cidade em duas linhas próximas dentro do mesmo parágrafo.',
    },
    aliases: ['<quebra-linha>', '<quebralinha>'],
    tips: [
      'Use apenas quando a quebra faz parte do texto (endereços, poemas); para criar espaço visual entre blocos, use margem no CSS.',
    ],
    relatedIds: ['html-p', 'html-hr'],
  },
  'html-hr': {
    summary: 'Insere uma linha horizontal divisória entre conteúdos.',
    explanation: [
      'A tag <linha> (equivalente a <hr>, de Horizontal Rule) representa uma mudança de tema ou separação visual entre blocos. Não precisa de tag de fechamento.',
    ],
    syntax: {
      pt: '<linha>',
      en: '<hr>',
    },
    example: {
      title: 'Separar duas seções de texto',
      pt: '<parágrafo>Primeira parte</parágrafo>\n<linha>\n<parágrafo>Segunda parte</parágrafo>',
      en: '<p>Primeira parte</p>\n<hr>\n<p>Segunda parte</p>',
      resultDescription: 'Desenha uma linha horizontal dividindo os dois parágrafos.',
    },
    aliases: ['<divisor>'],
    tips: [
      'Personalize a aparência no CSS usando borda: nenhum; altura: 1px; cor-fundo: cinza;.',
    ],
    relatedIds: ['html-br', 'css-border'],
  },
  'html-table': {
    summary: 'Organiza dados em linhas e colunas (como planilhas).',
    explanation: [
      'A tag <tabela> (equivalente a <table>) exibe dados tabulares. Dentro dela ficam as linhas (<linha-tabela> / <tr>), células de cabeçalho (<célula-cabecalho> / <th>) e células de dados (<célula> / <td>).',
    ],
    syntax: {
      pt: '<tabela>\n  <linha-tabela>\n    <célula-cabecalho>Nome</célula-cabecalho>\n    <célula-cabecalho>Nota</célula-cabecalho>\n  </linha-tabela>\n  <linha-tabela>\n    <célula>Ana</célula>\n    <célula>10</célula>\n  </linha-tabela>\n</tabela>',
      en: '<table>\n  <tr>\n    <th>Nome</th>\n    <th>Nota</th>\n  </tr>\n  <tr>\n    <td>Ana</td>\n    <td>10</td>\n  </tr>\n</table>',
    },
    example: {
      title: 'Tabela simples de preços',
      pt: '<tabela>\n  <linha-tabela><célula-cabecalho>Item</célula-cabecalho><célula-cabecalho>Valor</célula-cabecalho></linha-tabela>\n  <linha-tabela><célula>Café</célula><célula>R$ 6</célula></linha-tabela>\n</tabela>',
      en: '<table>\n  <tr><th>Item</th><th>Valor</th></tr>\n  <tr><td>Café</td><td>R$ 6</td></tr>\n</table>',
      resultDescription: 'Renderiza duas linhas organizadas em colunas alinhadas.',
    },
    tips: [
      'Use <tabela> apenas para dados em grade, nunca para montar o layout inteiro da página (use CSS Flex ou Grid para layout).',
    ],
    relatedIds: ['css-grid-cols', 'html-ul'],
  },
  'html-canvas': {
    summary: 'Área de desenho programável para gráficos 2D, jogos e animações.',
    explanation: [
      'A tag <tela> (equivalente a <canvas>) cria um quadro em branco onde o JavaScript desenha formas, imagens, partículas e gráficos pixel a pixel em tempo real.',
    ],
    syntax: {
      pt: '<tela identificador="meuQuadro" largura="400" altura="250"></tela>',
      en: '<canvas id="meuQuadro" width="400" height="250"></canvas>',
    },
    example: {
      title: 'Quadro preparado para desenho JS',
      pt: '<tela identificador="jogo" largura="320" altura="180" estilo="borda: 1px sólida preto;"></tela>',
      en: '<canvas id="jogo" width="320" height="180" style="border: 1px solid black;"></canvas>',
      resultDescription: 'Cria uma área visível de 320x180 pixels pronta para receber desenho via getContext("2d").',
    },
    aliases: ['<pintura>'],
    tips: [
      'Defina largura e altura como atributos HTML (e não só no CSS) para evitar que o desenho fique borrado ou esticado.',
    ],
    relatedIds: ['html-attr-width', 'js-doc-qs'],
  },
  'html-dialog': {
    summary: 'Janela modal nativa do navegador para avisos ou confirmações.',
    explanation: [
      'A tag <diálogo> (equivalente a <dialog>) cria pop-ups e caixas modais nativas com suporte automático à tecla Esc para fechar e fundo escurecido via ::backdrop.',
    ],
    syntax: {
      pt: '<diálogo aberto>\n  <parágrafo>Aviso importante!</parágrafo>\n</diálogo>',
      en: '<dialog open>\n  <p>Aviso importante!</p>\n</dialog>',
    },
    example: {
      title: 'Modal simples aberto por padrão',
      pt: '<diálogo aberto>\n  <subtítulo>Bem-vindo</subtítulo>\n  <parágrafo>Tudo pronto para começar.</parágrafo>\n</diálogo>',
      en: '<dialog open>\n  <h2>Bem-vindo</h2>\n  <p>Tudo pronto para começar.</p>\n</dialog>',
      resultDescription: 'Exibe uma caixa de diálogo sobreposta na página.',
    },
    aliases: ['<modal>'],
    tips: [
      'No JavaScript, use dialogo.showModal() para abrir com fundo bloqueado e dialogo.close() para fechar.',
    ],
    relatedIds: ['html-button', 'html-section'],
  },

  // ---------------- HTML: ATRIBUTOS ----------------
  'html-attr-class': {
    summary: 'Atribui um ou mais nomes de classe para estilizar no CSS ou buscar no JS.',
    explanation: [
      'O atributo classe="..." (class) conecta elementos HTML a regras CSS que começam com ponto (ex.: .cartao). Vários elementos podem compartilhar a mesma classe, e um único elemento pode ter várias classes separadas por espaço.',
    ],
    syntax: {
      pt: '<caixa classe="cartao destaque">Conteúdo</caixa>',
      en: '<div class="cartao destaque">Conteúdo</div>',
    },
    example: {
      title: 'Botão estilizado com duas classes',
      pt: '<botão classe="btn btn-primario">Confirmar</botão>',
      en: '<button class="btn btn-primario">Confirmar</button>',
      resultDescription: 'Permite herdar estilos base de .btn e cores específicas de .btn-primario.',
    },
    tips: [
      'Prefira usar classe para estilização CSS e deixe identificador (id) para elementos realmente únicos.',
    ],
    relatedIds: ['html-attr-id', 'js-classes', 'js-doc-qs'],
  },
  'html-attr-id': {
    summary: 'Define um identificador único para encontrar um elemento específico.',
    explanation: [
      'O atributo identificador="..." (id) dá um nome exclusivo para um elemento na página. Muito usado para ligar <rótulo> a <entrada>, criar links internos (#secao) e selecionar o elemento diretamente no JS com obterPorId.',
    ],
    syntax: {
      pt: '<parágrafo identificador="mensagem">Olá</parágrafo>',
      en: '<p id="mensagem">Olá</p>',
    },
    example: {
      title: 'Selecionar elemento pelo identificador',
      pt: '<título identificador="tituloPrincipal">Início</título>',
      en: '<h1 id="tituloPrincipal">Início</h1>',
      resultDescription: 'Permite acessar no JS via documento.obterPorId("tituloPrincipal") ou no CSS com #tituloPrincipal.',
    },
    tips: [
      'Nunca repita o mesmo identificador em dois elementos diferentes na mesma página.',
    ],
    relatedIds: ['html-attr-class', 'js-doc-qs'],
  },
  'html-attr-style': {
    summary: 'Aplica estilos CSS diretamente dentro da própria tag HTML.',
    explanation: [
      'O atributo estilo="..." (style) permite testar ou aplicar propriedades CSS pontuais em um único elemento, sem precisar criar uma regra separada na aba CSS.',
    ],
    syntax: {
      pt: '<parágrafo estilo="cor: azul; tamanho-fonte: 18px;">Texto azul</parágrafo>',
      en: '<p style="color: blue; font-size: 18px;">Texto azul</p>',
    },
    example: {
      title: 'Caixa com cor de fundo inline',
      pt: '<caixa estilo="cor-fundo: amarelo; preenchimento: 12px;">Aviso</caixa>',
      en: '<div style="background-color: yellow; padding: 12px;">Aviso</div>',
      resultDescription: 'Aplica fundo amarelo e espaçamento interno diretamente na caixa.',
    },
    tips: [
      'Para projetos maiores, prefira colocar os estilos na aba CSS usando classes para manter o código organizado.',
    ],
    relatedIds: ['html-attr-class', 'css-color', 'js-style'],
  },
  'html-attr-type': {
    summary: 'Define o tipo de um campo <entrada> ou o comportamento de um <botão>.',
    explanation: [
      'No <entrada>, tipo="..." (type) escolhe o formato aceito (texto, senha, numero, data, cor, email, caixa-selecao, arquivo). No <botão>, define se ele envia formulário (enviar), limpa (limpar) ou apenas executa clique comum (botão).',
    ],
    syntax: {
      pt: '<entrada tipo="senha" marcador="Sua senha">',
      en: '<input type="password" placeholder="Sua senha">',
    },
    example: {
      title: 'Seletor de cor nativo',
      pt: '<rótulo para="corEscolhida">Cor:</rótulo>\n<entrada identificador="corEscolhida" tipo="cor">',
      en: '<label for="corEscolhida">Cor:</label>\n<input id="corEscolhida" type="color">',
      resultDescription: 'Exibe um seletor interativo de cores do próprio sistema.',
    },
    tips: [
      'Em celulares, tipo="numero" e tipo="email" abrem teclados adaptados automaticamente.',
    ],
    relatedIds: ['html-input', 'html-button'],
  },
  'html-attr-placeholder': {
    summary: 'Mostra um texto de exemplo dentro do campo enquanto estiver vazio.',
    explanation: [
      'O atributo marcador="..." (placeholder) exibe uma dica cinza clara dentro de <entrada> ou <área-texto>. Assim que o usuário digita o primeiro caractere, a dica some automaticamente.',
    ],
    syntax: {
      pt: '<entrada tipo="texto" marcador="Ex.: João Silva">',
      en: '<input type="text" placeholder="Ex.: João Silva">',
    },
    example: {
      title: 'Campo de busca com dica',
      pt: '<entrada tipo="busca" marcador="Pesquisar produto...">',
      en: '<input type="search" placeholder="Pesquisar produto...">',
      resultDescription: 'Ajuda o usuário a entender o formato esperado antes de digitar.',
    },
    aliases: ['texto-guia="..."', 'dica-campo="..."'],
    tips: [
      'O marcador não é um valor real: se o usuário enviar sem digitar, o campo estará vazio.',
    ],
    relatedIds: ['html-input', 'html-attr-value', 'html-label'],
  },
  'html-attr-value': {
    summary: 'Define o valor inicial de um campo ou o valor enviado de uma <opção>.',
    explanation: [
      'O atributo valor="..." (value) preenche previamente um <entrada> ou define o valor interno de uma <opção> dentro de <seleção>. No JavaScript, a propriedade .valor lê ou altera o texto atual do campo.',
    ],
    syntax: {
      pt: '<entrada tipo="texto" valor="Valor inicial">',
      en: '<input type="text" value="Valor inicial">',
    },
    example: {
      title: 'Campo já preenchido',
      pt: '<entrada identificador="pais" tipo="texto" valor="Brasil">',
      en: '<input id="pais" type="text" value="Brasil">',
      resultDescription: 'O campo já aparece na tela com a palavra "Brasil" pronta para editar ou enviar.',
    },
    tips: [
      'Para checkboxes e botões de escolha (radio), o valor="..." define o dado que representa aquela opção quando marcada.',
    ],
    relatedIds: ['html-input', 'html-option', 'js-text'],
  },
  'html-attr-src': {
    summary: 'Informa o endereço (URL ou arquivo) de uma imagem, vídeo ou áudio.',
    explanation: [
      'O atributo origem="..." (src, de Source) diz ao navegador onde buscar o arquivo de mídia para carregar dentro de <imagem>, <vídeo>, <áudio> ou <roteiro>.',
    ],
    syntax: {
      pt: '<imagem origem="https://picsum.photos/200" alternativo="Exemplo">',
      en: '<img src="https://picsum.photos/200" alt="Exemplo">',
    },
    example: {
      title: 'Imagem carregada por URL',
      pt: '<imagem origem="https://picsum.photos/240/140" alternativo="Foto de capa">',
      en: '<img src="https://picsum.photos/240/140" alt="Foto de capa">',
      resultDescription: 'Busca a imagem na URL informada e a desenha na página.',
    },
    aliases: ['fonte="..."', 'caminho="..."'],
    tips: [
      'Sempre teste se a URL começa com https:// para evitar bloqueios de carregamento seguro.',
    ],
    relatedIds: ['html-img', 'html-attr-alt'],
  },
  'html-attr-href': {
    summary: 'Define o endereço de destino de um link <âncora>.',
    explanation: [
      'O atributo destino="..." (href, de Hypertext Reference) indica para qual URL, seção (#id) ou protocolo (mailto:, tel:) o link aponta.',
    ],
    syntax: {
      pt: '<âncora destino="https://exemplo.com">Abrir</âncora>',
      en: '<a href="https://exemplo.com">Abrir</a>',
    },
    example: {
      title: 'Link para e-mail',
      pt: '<âncora destino="mailto:contato@site.com">Enviar e-mail</âncora>',
      en: '<a href="mailto:contato@site.com">Enviar e-mail</a>',
      resultDescription: 'Abre o aplicativo de e-mail padrão já com o destinatário preenchido.',
    },
    aliases: ['endereço="..."'],
    tips: [
      'Sem o atributo destino, a tag <âncora> não funciona como um link clicável.',
    ],
    relatedIds: ['html-a', 'html-attr-target'],
  },
  'html-attr-alt': {
    summary: 'Fornece descrição textual para uma imagem (acessibilidade e fallback).',
    explanation: [
      'O atributo alternativo="..." (alt) é lido em voz alta por leitores de tela para pessoas com deficiência visual e aparece na página caso a imagem falhe ao carregar.',
    ],
    syntax: {
      pt: '<imagem origem="grafico.png" alternativo="Gráfico de vendas de janeiro">',
      en: '<img src="grafico.png" alt="Gráfico de vendas de janeiro">',
    },
    example: {
      title: 'Imagem acessível',
      pt: '<imagem origem="logo.png" alternativo="Logotipo da empresa">',
      en: '<img src="logo.png" alt="Logotipo da empresa">',
      resultDescription: 'Se a imagem estiver indisponível, o texto "Logotipo da empresa" será exibido no lugar.',
    },
    aliases: ['descrição="..."'],
    tips: [
      'Não comece com "Imagem de..." ou "Foto de..." — o leitor de tela já avisa que é uma imagem; descreva diretamente o conteúdo.',
    ],
    relatedIds: ['html-img', 'html-attr-src'],
  },
  'html-attr-target': {
    summary: 'Define onde um link será aberto (na mesma aba ou em nova aba).',
    explanation: [
      'Usado na tag <âncora>, o atributo alvo="..." (target) com valor "nova-aba" (_blank) abre links externos em uma nova aba, mantendo seu site aberto na aba anterior.',
    ],
    syntax: {
      pt: '<âncora destino="https://exemplo.com" alvo="nova-aba">Abrir fora</âncora>',
      en: '<a href="https://exemplo.com" target="_blank">Abrir fora</a>',
    },
    example: {
      title: 'Link externo em nova aba',
      pt: '<âncora destino="https://google.com" alvo="nova-aba">Pesquisar</âncora>',
      en: '<a href="https://google.com" target="_blank">Pesquisar</a>',
      resultDescription: 'Abre o endereço em uma nova aba sem fechar a página atual.',
    },
    tips: [
      'Use "nova-aba" para sites externos e deixe sem alvo (ou "mesma-aba") para navegação interna.',
    ],
    relatedIds: ['html-a', 'html-attr-href'],
  },
  'html-attr-required': {
    summary: 'Impede o envio do formulário se o campo estiver vazio.',
    explanation: [
      'O atributo booleano obrigatório (required) faz o próprio navegador avisar o usuário e bloquear o envio do <formulário> até que o campo seja preenchido.',
    ],
    syntax: {
      pt: '<entrada tipo="texto" obrigatório>',
      en: '<input type="text" required>',
    },
    example: {
      title: 'Campo obrigatório com aviso nativo',
      pt: '<formulário>\n  <entrada tipo="texto" marcador="Seu nome" obrigatório>\n  <botão tipo="enviar">Continuar</botão>\n</formulário>',
      en: '<form>\n  <input type="text" placeholder="Seu nome" required>\n  <button type="submit">Continuar</button>\n</form>',
      resultDescription: 'Clicar em Continuar com o campo vazio exibe um balão pedindo para preencher o campo.',
    },
    tips: [
      'Ele não precisa receber ="true"; apenas escrever obrigatório na tag já ativa a regra.',
    ],
    relatedIds: ['html-form', 'html-input', 'html-attr-disabled'],
  },
  'html-attr-disabled': {
    summary: 'Desativa temporariamente um botão, campo ou opção.',
    explanation: [
      'O atributo desabilitado (disabled) impede cliques, foco e edição do elemento, além de aplicar automaticamente uma aparência esmaecida no navegador.',
    ],
    syntax: {
      pt: '<botão desabilitado>Indisponível</botão>',
      en: '<button disabled>Indisponível</button>',
    },
    example: {
      title: 'Botão bloqueado durante carregamento',
      pt: '<botão tipo="botão" desabilitado>Aguarde...</botão>',
      en: '<button type="button" disabled>Aguarde...</button>',
      resultDescription: 'O botão fica bloqueado contra cliques até o atributo ser removido via JS.',
    },
    aliases: ['desativado'],
    tips: [
      'No CSS, você pode estilizar elementos desativados usando o seletor :desabilitado (:disabled).',
    ],
    relatedIds: ['html-button', 'html-input', 'css-cursor'],
  },
  'html-attr-onclick': {
    summary: 'Executa um código JavaScript direto quando o elemento é clicado.',
    explanation: [
      'O atributo ao-clicar="..." (onclick) liga um clique diretamente a uma expressão ou função JavaScript. Também existem variações como ao-digitar (oninput), ao-mudar (onchange) e ao-enviar (onsubmit).',
    ],
    syntax: {
      pt: '<botão ao-clicar="minhaFuncao()">Executar</botão>',
      en: '<button onclick="minhaFuncao()">Executar</button>',
    },
    example: {
      title: 'Mostrar mensagem no console ao clicar',
      pt: '<botão tipo="botão" ao-clicar="mostrar(\'Clicou!\')">Testar</botão>',
      en: '<button type="button" onclick="console.log(\'Clicou!\')">Testar</button>',
      resultDescription: 'Ao clicar no botão, registra "Clicou!" no console.',
    },
    aliases: ['aoclicar', 'ao-digitar', 'ao-mudar', 'ao-enviar'],
    tips: [
      'Para códigos mais limpos e maiores, prefira conectar eventos na aba JS usando adicionarEvento("clique", ...).',
    ],
    relatedIds: ['html-button', 'js-add-ev', 'js-log'],
  },

  // ---------------- CSS ----------------
  'css-display': {
    summary: 'Define como o elemento se comporta e organiza seus filhos no layout.',
    explanation: [
      'A propriedade exibição (display) é uma das mais importantes do CSS. Ela decide se um elemento fica em bloco (block), na mesma linha (inline), invisível (none) ou se vira um contêiner flexível (flex) ou em grade (grid).',
    ],
    syntax: {
      pt: '.barra {\n  exibição: flexível;\n}',
      en: '.barra {\n  display: flex;\n}',
    },
    example: {
      title: 'Alinhar itens lado a lado com Flex',
      pt: '.menu {\n  exibição: flexível;\n  espaço: 12px;\n}',
      en: '.menu {\n  display: flex;\n  gap: 12px;\n}',
      resultDescription: 'Coloca todos os filhos de .menu lado a lado com 12px entre eles.',
    },
    aliases: ['mostrar'],
    tips: [
      'Use exibição: nenhum; (display: none;) para esconder um elemento completamente sem deixar espaço vazio.',
    ],
    relatedIds: ['css-flex-dir', 'css-justify', 'css-grid-cols', 'css-val-flex'],
  },
  'css-position': {
    summary: 'Controla como o elemento é posicionado (relativo, absoluto, fixo ou grudento).',
    explanation: [
      'A propriedade posição (position) libera as coordenadas topo, direita, baixo e esquerda. Com "relativo" o elemento move a partir do lugar original; com "absoluto" ele flutua em relação ao pai posicionado; com "fixo" ele fica preso na tela mesmo rolando a página.',
    ],
    syntax: {
      pt: '.etiqueta {\n  posição: absoluto;\n  topo: 8px;\n  direita: 8px;\n}',
      en: '.etiqueta {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n}',
    },
    example: {
      title: 'Selo no canto de um cartão',
      pt: '.cartao { posição: relativo; }\n.selo { posição: absoluto; topo: 10px; direita: 10px; }',
      en: '.cartao { position: relative; }\n.selo { position: absolute; top: 10px; right: 10px; }',
      resultDescription: 'Prende .selo no canto superior direito dentro do cartão .cartao.',
    },
    tips: [
      'Sempre coloque posição: relativo; no elemento pai antes de posicionar um filho como posição: absoluto; dentro dele.',
    ],
    relatedIds: ['css-zindex', 'css-display'],
  },
  'css-flex-dir': {
    summary: 'Define a direção principal dos itens dentro de um contêiner flexível.',
    explanation: [
      'A propriedade direção-flex (flex-direction) escolhe se os elementos filhos de exibição: flexível ficam em fila horizontal (linha / row) ou empilhados na vertical (coluna / column).',
    ],
    syntax: {
      pt: '.pilha {\n  exibição: flexível;\n  direção-flex: coluna;\n}',
      en: '.pilha {\n  display: flex;\n  flex-direction: column;\n}',
    },
    example: {
      title: 'Lista vertical com espaçamento uniforme',
      pt: '.lista {\n  exibição: flexível;\n  direção-flex: coluna;\n  espaço: 8px;\n}',
      en: '.lista {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}',
      resultDescription: 'Empilha os itens verticalmente com 8px de distância entre cada um.',
    },
    tips: [
      'Quando direção-flex for coluna, justificar-conteudo passa a alinhar na vertical e alinhar-itens na horizontal.',
    ],
    relatedIds: ['css-display', 'css-justify', 'css-align'],
  },
  'css-justify': {
    summary: 'Alinha e distribui os itens ao longo do eixo principal no Flexbox ou Grid.',
    explanation: [
      'A propriedade justificar-conteudo (justify-content) controla o posicionamento horizontal (em linhas) dos filhos: centralizados (centro), jogados para as pontas (espaço-entre) ou distribuídos igualmente (espaço-igual).',
    ],
    syntax: {
      pt: '.topo {\n  exibição: flexível;\n  justificar-conteudo: espaço-entre;\n}',
      en: '.topo {\n  display: flex;\n  justify-content: space-between;\n}',
    },
    example: {
      title: 'Logo à esquerda e botão à direita',
      pt: '.cabecalho {\n  exibição: flexível;\n  justificar-conteudo: espaço-entre;\n  alinhar-itens: centro;\n}',
      en: '.cabecalho {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}',
      resultDescription: 'Empurra os dois itens extremos para as pontas opostas da barra.',
    },
    aliases: ['alinhar-principal'],
    tips: [
      'Combine justificar-conteudo: centro; com alinhar-itens: centro; para centralizar perfeitamente qualquer coisa no meio de uma caixa.',
    ],
    relatedIds: ['css-align', 'css-display', 'css-val-center'],
  },
  'css-align': {
    summary: 'Alinha os itens no eixo cruzado (vertical em linhas flexíveis).',
    explanation: [
      'A propriedade alinhar-itens (align-items) garante que botões, textos e ícones de alturas diferentes fiquem alinhados pelo centro (centro), topo (inicio), base (fim) ou esticados (esticar).',
    ],
    syntax: {
      pt: '.linha {\n  exibição: flexível;\n  alinhar-itens: centro;\n}',
      en: '.linha {\n  display: flex;\n  align-items: center;\n}',
    },
    example: {
      title: 'Centralização perfeita na tela inteira',
      pt: '.tela {\n  exibição: flexível;\n  altura: 100vh;\n  justificar-conteudo: centro;\n  alinhar-itens: centro;\n}',
      en: '.tela {\n  display: flex;\n  height: 100vh;\n  justify-content: center;\n  align-items: center;\n}',
      resultDescription: 'Coloca o elemento filho exatamente no centro horizontal e vertical da tela.',
    },
    aliases: ['alinhar-cruzado'],
    tips: [
      'Por padrão no Flexbox, alinhar-itens vem como "esticar" (stretch), fazendo os filhos terem a mesma altura.',
    ],
    relatedIds: ['css-justify', 'css-display', 'css-gap'],
  },
  'css-gap': {
    summary: 'Define o espaço entre os itens filhos dentro de Flex ou Grid.',
    explanation: [
      'A propriedade espaço (gap) adiciona distância uniforme apenas ENTRE os elementos irmãos, sem criar sobras indesejadas nas bordas externas como aconteceria com margem.',
    ],
    syntax: {
      pt: '.grade {\n  exibição: flexível;\n  espaço: 16px;\n}',
      en: '.grade {\n  display: flex;\n  gap: 16px;\n}',
    },
    example: {
      title: 'Grupo de botões espaçados',
      pt: '.botoes {\n  exibição: flexível;\n  espaço: 8px;\n}',
      en: '.botoes {\n  display: flex;\n  gap: 8px;\n}',
      resultDescription: 'Separa todos os botões por exatos 8 pixels sem precisar usar margem-direita em cada um.',
    },
    aliases: ['espaçamento', 'vão'],
    tips: [
      'Você pode passar dois valores (ex.: espaço: 12px 20px;) para definir espaço vertical e horizontal diferentes.',
    ],
    relatedIds: ['css-display', 'css-grid-cols', 'css-margin'],
  },
  'css-grid-cols': {
    summary: 'Define quantas colunas e qual a largura de cada coluna no CSS Grid.',
    explanation: [
      'A propriedade colunas-grade (grid-template-columns) cria grades bidimensionais poderosas. Usando a unidade fr (fração) ou repeat(), você divide o espaço automaticamente.',
    ],
    syntax: {
      pt: '.cards {\n  exibição: grade;\n  colunas-grade: repeat(3, 1fr);\n  espaço: 16px;\n}',
      en: '.cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}',
    },
    example: {
      title: 'Grade de duas colunas iguais',
      pt: '.painel {\n  exibição: grade;\n  colunas-grade: 1fr 1fr;\n  espaço: 12px;\n}',
      en: '.painel {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 12px;\n}',
      resultDescription: 'Divide o contêiner em 2 colunas de largura idêntica com 12px entre elas.',
    },
    aliases: ['grade-colunas'],
    tips: [
      'Para uma grade responsiva automática sem media queries, experimente: repeat(auto-fit, minmax(220px, 1fr)).',
    ],
    relatedIds: ['css-display', 'css-gap', 'css-at-media'],
  },
  'css-width': {
    summary: 'Define a largura de um elemento (em px, %, rem, vw...).',
    explanation: [
      'A propriedade largura (width) fixa ou limita o tamanho horizontal de uma caixa. Também existem largura-min (min-width) e largura-max (max-width) para evitar que o layout quebre em telas pequenas ou gigantes.',
    ],
    syntax: {
      pt: '.caixa {\n  largura: 100%;\n  largura-max: 600px;\n}',
      en: '.caixa {\n  width: 100%;\n  max-width: 600px;\n}',
    },
    example: {
      title: 'Contêiner centralizado e responsivo',
      pt: '.container {\n  largura: 100%;\n  largura-max: 800px;\n  margem: 0 auto;\n}',
      en: '.container {\n  width: 100%;\n  max-width: 800px;\n  margin: 0 auto;\n}',
      resultDescription: 'Ocupa toda a tela no celular e para em 800px centralizado no computador.',
    },
    tips: [
      'Combinar largura: 100% com largura-max garante responsividade sem barra de rolagem lateral.',
    ],
    relatedIds: ['css-height', 'css-margin', 'css-padding'],
  },
  'css-height': {
    summary: 'Define a altura de um elemento.',
    explanation: [
      'A propriedade altura (height) controla a dimensão vertical de um bloco. Em layouts com conteúdo dinâmico, costuma ser mais seguro usar altura-min (min-height) para a caixa crescer caso o texto aumente.',
    ],
    syntax: {
      pt: '.banner {\n  altura: 240px;\n}',
      en: '.banner {\n  height: 240px;\n}',
    },
    example: {
      title: 'Seção com altura mínima da tela toda',
      pt: '.capa {\n  altura-min: 100vh;\n}',
      en: '.capa {\n  min-height: 100vh;\n}',
      resultDescription: 'Garante que a seção cubra pelo menos 100% da altura da janela.',
    },
    tips: [
      'Evite altura fixa em caixas com muito texto, pois o texto pode vazar para fora em telas menores.',
    ],
    relatedIds: ['css-width', 'css-overflow'],
  },
  'css-margin': {
    summary: 'Cria espaço externo ao redor da borda do elemento, afastando vizinhos.',
    explanation: [
      'A propriedade margem (margin) empurra os elementos externos para longe. Você pode aplicar nos quatro lados de uma vez ou isoladamente com margem-topo, margem-direita, margem-baixo e margem-esquerda.',
    ],
    syntax: {
      pt: '.bloco {\n  margem: 16px;\n  margem-baixo: 24px;\n}',
      en: '.bloco {\n  margin: 16px;\n  margin-bottom: 24px;\n}',
    },
    example: {
      title: 'Centralizar bloco horizontalmente',
      pt: '.cartao {\n  largura: 300px;\n  margem: 24px auto;\n}',
      en: '.cartao {\n  width: 300px;\n  margin: 24px auto;\n}',
      resultDescription: 'Adiciona 24px em cima e embaixo e centraliza igualmente nas laterais.',
    },
    tips: [
      'Lembre-se da regra simples: margem (margin) é o espaço FORA da borda; preenchimento (padding) é o espaço DENTRO da borda.',
    ],
    relatedIds: ['css-padding', 'css-border', 'css-width'],
  },
  'css-padding': {
    summary: 'Cria espaço interno entre a borda do elemento e o seu conteúdo.',
    explanation: [
      'A propriedade preenchimento (padding) dá "respiro" interno em botões, cartões e inputs para que o texto não fique colado nas bordas da caixa.',
    ],
    syntax: {
      pt: '.botao {\n  preenchimento: 10px 20px;\n}',
      en: '.botao {\n  padding: 10px 20px;\n}',
    },
    example: {
      title: 'Cartão confortável para leitura',
      pt: '.cartao {\n  borda: 1px sólida cinza;\n  preenchimento: 20px;\n}',
      en: '.cartao {\n  border: 1px solid gray;\n  padding: 20px;\n}',
      resultDescription: 'Afasta todo o conteúdo interno em 20px da borda do cartão.',
    },
    aliases: ['espaço-interno', 'recuo'],
    tips: [
      'Em botões, usar preenchimento vertical menor que o horizontal (ex.: 10px 18px) costuma gerar ótima proporção visual.',
    ],
    relatedIds: ['css-margin', 'css-border'],
  },
  'css-color': {
    summary: 'Define a cor do texto (e de ícones SVG que herdam currentColor).',
    explanation: [
      'A propriedade cor (color) altera a cor da tipografia do elemento e é herdada automaticamente pelos elementos de texto filhos.',
    ],
    syntax: {
      pt: '.texto {\n  cor: #1e293b;\n}',
      en: '.texto {\n  color: #1e293b;\n}',
    },
    example: {
      title: 'Texto branco sobre fundo escuro',
      pt: '.aviso {\n  cor-fundo: preto;\n  cor: branco;\n}',
      en: '.aviso {\n  background-color: black;\n  color: white;\n}',
      resultDescription: 'Garante alto contraste com letras brancas sobre fundo preto.',
    },
    tips: [
      'Mantenha bom contraste entre cor e cor-fundo para facilitar a leitura.',
    ],
    relatedIds: ['css-bgcolor', 'css-val-colors'],
  },
  'css-bg': {
    summary: 'Define o fundo completo do elemento (cor sólida, imagem ou gradiente).',
    explanation: [
      'A propriedade fundo (background) é um atalho poderoso: aceita cores simples, gradientes com gradiente-linear(...) e imagens de fundo.',
    ],
    syntax: {
      pt: '.destaque {\n  fundo: gradiente-linear(90deg, azul, roxo);\n}',
      en: '.destaque {\n  background: linear-gradient(90deg, blue, purple);\n}',
    },
    example: {
      title: 'Botão com degradê suave',
      pt: '.btn-gradiente {\n  fundo: gradiente-linear(135deg, #2563eb, #7c3aed);\n  cor: branco;\n}',
      en: '.btn-gradiente {\n  background: linear-gradient(135deg, #2563eb, #7c3aed);\n  color: white;\n}',
      resultDescription: 'Preenche o fundo com uma transição diagonal de azul para roxo.',
    },
    tips: [
      'Quando quiser aplicar apenas uma cor sólida, usar cor-fundo torna a intenção mais clara.',
    ],
    relatedIds: ['css-bgcolor', 'css-color', 'css-val-colors'],
  },
  'css-bgcolor': {
    summary: 'Define apenas a cor sólida de fundo de um elemento.',
    explanation: [
      'A propriedade cor-fundo (background-color) pinta o fundo atrás do conteúdo e do preenchimento do elemento. Aceita nomes de cores em português, códigos hexadecimais (#fff), rgb() ou transparente.',
    ],
    syntax: {
      pt: '.cartao {\n  cor-fundo: branco;\n}',
      en: '.cartao {\n  background-color: white;\n}',
    },
    example: {
      title: 'Mudar cor de fundo ao passar o mouse',
      pt: '.botao {\n  cor-fundo: azul;\n}\n.botao:ao-passar {\n  cor-fundo: azul-escuro;\n}',
      en: '.botao {\n  background-color: blue;\n}\n.botao:hover {\n  background-color: darkblue;\n}',
      resultDescription: 'Escurece o fundo do botão quando o cursor passa por cima.',
    },
    aliases: ['cor-de-fundo'],
    tips: [
      'Pode ser animada com transição (transition) para deixar trocas de cor suaves.',
    ],
    relatedIds: ['css-bg', 'css-color', 'css-pseudo-hover'],
  },
  'css-font-family': {
    summary: 'Escolhe a família tipográfica (fonte) usada para exibir os textos.',
    explanation: [
      'A propriedade fonte (font-family) aceita uma lista de fontes em ordem de prioridade: se a primeira não estiver instalada no computador, o navegador usa a seguinte até chegar em uma família genérica como sans-serif ou monospace.',
    ],
    syntax: {
      pt: 'corpo {\n  fonte: system-ui, sans-serif;\n}',
      en: 'body {\n  font-family: system-ui, sans-serif;\n}',
    },
    example: {
      title: 'Definir fonte limpa no corpo da página',
      pt: 'corpo {\n  fonte: Arial, Helvetica, sans-serif;\n}',
      en: 'body {\n  font-family: Arial, Helvetica, sans-serif;\n}',
      resultDescription: 'Aplica tipografia sem serifa em toda a página por herança.',
    },
    aliases: ['família-fonte'],
    tips: [
      'Sempre termine a lista com sans-serif, serif ou monospace como garantia caso a fonte principal falhe.',
    ],
    relatedIds: ['css-font-size', 'css-font-weight'],
  },
  'css-font-size': {
    summary: 'Define o tamanho das letras do texto.',
    explanation: [
      'A propriedade tamanho-fonte (font-size) aceita pixels (px), rem ou em. Para interfaces web, 16px (ou 1rem) é o tamanho padrão confortável para textos longos.',
    ],
    syntax: {
      pt: '.titulo {\n  tamanho-fonte: 24px;\n}',
      en: '.titulo {\n  font-size: 24px;\n}',
    },
    example: {
      title: 'Hierarquia entre título e legenda',
      pt: '.titulo { tamanho-fonte: 28px; }\n.legenda { tamanho-fonte: 12px; }',
      en: '.titulo { font-size: 28px; }\n.legenda { font-size: 12px; }',
      resultDescription: 'Cria contraste claro de tamanho entre título principal e texto auxiliar.',
    },
    aliases: ['tamanho-da-fonte'],
    tips: [
      'Evite textos menores que 12px em parágrafos longos para não prejudicar a leitura no celular.',
    ],
    relatedIds: ['css-font-weight', 'css-font-family', 'html-h1'],
  },
  'css-font-weight': {
    summary: 'Define a espessura (peso) da letra, de fina até negrito.',
    explanation: [
      'A propriedade peso-fonte (font-weight) aceita palavras como normal ou negrito (bold), ou números de 100 a 900 (onde 400 é normal, 600 é semi-negrito e 700 é negrito).',
    ],
    syntax: {
      pt: '.destaque {\n  peso-fonte: 600;\n}',
      en: '.destaque {\n  font-weight: 600;\n}',
    },
    example: {
      title: 'Deixar botão com texto firme',
      pt: '.botao {\n  peso-fonte: negrito;\n}',
      en: '.botao {\n  font-weight: bold;\n}',
      resultDescription: 'Torna o rótulo do botão mais espesso e legível.',
    },
    aliases: ['espessura-fonte'],
    tips: [
      'Nem todas as fontes possuem todos os pesos numéricos; 400 e 700 funcionam em praticamente todas.',
    ],
    relatedIds: ['css-font-size', 'html-strong'],
  },
  'css-text-align': {
    summary: 'Alinha horizontalmente o texto dentro de um bloco.',
    explanation: [
      'A propriedade alinhar-texto (text-align) posiciona linhas de texto e elementos inline à esquerda (esquerda), ao centro (centro), à direita (direita) ou distribuídos até as duas margens (justificado).',
    ],
    syntax: {
      pt: '.cabecalho {\n  alinhar-texto: centro;\n}',
      en: '.cabecalho {\n  text-align: center;\n}',
    },
    example: {
      title: 'Centralizar título e subtítulo',
      pt: '.banner {\n  alinhar-texto: centro;\n}',
      en: '.banner {\n  text-align: center;\n}',
      resultDescription: 'Centraliza todas as linhas de texto dentro de .banner.',
    },
    aliases: ['alinhamento-texto'],
    tips: [
      'alinhar-texto centraliza texto e conteúdo inline, mas para centralizar blocos com largura definida prefira margem: 0 auto; ou Flexbox.',
    ],
    relatedIds: ['css-justify', 'css-color'],
  },
  'css-border': {
    summary: 'Desenha uma linha de contorno ao redor da caixa do elemento.',
    explanation: [
      'A propriedade borda (border) combina espessura, estilo e cor em uma única linha — por exemplo: 1px sólida cinza. Também pode ser aplicada em um só lado com borda-topo, borda-baixo, borda-esquerda ou borda-direita.',
    ],
    syntax: {
      pt: '.caixa {\n  borda: 2px sólida #3b82f6;\n}',
      en: '.caixa {\n  border: 2px solid #3b82f6;\n}',
    },
    example: {
      title: 'Linha divisória apenas embaixo',
      pt: '.item {\n  borda-baixo: 1px tracejada #cbd5e1;\n  preenchimento-baixo: 8px;\n}',
      en: '.item {\n  border-bottom: 1px dashed #cbd5e1;\n  padding-bottom: 8px;\n}',
      resultDescription: 'Adiciona uma linha pontilhada/tracejada discreta abaixo de cada item.',
    },
    tips: [
      'Lembre de informar os 3 valores (espessura, estilo como "sólida" e cor); se faltar o estilo, a borda não aparece.',
    ],
    relatedIds: ['css-radius', 'css-padding', 'css-shadow'],
  },
  'css-radius': {
    summary: 'Arredonda os cantos de um elemento (de leve até círculo completo).',
    explanation: [
      'A propriedade raio-borda (border-radius) suaviza as quinas de caixas, botões, imagens e inputs. Valores como 8px ou 12px criam cantos modernos; 50% ou 9999px transformam quadrados em círculos ou pílulas.',
    ],
    syntax: {
      pt: '.cartao {\n  raio-borda: 12px;\n}',
      en: '.cartao {\n  border-radius: 12px;\n}',
    },
    example: {
      title: 'Avatar circular',
      pt: '.avatar {\n  largura: 64px;\n  altura: 64px;\n  raio-borda: 50%;\n}',
      en: '.avatar {\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n}',
      resultDescription: 'Transforma uma caixa ou foto quadrada de 64x64 em um círculo perfeito.',
    },
    aliases: ['borda-arredondada', 'arredondamento'],
    tips: [
      'Em imagens com raio-borda ou caixas com conteúdo interno nas bordas, adicione transbordar: oculto; para que os filhos não escapem pelos cantos.',
    ],
    relatedIds: ['css-border', 'css-overflow'],
  },
  'css-shadow': {
    summary: 'Adiciona sombra projetada ao redor de caixas para criar profundidade.',
    explanation: [
      'A propriedade sombra (box-shadow) recebe deslocamento horizontal, deslocamento vertical, desfoque e cor. Sombras sutis destacam cartões e botões sem pesar na interface.',
    ],
    syntax: {
      pt: '.cartao {\n  sombra: 0 8px 24px rgba(0, 0, 0, 0.12);\n}',
      en: '.cartao {\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);\n}',
    },
    example: {
      title: 'Cartão que eleva ao passar o mouse',
      pt: '.cartao {\n  transição: tudo 200ms suave;\n}\n.cartao:ao-passar {\n  sombra: 0 12px 28px rgba(0, 0, 0, 0.16);\n}',
      en: '.cartao {\n  transition: all 200ms ease;\n}\n.cartao:hover {\n  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.16);\n}',
      resultDescription: 'Cria efeito de elevação suave quando o cursor entra no cartão.',
    },
    aliases: ['sombra-caixa', 'sombra-texto'],
    tips: [
      'Prefira sombras com transparência baixa (0.08 a 0.18 no rgba) para um visual elegante.',
    ],
    relatedIds: ['css-radius', 'css-transition'],
  },
  'css-opacity': {
    summary: 'Controla a transparência de um elemento inteiro (de 0 a 1).',
    explanation: [
      'A propriedade opacidade (opacity) vai de 0 (totalmente invisível, mas ainda ocupando espaço) até 1 (totalmente visível). Valores intermediários como 0.5 deixam o elemento e todo o conteúdo dentro dele semitransparentes.',
    ],
    syntax: {
      pt: '.suave {\n  opacidade: 0.7;\n}',
      en: '.suave {\n  opacity: 0.7;\n}',
    },
    example: {
      title: 'Botão que destaca no hover',
      pt: '.icone {\n  opacidade: 0.6;\n  transição: opacidade 200ms suave;\n}\n.icone:ao-passar {\n  opacidade: 1;\n}',
      en: '.icone {\n  opacity: 0.6;\n  transition: opacity 200ms ease;\n}\n.icone:hover {\n  opacity: 1;\n}',
      resultDescription: 'Deixa o ícone discreto até o mouse passar sobre ele.',
    },
    aliases: ['transparência'],
    tips: [
      'Se quiser transparência APENAS no fundo (sem deixar o texto transparente junto), use rgba(...) na cor-fundo em vez de opacidade.',
    ],
    relatedIds: ['css-transition', 'css-display'],
  },
  'css-overflow': {
    summary: 'Controla o que acontece quando o conteúdo passa do tamanho da caixa.',
    explanation: [
      'A propriedade transbordar (overflow) decide se o excesso fica visível (visivel), é cortado (oculto / hidden) ou ganha barra de rolagem (rolagem / scroll ou auto). Também há transbordar-x e transbordar-y.',
    ],
    syntax: {
      pt: '.lista-rolavel {\n  altura: 200px;\n  transbordar-y: auto;\n}',
      en: '.lista-rolavel {\n  height: 200px;\n  overflow-y: auto;\n}',
    },
    example: {
      title: 'Recortar imagem dentro de cartão arredondado',
      pt: '.cartao {\n  raio-borda: 12px;\n  transbordar: oculto;\n}',
      en: '.cartao {\n  border-radius: 12px;\n  overflow: hidden;\n}',
      resultDescription: 'Impede que filhos retos ultrapassem os cantos arredondados da caixa.',
    },
    aliases: ['excesso', 'transbordar-x', 'transbordar-y'],
    tips: [
      'Prefira "auto" no lugar de "rolagem" (scroll) para mostrar a barra apenas quando o conteúdo realmente precisar.',
    ],
    relatedIds: ['css-height', 'css-radius'],
  },
  'css-cursor': {
    summary: 'Muda o formato do ponteiro do mouse ao passar sobre o elemento.',
    explanation: [
      'A propriedade cursor indica visualmente a ação possível no elemento: "mão" (pointer) sinaliza algo clicável, "proibido" (not-allowed) indica ação bloqueada e "texto" (text) indica área editável.',
    ],
    syntax: {
      pt: '.clicavel {\n  cursor: mão;\n}',
      en: '.clicavel {\n  cursor: pointer;\n}',
    },
    example: {
      title: 'Cursor de mão em cartão clicável',
      pt: '.card-botao {\n  cursor: mão;\n}\n.card-botao:desabilitado {\n  cursor: proibido;\n}',
      en: '.card-botao {\n  cursor: pointer;\n}\n.card-botao:disabled {\n  cursor: not-allowed;\n}',
      resultDescription: 'Mostra a mãozinha quando disponível e o ícone bloqueado quando desabilitado.',
    },
    aliases: ['ponteiro'],
    tips: [
      'Sempre aplique cursor: mão; em elementos <botão>, pois alguns navegadores não o ativam por padrão como fazem nos links.',
    ],
    relatedIds: ['css-val-pointer', 'html-button'],
  },
  'css-transition': {
    summary: 'Anima suavemente mudanças de CSS entre um estado e outro.',
    explanation: [
      'A propriedade transição (transition) faz com que alterações (como ao passar o mouse ou trocar uma classe no JS) aconteçam gradualmente ao longo do tempo informado, em vez de mudar de forma brusca.',
    ],
    syntax: {
      pt: '.botao {\n  transição: transformar 250ms suave, cor-fundo 250ms suave;\n}',
      en: '.botao {\n  transition: transform 250ms ease, background-color 250ms ease;\n}',
    },
    example: {
      title: 'Botão que cresce suavemente no hover',
      pt: '.btn {\n  transição: tudo 200ms suave;\n}\n.btn:ao-passar {\n  transformar: escala(1.05);\n}',
      en: '.btn {\n  transition: all 200ms ease;\n}\n.btn:hover {\n  transform: scale(1.05);\n}',
      resultDescription: 'O botão aumenta 5% suavemente em 200 milissegundos ao passar o mouse.',
    },
    tips: [
      'Transições entre 150ms e 300ms parecem rápidas, responsivas e fluidas para botões e menus.',
    ],
    relatedIds: ['css-transform', 'css-pseudo-hover', 'css-animation'],
  },
  'css-transform': {
    summary: 'Move, gira, inclina ou redimensiona o elemento sem afetar os vizinhos.',
    explanation: [
      'A propriedade transformar (transform) usa aceleração gráfica para mover (mover, moverX, moverY), girar (girar) ou aumentar/diminuir (escala) elementos de forma super fluida.',
    ],
    syntax: {
      pt: '.cartao:ao-passar {\n  transformar: moverY(-4px) escala(1.02);\n}',
      en: '.cartao:hover {\n  transform: translateY(-4px) scale(1.02);\n}',
    },
    example: {
      title: 'Efeito de clique pressionado no botão',
      pt: '.btn:ativo {\n  transformar: escala(0.96);\n}',
      en: '.btn:active {\n  transform: scale(0.96);\n}',
      resultDescription: 'Encolhe levemente o botão enquanto o usuário segura o clique.',
    },
    tips: [
      'Animar transformar (transform) e opacidade (opacity) é muito mais leve para o navegador do que animar largura ou margem.',
    ],
    relatedIds: ['css-transition', 'css-animation'],
  },
  'css-animation': {
    summary: 'Executa animações contínuas ou em múltiplas etapas definidas com @quadros.',
    explanation: [
      'Diferente de transição (que precisa de uma mudança de estado), a propriedade animação (animation) roda automaticamente ao carregar o elemento ou em loop infinito, seguindo os passos de um @quadros (@keyframes).',
    ],
    syntax: {
      pt: '.pulso {\n  animação: pulsar 1.5s infinite;\n}',
      en: '.pulso {\n  animation: pulsar 1.5s infinite;\n}',
    },
    example: {
      title: 'Animação de aparecer deslizando',
      pt: '@quadros surgir {\n  de { opacidade: 0; transformar: moverY(10px); }\n  para { opacidade: 1; transformar: moverY(0); }\n}\n.alerta { animação: surgir 400ms suave; }',
      en: '@keyframes surgir {\n  from { opacity: 0; transform: translateY(10px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n.alerta { animation: surgir 400ms ease; }',
      resultDescription: 'Faz o alerta surgir suavemente de baixo para cima ao aparecer na tela.',
    },
    tips: [
      'Adicione "forwards" no final da regra caso queira que o elemento permaneça no estado final da animação.',
    ],
    relatedIds: ['css-at-keyframes', 'css-transition', 'css-transform'],
  },
  'css-zindex': {
    summary: 'Define qual elemento aparece na frente quando dois elementos se sobrepõem.',
    explanation: [
      'A propriedade camada (z-index) define a ordem de empilhamento no eixo Z (profundidade). Elementos com número maior ficam por cima dos elementos com número menor.',
    ],
    syntax: {
      pt: '.modal {\n  posição: fixo;\n  camada: 50;\n}',
      en: '.modal {\n  position: fixed;\n  z-index: 50;\n}',
    },
    example: {
      title: 'Barra fixa sempre acima do conteúdo',
      pt: '.cabecalho {\n  posição: grudento;\n  topo: 0;\n  camada: 20;\n}',
      en: '.cabecalho {\n  position: sticky;\n  top: 0;\n  z-index: 20;\n}',
      resultDescription: 'Garante que o restante do conteúdo passe por baixo do cabeçalho ao rolar.',
    },
    aliases: ['ordem-z', 'índice-z'],
    tips: [
      'camada (z-index) só funciona em elementos com posição definida (relativo, absoluto, fixo ou grudento) ou dentro de Flex/Grid.',
    ],
    relatedIds: ['css-position'],
  },
  'css-val-flex': {
    summary: 'Valores de exibição para criar layouts em fila/coluna (flexível) ou grade 2D (grade).',
    explanation: [
      'Usados junto com exibição (display), "flexível" (flex) alinha elementos em uma direção principal com distribuição inteligente, enquanto "grade" (grid) divide a área em linhas e colunas.',
    ],
    syntax: {
      pt: 'exibição: flexível;\n/* ou */\nexibição: grade;',
      en: 'display: flex;\n/* ou */\ndisplay: grid;',
    },
    example: {
      title: 'Barra com Flexbox vs Grade',
      pt: '.linha { exibição: flexível; espaço: 10px; }\n.galeria { exibição: grade; colunas-grade: 1fr 1fr; espaço: 10px; }',
      en: '.linha { display: flex; gap: 10px; }\n.galeria { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }',
      resultDescription: 'Organiza itens em linha única ou em grade de duas colunas.',
    },
    tips: [
      'Use flexível para barras, menus e alinhamentos em 1 eixo; use grade para galerias e painéis em 2 eixos.',
    ],
    relatedIds: ['css-display', 'css-grid-cols', 'css-justify'],
  },
  'css-val-center': {
    summary: 'Palavras-chave de alinhamento e distribuição no Flexbox, Grid e texto.',
    explanation: [
      'Os valores "centro" (center), "inicio" (flex-start), "fim" (flex-end), "espaço-entre" (space-between) e "espaço-ao-redor" (space-around) controlam onde os elementos ficam e como as sobras de espaço são divididas.',
    ],
    syntax: {
      pt: 'justificar-conteudo: espaço-entre;\nalinhar-itens: centro;',
      en: 'justify-content: space-between;\nalign-items: center;',
    },
    example: {
      title: 'Cabeçalho alinhado ao centro verticalmente',
      pt: '.topo {\n  exibição: flexível;\n  justificar-conteudo: espaço-entre;\n  alinhar-itens: centro;\n}',
      en: '.topo {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}',
      resultDescription: 'Espalha os itens nas pontas mantendo todos alinhados na mesma linha central.',
    },
    tips: [
      'Para texto comum, use alinhar-texto: centro; (text-align: center).',
    ],
    relatedIds: ['css-justify', 'css-align', 'css-text-align'],
  },
  'css-val-pointer': {
    summary: 'Palavras-chave comuns usadas em cursor, bordas e visibilidade.',
    explanation: [
      'No CSS em português, você escreve "mão" (pointer) no cursor, "sólida" / "tracejada" / "pontilhada" nas bordas e "oculto" / "visível" / "nenhum" para controlar exibição ou overflow.',
    ],
    syntax: {
      pt: 'cursor: mão;\nborda: 1px sólida preto;\ntransbordar: oculto;',
      en: 'cursor: pointer;\nborder: 1px solid black;\noverflow: hidden;',
    },
    example: {
      title: 'Botão interativo estilizado',
      pt: '.btn {\n  borda: 1px sólida #2563eb;\n  cursor: mão;\n}',
      en: '.btn {\n  border: 1px solid #2563eb;\n  cursor: pointer;\n}',
      resultDescription: 'Aplica borda azul sólida e ponteiro de mão clicável.',
    },
    tips: [
      'Você pode usar variações com ou sem acento (ex.: sólida ou solida, mão ou mao).',
    ],
    relatedIds: ['css-cursor', 'css-border', 'css-overflow'],
  },
  'css-val-colors': {
    summary: 'Nomes de cores traduzidos para usar diretamente no CSS em português.',
    explanation: [
      'Você pode digitar cores comuns em português — como vermelho, azul, verde, preto, branco, cinza, roxo, laranja, rosa, amarelo, dourado, turquesa e transparente — em qualquer propriedade de cor, fundo ou borda.',
    ],
    syntax: {
      pt: 'cor: branco;\ncor-fundo: azul-escuro;\nborda: 2px sólida dourado;',
      en: 'color: white;\nbackground-color: darkblue;\nborder: 2px solid gold;',
    },
    example: {
      title: 'Etiqueta colorida usando nomes em português',
      pt: '.badge {\n  cor-fundo: verde-claro;\n  cor: verde-escuro;\n  preenchimento: 4px 10px;\n  raio-borda: 6px;\n}',
      en: '.badge {\n  background-color: lightgreen;\n  color: darkgreen;\n  padding: 4px 10px;\n  border-radius: 6px;\n}',
      resultDescription: 'Cria uma etiqueta verde clara com texto verde escuro legível.',
    },
    tips: [
      'Para cores personalizadas exatas, códigos hexadecimais (#3b82f6) e rgb() continuam funcionando normalmente.',
    ],
    relatedIds: ['css-color', 'css-bgcolor', 'css-bg'],
  },
  'css-pseudo-hover': {
    summary: 'Pseudo-classe ativada quando o usuário passa o mouse sobre o elemento.',
    explanation: [
      'O seletor :ao-passar (equivalente a :hover) aplica estilos temporários somente enquanto o cursor está em cima do item. Também existem :foco (:focus), :ativo (:active), ::antes (::before) e ::depois (::after).',
    ],
    syntax: {
      pt: '.link:ao-passar {\n  cor: azul;\n}',
      en: '.link:hover {\n  color: blue;\n}',
    },
    example: {
      title: 'Botão com resposta visual ao passar e clicar',
      pt: '.btn {\n  cor-fundo: #2563eb;\n  transição: tudo 180ms suave;\n}\n.btn:ao-passar {\n  cor-fundo: #1d4ed8;\n}\n.btn:ativo {\n  transformar: escala(0.97);\n}',
      en: '.btn {\n  background-color: #2563eb;\n  transition: all 180ms ease;\n}\n.btn:hover {\n  background-color: #1d4ed8;\n}\n.btn:active {\n  transform: scale(0.97);\n}',
      resultDescription: 'Escurece no hover e dá leve afundada ao clicar.',
    },
    aliases: [':aopassar', ':foco', ':ativo', '::antes', '::depois'],
    tips: [
      'Para acessibilidade no teclado, lembre também de estilizar :foco (:focus) em botões e inputs.',
    ],
    relatedIds: ['css-transition', 'css-transform', 'css-cursor'],
  },
  'css-at-media': {
    summary: 'Aplica estilos diferentes conforme o tamanho da tela (responsividade).',
    explanation: [
      'A regra @mídia (equivalente a @media) verifica condições como largura-max (max-width) ou largura-min (min-width) para adaptar o layout entre celular, tablet e computador.',
    ],
    syntax: {
      pt: '@mídia (largura-max: 768px) {\n  .grade {\n    colunas-grade: 1fr;\n  }\n}',
      en: '@media (max-width: 768px) {\n  .grade {\n    grid-template-columns: 1fr;\n  }\n}',
    },
    example: {
      title: 'Mudar layout de linha para coluna no celular',
      pt: '.topo { exibição: flexível; }\n@mídia (largura-max: 600px) {\n  .topo { direção-flex: coluna; }\n}',
      en: '.topo { display: flex; }\n@media (max-width: 600px) {\n  .topo { flex-direction: column; }\n}',
      resultDescription: 'No computador os itens ficam lado a lado; abaixo de 600px ficam empilhados.',
    },
    tips: [
      'Você pode testar suas regras @mídia rapidamente usando os botões Tablet e Celular na visualização ao lado.',
    ],
    relatedIds: ['css-grid-cols', 'css-flex-dir'],
  },
  'css-at-keyframes': {
    summary: 'Define os passos de uma animação CSS personalizada.',
    explanation: [
      'A regra @quadros (equivalente a @keyframes) cria o roteiro da animação usando "de { ... }" (from) e "para { ... }" (to), ou porcentagens como 0%, 50%, 100%.',
    ],
    syntax: {
      pt: '@quadros flutuar {\n  de { transformar: moverY(0); }\n  para { transformar: moverY(-6px); }\n}',
      en: '@keyframes flutuar {\n  from { transform: translateY(0); }\n  to { transform: translateY(-6px); }\n}',
    },
    example: {
      title: 'Ícone pulsando suavemente',
      pt: '@quadros pulsar {\n  de { opacidade: 0.5; }\n  para { opacidade: 1; }\n}\n.ponto { animação: pulsar 1s infinite alternate; }',
      en: '@keyframes pulsar {\n  from { opacity: 0.5; }\n  to { opacity: 1; }\n}\n.ponto { animation: pulsar 1s infinite alternate; }',
      resultDescription: 'Faz o elemento piscar suavemente em loop contínuo.',
    },
    aliases: ['@animação'],
    tips: [
      'Combine apenas propriedades leves como opacidade e transformar dentro de @quadros para manter 60fps.',
    ],
    relatedIds: ['css-animation', 'css-transform', 'css-opacity'],
  },

  // ---------------- JAVASCRIPT ----------------
  'js-const': {
    summary: 'Declara uma variável cujo valor não será reatribuído depois.',
    explanation: [
      'A palavra-chave constante (equivalente a const) cria um nome para guardar um dado fixo, referência de elemento HTML ou função. Se você tentar fazer "nome = outroValor" depois, o JavaScript gera um erro.',
      'Importante: em objetos e listas (arrays), o conteúdo interno ainda pode ser modificado (ex.: lista.empurrar(...)), apenas a referência da variável não muda.',
    ],
    syntax: {
      pt: 'constante nomeSite = "Meu App";',
      en: 'const nomeSite = "Meu App";',
    },
    example: {
      title: 'Guardar botão selecionado na página',
      pt: 'constante botao = documento.selecionar("#enviar");\nmostrar(botao);',
      en: 'const botao = document.querySelector("#enviar");\nconsole.log(botao);',
      resultDescription: 'Armazena a referência do botão em uma constante segura.',
    },
    tips: [
      'Use constante como escolha padrão sempre que a variável não precisar mudar de valor ao longo do código.',
    ],
    relatedIds: ['js-let', 'js-doc-qs'],
  },
  'js-let': {
    summary: 'Declara uma variável que pode receber novos valores ao longo do tempo.',
    explanation: [
      'A palavra-chave variável (equivalente a let) cria um espaço na memória cujo valor pode ser atualizado — perfeito para contadores, pontuações, estados ligado/desligado ou texto digitado.',
    ],
    syntax: {
      pt: 'variável pontos = 0;\npontos = pontos + 10;',
      en: 'let pontos = 0;\npontos = pontos + 10;',
    },
    example: {
      title: 'Contador de cliques',
      pt: 'variável cliques = 0;\ncliques += 1;\nmostrar("Total:", cliques);',
      en: 'let cliques = 0;\ncliques += 1;\nconsole.log("Total:", cliques);',
      resultDescription: 'Incrementa o valor da variável e exibe "Total: 1" no console.',
    },
    tips: [
      'Se perceber que uma variável nunca recebe "=" novamente, troque para constante (const).',
    ],
    relatedIds: ['js-const', 'js-for-while'],
  },
  'js-fn': {
    summary: 'Cria um bloco de código reutilizável que executa uma tarefa.',
    explanation: [
      'A palavra-chave função (equivalente a function) empacota instruções em um bloco com nome e parâmetros opcionais. Você pode chamá-la quantas vezes quiser e devolver um resultado com retornar.',
    ],
    syntax: {
      pt: 'função saudar(nome) {\n  retornar `Olá, ${nome}!`;\n}',
      en: 'function saudar(nome) {\n  return `Olá, ${nome}!`;\n}',
    },
    example: {
      title: 'Função de soma simples',
      pt: 'função somar(a, b) {\n  retornar a + b;\n}\nmostrar(somar(5, 3));',
      en: 'function somar(a, b) {\n  return a + b;\n}\nconsole.log(somar(5, 3));',
      resultDescription: 'Calcula 5 + 3 e imprime 8 no console.',
    },
    tips: [
      'Mantenha funções curtas e com nomes de verbo claro (ex.: calcularTotal, atualizarTela).',
    ],
    relatedIds: ['js-return', 'js-async', 'js-log'],
  },
  'js-async': {
    summary: 'Permite lidar com operações demoradas (como buscar dados na internet) de forma limpa.',
    explanation: [
      'Marcar uma função com assíncrona (async) libera o uso de aguardar (await) dentro dela. O comando aguardar pausa aquela função até que uma Promessa (como buscar / fetch) termine e entregue o resultado, sem travar a página.',
    ],
    syntax: {
      pt: 'assíncrona função carregarDados() {\n  constante resp = aguardar buscar("/api/dados");\n  retornar aguardar resp.json();\n}',
      en: 'async function carregarDados() {\n  const resp = await fetch("/api/dados");\n  return await resp.json();\n}',
    },
    example: {
      title: 'Buscar dados com tratamento de erro',
      pt: 'assíncrona função buscarUsuario() {\n  tentar {\n    constante r = aguardar buscar("https://jsonplaceholder.typicode.com/users/1");\n    constante dados = aguardar r.json();\n    mostrar(dados.name);\n  } capturar (erro) {\n    mostrarErro(erro);\n  }\n}',
      en: 'async function buscarUsuario() {\n  try {\n    const r = await fetch("https://jsonplaceholder.typicode.com/users/1");\n    const dados = await r.json();\n    console.log(dados.name);\n  } catch (erro) {\n    console.error(erro);\n  }\n}',
      resultDescription: 'Busca o usuário na API, aguarda o JSON e imprime o nome no console.',
    },
    tips: [
      'Sempre envolva comandos com aguardar em tentar / capturar (try / catch) para tratar falhas de rede.',
    ],
    relatedIds: ['js-fetch', 'js-try-catch', 'js-fn'],
  },
  'js-if-else': {
    summary: 'Toma decisões no código executando blocos conforme uma condição.',
    explanation: [
      'A estrutura se / senão (if / else) testa se uma expressão é verdadeira. Se for, executa o bloco do "se"; caso contrário, executa o bloco opcional do "senão". Você também pode encadear "senão se" (else if).',
    ],
    syntax: {
      pt: 'se (idade >= 18) {\n  mostrar("Maior de idade");\n} senão {\n  mostrar("Menor de idade");\n}',
      en: 'if (idade >= 18) {\n  console.log("Maior de idade");\n} else {\n  console.log("Menor de idade");\n}',
    },
    example: {
      title: 'Verificar nota do aluno',
      pt: 'constante nota = 8;\nse (nota >= 7) {\n  mostrar("Aprovado!");\n} senão {\n  mostrar("Precisa revisar.");\n}',
      en: 'const nota = 8;\nif (nota >= 7) {\n  console.log("Aprovado!");\n} else {\n  console.log("Precisa revisar.");\n}',
      resultDescription: 'Como 8 é maior ou igual a 7, exibe "Aprovado!".',
    },
    tips: [
      'Prefira comparar igualdade com === (igualdade estrita) em vez de == para evitar surpresas entre texto e número.',
    ],
    relatedIds: ['js-bool', 'js-return'],
  },
  'js-for-while': {
    summary: 'Repete um bloco de código várias vezes ou percorre listas.',
    explanation: [
      'O laço para (for) é ideal quando você sabe quantas vezes repetir ou quer percorrer cada item de uma lista (suportando "para (constante item de lista)"). O laço enquanto (while) repete enquanto uma condição continuar verdadeira.',
    ],
    syntax: {
      pt: 'para (variável i = 0; i < 3; i++) {\n  mostrar(i);\n}',
      en: 'for (let i = 0; i < 3; i++) {\n  console.log(i);\n}',
    },
    example: {
      title: 'Percorrer uma lista com "de" (for...of)',
      pt: 'constante frutas = ["Maçã", "Banana", "Uva"];\npara (constante fruta de frutas) {\n  mostrar(fruta);\n}',
      en: 'const frutas = ["Maçã", "Banana", "Uva"];\nfor (const fruta of frutas) {\n  console.log(fruta);\n}',
      resultDescription: 'Imprime cada fruta da lista uma por uma no console.',
    },
    tips: [
      'Em laços enquanto (while), tenha certeza de atualizar a condição dentro do bloco para não criar um loop infinito.',
    ],
    relatedIds: ['js-array', 'js-let', 'js-if-else'],
  },
  'js-return': {
    summary: 'Encerra a função e devolve um resultado para quem a chamou.',
    explanation: [
      'Quando o JavaScript encontra retornar (equivalente a return), a função para imediatamente naquela linha e entrega o valor especificado.',
    ],
    syntax: {
      pt: 'função dobro(n) {\n  retornar n * 2;\n}',
      en: 'function dobro(n) {\n  return n * 2;\n}',
    },
    example: {
      title: 'Retorno antecipado em validação',
      pt: 'função dividir(a, b) {\n  se (b === 0) retornar 0;\n  retornar a / b;\n}',
      en: 'function dividir(a, b) {\n  if (b === 0) return 0;\n  return a / b;\n}',
      resultDescription: 'Evita divisão por zero saindo mais cedo da função quando b for 0.',
    },
    aliases: ['devolver'],
    tips: [
      'Qualquer linha escrita abaixo de um retornar no mesmo bloco nunca será executada.',
    ],
    relatedIds: ['js-fn', 'js-if-else'],
  },
  'js-try-catch': {
    summary: 'Captura erros em tempo de execução sem quebrar o restante do programa.',
    explanation: [
      'O bloco tentar (try) executa um código que pode falhar — como ler JSON inválido ou chamar uma API externa. Se acontecer um erro, o controle pula para capturar (catch) para você tratar ou exibir uma mensagem amigável. O bloco opcional finalmente (finally) sempre roda no fim.',
    ],
    syntax: {
      pt: 'tentar {\n  // código que pode dar erro\n} capturar (erro) {\n  mostrarErro("Algo falhou:", erro.message);\n}',
      en: 'try {\n  // código que pode dar erro\n} catch (erro) {\n  console.error("Algo falhou:", erro.message);\n}',
    },
    example: {
      title: 'Analisar texto JSON com segurança',
      pt: 'tentar {\n  constante obj = JSON.analisar("{invalido}");\n  mostrar(obj);\n} capturar (erro) {\n  avisar("JSON inválido!");\n}',
      en: 'try {\n  const obj = JSON.parse("{invalido}");\n  console.log(obj);\n} catch (erro) {\n  console.warn("JSON inválido!");\n}',
      resultDescription: 'Em vez de travar o script, exibe o aviso "JSON inválido!" no console.',
    },
    tips: [
      'Nunca deixe o bloco capturar vazio sem registrar ou tratar o erro; isso dificulta descobrir bugs.',
    ],
    relatedIds: ['js-async', 'js-log'],
  },
  'js-bool': {
    summary: 'Valores fundamentais de lógica (verdadeiro/falso) e ausência de valor (nulo).',
    explanation: [
      'verdadeiro (true) e falso (false) representam estados booleanos para decisões em "se (...)". Já nulo (null) indica ausência intencional de valor, enquanto indefinido (undefined) indica que algo ainda não recebeu valor.',
    ],
    syntax: {
      pt: 'variável logado = falso;\nconstante selecao = nulo;',
      en: 'let logado = false;\nconst selecao = null;',
    },
    example: {
      title: 'Alternar estado booleano com !',
      pt: 'variável ativo = verdadeiro;\nativo = !ativo;\nmostrar("Está ativo?", ativo);',
      en: 'let ativo = true;\nativo = !ativo;\nconsole.log("Está ativo?", ativo);',
      resultDescription: 'Inverte verdadeiro para falso e imprime "Está ativo? false".',
    },
    aliases: ['verdade', 'indefinido'],
    tips: [
      'O operador ! na frente de um booleano inverte o valor dele (verdadeiro vira falso e vice-versa).',
    ],
    relatedIds: ['js-if-else', 'js-let'],
  },
  'js-class': {
    summary: 'Cria moldes (classes) para construir objetos com propriedades e métodos.',
    explanation: [
      'A palavra-chave classe (class) define um modelo reutilizável. Com novo (new) você cria instâncias desse modelo, e dentro dos métodos a palavra este (this) aponta para a instância atual.',
    ],
    syntax: {
      pt: 'classe Pessoa {\n  constructor(nome) {\n    este.nome = nome;\n  }\n}\nconstante p = novo Pessoa("Caio");',
      en: 'class Pessoa {\n  constructor(nome) {\n    this.nome = nome;\n  }\n}\nconst p = new Pessoa("Caio");',
    },
    example: {
      title: 'Classe simples com método',
      pt: 'classe Contador {\n  constructor() { este.valor = 0; }\n  somar() { este.valor += 1; }\n}\nconstante c = novo Contador();\nc.somar();\nmostrar(c.valor);',
      en: 'class Contador {\n  constructor() { this.valor = 0; }\n  somar() { this.valor += 1; }\n}\nconst c = new Contador();\nc.somar();\nconsole.log(c.valor);',
      resultDescription: 'Cria um contador, soma 1 e imprime 1 no console.',
    },
    aliases: ['nova'],
    tips: [
      'Por convenção, nomes de classes sempre começam com letra maiúscula.',
    ],
    relatedIds: ['js-fn', 'js-const'],
  },
  'js-log': {
    summary: 'Imprime valores e mensagens no Console para depurar e testar o código.',
    explanation: [
      'mostrar(...) (equivalente a console.log(...)) exibe textos, números, objetos e listas direto no painel Console do editor ou no DevTools do navegador. Também existem avisar(...) (console.warn) e mostrarErro(...) (console.error).',
    ],
    syntax: {
      pt: 'mostrar("Resultado:", 42);',
      en: 'console.log("Resultado:", 42);',
    },
    example: {
      title: 'Inspecionar variável e alerta',
      pt: 'constante nome = "Treks";\nmostrar("Editor:", nome);\navisar("Atenção ao limite!");',
      en: 'const nome = "Treks";\nconsole.log("Editor:", nome);\nconsole.warn("Atenção ao limite!");',
      resultDescription: 'Exibe a mensagem comum e um aviso amarelo no console da visualização.',
    },
    aliases: ['exibir', 'escrever', 'imprimir', 'avisar', 'mostrarErro'],
    tips: [
      'Você pode passar vários valores separados por vírgula dentro de mostrar(a, b, c).',
    ],
    relatedIds: ['js-alert', 'js-try-catch'],
  },
  'js-alert': {
    summary: 'Exibe caixas de diálogo rápidas do navegador para avisar ou perguntar algo.',
    explanation: [
      'alerta(...) (alert) mostra um aviso simples; confirmar(...) (confirm) exibe "OK/Cancelar" e retorna verdadeiro ou falso; perguntar(...) (prompt) abre um campo para o usuário digitar um texto.',
    ],
    syntax: {
      pt: 'alerta("Ação concluída!");\nconstante ok = confirmar("Deseja continuar?");',
      en: 'alert("Ação concluída!");\nconst ok = confirm("Deseja continuar?");',
    },
    example: {
      title: 'Pedir o nome e saudar o usuário',
      pt: 'constante nome = perguntar("Qual é o seu nome?");\nse (nome) {\n  alerta(`Bem-vindo, ${nome}!`);\n}',
      en: 'const nome = prompt("Qual é o seu nome?");\nif (nome) {\n  alert(`Bem-vindo, ${nome}!`);\n}',
      resultDescription: 'Pergunta o nome em uma caixa e exibe uma saudação personalizada.',
    },
    tips: [
      'Essas caixas pausam o código até o usuário responder; para interfaces elegantes, prefira usar <diálogo> ou um banner na página.',
    ],
    relatedIds: ['js-log', 'html-dialog'],
  },
  'js-timers': {
    summary: 'Agenda código para rodar após um atraso ou repetidamente em intervalos.',
    explanation: [
      'esperar(fn, ms) (setTimeout) executa uma função uma única vez depois dos milissegundos informados (1000ms = 1 segundo). repetir(fn, ms) (setInterval) repete a execução a cada intervalo até ser cancelado com pararRepeticao(id).',
    ],
    syntax: {
      pt: 'esperar(() => {\n  mostrar("Passou 1 segundo!");\n}, 1000);',
      en: 'setTimeout(() => {\n  console.log("Passou 1 segundo!");\n}, 1000);',
    },
    example: {
      title: 'Contagem regressiva com parada automática',
      pt: 'variável resto = 3;\nconstante timer = repetir(() => {\n  mostrar(resto);\n  resto -= 1;\n  se (resto === 0) pararRepeticao(timer);\n}, 1000);',
      en: 'let resto = 3;\nconst timer = setInterval(() => {\n  console.log(resto);\n  resto -= 1;\n  if (resto === 0) clearInterval(timer);\n}, 1000);',
      resultDescription: 'Imprime 3, 2, 1 a cada segundo e para sozinho ao chegar em zero.',
    },
    aliases: ['agendar', 'aCada', 'pararEspera', 'pararRepeticao'],
    tips: [
      'Guarde sempre o retorno de repetir(...) em uma constante para poder desligar o temporizador com pararRepeticao.',
    ],
    relatedIds: ['js-fn', 'js-let'],
  },
  'js-fetch': {
    summary: 'Faz requisições HTTP para buscar ou enviar dados de APIs e servidores.',
    explanation: [
      'A função buscar(...) (equivalente a fetch(...)) envia solicitações na web e devolve uma Promessa com a resposta do servidor. Costuma ser usada junto com assíncrona / aguardar.',
    ],
    syntax: {
      pt: 'constante resposta = aguardar buscar("https://api.exemplo.com/itens");\nconstante json = aguardar resposta.json();',
      en: 'const resposta = await fetch("https://api.exemplo.com/itens");\nconst json = await resposta.json();',
    },
    example: {
      title: 'Carregar tarefa de uma API pública',
      pt: 'assíncrona função carregar() {\n  constante res = aguardar buscar("https://jsonplaceholder.typicode.com/todos/1");\n  constante tarefa = aguardar res.json();\n  mostrar(tarefa.title);\n}\ncarregar();',
      en: 'async function carregar() {\n  const res = await fetch("https://jsonplaceholder.typicode.com/todos/1");\n  const tarefa = await res.json();\n  console.log(tarefa.title);\n}\ncarregar();',
      resultDescription: 'Faz a requisição GET, converte o corpo em JSON e imprime o título da tarefa.',
    },
    tips: [
      'Verifique sempre resposta.ok antes de assumir que a requisição deu certo.',
    ],
    relatedIds: ['js-async', 'js-try-catch'],
  },
  'js-math': {
    summary: 'Biblioteca matemática para sorteios, arredondamentos, potência e limites.',
    explanation: [
      'O objeto Matemática (equivalente a Math) oferece funções prontas como aleatorio() (número entre 0 e 1), arredondarBaixo() (floor), arredondarCima() (ceil), arredondar() (round), maximo(), minimo() e raiz().',
    ],
    syntax: {
      pt: 'constante sorteio = Matemática.arredondarBaixo(Matemática.aleatorio() * 10) + 1;',
      en: 'const sorteio = Math.floor(Math.random() * 10) + 1;',
    },
    example: {
      title: 'Jogar um dado de 1 a 6',
      pt: 'constante dado = Matemática.arredondarBaixo(Matemática.aleatorio() * 6) + 1;\nmostrar("Número sorteado:", dado);',
      en: 'const dado = Math.floor(Math.random() * 6) + 1;\nconsole.log("Número sorteado:", dado);',
      resultDescription: 'Gera um número inteiro aleatório entre 1 e 6.',
    },
    aliases: ['arredondar', 'arredondarBaixo', 'arredondarCima', 'máximo', 'mínimo', 'raiz'],
    tips: [
      'Matemática começa com M maiúsculo tanto em português quanto em inglês (Math).',
    ],
    relatedIds: ['js-const', 'js-log'],
  },
  'js-doc-qs': {
    summary: 'Encontra elementos HTML da página pelo seletor CSS para manipular via JS.',
    explanation: [
      'documento.selecionar(...) (document.querySelector(...)) retorna o primeiro elemento que combina com um seletor CSS (como "#id", ".classe" ou "botão"). Para pegar vários, use selecionarTodos(...); para buscar direto por ID, use obterPorId(...).',
    ],
    syntax: {
      pt: 'constante caixa = documento.selecionar(".cartao");\nconstante itens = documento.selecionarTodos(".item");',
      en: 'const caixa = document.querySelector(".cartao");\nconst itens = document.querySelectorAll(".item");',
    },
    example: {
      title: 'Selecionar título e alterar texto',
      pt: 'constante titulo = documento.selecionar("h1");\nse (titulo) {\n  titulo.texto = "Novo título!";\n}',
      en: 'const titulo = document.querySelector("h1");\nif (titulo) {\n  titulo.textContent = "Novo título!";\n}',
      resultDescription: 'Localiza o primeiro <h1> da página e troca seu texto.',
    },
    aliases: ['selecionarTodos', 'obterPorId', 'criarElemento'],
    tips: [
      'Se nenhum elemento for encontrado, selecionar retorna nulo — por isso é boa prática checar "se (elemento)" antes de usá-lo.',
    ],
    relatedIds: ['js-add-ev', 'js-text', 'html-attr-id', 'html-attr-class'],
  },
  'js-add-ev': {
    summary: 'Escuta ações do usuário (clique, digitação, envio, teclado) em um elemento.',
    explanation: [
      'O método adicionarEvento(tipo, funcao) (equivalente a addEventListener) conecta um ouvinte ao elemento HTML. Quando o evento acontece (ex.: "clique", "entrada", "mudanca", "envio", "teclabaixo"), a função é disparada recebendo o objeto evento.',
    ],
    syntax: {
      pt: 'botao.adicionarEvento("clique", (evento) => {\n  mostrar("Botão clicado!");\n});',
      en: 'botao.addEventListener("click", (evento) => {\n  console.log("Botão clicado!");\n});',
    },
    example: {
      title: 'Atualizar texto enquanto o usuário digita',
      pt: 'constante campo = documento.selecionar("entrada");\ncampo.adicionarEvento("entrada", (e) => {\n  mostrar("Digitado:", e.alvo.valor);\n});',
      en: 'const campo = document.querySelector("input");\ncampo.addEventListener("input", (e) => {\n  console.log("Digitado:", e.target.value);\n});',
      resultDescription: 'Captura cada caractere digitado em tempo real.',
    },
    aliases: ['ouvir', 'removerEvento'],
    tips: [
      'Nomes de eventos em português como "clique", "entrada", "mudanca" e "envio" são traduzidos automaticamente dentro de adicionarEvento.',
    ],
    relatedIds: ['js-doc-qs', 'js-text', 'html-attr-onclick'],
  },
  'js-text': {
    summary: 'Lê ou altera o texto, o HTML interno ou o valor de um elemento na tela.',
    explanation: [
      'Use .texto ou .conteudoTexto (textContent) para ler ou trocar texto puro com segurança; .htmlInterno (innerHTML) quando precisar inserir tags HTML; e .valor (value) para ler ou preencher campos <entrada>, <seleção> e <área-texto>.',
    ],
    syntax: {
      pt: 'titulo.texto = "Pronto!";\ncampo.valor = "";',
      en: 'titulo.textContent = "Pronto!";\ncampo.value = "";',
    },
    example: {
      title: 'Saudação dinâmica usando valor do input',
      pt: 'constante nome = documento.selecionar("#nome").valor;\ndocumento.selecionar("#saida").texto = `Olá, ${nome}!`;',
      en: 'const nome = document.querySelector("#nome").value;\ndocument.querySelector("#saida").textContent = `Olá, ${nome}!`;',
      resultDescription: 'Lê o valor digitado no campo #nome e mostra na tela em #saida.',
    },
    aliases: ['conteudoTexto', 'textoInterno'],
    tips: [
      'Sempre prefira .texto (textContent) em vez de .htmlInterno quando for exibir textos digitados pelo usuário — é mais rápido e seguro.',
    ],
    relatedIds: ['js-doc-qs', 'html-attr-value'],
  },
  'js-classes': {
    summary: 'Adiciona, remove ou alterna classes CSS de um elemento via JavaScript.',
    explanation: [
      'A propriedade classes (equivalente a classList) permite ligar e desligar aparências criadas no CSS sem misturar estilos inline no JS. Possui os métodos adicionar (add), remover (remove), alternar (toggle) e contem (contains).',
    ],
    syntax: {
      pt: 'menu.classes.alternar("aberto");',
      en: 'menu.classList.toggle("aberto");',
    },
    example: {
      title: 'Botão de modo escuro ou menu abre/fecha',
      pt: 'constante painel = documento.selecionar("#painel");\npainel.classes.adicionar("visivel");\npainel.classes.remover("oculto");',
      en: 'const painel = document.querySelector("#painel");\npainel.classList.add("visivel");\npainel.classList.remove("oculto");',
      resultDescription: 'Ativa a classe .visivel e retira .oculto do elemento #painel.',
    },
    aliases: ['listaClasses'],
    tips: [
      'classes.alternar("ativo") é o jeito mais limpo de criar botões liga/desliga, abas e menus retráteis.',
    ],
    relatedIds: ['html-attr-class', 'js-style', 'js-doc-qs'],
  },
  'js-style': {
    summary: 'Altera propriedades CSS diretamente em um elemento pelo JavaScript.',
    explanation: [
      'A propriedade estilo (equivalente a style) permite ajustar dinamicamente propriedades CSS como cor, corFundo (backgroundColor), largura, altura, exibicao e opacidade.',
    ],
    syntax: {
      pt: 'caixa.estilo.corFundo = "#2563eb";\ncaixa.estilo.cor = "white";',
      en: 'caixa.style.backgroundColor = "#2563eb";\ncaixa.style.color = "white";',
    },
    example: {
      title: 'Mover elemento dinamicamente',
      pt: 'constante barra = documento.selecionar(".progresso");\nbarra.estilo.largura = "75%";',
      en: 'const barra = document.querySelector(".progresso");\nbarra.style.width = "75%";',
      resultDescription: 'Ajusta a largura da barra de progresso para 75% instantaneamente.',
    },
    tips: [
      'Use estilo quando os valores são dinâmicos (porcentagens, posições do mouse); para estados fixos (ativo/oculto), prefira classes.',
    ],
    relatedIds: ['js-classes', 'html-attr-style', 'css-bgcolor'],
  },
  'js-array': {
    summary: 'Propriedade tamanho e métodos para transformar, filtrar e percorrer listas.',
    explanation: [
      'Listas (arrays) guardam coleções ordenadas de itens. Com tamanho (length) você descobre quantos itens existem; com mapear (map) transforma cada item; com filtrar (filter) cria uma nova lista só com os que passam num teste; e com paraCada (forEach) executa uma ação para cada item.',
    ],
    syntax: {
      pt: 'constante dobrados = numeros.mapear((n) => n * 2);\nconstante pares = numeros.filtrar((n) => n % 2 === 0);',
      en: 'const dobrados = numeros.map((n) => n * 2);\nconst pares = numeros.filter((n) => n % 2 === 0);',
    },
    example: {
      title: 'Filtrar e exibir itens de uma lista',
      pt: 'constante notas = [4, 8, 9, 5];\nconstante aprovados = notas.filtrar((n) => n >= 7);\nmostrar("Qtd:", aprovados.tamanho, aprovados);',
      en: 'const notas = [4, 8, 9, 5];\nconst aprovados = notas.filter((n) => n >= 7);\nconsole.log("Qtd:", aprovados.length, aprovados);',
      resultDescription: 'Filtra [8, 9] e imprime "Qtd: 2 [8, 9]" no console.',
    },
    aliases: ['comprimento', 'empurrar', 'inclui', 'juntar', 'dividir', 'aparar', 'substituir'],
    tips: [
      'mapear e filtrar NÃO modificam a lista original — eles criam e devolvem uma nova lista.',
    ],
    relatedIds: ['js-for-while', 'js-const'],
  },
};

export function getDictionaryWordDetails(
  entry: PortugueseDictionaryEntry
): DictionaryWordDetails {
  const existing = DICTIONARY_WORD_DETAILS[entry.id];
  if (existing) return existing;

  return {
    summary: entry.note || `Equivalente em português de ${entry.en}.`,
    explanation: [
      `No modo "Codar em português", você pode escrever ${entry.pt} e o editor traduz automaticamente para ${entry.en} antes de executar o código.`,
      entry.note
        ? entry.note
        : `Use ${entry.pt} da mesma forma que utilizaria ${entry.en} na linguagem ${entry.category.toUpperCase()}.`,
    ],
    syntax: {
      pt: entry.pt,
      en: entry.en,
    },
    example: {
      title: 'Comparação direta',
      pt: entry.pt,
      en: entry.en,
      resultDescription: 'Traduzido automaticamente antes da execução.',
    },
    tips: ['Acentos são opcionais na hora de escrever no editor.'],
  };
}
