import JSZip from 'jszip';
import {WebTab} from '../types/snippet';
import {translatePortugueseCode} from './portugueseCode';

interface BuildProjectZipOptions {
  title: string;
  webTabs: WebTab[];
  html: string;
  css: string;
  js: string;
  portugueseMode?: boolean;
}

function escapeHtmlTitle(raw: string): string {
  return (raw.trim() || 'Projeto Treks Code').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildLinkedIndexHtml(
  title: string,
  htmlCode: string,
  includeCss: boolean,
  includeJs: boolean
): string {
  const safeTitle = escapeHtmlTitle(title);
  const isFullDocument = /<!doctype\s+html|<html[\s>]/i.test(htmlCode);

  if (isFullDocument) {
    let result = htmlCode;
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
    if (includeJs && !/src=["'](?:\.\/)?script\.js["']/i.test(result)) {
      if (/<\/body>/i.test(result)) {
        result = result.replace(
          /<\/body>/i,
          '  <script src="script.js"></script>\n</body>'
        );
      } else {
        result = `${result}\n<script src="script.js"></script>`;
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
${headLines.join('\n')}
</head>
<body>
${bodyContent}${scriptLine}</body>
</html>
`;
}

export async function buildProjectZipBlob({
  title,
  webTabs,
  html,
  css,
  js,
  portugueseMode = false,
}: BuildProjectZipOptions): Promise<Blob> {
  const resolved = portugueseMode ? translatePortugueseCode(html, css, js) : {html, css, js};
  const includeHtml = webTabs.includes('html');
  const includeCss = webTabs.includes('css');
  const includeJs = webTabs.includes('js');

  const zip = new JSZip();

  if (includeHtml) {
    zip.file(
      'index.html',
      buildLinkedIndexHtml(title, resolved.html, includeCss, includeJs)
    );
  }
  if (includeCss) {
    zip.file('style.css', resolved.css);
  }
  if (includeJs) {
    zip.file('script.js', resolved.js);
  }

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: {level: 6},
  });
}
