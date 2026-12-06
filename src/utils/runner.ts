import {translatePortugueseCode} from './portugueseCode';
import {annotatePreviewHtml, buildVisualEditOverlayScript} from './visualEdit';

export interface PreviewDocumentOptions {
  visualEdit?: boolean;
  initialSelectedPath?: string | null;
}

export function buildPreviewDocument(
  html: string,
  css: string,
  js: string,
  runId: string,
  portugueseMode = false,
  options?: PreviewDocumentOptions
): string {
  const visualEdit = Boolean(options?.visualEdit);
  const resolved = portugueseMode
    ? (() => {
        const translated = translatePortugueseCode('', css, js);
        const resolvedHtml = visualEdit
          ? annotatePreviewHtml(html, true)
          : translatePortugueseCode(html, '', '').html;
        return {html: resolvedHtml, css: translated.css, js: translated.js};
      })()
    : {
        html: visualEdit ? annotatePreviewHtml(html, false) : html,
        css,
        js,
      };

  // Escape closing script tags inside user JS to avoid breaking the outer <script> block
  const safeJs = resolved.js.replace(/<\/script>/gi, '<\\/script>');

  const bridgeScript = `
(function () {
  var RUN_ID = ${JSON.stringify(runId)};
  function formatArg(arg) {
    if (arg === null) return 'null';
    if (arg === undefined) return 'undefined';
    if (typeof arg === 'string') return arg;
    if (arg instanceof Error) return arg.stack || arg.message;
    try {
      return JSON.stringify(arg, null, 2);
    } catch (e) {
      return String(arg);
    }
  }
  function emit(level, args) {
    try {
      var message = Array.prototype.slice.call(args).map(formatArg).join(' ');
      window.parent.postMessage({
        source: 'traco-runner',
        runId: RUN_ID,
        level: level,
        message: message
      }, '*');
    } catch (err) {}
  }
  ['log', 'info', 'warn', 'error'].forEach(function (method) {
    var original = console[method];
    console[method] = function () {
      emit(method, arguments);
      if (original) {
        original.apply(console, arguments);
      }
    };
  });
  window.addEventListener('error', function (event) {
    var msg = event.message || 'Erro de execução';
    if (event.lineno) {
      msg += ' (linha ' + event.lineno + ')';
    }
    emit('error', [msg]);
  });
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason && event.reason.message ? event.reason.message : event.reason;
    emit('error', ['Promise rejeitada:', reason]);
  });
})();
`;

  const visualEditScriptTag = visualEdit
    ? `\n  <script data-treks-internal="true">${buildVisualEditOverlayScript(
        runId,
        options?.initialSelectedPath ?? null
      )}</script>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
${resolved.css}
  </style>
</head>
<body>
${resolved.html}
  <script data-treks-internal="true">${bridgeScript}</script>
  <script data-treks-internal="true">
try {
${safeJs}
} catch (err) {
  console.error(err && err.message ? err.message : String(err));
}
  </script>${visualEditScriptTag}
</body>
</html>`;
}

export function buildStandaloneHtml(
  title: string,
  html: string,
  css: string,
  js: string,
  portugueseMode = false
): string {
  const resolved = portugueseMode ? translatePortugueseCode(html, css, js) : {html, css, js};
  const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;') || 'Projeto Treks Code';
  const safeJs = resolved.js.replace(/<\/script>/gi, '<\\/script>');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
${resolved.css}
  </style>
</head>
<body>
${resolved.html}
  <script>
${safeJs}
  </script>
</body>
</html>
`;
}
