export type StudioLanguageTab = 'html' | 'css' | 'js' | 'ts' | 'react';

/* -------------------------------------------------------------------------- */
/*  Safe Managed Block Persistence (lives inside real JS / TS / React code!)  */
/* -------------------------------------------------------------------------- */

const JS_START = '/* @treks-studio-js:start */';
const JS_END = '/* @treks-studio-js:end */';
const TS_START = '/* @treks-studio-ts:start */';
const TS_END = '/* @treks-studio-ts:end */';
const REACT_START = '/* @treks-studio-react:start */';
const REACT_END = '/* @treks-studio-react:end */';

function encodeConfigComment<T>(key: string, config: T): string {
  try {
    const json = JSON.stringify(config);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const b64 = btoa(binary);
    return `/* @treks-meta-${key}:${b64} */`;
  } catch {
    return `/* @treks-meta-${key}: */`;
  }
}

function decodeConfigComment<T>(source: string, key: string): T | null {
  try {
    const regex = new RegExp(`/\\*\\s*@treks-meta-${key}:([A-Za-z0-9+/=]*)\\s*\\*/`);
    const match = source.match(regex);
    if (!match || !match[1]) return null;
    const binary = atob(match[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

function replaceManagedBlock(
  source: string,
  startMarker: string,
  endMarker: string,
  blockContent: string
): string {
  const startIdx = source.indexOf(startMarker);
  const endIdx = source.indexOf(endMarker);

  if (blockContent.trim() === '') {
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      const before = source.slice(0, startIdx).replace(/\n{2,}$/, '\n');
      const after = source.slice(endIdx + endMarker.length).replace(/^\n{2,}/, '\n');
      const combined = `${before}${after}`.trim();
      return combined ? `${combined}\n` : '';
    }
    return source;
  }

  const wrapped = `${startMarker}\n${blockContent}\n${endMarker}`;
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return (
      source.slice(0, startIdx) +
      wrapped +
      source.slice(endIdx + endMarker.length)
    );
  }
  const trimmed = source.trimEnd();
  return trimmed ? `${trimmed}\n\n${wrapped}\n` : `${wrapped}\n`;
}

function escapeStr(value: string): string {
  return JSON.stringify(value ?? '');
}

function toSafeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_$]/g, '');
  if (!cleaned) return fallback;
  if (/^[0-9]/.test(cleaned)) return `_${cleaned}`;
  return cleaned;
}

export function makeStudioId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* -------------------------------------------------------------------------- */
/*  HTML5 Extended Preset Library (28+ Zero-Code Blocks)                      */
/* -------------------------------------------------------------------------- */

export type HtmlPresetCategory = 'layout' | 'content' | 'interactive';

export interface StudioHtmlPreset {
  id: string;
  category: HtmlPresetCategory;
  label: string;
  description: string;
  buildSnippet: (portugueseMode: boolean) => string;
}

const PLACEHOLDER_IMG_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225"><rect width="400" height="225" rx="12" fill="#e2e8f0"/><circle cx="118" cy="78" r="24" fill="#94a3b8"/><path d="M40 190l90-78 68 56 54-42 108 64H40z" fill="#64748b"/></svg>'
  );

export const STUDIO_HTML_PRESETS: StudioHtmlPreset[] = [
  // Layout & Structure
  {
    id: 'hero',
    category: 'layout',
    label: 'Seção Hero',
    description: 'Banner inicial com título, subtítulo e botão',
    buildSnippet: (pt) =>
      pt
        ? `<secao estilo="padding: 48px 24px; background: linear-gradient(135deg, #0f172a, #1e3a8a); color: #ffffff; border-radius: 16px; text-align: center; margin: 16px 0;">\n  <titulo1 estilo="font-size: 36px; font-weight: 700; margin: 0 0 12px 0;">Título Principal</titulo1>\n  <paragrafo estilo="font-size: 16px; color: #dbeafe; max-width: 560px; margin: 0 auto 24px auto;">Apresente sua ideia com clareza em uma frase direta e marcante.</paragrafo>\n  <ligacao destino="#contato" estilo="display: inline-block; padding: 12px 24px; background-color: #38bdf8; color: #0f172a; border-radius: 10px; text-decoration: none; font-weight: 600;">Começar agora</ligacao>\n</secao>`
        : `<section style="padding: 48px 24px; background: linear-gradient(135deg, #0f172a, #1e3a8a); color: #ffffff; border-radius: 16px; text-align: center; margin: 16px 0;">\n  <h1 style="font-size: 36px; font-weight: 700; margin: 0 0 12px 0;">Título Principal</h1>\n  <p style="font-size: 16px; color: #dbeafe; max-width: 560px; margin: 0 auto 24px auto;">Apresente sua ideia com clareza em uma frase direta e marcante.</p>\n  <a href="#contato" style="display: inline-block; padding: 12px 24px; background-color: #38bdf8; color: #0f172a; border-radius: 10px; text-decoration: none; font-weight: 600;">Começar agora</a>\n</section>`,
  },
  {
    id: 'header-nav',
    category: 'layout',
    label: 'Cabeçalho / Menu',
    description: 'Barra superior com marca e links',
    buildSnippet: (pt) =>
      pt
        ? `<cabecalho estilo="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; margin: 10px 0;">\n  <negrito estilo="font-size: 16px; color: #0f172a;">Minha Marca</negrito>\n  <navegacao estilo="display: flex; gap: 16px; align-items: center;">\n    <ligacao destino="#inicio" estilo="color: #475569; text-decoration: none; font-size: 14px;">Início</ligacao>\n    <ligacao destino="#sobre" estilo="color: #475569; text-decoration: none; font-size: 14px;">Sobre</ligacao>\n    <ligacao destino="#contato" estilo="color: #2563eb; text-decoration: none; font-size: 14px; font-weight: 600;">Contato</ligacao>\n  </navegacao>\n</cabecalho>`
        : `<header style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; margin: 10px 0;">\n  <strong style="font-size: 16px; color: #0f172a;">Minha Marca</strong>\n  <nav style="display: flex; gap: 16px; align-items: center;">\n    <a href="#inicio" style="color: #475569; text-decoration: none; font-size: 14px;">Início</a>\n    <a href="#sobre" style="color: #475569; text-decoration: none; font-size: 14px;">Sobre</a>\n    <a href="#contato" style="color: #2563eb; text-decoration: none; font-size: 14px; font-weight: 600;">Contato</a>\n  </nav>\n</header>`,
  },
  {
    id: 'section',
    category: 'layout',
    label: 'Seção',
    description: 'Área semântica para organizar conteúdo',
    buildSnippet: (pt) =>
      pt
        ? `<secao estilo="padding: 24px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; margin: 12px 0;">\n  <titulo2 estilo="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">Nova seção</titulo2>\n  <paragrafo estilo="font-size: 14px; color: #475569; margin: 0;">Adicione itens dentro desta seção.</paragrafo>\n</secao>`
        : `<section style="padding: 24px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; margin: 12px 0;">\n  <h2 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">Nova seção</h2>\n  <p style="font-size: 14px; color: #475569; margin: 0;">Adicione itens dentro desta seção.</p>\n</section>`,
  },
  {
    id: 'box',
    category: 'layout',
    label: 'Caixa (div)',
    description: 'Bloco flexível com fundo e borda',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="padding: 20px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; margin: 10px 0;">Nova caixa</caixa>`
        : `<div style="padding: 20px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; margin: 10px 0;">Nova caixa</div>`,
  },
  {
    id: 'grid-2',
    category: 'layout',
    label: 'Grade 2 colunas',
    description: 'Dois blocos lado a lado',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin: 12px 0;">\n  <caixa estilo="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Coluna 1</caixa>\n  <caixa estilo="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Coluna 2</caixa>\n</caixa>`
        : `<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin: 12px 0;">\n  <div style="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Coluna 1</div>\n  <div style="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Coluna 2</div>\n</div>`,
  },
  {
    id: 'grid-3',
    category: 'layout',
    label: 'Grade 3 colunas',
    description: 'Três cartões organizados em grade',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 12px 0;">\n  <caixa estilo="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 1</caixa>\n  <caixa estilo="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 2</caixa>\n  <caixa estilo="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 3</caixa>\n</caixa>`
        : `<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 12px 0;">\n  <div style="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 1</div>\n  <div style="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 2</div>\n  <div style="padding: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">Item 3</div>\n</div>`,
  },
  {
    id: 'row',
    category: 'layout',
    label: 'Linha flexível',
    description: 'Alinha elementos lado a lado',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px; background-color: #f8fafc; border-radius: 12px; margin: 10px 0;">\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Ação principal</ligacao>\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Secundária</ligacao>\n</caixa>`
        : `<div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px; background-color: #f8fafc; border-radius: 12px; margin: 10px 0;">\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Ação principal</a>\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Secundária</a>\n</div>`,
  },
  {
    id: 'card',
    category: 'layout',
    label: 'Cartão completo',
    description: 'Caixa com título, texto e botão',
    buildSnippet: (pt) =>
      pt
        ? `<artigo estilo="padding: 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; margin: 12px 0;">\n  <titulo3 estilo="margin: 0 0 8px 0; font-size: 18px; color: #0f172a;">Título do cartão</titulo3>\n  <paragrafo estilo="margin: 0 0 14px 0; font-size: 14px; color: #475569; line-height: 1.5;">Escreva uma descrição objetiva para destacar este conteúdo.</paragrafo>\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Saiba mais</ligacao>\n</artigo>`
        : `<article style="padding: 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; margin: 12px 0;">\n  <h3 style="margin: 0 0 8px 0; font-size: 18px; color: #0f172a;">Título do cartão</h3>\n  <p style="margin: 0 0 14px 0; font-size: 14px; color: #475569; line-height: 1.5;">Escreva uma descrição objetiva para destacar este conteúdo.</p>\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Saiba mais</a>\n</article>`,
  },
  {
    id: 'footer',
    category: 'layout',
    label: 'Rodapé',
    description: 'Faixa final com copyright e links',
    buildSnippet: (pt) =>
      pt
        ? `<rodape estilo="padding: 20px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #64748b; margin-top: 24px;">© 2026 Meu Projeto — Todos os direitos reservados.</rodape>`
        : `<footer style="padding: 20px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #64748b; margin-top: 24px;">© 2026 Meu Projeto — Todos os direitos reservados.</footer>`,
  },
  {
    id: 'divider',
    category: 'layout',
    label: 'Linha divisória',
    description: 'Separador horizontal limpo',
    buildSnippet: (pt) =>
      pt
        ? `<divisor estilo="border: 0px solid transparent; border-top: 1px solid #e2e8f0; margin: 18px 0;">`
        : `<hr style="border: 0px solid transparent; border-top: 1px solid #e2e8f0; margin: 18px 0;">`,
  },

  // Content & Media
  {
    id: 'heading-h1',
    category: 'content',
    label: 'Título H1',
    description: 'Título principal da página',
    buildSnippet: (pt) =>
      pt
        ? `<titulo1 estilo="font-size: 32px; font-weight: 700; color: #0f172a; margin: 12px 0 8px 0;">Título principal</titulo1>`
        : `<h1 style="font-size: 32px; font-weight: 700; color: #0f172a; margin: 12px 0 8px 0;">Título principal</h1>`,
  },
  {
    id: 'heading-h2',
    category: 'content',
    label: 'Subtítulo H2',
    description: 'Título de seção',
    buildSnippet: (pt) =>
      pt
        ? `<titulo2 estilo="font-size: 24px; font-weight: 700; color: #0f172a; margin: 12px 0 6px 0;">Novo título</titulo2>`
        : `<h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin: 12px 0 6px 0;">Novo título</h2>`,
  },
  {
    id: 'paragraph',
    category: 'content',
    label: 'Parágrafo',
    description: 'Texto corrido editável',
    buildSnippet: (pt) =>
      pt
        ? `<paragrafo estilo="font-size: 15px; line-height: 1.6; color: #334155; margin: 6px 0;">Escreva seu texto aqui com clareza.</paragrafo>`
        : `<p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 6px 0;">Escreva seu texto aqui com clareza.</p>`,
  },
  {
    id: 'blockquote',
    category: 'content',
    label: 'Citação',
    description: 'Destaque editorial de frase',
    buildSnippet: (pt) =>
      pt
        ? `<citacao estilo="margin: 14px 0; padding: 14px 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-style: italic; color: #334155;">"Uma frase inspiradora ou depoimento."</citacao>`
        : `<blockquote style="margin: 14px 0; padding: 14px 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-style: italic; color: #334155;">"Uma frase inspiradora ou depoimento."</blockquote>`,
  },
  {
    id: 'image',
    category: 'content',
    label: 'Imagem',
    description: 'Foto, banner ou ilustração',
    buildSnippet: (pt) =>
      pt
        ? `<imagem origem="${PLACEHOLDER_IMG_SVG}" alternativo="Imagem de exemplo" estilo="max-width: 100%; width: 320px; border-radius: 12px; display: block; margin: 10px 0;">`
        : `<img src="${PLACEHOLDER_IMG_SVG}" alt="Imagem de exemplo" style="max-width: 100%; width: 320px; border-radius: 12px; display: block; margin: 10px 0;">`,
  },
  {
    id: 'video',
    category: 'content',
    label: 'Vídeo HTML5',
    description: 'Player com controles nativos',
    buildSnippet: () =>
      `<video controls style="width: 100%; max-width: 480px; border-radius: 12px; background-color: #0f172a; margin: 10px 0;"></video>`,
  },
  {
    id: 'audio',
    category: 'content',
    label: 'Áudio HTML5',
    description: 'Player de som/música',
    buildSnippet: () =>
      `<audio controls style="width: 100%; max-width: 360px; margin: 10px 0;"></audio>`,
  },
  {
    id: 'list',
    category: 'content',
    label: 'Lista',
    description: 'Marcadores simples',
    buildSnippet: (pt) =>
      pt
        ? `<lista estilo="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <item>Primeiro item</item>\n  <item>Segundo item</item>\n  <item>Terceiro item</item>\n</lista>`
        : `<ul style="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <li>Primeiro item</li>\n  <li>Segundo item</li>\n  <li>Terceiro item</li>\n</ul>`,
  },
  {
    id: 'list-ordered',
    category: 'content',
    label: 'Lista numerada',
    description: 'Passos em ordem 1, 2, 3',
    buildSnippet: (pt) =>
      pt
        ? `<lista-ordenada estilo="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <item>Passo um</item>\n  <item>Passo dois</item>\n  <item>Passo três</item>\n</lista-ordenada>`
        : `<ol style="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <li>Passo um</li>\n  <li>Passo dois</li>\n  <li>Passo três</li>\n</ol>`,
  },
  {
    id: 'table',
    category: 'content',
    label: 'Tabela',
    description: 'Dados em linhas e colunas',
    buildSnippet: () =>
      `<table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 14px; color: #0f172a;">\n  <thead>\n    <tr style="background-color: #f1f5f9;">\n      <th style="text-align: left; padding: 10px 12px; border: 1px solid #e2e8f0;">Item</th>\n      <th style="text-align: left; padding: 10px 12px; border: 1px solid #e2e8f0;">Categoria</th>\n      <th style="text-align: right; padding: 10px 12px; border: 1px solid #e2e8f0;">Valor</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td style="padding: 10px 12px; border: 1px solid #e2e8f0;">Exemplo A</td>\n      <td style="padding: 10px 12px; border: 1px solid #e2e8f0;">Padrão</td>\n      <td style="padding: 10px 12px; border: 1px solid #e2e8f0; text-align: right;">R$ 100</td>\n    </tr>\n  </tbody>\n</table>`,
  },
  {
    id: 'badge',
    category: 'content',
    label: 'Etiqueta',
    description: 'Texto curto de destaque',
    buildSnippet: (pt) =>
      pt
        ? `<trecho estilo="display: inline-block; padding: 4px 10px; background-color: #dbeafe; color: #1d4ed8; border-radius: 6px; font-size: 12px; font-weight: 600;">Destaque</trecho>`
        : `<span style="display: inline-block; padding: 4px 10px; background-color: #dbeafe; color: #1d4ed8; border-radius: 6px; font-size: 12px; font-weight: 600;">Destaque</span>`,
  },

  // Interactive & Forms
  {
    id: 'button',
    category: 'interactive',
    label: 'Botão',
    description: 'Botão de ação clicável',
    buildSnippet: (pt) =>
      pt
        ? `<botao tipo="botao" estilo="padding: 10px 20px; background-color: #0f172a; color: #ffffff; border: 0px solid transparent; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; margin: 6px 0;">Clique aqui</botao>`
        : `<button type="button" style="padding: 10px 20px; background-color: #0f172a; color: #ffffff; border: 0px solid transparent; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; margin: 6px 0;">Clique aqui</button>`,
  },
  {
    id: 'button-link',
    category: 'interactive',
    label: 'Botão com link',
    description: 'Abre um endereço ao clicar',
    buildSnippet: (pt) =>
      pt
        ? `<ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 11px 22px; background-color: #2563eb; color: #ffffff; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; margin: 6px 0;">Abrir link</ligacao>`
        : `<a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 11px 22px; background-color: #2563eb; color: #ffffff; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; margin: 6px 0;">Abrir link</a>`,
  },
  {
    id: 'link',
    category: 'interactive',
    label: 'Link de texto',
    description: 'Frase clicável com URL',
    buildSnippet: (pt) =>
      pt
        ? `<ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="color: #2563eb; font-weight: 500; text-decoration: underline;">Acessar site</ligacao>`
        : `<a href="https://exemplo.com" target="_blank" style="color: #2563eb; font-weight: 500; text-decoration: underline;">Acessar site</a>`,
  },
  {
    id: 'form',
    category: 'interactive',
    label: 'Formulário',
    description: 'Bloco pronto com nome, email e enviar',
    buildSnippet: () =>
      `<form style="display: flex; flex-direction: column; gap: 12px; max-width: 380px; padding: 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; margin: 12px 0;">\n  <label style="font-size: 13px; font-weight: 600; color: #0f172a;">Nome</label>\n  <input type="text" name="nome" placeholder="Seu nome" required style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px;" />\n  <label style="font-size: 13px; font-weight: 600; color: #0f172a;">Email</label>\n  <input type="email" name="email" placeholder="voce@email.com" required style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px;" />\n  <button type="submit" style="padding: 10px 18px; background-color: #2563eb; color: #ffffff; border: 0px solid transparent; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer;">Enviar</button>\n</form>`,
  },
  {
    id: 'input-text',
    category: 'interactive',
    label: 'Campo de texto',
    description: 'Entrada simples de texto',
    buildSnippet: (pt) =>
      pt
        ? `<campo tipo="texto" marcador="Digite aqui..." estilo="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; width: 260px; max-width: 100%; display: block; margin: 8px 0;">`
        : `<input type="text" placeholder="Digite aqui..." style="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; width: 260px; max-width: 100%; display: block; margin: 8px 0;" />`,
  },
  {
    id: 'textarea',
    category: 'interactive',
    label: 'Área de texto',
    description: 'Campo grande para mensagens',
    buildSnippet: () =>
      `<textarea rows="3" placeholder="Escreva sua mensagem..." style="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; width: 100%; max-width: 360px; display: block; margin: 8px 0;"></textarea>`,
  },
  {
    id: 'select',
    category: 'interactive',
    label: 'Caixa de seleção',
    description: 'Menu suspenso com opções',
    buildSnippet: () =>
      `<select style="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; background-color: #ffffff; margin: 8px 0;">\n  <option value="1">Opção 1</option>\n  <option value="2">Opção 2</option>\n  <option value="3">Opção 3</option>\n</select>`,
  },
  {
    id: 'checkbox',
    category: 'interactive',
    label: 'Caixa de marcar',
    description: 'Checkbox com rótulo',
    buildSnippet: () =>
      `<label style="display: inline-flex; align-items: center; gap: 8px; font-size: 14px; color: #334155; cursor: pointer; margin: 6px 0;">\n  <input type="checkbox" /> Aceito os termos\n</label>`,
  },
  {
    id: 'range',
    category: 'interactive',
    label: 'Controle deslizante',
    description: 'Slider numérico (range)',
    buildSnippet: () =>
      `<input type="range" min="0" max="100" value="50" style="width: 240px; max-width: 100%; margin: 8px 0;" />`,
  },
  {
    id: 'progress',
    category: 'interactive',
    label: 'Barra de progresso',
    description: 'Indicador de andamento HTML5',
    buildSnippet: () =>
      `<progress value="65" max="100" style="width: 260px; max-width: 100%; height: 14px; display: block; margin: 10px 0;"></progress>`,
  },
  {
    id: 'details',
    category: 'interactive',
    label: 'Acordeão HTML5',
    description: 'Abre e fecha sem JavaScript',
    buildSnippet: () =>
      `<details style="padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #ffffff; margin: 10px 0;">\n  <summary style="font-weight: 600; font-size: 14px; color: #0f172a; cursor: pointer;">Clique para expandir</summary>\n  <p style="margin: 10px 0 0 0; font-size: 14px; color: #475569;">Conteúdo interno exibido ao abrir.</p>\n</details>`,
  },
];

/* -------------------------------------------------------------------------- */
/*  CSS Helpers (:root variables, @keyframes, responsive rules)               */
/* -------------------------------------------------------------------------- */

export interface CssVariableEntry {
  name: string;
  value: string;
}

export function parseCssRootVariables(css: string): CssVariableEntry[] {
  const match = css.match(/:root\s*\{([\s\S]*?)\}/);
  if (!match) return [];
  const entries: CssVariableEntry[] = [];
  const body = match[1];
  const propRegex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);?/g;
  let m: RegExpExecArray | null;
  while ((m = propRegex.exec(body)) !== null) {
    entries.push({name: m[1].trim(), value: m[2].trim()});
  }
  return entries;
}

export function writeCssRootVariables(css: string, vars: CssVariableEntry[]): string {
  const cleanVars = vars.filter((v) => v.name.trim() && v.value.trim());
  const block =
    cleanVars.length > 0
      ? `:root {\n${cleanVars
          .map((v) => {
            const name = v.name.trim().startsWith('--')
              ? v.name.trim()
              : `--${v.name.trim()}`;
            return `  ${name}: ${v.value.trim()};`;
          })
          .join('\n')}\n}`
      : '';

  const rootRegex = /:root\s*\{[\s\S]*?\}/;
  if (rootRegex.test(css)) {
    return css.replace(rootRegex, block).replace(/\n{3,}/g, '\n\n').trim()
      ? `${css.replace(rootRegex, block).replace(/\n{3,}/g, '\n\n').trim()}\n`
      : '';
  }
  if (!block) return css;
  const trimmed = css.trim();
  return trimmed ? `${block}\n\n${trimmed}\n` : `${block}\n`;
}

export interface CssAnimationPreset {
  id: string;
  label: string;
  animation: string;
  keyframes: string;
}

export const CSS_ANIMATION_PRESETS: CssAnimationPreset[] = [
  {
    id: 'none',
    label: 'Nenhuma',
    animation: '',
    keyframes: '',
  },
  {
    id: 'fadeIn',
    label: 'Surgir suave',
    animation: 'treksFadeIn 0.8s ease both',
    keyframes:
      '@keyframes treksFadeIn {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}',
  },
  {
    id: 'slideUp',
    label: 'Subir suave',
    animation: 'treksSlideUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
    keyframes:
      '@keyframes treksSlideUp {\n  from { opacity: 0; transform: translateY(20px); }\n  to { opacity: 1; transform: translateY(0); }\n}',
  },
  {
    id: 'float',
    label: 'Flutuar',
    animation: 'treksFloat 3s ease-in-out infinite',
    keyframes:
      '@keyframes treksFloat {\n  0%, 100% { transform: translateY(0px); }\n  50% { transform: translateY(-8px); }\n}',
  },
  {
    id: 'pulse',
    label: 'Pulsar',
    animation: 'treksPulse 2s ease-in-out infinite',
    keyframes:
      '@keyframes treksPulse {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.05); }\n}',
  },
  {
    id: 'bounce',
    label: 'Saltar',
    animation: 'treksBounce 1.2s ease infinite',
    keyframes:
      '@keyframes treksBounce {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-10px); }\n}',
  },
  {
    id: 'spin',
    label: 'Girar',
    animation: 'treksSpin 3s linear infinite',
    keyframes:
      '@keyframes treksSpin {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}',
  },
];

export function ensureCssKeyframes(css: string, presetId: string): string {
  const preset = CSS_ANIMATION_PRESETS.find((p) => p.id === presetId);
  if (!preset || !preset.keyframes) return css;
  const keyframeName = preset.animation.split(' ')[0];
  if (css.includes(`@keyframes ${keyframeName}`)) return css;
  const trimmed = css.trimEnd();
  return trimmed ? `${trimmed}\n\n${preset.keyframes}\n` : `${preset.keyframes}\n`;
}

export function appendCssMediaQueryRule(
  css: string,
  maxWidthPx: number,
  selector: string,
  declarations: Record<string, string>
): string {
  const lines = Object.entries(declarations)
    .filter(([, v]) => v.trim())
    .map(([k, v]) => `    ${k}: ${v};`)
    .join('\n');
  if (!lines) return css;
  const block = `@media (max-width: ${maxWidthPx}px) {\n  ${selector} {\n${lines}\n  }\n}`;
  const trimmed = css.trimEnd();
  return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}

export const CSS_GRADIENT_PRESETS = [
  {id: 'ocean', label: 'Oceano', angle: 135, from: '#0ea5e9', to: '#2563eb'},
  {id: 'sunset', label: 'Entardecer', angle: 135, from: '#f97316', to: '#ec4899'},
  {id: 'forest', label: 'Floresta', angle: 135, from: '#10b981', to: '#0f766e'},
  {id: 'midnight', label: 'Meia-noite', angle: 135, from: '#0f172a', to: '#334155'},
  {id: 'aurora', label: 'Aurora', angle: 120, from: '#06b6d4', to: '#14b8a6'},
  {id: 'silver', label: 'Prata', angle: 180, from: '#f8fafc', to: '#e2e8f0'},
];

/* -------------------------------------------------------------------------- */
/*  JS Visual Studio (No-Code Events, Actions & Automations)                  */
/* -------------------------------------------------------------------------- */

export type JsTriggerType =
  | 'click'
  | 'dblclick'
  | 'mouseenter'
  | 'mouseleave'
  | 'input'
  | 'change'
  | 'submit'
  | 'keydown'
  | 'load'
  | 'timer';

export type JsActionType =
  | 'toast'
  | 'set-text'
  | 'toggle-class'
  | 'add-class'
  | 'remove-class'
  | 'toggle-visibility'
  | 'show'
  | 'hide'
  | 'set-style'
  | 'open-link'
  | 'scroll-to'
  | 'counter-inc'
  | 'counter-dec'
  | 'save-storage'
  | 'load-storage'
  | 'console-log'
  | 'toggle-theme';

export interface JsVisualAction {
  id: string;
  type: JsActionType;
  targetSelector: string;
  value: string;
  extra?: string;
}

export interface JsVisualRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: JsTriggerType;
  selector: string;
  intervalMs?: number;
  actions: JsVisualAction[];
}

export type JsAutomationId =
  | 'smooth-scroll'
  | 'back-to-top'
  | 'reveal-on-scroll'
  | 'live-clock'
  | 'copy-on-click'
  | 'persist-theme';

export interface JsStudioConfig {
  rules: JsVisualRule[];
  automations: JsAutomationId[];
}

export const JS_TRIGGER_OPTIONS: Array<{id: JsTriggerType; label: string}> = [
  {id: 'click', label: 'Ao clicar'},
  {id: 'dblclick', label: 'Ao clicar duas vezes'},
  {id: 'mouseenter', label: 'Ao passar o mouse'},
  {id: 'mouseleave', label: 'Ao tirar o mouse'},
  {id: 'input', label: 'Ao digitar'},
  {id: 'change', label: 'Ao mudar valor'},
  {id: 'submit', label: 'Ao enviar formulário'},
  {id: 'keydown', label: 'Ao pressionar tecla'},
  {id: 'load', label: 'Ao carregar página'},
  {id: 'timer', label: 'A cada intervalo'},
];

export const JS_ACTION_OPTIONS: Array<{
  id: JsActionType;
  label: string;
  needsTarget: boolean;
  valueLabel: string;
  extraLabel?: string;
}> = [
  {id: 'toast', label: 'Mostrar aviso na tela', needsTarget: false, valueLabel: 'Mensagem'},
  {id: 'set-text', label: 'Trocar texto', needsTarget: true, valueLabel: 'Novo texto'},
  {id: 'toggle-class', label: 'Alternar classe CSS', needsTarget: true, valueLabel: 'Nome da classe'},
  {id: 'add-class', label: 'Adicionar classe CSS', needsTarget: true, valueLabel: 'Nome da classe'},
  {id: 'remove-class', label: 'Remover classe CSS', needsTarget: true, valueLabel: 'Nome da classe'},
  {id: 'toggle-visibility', label: 'Mostrar ou ocultar', needsTarget: true, valueLabel: 'Display (opcional)'},
  {id: 'show', label: 'Mostrar elemento', needsTarget: true, valueLabel: 'Display (block/flex)'},
  {id: 'hide', label: 'Ocultar elemento', needsTarget: true, valueLabel: 'Sem valor'},
  {id: 'set-style', label: 'Mudar estilo CSS', needsTarget: true, valueLabel: 'Propriedade (ex: color)', extraLabel: 'Valor (ex: #2563eb)'},
  {id: 'open-link', label: 'Abrir link / site', needsTarget: false, valueLabel: 'URL', extraLabel: '_blank ou _self'},
  {id: 'scroll-to', label: 'Rolar até seção', needsTarget: true, valueLabel: 'Sem valor'},
  {id: 'counter-inc', label: 'Somar +1 no número', needsTarget: true, valueLabel: 'Passo (ex: 1)'},
  {id: 'counter-dec', label: 'Subtrair -1 no número', needsTarget: true, valueLabel: 'Passo (ex: 1)'},
  {id: 'save-storage', label: 'Salvar no navegador', needsTarget: true, valueLabel: 'Chave (ex: nome)'},
  {id: 'load-storage', label: 'Ler do navegador', needsTarget: true, valueLabel: 'Chave (ex: nome)'},
  {id: 'console-log', label: 'Escrever no console', needsTarget: false, valueLabel: 'Mensagem'},
  {id: 'toggle-theme', label: 'Alternar tema claro/escuro', needsTarget: false, valueLabel: 'Sem valor'},
];

export const JS_AUTOMATIONS: Array<{
  id: JsAutomationId;
  label: string;
  description: string;
}> = [
  {id: 'smooth-scroll', label: 'Rolagem suave em links', description: 'Anima links internos (#secao) automaticamente'},
  {id: 'back-to-top', label: 'Botão voltar ao topo', description: 'Mostra botão flutuante ao rolar a página'},
  {id: 'reveal-on-scroll', label: 'Aparição ao rolar', description: 'Fade-in elegante em seções e cartões'},
  {id: 'live-clock', label: 'Relógio digital ao vivo', description: 'Atualiza elemento [data-relogio] todo segundo'},
  {id: 'copy-on-click', label: 'Copiar ao clicar', description: 'Elementos [data-copiar] copiam texto com aviso'},
  {id: 'persist-theme', label: 'Salvar tema escolhido', description: 'Lembra claro/escuro ao reabrir a página'},
];

export function parseJsStudioConfig(js: string): JsStudioConfig {
  const decoded = decodeConfigComment<JsStudioConfig>(js, 'js');
  if (decoded && Array.isArray(decoded.rules) && Array.isArray(decoded.automations)) {
    return decoded;
  }
  return {rules: [], automations: []};
}

function buildJsActionLine(action: JsVisualAction): string {
  const targetExpr = action.targetSelector.trim()
    ? `document.querySelector(${escapeStr(action.targetSelector.trim())})`
    : 'event?.currentTarget || document.body';
  switch (action.type) {
    case 'toast':
      return `    __treksShowToast(${escapeStr(action.value || 'Ação concluída!')});`;
    case 'set-text':
      return `    { const el = ${targetExpr}; if (el) el.textContent = ${escapeStr(action.value)}; }`;
    case 'toggle-class':
      return `    { const el = ${targetExpr}; if (el && ${escapeStr(action.value)}) el.classList.toggle(${escapeStr(action.value)}); }`;
    case 'add-class':
      return `    { const el = ${targetExpr}; if (el && ${escapeStr(action.value)}) el.classList.add(${escapeStr(action.value)}); }`;
    case 'remove-class':
      return `    { const el = ${targetExpr}; if (el && ${escapeStr(action.value)}) el.classList.remove(${escapeStr(action.value)}); }`;
    case 'toggle-visibility':
      return `    { const el = ${targetExpr}; if (el) el.style.display = el.style.display === 'none' ? ${escapeStr(action.value || '')} : 'none'; }`;
    case 'show':
      return `    { const el = ${targetExpr}; if (el) el.style.display = ${escapeStr(action.value || 'block')}; }`;
    case 'hide':
      return `    { const el = ${targetExpr}; if (el) el.style.display = 'none'; }`;
    case 'set-style':
      return `    { const el = ${targetExpr}; if (el && ${escapeStr(action.value)}) el.style.setProperty(${escapeStr(action.value)}, ${escapeStr(action.extra || '')}); }`;
    case 'open-link':
      return `    window.open(${escapeStr(action.value || 'https://exemplo.com')}, ${escapeStr(action.extra || '_blank')}, 'noopener');`;
    case 'scroll-to':
      return `    { const el = ${targetExpr}; if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }`;
    case 'counter-inc': {
      const step = Number(action.value) || 1;
      return `    { const el = ${targetExpr}; if (el) { const n = parseFloat(el.textContent || '0') || 0; el.textContent = String(n + (${step})); } }`;
    }
    case 'counter-dec': {
      const step = Number(action.value) || 1;
      return `    { const el = ${targetExpr}; if (el) { const n = parseFloat(el.textContent || '0') || 0; el.textContent = String(n - (${step})); } }`;
    }
    case 'save-storage':
      return `    { const el = ${targetExpr}; localStorage.setItem(${escapeStr(action.value || 'valor')}, el ? (el.value ?? el.textContent ?? '') : ''); }`;
    case 'load-storage':
      return `    { const el = ${targetExpr}; const v = localStorage.getItem(${escapeStr(action.value || 'valor')}); if (el && v !== null) { if ('value' in el) el.value = v; else el.textContent = v; } }`;
    case 'console-log':
      return `    console.log(${escapeStr(action.value || 'Evento acionado')});`;
    case 'toggle-theme':
      return `    { const isDark = document.body.classList.toggle('treks-dark-mode'); document.body.style.backgroundColor = isDark ? '#0f172a' : '#ffffff'; document.body.style.color = isDark ? '#f8fafc' : '#0f172a'; try { localStorage.setItem('treks_page_theme', isDark ? 'dark' : 'light'); } catch {} }`;
    default:
      return '';
  }
}

export function writeJsStudioConfig(js: string, config: JsStudioConfig): string {
  const hasContent = config.rules.length > 0 || config.automations.length > 0;
  if (!hasContent) {
    return replaceManagedBlock(js, JS_START, JS_END, '');
  }

  const lines: string[] = [encodeConfigComment('js', config)];
  lines.push(`(() => {`);
  lines.push(`  function __treksShowToast(msg) {`);
  lines.push(`    let box = document.getElementById('__treks-toast');`);
  lines.push(`    if (!box) {`);
  lines.push(`      box = document.createElement('div');`);
  lines.push(`      box.id = '__treks-toast';`);
  lines.push(`      box.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:10px;font:500 13px system-ui,sans-serif;z-index:99999;box-shadow:0 10px 30px rgba(0,0,0,0.22);transition:opacity .25s ease;';`);
  lines.push(`      document.body.appendChild(box);`);
  lines.push(`    }`);
  lines.push(`    box.textContent = String(msg);`);
  lines.push(`    box.style.opacity = '1';`);
  lines.push(`    clearTimeout(window.__treksToastTimer);`);
  lines.push(`    window.__treksToastTimer = setTimeout(() => { box.style.opacity = '0'; }, 2400);`);
  lines.push(`  }`);

  for (const rule of config.rules) {
    if (!rule.enabled || rule.actions.length === 0) continue;
    const actionBody = rule.actions.map(buildJsActionLine).filter(Boolean).join('\n');
    if (rule.trigger === 'load') {
      lines.push(`\n  // Regra: ${rule.name}`);
      lines.push(`  (() => {\n${actionBody}\n  })();`);
    } else if (rule.trigger === 'timer') {
      const ms = Math.max(250, Number(rule.intervalMs) || 3000);
      lines.push(`\n  // Regra: ${rule.name}`);
      lines.push(`  setInterval(() => {\n${actionBody}\n  }, ${ms});`);
    } else {
      const sel = rule.selector.trim() || 'body';
      lines.push(`\n  // Regra: ${rule.name}`);
      lines.push(`  document.querySelectorAll(${escapeStr(sel)}).forEach((__el) => {`);
      lines.push(`    __el.addEventListener(${escapeStr(rule.trigger)}, (event) => {`);
      if (rule.trigger === 'submit') {
        lines.push(`      event.preventDefault();`);
      }
      lines.push(actionBody);
      lines.push(`    });`);
      lines.push(`  });`);
    }
  }

  if (config.automations.includes('smooth-scroll')) {
    lines.push(`\n  // Automação: Rolagem suave`);
    lines.push(`  document.querySelectorAll('a[href^="#"]').forEach((a) => {`);
    lines.push(`    a.addEventListener('click', (e) => {`);
    lines.push(`      const target = document.querySelector(a.getAttribute('href'));`);
    lines.push(`      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }`);
    lines.push(`    });`);
    lines.push(`  });`);
  }

  if (config.automations.includes('back-to-top')) {
    lines.push(`\n  // Automação: Voltar ao topo`);
    lines.push(`  const __topBtn = document.createElement('button');`);
    lines.push(`  __topBtn.textContent = '↑ Topo';`);
    lines.push(`  __topBtn.style.cssText = 'position:fixed;right:18px;bottom:18px;padding:9px 14px;border-radius:10px;border:1px solid rgba(15,23,42,0.12);background:#0f172a;color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer;display:none;z-index:9998;';`);
    lines.push(`  __topBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });`);
    lines.push(`  document.body.appendChild(__topBtn);`);
    lines.push(`  window.addEventListener('scroll', () => { __topBtn.style.display = window.scrollY > 180 ? 'block' : 'none'; });`);
  }

  if (config.automations.includes('reveal-on-scroll')) {
    lines.push(`\n  // Automação: Aparição ao rolar`);
    lines.push(`  if ('IntersectionObserver' in window) {`);
    lines.push(`    const __io = new IntersectionObserver((entries) => {`);
    lines.push(`      entries.forEach((en) => {`);
    lines.push(`        if (en.isIntersecting) { en.target.style.opacity = '1'; en.target.style.transform = 'translateY(0)'; }`);
    lines.push(`      });`);
    lines.push(`    }, { threshold: 0.1 });`);
    lines.push(`    document.querySelectorAll('section, article').forEach((s) => {`);
    lines.push(`      s.style.transition = 'opacity 0.55s ease, transform 0.55s ease';`);
    lines.push(`      __io.observe(s);`);
    lines.push(`    });`);
    lines.push(`  }`);
  }

  if (config.automations.includes('live-clock')) {
    lines.push(`\n  // Automação: Relógio ao vivo`);
    lines.push(`  const __tickClock = () => {`);
    lines.push(`    const now = new Date().toLocaleTimeString('pt-BR');`);
    lines.push(`    document.querySelectorAll('[data-relogio]').forEach((el) => { el.textContent = now; });`);
    lines.push(`  };`);
    lines.push(`  __tickClock();`);
    lines.push(`  setInterval(__tickClock, 1000);`);
  }

  if (config.automations.includes('copy-on-click')) {
    lines.push(`\n  // Automação: Copiar ao clicar`);
    lines.push(`  document.querySelectorAll('[data-copiar]').forEach((el) => {`);
    lines.push(`    el.style.cursor = 'pointer';`);
    lines.push(`    el.addEventListener('click', async () => {`);
    lines.push(`      try { await navigator.clipboard.writeText(el.getAttribute('data-copiar') || el.textContent || ''); __treksShowToast('Copiado!'); } catch { __treksShowToast('Não foi possível copiar'); }`);
    lines.push(`    });`);
    lines.push(`  });`);
  }

  if (config.automations.includes('persist-theme')) {
    lines.push(`\n  // Automação: Persistir tema`);
    lines.push(`  try {`);
    lines.push(`    if (localStorage.getItem('treks_page_theme') === 'dark') {`);
    lines.push(`      document.body.classList.add('treks-dark-mode');`);
    lines.push(`      document.body.style.backgroundColor = '#0f172a';`);
    lines.push(`      document.body.style.color = '#f8fafc';`);
    lines.push(`    }`);
    lines.push(`  } catch {}`);
  }

  lines.push(`})();`);
  return replaceManagedBlock(js, JS_START, JS_END, lines.join('\n'));
}

/* -------------------------------------------------------------------------- */
/*  TS Visual Studio (No-Code Interfaces, Unions, Vars, Functions, Validators)*/
/* -------------------------------------------------------------------------- */

export type TsPrimitiveType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'Date'
  | 'string[]'
  | 'number[]'
  | 'Record<string, unknown>';

export interface TsModelField {
  id: string;
  name: string;
  type: TsPrimitiveType;
  optional: boolean;
}

export interface TsModelDef {
  id: string;
  name: string;
  fields: TsModelField[];
}

export interface TsUnionDef {
  id: string;
  name: string;
  values: string[];
}

export interface TsVarDef {
  id: string;
  kind: 'const' | 'let';
  name: string;
  type: TsPrimitiveType;
  initialValue: string;
  bindSelector?: string;
}

export type TsFunctionTemplate =
  | 'formatarMoeda'
  | 'calcularDesconto'
  | 'validarEmail'
  | 'saudarUsuario'
  | 'somarValores'
  | 'filtrarTexto';

export interface TsFunctionDef {
  id: string;
  name: string;
  template: TsFunctionTemplate;
  description: string;
}

export interface TsValidatorDef {
  id: string;
  selector: string;
  label: string;
  required: boolean;
  email: boolean;
  numeric: boolean;
  minLength: number;
}

export interface TsStudioConfig {
  models: TsModelDef[];
  unions: TsUnionDef[];
  variables: TsVarDef[];
  functions: TsFunctionDef[];
  validators: TsValidatorDef[];
}

export const TS_TYPE_OPTIONS: Array<{id: TsPrimitiveType; label: string}> = [
  {id: 'string', label: 'Texto (string)'},
  {id: 'number', label: 'Número (number)'},
  {id: 'boolean', label: 'Verdadeiro/Falso (boolean)'},
  {id: 'Date', label: 'Data (Date)'},
  {id: 'string[]', label: 'Lista de textos (string[])'},
  {id: 'number[]', label: 'Lista de números (number[])'},
  {id: 'Record<string, unknown>', label: 'Objeto livre'},
];

export const TS_FUNCTION_TEMPLATES: Array<{
  id: TsFunctionTemplate;
  defaultName: string;
  label: string;
  description: string;
}> = [
  {id: 'formatarMoeda', defaultName: 'formatarMoeda', label: 'Formatar em Reais (R$)', description: 'Converte número em BRL'},
  {id: 'calcularDesconto', defaultName: 'calcularDesconto', label: 'Calcular desconto (%)', description: 'Retorna preço com desconto'},
  {id: 'validarEmail', defaultName: 'validarEmail', label: 'Validar email', description: 'Retorna verdadeiro ou falso'},
  {id: 'saudarUsuario', defaultName: 'saudarUsuario', label: 'Saudação por nome', description: 'Gera mensagem personalizada'},
  {id: 'somarValores', defaultName: 'somarValores', label: 'Somar lista numérica', description: 'Soma todos os valores do array'},
  {id: 'filtrarTexto', defaultName: 'filtrarPorTexto', label: 'Filtrar lista por texto', description: 'Busca itens compatíveis'},
];

export function parseTsStudioConfig(ts: string): TsStudioConfig {
  const decoded = decodeConfigComment<TsStudioConfig>(ts, 'ts');
  if (decoded && Array.isArray(decoded.models)) {
    return {
      models: decoded.models ?? [],
      unions: decoded.unions ?? [],
      variables: decoded.variables ?? [],
      functions: decoded.functions ?? [],
      validators: decoded.validators ?? [],
    };
  }
  return {models: [], unions: [], variables: [], functions: [], validators: []};
}

function formatTsInitialLiteral(type: TsPrimitiveType, raw: string): string {
  const trimmed = raw.trim();
  if (type === 'string') return escapeStr(trimmed);
  if (type === 'number') return Number.isFinite(Number(trimmed)) && trimmed !== '' ? trimmed : '0';
  if (type === 'boolean') return trimmed === 'true' || trimmed === '1' ? 'true' : 'false';
  if (type === 'Date') return trimmed ? `new Date(${escapeStr(trimmed)})` : 'new Date()';
  if (type === 'string[]') {
    const items = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return `[${items.map(escapeStr).join(', ')}]`;
  }
  if (type === 'number[]') {
    const items = trimmed
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    return `[${items.join(', ')}]`;
  }
  return trimmed.startsWith('{') ? trimmed : '{}';
}

export function writeTsStudioConfig(ts: string, config: TsStudioConfig): string {
  const hasContent =
    config.models.length > 0 ||
    config.unions.length > 0 ||
    config.variables.length > 0 ||
    config.functions.length > 0 ||
    config.validators.length > 0;

  if (!hasContent) {
    return replaceManagedBlock(ts, TS_START, TS_END, '');
  }

  const lines: string[] = [encodeConfigComment('ts', config)];

  for (const u of config.unions) {
    const safeName = toSafeIdentifier(u.name, 'Status');
    const vals = u.values.map((v) => escapeStr(v.trim())).filter(Boolean);
    lines.push(`export type ${safeName} = ${vals.length > 0 ? vals.join(' | ') : 'string'};`);
  }

  for (const m of config.models) {
    const safeName = toSafeIdentifier(m.name, 'Modelo');
    lines.push(`\nexport interface ${safeName} {`);
    for (const f of m.fields) {
      const safeField = toSafeIdentifier(f.name, 'campo');
      lines.push(`  ${safeField}${f.optional ? '?' : ''}: ${f.type};`);
    }
    lines.push(`}`);
  }

  for (const v of config.variables) {
    const safeName = toSafeIdentifier(v.name, 'valor');
    lines.push(
      `\n${v.kind} ${safeName}: ${v.type} = ${formatTsInitialLiteral(v.type, v.initialValue)};`
    );
    if (v.bindSelector?.trim()) {
      lines.push(
        `{ const __el = document.querySelector(${escapeStr(v.bindSelector.trim())}); if (__el) __el.textContent = String(${safeName}); }`
      );
    }
  }

  for (const fn of config.functions) {
    const safeName = toSafeIdentifier(fn.name, fn.template);
    switch (fn.template) {
      case 'formatarMoeda':
        lines.push(
          `\nexport function ${safeName}(valor: number): string {\n  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });\n}`
        );
        break;
      case 'calcularDesconto':
        lines.push(
          `\nexport function ${safeName}(preco: number, percentual: number): number {\n  return Number((preco * (1 - percentual / 100)).toFixed(2));\n}`
        );
        break;
      case 'validarEmail':
        lines.push(
          `\nexport function ${safeName}(email: string): boolean {\n  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim());\n}`
        );
        break;
      case 'saudarUsuario':
        lines.push(
          `\nexport function ${safeName}(nome: string): string {\n  return \`Olá, \${nome.trim() || 'visitante'}!\`;\n}`
        );
        break;
      case 'somarValores':
        lines.push(
          `\nexport function ${safeName}(valores: number[]): number {\n  return valores.reduce((acc, item) => acc + item, 0);\n}`
        );
        break;
      case 'filtrarTexto':
        lines.push(
          `\nexport function ${safeName}(lista: string[], termo: string): string[] {\n  const q = termo.trim().toLowerCase();\n  return q ? lista.filter((item) => item.toLowerCase().includes(q)) : lista;\n}`
        );
        break;
    }
  }

  if (config.validators.length > 0) {
    lines.push(`\ninterface __TreksValidationResult { valid: boolean; message: string; }`);
    for (const val of config.validators) {
      const sel = val.selector.trim() || 'input';
      lines.push(`\n// Validação tipada: ${val.label}`);
      lines.push(`document.querySelectorAll<HTMLInputElement>(${escapeStr(sel)}).forEach((input) => {`);
      lines.push(`  input.addEventListener('blur', () => {`);
      lines.push(`    const raw = input.value.trim();`);
      lines.push(`    let res: __TreksValidationResult = { valid: true, message: '' };`);
      if (val.required) {
        lines.push(`    if (!raw) res = { valid: false, message: 'Campo obrigatório.' };`);
      }
      if (val.minLength > 0) {
        lines.push(`    if (res.valid && raw.length < ${val.minLength}) res = { valid: false, message: 'Mínimo de ${val.minLength} caracteres.' };`);
      }
      if (val.email) {
        lines.push(`    if (res.valid && raw && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(raw)) res = { valid: false, message: 'Email inválido.' };`);
      }
      if (val.numeric) {
        lines.push(`    if (res.valid && raw && Number.isNaN(Number(raw))) res = { valid: false, message: 'Digite apenas números.' };`);
      }
      lines.push(`    input.style.borderColor = res.valid ? '#16a34a' : '#dc2626';`);
      lines.push(`    input.title = res.message;`);
      lines.push(`  });`);
      lines.push(`});`);
    }
  }

  return replaceManagedBlock(ts, TS_START, TS_END, lines.join('\n'));
}

/* -------------------------------------------------------------------------- */
/*  React Visual Studio (No-Code Components, Props, useState & useEffect)     */
/* -------------------------------------------------------------------------- */

export type ReactComponentKind =
  | 'counter'
  | 'tabs'
  | 'accordion'
  | 'modal'
  | 'checklist'
  | 'search-filter'
  | 'stat-card'
  | 'reactive-form'
  | 'timer'
  | 'toggle-switch';

export interface ReactComponentInstance {
  id: string;
  kind: ReactComponentKind;
  title: string;
  subtitle?: string;
  accentColor: string;
  buttonLabel?: string;
  initialNumber?: number;
  step?: number;
  items?: string[];
  secondaryItems?: string[];
  autoStart?: boolean;
  placeholder?: string;
}

export interface ReactStateHookDef {
  id: string;
  name: string;
  type: 'string' | 'number' | 'boolean';
  initialValue: string;
}

export type ReactEffectKind =
  | 'document-title'
  | 'console-log'
  | 'local-storage'
  | 'interval-ping';

export interface ReactEffectHookDef {
  id: string;
  kind: ReactEffectKind;
  label: string;
  value: string;
}

export interface ReactStudioConfig {
  components: ReactComponentInstance[];
  states: ReactStateHookDef[];
  effects: ReactEffectHookDef[];
  containerTitle: string;
}

export const REACT_COMPONENT_LIBRARY: Array<{
  kind: ReactComponentKind;
  label: string;
  description: string;
  defaults: Omit<ReactComponentInstance, 'id'>;
}> = [
  {
    kind: 'counter',
    label: 'Contador',
    description: 'useState com somar, subtrair e zerar',
    defaults: {
      kind: 'counter',
      title: 'Contador',
      subtitle: 'Clique nos botões para alterar',
      accentColor: '#2563eb',
      initialNumber: 0,
      step: 1,
    },
  },
  {
    kind: 'stat-card',
    label: 'Cartão KPI',
    description: 'Número de destaque com variação',
    defaults: {
      kind: 'stat-card',
      title: 'Receita mensal',
      subtitle: '+18% comparado ao mês anterior',
      accentColor: '#16a34a',
      initialNumber: 12450,
    },
  },
  {
    kind: 'tabs',
    label: 'Abas (Tabs)',
    description: 'Alterna conteúdo sem recarregar',
    defaults: {
      kind: 'tabs',
      title: 'Painel em abas',
      accentColor: '#2563eb',
      items: ['Visão geral', 'Recursos', 'Contato'],
      secondaryItems: [
        'Resumo rápido do projeto.',
        'Tudo editável visualmente sem código.',
        'Envie uma mensagem quando precisar.',
      ],
    },
  },
  {
    kind: 'accordion',
    label: 'Perguntas (FAQ)',
    description: 'Acordeão interativo com estado',
    defaults: {
      kind: 'accordion',
      title: 'Perguntas frequentes',
      accentColor: '#0f172a',
      items: ['Como funciona?', 'Posso editar as cores?'],
      secondaryItems: [
        'Cada componente é criado automaticamente em React.',
        'Sim! Altere cores, textos e itens pelo painel.',
      ],
    },
  },
  {
    kind: 'checklist',
    label: 'Lista de tarefas',
    description: 'Adiciona, marca e remove itens',
    defaults: {
      kind: 'checklist',
      title: 'Minhas tarefas',
      accentColor: '#2563eb',
      placeholder: 'Nova tarefa...',
      items: ['Revisar layout', 'Publicar projeto'],
    },
  },
  {
    kind: 'search-filter',
    label: 'Busca em lista',
    description: 'Filtro instantâneo com useMemo',
    defaults: {
      kind: 'search-filter',
      title: 'Buscar itens',
      accentColor: '#2563eb',
      placeholder: 'Filtrar...',
      items: ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React'],
    },
  },
  {
    kind: 'modal',
    label: 'Janela Modal',
    description: 'Abre e fecha janela sobreposta',
    defaults: {
      kind: 'modal',
      title: 'Aviso importante',
      subtitle: 'Esta janela modal foi criada com React useState.',
      buttonLabel: 'Abrir janela',
      accentColor: '#2563eb',
    },
  },
  {
    kind: 'reactive-form',
    label: 'Formulário React',
    description: 'Campos controlados com confirmação',
    defaults: {
      kind: 'reactive-form',
      title: 'Cadastro rápido',
      buttonLabel: 'Enviar dados',
      placeholder: 'Seu email',
      accentColor: '#2563eb',
    },
  },
  {
    kind: 'timer',
    label: 'Cronômetro',
    description: 'useEffect com iniciar, pausar e zerar',
    defaults: {
      kind: 'timer',
      title: 'Cronômetro',
      accentColor: '#0f172a',
      initialNumber: 0,
      autoStart: false,
    },
  },
  {
    kind: 'toggle-switch',
    label: 'Interruptor',
    description: 'Botão liga/desliga reativo',
    defaults: {
      kind: 'toggle-switch',
      title: 'Notificações ativas',
      subtitle: 'Alterne entre ligado e desligado',
      accentColor: '#16a34a',
    },
  },
];

export function parseReactStudioConfig(react: string): ReactStudioConfig {
  const decoded = decodeConfigComment<ReactStudioConfig>(react, 'react');
  if (decoded && Array.isArray(decoded.components)) {
    return {
      components: decoded.components ?? [],
      states: decoded.states ?? [],
      effects: decoded.effects ?? [],
      containerTitle: decoded.containerTitle ?? '',
    };
  }
  return {components: [], states: [], effects: [], containerTitle: ''};
}

function buildReactComponentJsx(comp: ReactComponentInstance, index: number): {
  decl: string;
  render: string;
} {
  const fnName = `StudioBlock${index + 1}`;
  const accent = escapeStr(comp.accentColor || '#2563eb');
  const title = escapeStr(comp.title || 'Componente');
  const subtitle = escapeStr(comp.subtitle || '');

  switch (comp.kind) {
    case 'counter':
      return {
        decl: `function ${fnName}() {
  const [count, setCount] = useState(${Number(comp.initialNumber) || 0});
  const step = ${Number(comp.step) || 1};
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      ${comp.subtitle ? `<p style={{ margin: '4px 0 12px', fontSize: 13, color: '#64748b' }}>{${subtitle}}</p>` : ''}
      <div style={{ fontSize: 32, fontWeight: 700, color: ${accent}, margin: '10px 0' }}>{count}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setCount((c) => c - step)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontWeight: 600 }}>-{step}</button>
        <button onClick={() => setCount((c) => c + step)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: ${accent}, color: '#fff', cursor: 'pointer', fontWeight: 600 }}>+{step}</button>
        <button onClick={() => setCount(${Number(comp.initialNumber) || 0})} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Zerar</button>
      </div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'stat-card':
      return {
        decl: `function ${fnName}() {
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{${title}}</div>
      <div style={{ fontSize: 30, fontWeight: 700, color: '#0f172a', margin: '6px 0' }}>{${escapeStr(String(comp.initialNumber ?? 0))}}</div>
      <div style={{ fontSize: 12, color: ${accent}, fontWeight: 600 }}>{${subtitle}}</div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'tabs': {
      const labels = comp.items?.length ? comp.items : ['Aba 1', 'Aba 2'];
      const contents = comp.secondaryItems ?? [];
      return {
        decl: `function ${fnName}() {
  const tabs = ${JSON.stringify(labels.map((l, i) => ({label: l, body: contents[i] || `Conteúdo de ${l}`})))};
  const [active, setActive] = useState(0);
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {tabs.map((t, i) => (
          <button key={t.label} onClick={() => setActive(i)} style={{ padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, background: active === i ? ${accent} : '#f1f5f9', color: active === i ? '#fff' : '#475569' }}>{t.label}</button>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 14, color: '#334155', lineHeight: 1.5 }}>{tabs[active]?.body}</p>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    }
    case 'accordion': {
      const qs = comp.items?.length ? comp.items : ['Pergunta 1'];
      const ans = comp.secondaryItems ?? [];
      return {
        decl: `function ${fnName}() {
  const items = ${JSON.stringify(qs.map((q, i) => ({q, a: ans[i] || 'Resposta editável.'})))};
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((item, i) => (
          <div key={item.q} style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
            <button onClick={() => setOpenIdx(openIdx === i ? null : i)} style={{ width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', background: '#f8fafc', fontWeight: 600, fontSize: 13, color: '#0f172a', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <span>{item.q}</span><span>{openIdx === i ? '−' : '+'}</span>
            </button>
            {openIdx === i && <div style={{ padding: '10px 14px', fontSize: 13, color: '#475569' }}>{item.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    }
    case 'checklist':
      return {
        decl: `function ${fnName}() {
  const [items, setItems] = useState(${JSON.stringify((comp.items ?? ['Item 1']).map((t, i) => ({id: i + 1, text: t, done: false})))});
  const [draft, setDraft] = useState('');
  const addItem = () => {
    if (!draft.trim()) return;
    setItems((prev) => [...prev, { id: Date.now(), text: draft.trim(), done: false }]);
    setDraft('');
  };
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addItem()} placeholder={${escapeStr(comp.placeholder || 'Nova tarefa...')}} style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }} />
        <button onClick={addItem} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: ${accent}, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>Adicionar</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((item) => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: '#f8fafc', fontSize: 13 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', textDecoration: item.done ? 'line-through' : 'none', color: item.done ? '#94a3b8' : '#0f172a' }}>
              <input type="checkbox" checked={item.done} onChange={() => setItems((p) => p.map((x) => x.id === item.id ? { ...x, done: !x.done } : x))} />
              {item.text}
            </label>
            <button onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer', fontSize: 12 }}>Remover</button>
          </div>
        ))}
      </div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'search-filter':
      return {
        decl: `function ${fnName}() {
  const data = ${JSON.stringify(comp.items ?? ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React'])};
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? data.filter((i) => i.toLowerCase().includes(q)) : data;
  }, [query]);
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: '0 0 10px', fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={${escapeStr(comp.placeholder || 'Filtrar...')}} style={{ width: '100%', boxSizing: 'border-box', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, marginBottom: 10 }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {filtered.length ? filtered.map((i) => (
          <span key={i} style={{ padding: '5px 10px', borderRadius: 8, background: '#f1f5f9', fontSize: 12, fontWeight: 500, color: '#0f172a' }}>{i}</span>
        )) : <span style={{ fontSize: 13, color: '#94a3b8' }}>Nenhum resultado.</span>}
      </div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'modal':
      return {
        decl: `function ${fnName}() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      <button onClick={() => setOpen(true)} style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: ${accent}, color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>{${escapeStr(comp.buttonLabel || 'Abrir janela')}}</button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400, width: '100%', background: '#fff', borderRadius: 14, padding: 24, boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18, color: '#0f172a' }}>{${title}}</h3>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: '#475569' }}>{${subtitle}}</p>
            <button onClick={() => setOpen(false)} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: ${accent}, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'reactive-form':
      return {
        decl: `function ${fnName}() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) setSent(true); }} style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h3 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      {sent ? (
        <div style={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>Enviado com sucesso para {email}!</div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={${escapeStr(comp.placeholder || 'Seu email')}} style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }} />
          <button type="submit" style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: ${accent}, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>{${escapeStr(comp.buttonLabel || 'Enviar')}}</button>
        </div>
      )}
    </form>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'timer':
      return {
        decl: `function ${fnName}() {
  const [seconds, setSeconds] = useState(${Number(comp.initialNumber) || 0});
  const [running, setRunning] = useState(${comp.autoStart ? 'true' : 'false'});
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return (
    <div style={{ padding: 20, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 16, color: '#0f172a' }}>{${title}}</h3>
      <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'monospace', color: ${accent}, marginBottom: 12 }}>{mins}:{secs}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setRunning((r) => !r)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: ${accent}, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>{running ? 'Pausar' : 'Iniciar'}</button>
        <button onClick={() => { setRunning(false); setSeconds(0); }} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Zerar</button>
      </div>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
    case 'toggle-switch':
      return {
        decl: `function ${fnName}() {
  const [on, setOn] = useState(true);
  return (
    <div style={{ padding: 18, borderRadius: 14, border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{${title}}</div>
        <div style={{ fontSize: 12, color: '#64748b' }}>{${subtitle}}</div>
      </div>
      <button onClick={() => setOn((v) => !v)} style={{ width: 48, height: 26, borderRadius: 99, border: 'none', background: on ? ${accent} : '#cbd5e1', position: 'relative', cursor: 'pointer', transition: 'background .2s' }}>
        <span style={{ position: 'absolute', top: 3, left: on ? 25 : 3, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left .2s' }} />
      </button>
    </div>
  );
}`,
        render: `<${fnName} />`,
      };
  }
}

export function writeReactStudioConfig(react: string, config: ReactStudioConfig): string {
  const hasContent =
    config.components.length > 0 ||
    config.states.length > 0 ||
    config.effects.length > 0;

  if (!hasContent) {
    return replaceManagedBlock(react, REACT_START, REACT_END, '');
  }

  const parts = config.components.map((c, idx) => buildReactComponentJsx(c, idx));
  const stateLines = config.states.map((s) => {
    const safeName = toSafeIdentifier(s.name, 'estado');
    const setter = `set${safeName.charAt(0).toUpperCase()}${safeName.slice(1)}`;
    const init =
      s.type === 'number'
        ? Number.isFinite(Number(s.initialValue)) && s.initialValue !== ''
          ? s.initialValue
          : '0'
        : s.type === 'boolean'
        ? s.initialValue === 'true'
          ? 'true'
          : 'false'
        : escapeStr(s.initialValue);
    return `  const [${safeName}, ${setter}] = useState<${s.type}>(${init});`;
  });

  const effectLines = config.effects.map((ef) => {
    if (ef.kind === 'document-title') {
      return `  useEffect(() => { document.title = ${escapeStr(ef.value || 'Meu App')}; }, []);`;
    }
    if (ef.kind === 'console-log') {
      return `  useEffect(() => { console.log(${escapeStr(ef.value || 'Componente montado')}); }, []);`;
    }
    if (ef.kind === 'local-storage') {
      return `  useEffect(() => { try { localStorage.setItem(${escapeStr(ef.label || 'treks_app')}, ${escapeStr(ef.value || 'ativo')}); } catch {} }, []);`;
    }
    return `  useEffect(() => { const id = setInterval(() => console.log(${escapeStr(ef.value || 'tick')}), 5000); return () => clearInterval(id); }, []);`;
  });

  const startIdx = react.indexOf(REACT_START);
  const endIdx = react.indexOf(REACT_END);
  const outsideReact =
    startIdx !== -1 && endIdx !== -1 && endIdx > startIdx
      ? `${react.slice(0, startIdx)}\n${react.slice(endIdx + REACT_END.length)}`
      : react;
  const hasReactImportOutside =
    /from\s+['"]react['"]/.test(outsideReact);
  const hasDefaultExportOutside =
    /export\s+default\b/.test(outsideReact);
  const missingHooks: string[] = [];
  if (!hasReactImportOutside) {
    missingHooks.push('useState', 'useEffect', 'useMemo');
  } else {
    if (!/\buseState\b/.test(outsideReact)) missingHooks.push('useState');
    if (!/\buseEffect\b/.test(outsideReact)) missingHooks.push('useEffect');
    if (!/\buseMemo\b/.test(outsideReact)) missingHooks.push('useMemo');
  }
  const importLine = hasReactImportOutside
    ? missingHooks.length > 0
      ? `import { ${missingHooks.join(', ')} } from 'react';`
      : ''
    : `import React, { useState, useEffect, useMemo } from 'react';`;
  const appDeclLine = hasDefaultExportOutside
    ? `export function TreksStudioApp() {`
    : `export default function App() {`;

  const block = [
    encodeConfigComment('react', config),
    importLine,
    ``,
    ...parts.map((p) => p.decl),
    ``,
    appDeclLine,
    ...stateLines,
    ...effectLines,
    `  return (`,
    `    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 720, margin: '20px auto', padding: '0 16px' }}>`,
    config.containerTitle?.trim()
      ? `      <h2 style={{ margin: 0, fontFamily: 'system-ui, sans-serif', color: '#0f172a' }}>{${escapeStr(config.containerTitle.trim())}}</h2>`
      : ``,
    ...parts.map((p) => `      ${p.render}`),
    `    </div>`,
    `  );`,
    `}`,
  ]
    .filter((l) => l !== '')
    .join('\n');

  return replaceManagedBlock(react, REACT_START, REACT_END, block);
}
