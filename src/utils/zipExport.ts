import JSZip from 'jszip';
import {WebTab} from '../types/snippet';
import {translatePortugueseCode} from './portugueseCode';
import {buildCompiledScriptTags} from './runner';

interface BuildProjectZipOptions {
  title: string;
  webTabs: WebTab[];
  html: string;
  css: string;
  js: string;
  ts?: string;
  react?: string;
  portugueseMode?: boolean;
}

function escapeHtmlTitle(raw: string): string {
  return (raw.trim() || 'Projeto Treks Code').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildLinkedIndexHtml(
  title: string,
  htmlCode: string,
  includeCss: boolean,
  includeJs: boolean,
  tsCode: string,
  reactCode: string
): string {
  const safeTitle = escapeHtmlTitle(title);
  const isFullDocument = /<!doctype\s+html|<html[\s>]/i.test(htmlCode);
  const {importMapTag, bodyScriptTags} = buildCompiledScriptTags(tsCode, reactCode, false);

  if (isFullDocument) {
    let result = htmlCode;
    if (importMapTag) {
      if (/<head[^>]*>/i.test(result)) {
        result = result.replace(/(<head[^>]*>)/i, `$1${importMapTag}`);
      } else {
        result = `${importMapTag}\n${result}`;
      }
    }
    if (includeCss && !/href=["'](?:\.\/)?style\.css["']/i.test(result)) {
      if (/<\/head>/i.test(result)) {
        result = result.replace(
          /<\/head>/i,
          '  <link rel="stylesheet" href="style.css" />\n</head>'
        );
      } else {
        result = `<link rel="stylesheet" href="style.css" />\n${result}`;
      }
    }
    const extraScripts = `${includeJs && !/src=["'](?:\.\/)?script\.js["']/i.test(result) ? '  <script src="script.js"></script>\n' : ''}${bodyScriptTags ? `${bodyScriptTags}\n` : ''}`;
    if (extraScripts) {
      if (/<\/body>/i.test(result)) {
        result = result.replace(/<\/body>/i, `${extraScripts}</body>`);
      } else {
        result = `${result}\n${extraScripts}`;
      }
    }
    return result;
  }

  const headLines = [
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `  <title>${safeTitle}</title>`,
  ];
  if (includeCss) {
    headLines.push('  <link rel="stylesheet" href="style.css" />');
  }

  const bodyContent = htmlCode.trim().length > 0 ? `${htmlCode}\n` : '';
  const scriptLine = includeJs ? '  <script src="script.js"></script>\n' : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
${headLines.join('\n')}${importMapTag}
</head>
<body>
${bodyContent}${scriptLine}${bodyScriptTags ? `${bodyScriptTags}\n` : ''}</body>
</html>
`;
}

export async function buildProjectZipBlob({
  title,
  webTabs,
  html,
  css,
  js,
  ts = '',
  react = '',
  portugueseMode = false,
}: BuildProjectZipOptions): Promise<Blob> {
  const resolved = portugueseMode ? translatePortugueseCode(html, css, js) : {html, css, js};
  const includeHtml = webTabs.includes('html');
  const includeCss = webTabs.includes('css');
  const includeJs = webTabs.includes('js');
  const includeTs = webTabs.includes('ts');
  const includeReact = webTabs.includes('react');
  const activeTs = includeTs ? ts : '';
  const activeReact = includeReact ? react : '';

  const zip = new JSZip();

  if (includeHtml || includeTs || includeReact) {
    zip.file(
      'index.html',
      buildLinkedIndexHtml(
        title,
        includeHtml ? resolved.html : '',
        includeCss,
        includeJs,
        activeTs,
        activeReact
      )
    );
  }
  if (includeCss) {
    zip.file('style.css', resolved.css);
  }
  if (includeJs) {
    zip.file('script.js', resolved.js);
  }
  if (includeTs) {
    zip.file('script.ts', activeTs);
  }
  if (includeReact) {
    zip.file('App.tsx', activeReact);
  }

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: {level: 6},
  });
}
