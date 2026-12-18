import {transform} from 'sucrase';
import {translatePortugueseCode} from './portugueseCode';
import {annotatePreviewHtml, buildVisualEditOverlayScript} from './visualEdit';

export interface PreviewDocumentOptions {
  ts?: string;
  react?: string;
  visualEdit?: boolean;
  initialSelectedPath?: string | null;
  hideNativeCursor?: boolean;
}

export interface StandaloneHtmlOptions {
  ts?: string;
  react?: string;
}

const RUNTIME_IMPORT_MAP = JSON.stringify(
  {
    imports: {
      react: 'https://esm.sh/react@19.0.0',
      'react-dom': 'https://esm.sh/react-dom@19.0.0',
      'react-dom/client': 'https://esm.sh/react-dom@19.0.0/client',
      'react/jsx-runtime': 'https://esm.sh/react@19.0.0/jsx-runtime',
      'react/jsx-dev-runtime': 'https://esm.sh/react@19.0.0/jsx-dev-runtime',
      'framer-motion':
        'https://esm.sh/framer-motion@12.0.0?deps=react@19.0.0,react-dom@19.0.0',
      motion: 'https://esm.sh/motion@12.0.0?deps=react@19.0.0,react-dom@19.0.0',
      'motion/react':
        'https://esm.sh/motion@12.0.0/react?deps=react@19.0.0,react-dom@19.0.0',
      'lucide-react': 'https://esm.sh/lucide-react@0.475.0?deps=react@19.0.0',
    },
  },
  null,
  2
);

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

export function transpileUserScript(
  code: string,
  kind: 'ts' | 'react'
): {code: string; error: string | null} {
  if (!code.trim()) {
    return {code: '', error: null};
  }
  const sanitizedInput = code.replace(
    /^[ \t]*import\s+(?:['"][^'"]+\.(?:css|scss|sass|less)['"]|\*\s+as\s+[A-Za-z_$][\w$]*\s+from\s+['"][^'"]+\.(?:css|scss|sass|less)['"])\s*;?[ \t]*$/gm,
    ''
  );
  try {
    const result = transform(sanitizedInput, {
      transforms: kind === 'react' ? ['typescript', 'jsx'] : ['typescript'],
      jsxRuntime: 'automatic',
      production: true,
    });
    return {code: result.code, error: null};
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Erro ao compilar o código.';
    return {code: '', error: message};
  }
}

function buildReactModuleCode(transpiledCode: string): string {
  let code = transpiledCode;

  const needsReactGlobalImport =
    /\bReact\b/.test(code) &&
    !/\bimport\s+(?:\*\s+as\s+React|React\b|\{[^}]*\bReact\b)/.test(code) &&
    !/\b(?:const|let|var|function|class)\s+React\b/.test(code);
  if (needsReactGlobalImport) {
    code = `import * as React from 'react';\n${code}`;
  }

  const needsReactDomImport =
    /\bReactDOM\b/.test(code) &&
    !/\bimport\s+(?:\*\s+as\s+ReactDOM|ReactDOM\b|\{[^}]*\bReactDOM\b)/.test(code) &&
    !/\b(?:const|let|var|function|class)\s+ReactDOM\b/.test(code);
  if (needsReactDomImport) {
    code = `import * as ReactDOM from 'react-dom/client';\n${code}`;
  }

  const hasManualMount =
    /\bcreateRoot\s*\(/.test(code) || /\bReactDOM\s*\.\s*render\s*\(/.test(code);
  if (hasManualMount) {
    const needsCreateRootImport =
      /(?<!\.)\bcreateRoot\s*\(/.test(code) &&
      !/\bimport\s+\{[^}]*\bcreateRoot\b/.test(code) &&
      !/\b(?:const|let|var|function)\s+createRoot\b/.test(code);
    if (needsCreateRootImport) {
      code = `import { createRoot } from 'react-dom/client';\n${code}`;
    }
    return escapeInlineScript(code);
  }

  let capturedDefault = false;
  const namedFnDefault = /^([ \t]*)export\s+default\s+(async\s+)?function\s*(\*\s*)?([A-Za-z_$][\w$]*)/m;
  const namedClassDefault = /^([ \t]*)export\s+default\s+class\s+([A-Za-z_$][\w$]*)/m;
  const exprDefault = /^([ \t]*)export\s+default\s+/m;

  if (namedFnDefault.test(code)) {
    const match = code.match(namedFnDefault);
    const fnName = match?.[4];
    code = code.replace(namedFnDefault, '$1$2function $3$4');
    if (fnName) {
      code += `\nconst __TreksDefaultComponent = ${fnName};`;
      capturedDefault = true;
    }
  } else if (namedClassDefault.test(code)) {
    const match = code.match(namedClassDefault);
    const clsName = match?.[2];
    code = code.replace(namedClassDefault, '$1class $2');
    if (clsName) {
      code += `\nconst __TreksDefaultComponent = ${clsName};`;
      capturedDefault = true;
    }
  } else if (exprDefault.test(code)) {
    code = code.replace(exprDefault, '$1const __TreksDefaultComponent = ');
    capturedDefault = true;
  }

  let fallbackCandidateName: string | null = null;
  if (!capturedDefault) {
    const topLevelMatches = [
      ...code.matchAll(
        /(?:^|[;\n])[ \t]*(?:export\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Z][A-Za-z0-9_]*)\b/gm
      ),
    ];
    if (topLevelMatches.length > 0) {
      fallbackCandidateName = topLevelMatches[topLevelMatches.length - 1][1] ?? null;
    }
  }

  const fallbackTargetExpr = fallbackCandidateName
    ? `typeof App !== "undefined" ? App : typeof Main !== "undefined" ? Main : typeof ${fallbackCandidateName} !== "undefined" ? ${fallbackCandidateName} : null`
    : 'typeof App !== "undefined" ? App : typeof Main !== "undefined" ? Main : null';

  const mountBootstrap = `
import { createElement as __treksCreateElement } from 'react';
import { createRoot as __treksCreateRoot } from 'react-dom/client';
${code}
;(() => {
  try {
    const __treksTarget = ${
      capturedDefault
        ? 'typeof __TreksDefaultComponent !== "undefined" ? __TreksDefaultComponent : null'
        : fallbackTargetExpr
    };
    if (!__treksTarget) return;
    let __treksMountEl =
      document.getElementById('root') ||
      document.getElementById('app') ||
      document.querySelector('[data-react-root]');
    if (!__treksMountEl) {
      __treksMountEl = document.createElement('div');
      __treksMountEl.id = 'root';
      document.body.appendChild(__treksMountEl);
    }
    const __treksNode =
      typeof __treksTarget === 'function'
        ? __treksCreateElement(__treksTarget)
        : __treksTarget;
    __treksCreateRoot(__treksMountEl).render(__treksNode);
  } catch (err) {
    console.error(err && err.message ? err.message : String(err));
  }
})();
`;

  return escapeInlineScript(mountBootstrap);
}

export function buildCompiledScriptTags(
  ts: string,
  react: string,
  internalAttr = false
): {
  importMapTag: string;
  bodyScriptTags: string;
} {
  const attr = internalAttr ? ' data-treks-internal="true"' : '';
  const hasTs = ts.trim().length > 0;
  const hasReact = react.trim().length > 0;

  const tsResult = hasTs
    ? transpileUserScript(ts, 'ts')
    : {code: '', error: null};
  const reactResult = hasReact
    ? transpileUserScript(react, 'react')
    : {code: '', error: null};

  const needsImportMap =
    hasReact ||
    (hasTs &&
      /\b(?:import|export)\b/.test(ts));

  const importMapTag = needsImportMap
    ? `\n  <script type="importmap"${attr}>\n${RUNTIME_IMPORT_MAP}\n  </script>`
    : '';

  const chunks: string[] = [];

  if (hasReact) {
    const needsAppMount = /getElementById\(\s*['"]app['"]/.test(react);
    chunks.push(`  <script${attr}>
if (!document.getElementById('root') && document.body) {
  var __treksRoot = document.createElement('div');
  __treksRoot.id = 'root';
  document.body.appendChild(__treksRoot);
}${
      needsAppMount
        ? `
if (!document.getElementById('app') && document.body) {
  var __treksApp = document.createElement('div');
  __treksApp.id = 'app';
  document.body.appendChild(__treksApp);
}`
        : ''
    }
  </script>`);
  }

  if (hasTs) {
    if (tsResult.error) {
      chunks.push(`  <script${attr}>
console.error(${JSON.stringify(`Erro TypeScript: ${tsResult.error}`)});
  </script>`);
    } else if (tsResult.code.trim()) {
      chunks.push(`  <script type="module"${attr}>
${escapeInlineScript(tsResult.code)}
  </script>`);
    }
  }

  if (hasReact) {
    if (reactResult.error) {
      chunks.push(`  <script${attr}>
console.error(${JSON.stringify(`Erro React/TSX: ${reactResult.error}`)});
  </script>`);
    } else if (reactResult.code.trim()) {
      chunks.push(`  <script type="module"${attr}>
${buildReactModuleCode(reactResult.code)}
  </script>`);
    }
  }

  return {
    importMapTag,
    bodyScriptTags: chunks.length > 0 ? `\n${chunks.join('\n')}` : '',
  };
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
  const hideNativeCursor = Boolean(options?.hideNativeCursor);
  const ts = options?.ts ?? '';
  const react = options?.react ?? '';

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

  const safeJs = escapeInlineScript(resolved.js);
  const {importMapTag, bodyScriptTags} = buildCompiledScriptTags(ts, react, true);

  const bridgeScript = `
(function () {
  var RUN_ID = ${JSON.stringify(runId)};
  var HIDE_CURSOR = ${JSON.stringify(hideNativeCursor)};

  function syncCursorClass(enabled) {
    try {
      if (enabled) {
        document.documentElement.classList.add('treks-iframe-cursor');
      } else {
        document.documentElement.classList.remove('treks-iframe-cursor');
      }
    } catch (err) {}
  }
  syncCursorClass(HIDE_CURSOR);

  var lastTarget = null;
  var lastPointerX = 0;
  var lastPointerY = 0;
  var lastCursorMode = 'default';

  function resolveCursorMode(target) {
    try {
      var docEl = document.documentElement;
      if (!docEl || docEl.getAttribute('data-treks-visual-active') !== 'true') {
        return 'default';
      }
      if (docEl.getAttribute('data-treks-visual-dragging') === 'true') {
        return 'grabbing';
      }
      var el = target && target.nodeType === 1
        ? target
        : (target && target.parentElement ? target.parentElement : null);
      if (el && el.closest) {
        if (el.closest('[data-treks-visual-editing="true"]')) {
          return 'text';
        }
        if (el.closest('[data-treks-drag-handle="true"]') || el.closest('[data-treks-path]')) {
          return 'grab';
        }
      }
      return 'default';
    } catch (err) {
      return 'default';
    }
  }

  function postPointer(kind, clientX, clientY, target) {
    try {
      var mode = kind === 'leave' ? 'default' : resolveCursorMode(target);
      lastCursorMode = mode;
      window.parent.postMessage({
        source: 'traco-runner-pointer',
        runId: RUN_ID,
        event: kind,
        clientX: clientX,
        clientY: clientY,
        cursorMode: mode
      }, '*');
    } catch (err) {}
  }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    lastTarget = e.target;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    postPointer('move', e.clientX, e.clientY, e.target);
  }, { passive: true, capture: true });

  window.addEventListener('mousedown', function (e) {
    lastTarget = e.target;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    postPointer('down', e.clientX, e.clientY, e.target);
  }, { capture: true });

  window.addEventListener('mouseup', function (e) {
    lastTarget = e.target;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    postPointer('up', e.clientX, e.clientY, e.target);
  }, { capture: true });

  document.addEventListener('mouseleave', function () {
    lastTarget = null;
    postPointer('leave', 0, 0, null);
  });

  window.addEventListener('blur', function () {
    lastTarget = null;
    postPointer('leave', 0, 0, null);
  });

  if (typeof MutationObserver !== 'undefined') {
    var cursorStateObserver = new MutationObserver(function () {
      var nextMode = resolveCursorMode(lastTarget);
      if (nextMode !== lastCursorMode) {
        postPointer('cursor', lastPointerX, lastPointerY, lastTarget);
      }
    });
    cursorStateObserver.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: [
        'data-treks-visual-dragging',
        'data-treks-visual-active',
        'data-treks-visual-editing'
      ]
    });
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.source === 'treks-cursor-sync') {
      syncCursorClass(Boolean(data.hideNativeCursor));
    }
  });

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

  const classicJsTag = safeJs.trim()
    ? `\n  <script data-treks-internal="true">
try {
${safeJs}
} catch (err) {
  console.error(err && err.message ? err.message : String(err));
}
  </script>`
    : '';

  return `<!doctype html>
<html lang="pt-BR"${hideNativeCursor ? ' class="treks-iframe-cursor"' : ''}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${importMapTag}
  <style data-treks-internal="true">
@media (hover: hover) and (pointer: fine) {
  html.treks-iframe-cursor,
  html.treks-iframe-cursor * {
    cursor: none !important;
  }
}
  </style>
  <style>
${resolved.css}
  </style>
</head>
<body>
${resolved.html}
  <script data-treks-internal="true">${bridgeScript}</script>${classicJsTag}${bodyScriptTags}${visualEditScriptTag}
</body>
</html>`;
}

export function buildStandaloneHtml(
  title: string,
  html: string,
  css: string,
  js: string,
  portugueseMode = false,
  options?: StandaloneHtmlOptions
): string {
  const resolved = portugueseMode ? translatePortugueseCode(html, css, js) : {html, css, js};
  const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;') || 'Projeto Treks Code';
  const safeJs = escapeInlineScript(resolved.js);
  const {importMapTag, bodyScriptTags} = buildCompiledScriptTags(
    options?.ts ?? '',
    options?.react ?? '',
    false
  );
  const classicJsTag = safeJs.trim()
    ? `\n  <script>\n${safeJs}\n  </script>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>${importMapTag}
  <style>
${resolved.css}
  </style>
</head>
<body>
${resolved.html}${classicJsTag}${bodyScriptTags}
</body>
</html>
`;
}
