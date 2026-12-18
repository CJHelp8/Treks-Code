import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {GoogleGenAI} from '@google/genai';
import {transform as sucraseTransform} from 'sucrase';
import {beautifyCode} from './src/utils/beautify';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_CODE_LENGTH = 200_000;
const MAX_PROMPT_LENGTH = 8_000;
const MAX_USER_CREDITS = 500;
const MAX_ATTACHMENTS = 4;
const MAX_ATTACHMENT_BASE64_LENGTH = 8_500_000; // ~6.2 MB binary

type ServerWebTab = 'html' | 'css' | 'js' | 'ts' | 'react';
const ALL_SERVER_WEB_TABS: ServerWebTab[] = ['html', 'css', 'js', 'ts', 'react'];
const ALLOWED_WEB_TABS = new Set<ServerWebTab>(ALL_SERVER_WEB_TABS);

function formatServerCode(code: string, tab: ServerWebTab): string {
  const sliced = code.slice(0, MAX_CODE_LENGTH);
  if (!sliced.trim()) return '';
  try {
    return beautifyCode(sliced, tab).slice(0, MAX_CODE_LENGTH);
  } catch {
    return sliced;
  }
}
const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/weba',
  'video/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/opus',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

interface IncomingAttachment {
  kind: 'image' | 'audio';
  name: string;
  mimeType: string;
  dataBase64: string;
}

interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

type AiThinkingLevelInput = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';
type AiModelPreference = 'auto' | 'hydrogen' | 'lite';
type AiResolvedModelId = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

const TAB_HUMAN_LABELS: Record<ServerWebTab, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript (js)',
  ts: 'TypeScript (ts)',
  react: 'React (react)',
};

const TAB_STEP_LABELS: Record<ServerWebTab, string> = {
  html: 'Escrevendo estrutura em HTML...',
  css: 'Estilizando visual em CSS...',
  js: 'Implementando lógica em JavaScript...',
  ts: 'Escrevendo código tipado em TypeScript...',
  react: 'Construindo componentes em React...',
};

type InteractionThinkingLevel = 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';

function resolveThinkingLevelKey(raw: unknown): AiThinkingLevelInput {
  if (raw === 'LOW') return 'LOW';
  if (raw === 'MEDIUM') return 'MEDIUM';
  if (raw === 'XHIGH') return 'XHIGH';
  return 'HIGH';
}

function resolveModelPreference(raw: unknown): AiModelPreference {
  if (raw === 'hydrogen') return 'hydrogen';
  if (raw === 'lite') return 'lite';
  return 'auto';
}

function resolveInitialModel(
  pref: AiModelPreference,
  preferEconomical: boolean
): AiResolvedModelId {
  if (pref === 'lite') return 'gemini-3.5-flash-lite';
  if (pref === 'hydrogen') return 'gemini-4-hydrogen';
  if (preferEconomical || Date.now() < hydrogenCooldownUntil) {
    return 'gemini-3.5-flash-lite';
  }
  return 'gemini-4-hydrogen';
}

function getThinkingLevelForModel(
  key: AiThinkingLevelInput,
  model: AiResolvedModelId
): InteractionThinkingLevel {
  if (model === 'gemini-3.5-flash-lite') {
    if (key === 'LOW') return 'minimal';
    if (key === 'MEDIUM') return 'low';
    if (key === 'HIGH') return 'medium';
    return 'high';
  }
  if (key === 'LOW') return 'low';
  if (key === 'MEDIUM') return 'medium';
  if (key === 'XHIGH') return 'xhigh';
  return 'high';
}

function isQuotaOrRateError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('too_many_requests')
  );
}

function isFallbackableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('too_many_requests') ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('timeout') ||
    msg.includes('aborted')
  );
}

interface AiCodePayload {
  prompt?: unknown;
  allowEdits?: unknown;
  creditsRemaining?: unknown;
  useSearch?: unknown;
  thinkingLevel?: unknown;
  modelPreference?: unknown;
  codingInPortuguese?: unknown;
  keepCssInHtml?: unknown;
  projectTitle?: unknown;
  activeTab?: unknown;
  webTabs?: unknown;
  code?: unknown;
  history?: unknown;
  attachments?: unknown;
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface StructuredAiCodeResponse {
  reply: string;
  summary: string;
  shouldEdit: boolean;
  html?: string;
  css?: string;
  js?: string;
  ts?: string;
  react?: string;
  enableTabs?: ServerWebTab[];
  sources?: GroundingSource[];
  searchQueries?: string[];
  searchFallback?: boolean;
  modelUsed?: AiResolvedModelId;
  fallbackUsed?: boolean;
  creditsCharged?: number;
  agentActions?: string[];
}

function getGenAiClient(timeoutMs = 30_000): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeMimeType(rawMime: string): string {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  if (base === 'image/jpg') return 'image/jpeg';
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/opus') return 'audio/ogg';
  if (base === 'audio/weba' || base === 'video/webm') return 'audio/webm';
  return base;
}

function extractCodeFencesFromText(text: string): {
  html?: string;
  css?: string;
  js?: string;
  ts?: string;
  react?: string;
  strippedReply: string;
} {
  let html: string | undefined;
  let css: string | undefined;
  let js: string | undefined;
  let ts: string | undefined;
  let react: string | undefined;
  const fenceRegex = /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(text)) !== null) {
    const lang = (match[1] || '').trim().toLowerCase();
    const content = (match[2] || '').trim();
    if (!content) continue;
    if (lang === 'html' || lang === 'htm') {
      html = html ? `${html}\n${content}` : content;
    } else if (lang === 'css') {
      css = css ? `${css}\n${content}` : content;
    } else if (lang === 'js' || lang === 'javascript') {
      js = js ? `${js}\n${content}` : content;
    } else if (lang === 'ts' || lang === 'typescript') {
      ts = ts ? `${ts}\n${content}` : content;
    } else if (lang === 'tsx' || lang === 'jsx' || lang === 'react') {
      react = react ? `${react}\n${content}` : content;
    }
  }
  const strippedReply = text.replace(fenceRegex, '').trim();
  return {html, css, js, ts, react, strippedReply};
}

function parseJsonObjectCandidate(rawCandidate: string): Partial<StructuredAiCodeResponse> | null {
  try {
    const parsed = JSON.parse(rawCandidate) as Partial<StructuredAiCodeResponse>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseJsonResponse(rawText: string): StructuredAiCodeResponse | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return null;

  let parsed = parseJsonObjectCandidate(cleaned);
  if (!parsed) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parsed = parseJsonObjectCandidate(cleaned.slice(firstBrace, lastBrace + 1));
    }
  }

  if (!parsed) {
    const extracted = extractCodeFencesFromText(rawText);
    if (
      extracted.html ||
      extracted.css ||
      extracted.js ||
      extracted.ts ||
      extracted.react
    ) {
      return {
        reply:
          extracted.strippedReply ||
          'Gerei o código solicitado e apliquei nas abas do projeto.',
        summary: 'Código gerado a partir da sua solicitação.',
        shouldEdit: true,
        html: extracted.html?.slice(0, MAX_CODE_LENGTH),
        css: extracted.css?.slice(0, MAX_CODE_LENGTH),
        js: extracted.js?.slice(0, MAX_CODE_LENGTH),
        ts: extracted.ts?.slice(0, MAX_CODE_LENGTH),
        react: extracted.react?.slice(0, MAX_CODE_LENGTH),
      };
    }
    return null;
  }

  let html =
    typeof parsed.html === 'string'
      ? parsed.html.slice(0, MAX_CODE_LENGTH)
      : undefined;
  let css =
    typeof parsed.css === 'string'
      ? parsed.css.slice(0, MAX_CODE_LENGTH)
      : undefined;
  let js =
    typeof parsed.js === 'string'
      ? parsed.js.slice(0, MAX_CODE_LENGTH)
      : undefined;
  let ts =
    typeof parsed.ts === 'string'
      ? parsed.ts.slice(0, MAX_CODE_LENGTH)
      : undefined;
  let react =
    typeof parsed.react === 'string'
      ? parsed.react.slice(0, MAX_CODE_LENGTH)
      : undefined;

  let reply =
    typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : '';
  const summary =
    typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
  let shouldEdit = Boolean(parsed.shouldEdit);

  // Recover code blocks if the model embedded fences inside reply instead of JSON code fields
  if (
    reply &&
    (!html || !html.trim()) &&
    (!css || !css.trim()) &&
    (!js || !js.trim()) &&
    (!ts || !ts.trim()) &&
    (!react || !react.trim())
  ) {
    const fromReply = extractCodeFencesFromText(reply);
    if (
      fromReply.html ||
      fromReply.css ||
      fromReply.js ||
      fromReply.ts ||
      fromReply.react
    ) {
      if (fromReply.html) html = fromReply.html.slice(0, MAX_CODE_LENGTH);
      if (fromReply.css) css = fromReply.css.slice(0, MAX_CODE_LENGTH);
      if (fromReply.js) js = fromReply.js.slice(0, MAX_CODE_LENGTH);
      if (fromReply.ts) ts = fromReply.ts.slice(0, MAX_CODE_LENGTH);
      if (fromReply.react) react = fromReply.react.slice(0, MAX_CODE_LENGTH);
      if (fromReply.strippedReply) reply = fromReply.strippedReply;
      shouldEdit = true;
    }
  }

  const enableTabs = Array.isArray(parsed.enableTabs)
    ? parsed.enableTabs.filter(
        (tab): tab is ServerWebTab =>
          typeof tab === 'string' && ALLOWED_WEB_TABS.has(tab as ServerWebTab)
      )
    : undefined;

  return {
    reply: reply || 'Concluí a análise do seu pedido.',
    summary,
    shouldEdit,
    html,
    css,
    js,
    ts,
    react,
    enableTabs,
  };
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractGroundingFromInteraction(interaction: unknown): {
  sources: GroundingSource[];
  searchQueries: string[];
} {
  const resObj = interaction as {
    steps?: Array<{
      type?: string;
      arguments?: {queries?: unknown};
      content?: Array<{
        type?: string;
        annotations?: Array<{
          type?: string;
          url?: unknown;
          title?: unknown;
        }>;
      }>;
    }>;
  };

  const seenUris = new Set<string>();
  const sources: GroundingSource[] = [];
  const searchQueries: string[] = [];

  for (const step of resObj?.steps ?? []) {
    if (step?.type === 'google_search_call' && Array.isArray(step.arguments?.queries)) {
      for (const q of step.arguments.queries) {
        if (typeof q === 'string' && q.trim() && searchQueries.length < 4) {
          searchQueries.push(q.trim().slice(0, 120));
        }
      }
    } else if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type !== 'url_citation') continue;
            const rawUri = typeof ann.url === 'string' ? ann.url.trim() : '';
            if (!rawUri || !isSafeHttpUrl(rawUri) || seenUris.has(rawUri)) continue;
            seenUris.add(rawUri);
            const rawTitle =
              typeof ann.title === 'string' && ann.title.trim()
                ? ann.title.trim().slice(0, 120)
                : new URL(rawUri).hostname.replace(/^www\./, '');
            sources.push({title: rawTitle, uri: rawUri});
            if (sources.length >= 6) break;
          }
        }
        if (sources.length >= 6) break;
      }
    }
  }

  return {sources, searchQueries};
}

let searchQuotaCooldownUntil = 0;
let hydrogenCooldownUntil = 0;

function shouldTriggerGoogleSearch(prompt: string, allowEdits: boolean): boolean {
  const normalized = prompt.trim().toLowerCase();
  if (!normalized) return false;
  if (
    /\b(google|pesquis\w*|busc\w*|procur\w*|internet|web|online|atual\w*|hoje|recente\w*|novidade\w*|últim[ao]s?|vers[ãa]o|vers[õo]es|release\w*|lançamento\w*|documenta[çc][ãa]o|docs|cdn|biblioteca\w*|framework\w*|tailwind|bootstrap|react|typescript|tsx|framer-motion|motion|vue|three|gsap|chart|lucide|not[íi]cia\w*|preço\w*|2024|2025|2026|quem|quando|onde|quanto|qual\s+[ée])\b/i.test(
      normalized
    )
  ) {
    return true;
  }
  return !allowEdits && normalized.includes('?');
}

function isCodeCreationOrEditPrompt(prompt: string): boolean {
  const normalized = prompt.trim().toLowerCase();
  if (!normalized) return false;
  if (
    /\b(limp[ae]|retir[ae]|remov[ae]|apag[ae]|desfa[çz]a|esvazie|zere)\b/i.test(
      normalized
    )
  ) {
    return false;
  }
  return /\b(cri[ae]|fa[çc]a|faz|ger[ae]|mont[ae]|constru[aei]|desenvolv[ae]|escrev[ae]|cod[ae]|adicion[ae]|coloqu[ae]|mud[ae]|alter[ae]|estiliz[ae]|corrij[ae]|melhor[ae]|refa[çc]a|transform[ae]|landing\s*page|p[áa]gina|site|layout|formul[áa]rio|bot[ãa]o|menu|navbar|rodap[ée]|footer|header|card|tabela|galeria|carrossel|calculadora|jogo|dashboard|portf[óo]lio|react|typescript|tsx|componente|anima[çc][ãa]o|anima[çc][õo]es)\b/i.test(
    normalized
  );
}

function extractApiError(err: unknown): {status: number; message: string} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      message:
        'Chave da API Gemini inválida ou sem permissão. Verifique a configuração em Settings > Secrets.',
    };
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('too_many_requests') ||
    lower.includes('429')
  ) {
    return {
      status: 429,
      message:
        'Limite de requisições da IA atingido no momento. Aguarde alguns segundos e tente novamente.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Modelo de IA indisponível no momento.',
    };
  }

  if (lower.includes('400') || lower.includes('invalid_argument')) {
    return {
      status: 400,
      message:
        'Não foi possível processar o arquivo ou pedido enviado. Verifique o formato da imagem ou áudio.',
    };
  }

  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('deadline')
  ) {
    return {
      status: 503,
      message:
        'O serviço da IA está temporariamente sobrecarregado. Tente novamente em alguns segundos.',
    };
  }

  return {
    status: 500,
    message: 'Falha ao consultar a IA. Tente novamente em instantes.',
  };
}

type InteractionContentBlock =
  | {type: 'image'; mime_type: string; data: string}
  | {type: 'audio'; mime_type: string; data: string}
  | {type: 'text'; text: string};

function buildInteractionInput(
  attachments: IncomingAttachment[],
  text: string
): string | InteractionContentBlock[] {
  if (attachments.length === 0) {
    return text;
  }
  return [
    ...attachments.map((att) => ({
      type: att.kind,
      mime_type: att.mimeType,
      data: att.dataBase64,
    })),
    {type: 'text' as const, text},
  ];
}

interface ModelInteractionPayload {
  model: AiResolvedModelId;
  input: string | InteractionContentBlock[];
  system_instruction: string;
  generation_config: {thinking_level: InteractionThinkingLevel};
  response_format?: {
    type: 'text';
    mime_type: 'application/json';
    schema: {
      type: 'object';
      properties: Record<string, {type: 'string' | 'boolean'; description?: string}>;
      required: string[];
    };
  };
  tools?: Array<{type: 'google_search'}>;
  store: boolean;
}

async function createInteractionWithRetry(
  ai: GoogleGenAI,
  params: ModelInteractionPayload,
  allowRetry = true
) {
  const delays = allowRetry ? [800, 1600] : [];
  let lastErr: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await ai.interactions.create({...params, stream: false as const});
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('429') ||
        msg.includes('unavailable') ||
        msg.includes('timeout') ||
        msg.includes('aborted') ||
        msg.includes('econnreset');
      if (!isTransient || attempt === delays.length) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }

  throw lastErr;
}

const STREAM_CODE_KEYS = ['html', 'css', 'js', 'ts', 'react', 'reply'] as const;
type StreamCodeKey = (typeof STREAM_CODE_KEYS)[number];

function extractPartialJsonStrings(jsonBuffer: string): {
  values: Partial<Record<StreamCodeKey, string>>;
  activeField: StreamCodeKey | null;
} {
  const values: Partial<Record<StreamCodeKey, string>> = {};
  const targetSet = new Set<string>(STREAM_CODE_KEYS);
  let activeField: StreamCodeKey | null = null;

  let braceDepth = 0;
  let bracketDepth = 0;
  let currentKey: string | null = null;
  let expectingColon = false;
  let expectingValue = false;
  let i = 0;

  const readJsonString = (
    startIdx: number
  ): {text: string; closed: boolean; nextIdx: number} => {
    let out = '';
    let idx = startIdx + 1;
    while (idx < jsonBuffer.length) {
      const ch = jsonBuffer[idx];
      if (ch === '"') {
        return {text: out, closed: true, nextIdx: idx + 1};
      }
      if (ch === '\\') {
        if (idx + 1 >= jsonBuffer.length) {
          return {text: out, closed: false, nextIdx: jsonBuffer.length};
        }
        const esc = jsonBuffer[idx + 1];
        if (esc === 'n') {
          out += '\n';
          idx += 2;
        } else if (esc === 'r') {
          out += '\r';
          idx += 2;
        } else if (esc === 't') {
          out += '\t';
          idx += 2;
        } else if (esc === 'b') {
          out += '\b';
          idx += 2;
        } else if (esc === 'f') {
          out += '\f';
          idx += 2;
        } else if (esc === '"' || esc === '\\' || esc === '/') {
          out += esc;
          idx += 2;
        } else if (esc === 'u') {
          if (idx + 6 > jsonBuffer.length) {
            return {text: out, closed: false, nextIdx: jsonBuffer.length};
          }
          const hex = jsonBuffer.slice(idx + 2, idx + 6);
          const code = Number.parseInt(hex, 16);
          if (Number.isFinite(code)) {
            out += String.fromCharCode(code);
          }
          idx += 6;
        } else {
          out += esc;
          idx += 2;
        }
      } else {
        out += ch;
        idx += 1;
      }
    }
    return {text: out, closed: false, nextIdx: jsonBuffer.length};
  };

  while (i < jsonBuffer.length) {
    const ch = jsonBuffer[i];
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') {
      i += 1;
      continue;
    }

    if (ch === '{') {
      if (expectingValue) {
        expectingValue = false;
        currentKey = null;
      }
      braceDepth += 1;
      i += 1;
      continue;
    }

    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      expectingColon = false;
      expectingValue = false;
      currentKey = null;
      i += 1;
      continue;
    }

    if (ch === '[') {
      if (expectingValue) {
        expectingValue = false;
        currentKey = null;
      }
      bracketDepth += 1;
      i += 1;
      continue;
    }

    if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      i += 1;
      continue;
    }

    if (braceDepth === 1 && bracketDepth === 0) {
      if (ch === ':' && expectingColon) {
        expectingColon = false;
        expectingValue = true;
        i += 1;
        continue;
      }

      if (ch === ',' && !expectingValue && !expectingColon) {
        currentKey = null;
        i += 1;
        continue;
      }

      if (ch === '"') {
        const str = readJsonString(i);
        if (expectingValue && currentKey) {
          if (targetSet.has(currentKey)) {
            const keyTyped = currentKey as StreamCodeKey;
            values[keyTyped] = str.text;
            if (!str.closed) {
              activeField = keyTyped;
            }
          }
          if (str.closed) {
            expectingValue = false;
            currentKey = null;
          }
        } else if (str.closed && !expectingColon && !expectingValue) {
          currentKey = str.text;
          expectingColon = true;
        }
        i = str.nextIdx;
        continue;
      }

      if (expectingValue) {
        // Primitive value (true, false, null, number)
        while (
          i < jsonBuffer.length &&
          jsonBuffer[i] !== ',' &&
          jsonBuffer[i] !== '}' &&
          !/\s/.test(jsonBuffer[i])
        ) {
          i += 1;
        }
        expectingValue = false;
        currentKey = null;
        continue;
      }
    } else if (ch === '"') {
      const str = readJsonString(i);
      i = str.nextIdx;
      continue;
    }

    i += 1;
  }

  return {values, activeField};
}

const AI_RATE_WINDOW_MS = 60_000;
const AI_RATE_MAX_REQUESTS = 25;
const aiRateBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : Array.isArray(forwarded)
      ? forwarded[0]?.trim()
      : req.ip;
  return raw || 'unknown';
}

function checkAiRateLimit(ip: string): {allowed: boolean; retryAfterSec: number} {
  const now = Date.now();
  const windowStart = now - AI_RATE_WINDOW_MS;
  const existing = aiRateBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= AI_RATE_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + AI_RATE_WINDOW_MS - now) / 1000));
    aiRateBuckets.set(ip, recent);
    return {allowed: false, retryAfterSec};
  }

  recent.push(now);
  aiRateBuckets.set(ip, recent);
  if (aiRateBuckets.size > 2000) {
    for (const [key, timestamps] of aiRateBuckets.entries()) {
      const valid = timestamps.filter((ts) => ts > windowStart);
      if (valid.length === 0) {
        aiRateBuckets.delete(key);
      } else {
        aiRateBuckets.set(key, valid);
      }
      if (aiRateBuckets.size <= 1500) break;
    }
  }
  return {allowed: true, retryAfterSec: 0};
}

function resolvePublicBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
    } catch {
      // fallback to request host
    }
  }
  const rawHost = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost)
    ? rawHost
    : 'localhost:3000';
  const rawProto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const safeProto = rawProto === 'http' ? 'http' : 'https';
  return `${safeProto}://${safeHost}`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use(express.json({limit: '18mb'}));

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.type('text/plain; charset=utf-8').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  interface PreparedAiRequest {
    ai: GoogleGenAI;
    aiFastPrimary: GoogleGenAI;
    rawPrompt: string;
    promptCreditCost: number;
    allowEdits: boolean;
    isConversationMode: boolean;
    useSearch: boolean;
    thinkingLevelKey: AiThinkingLevelInput;
    modelPreference: AiModelPreference;
    primaryModel: AiResolvedModelId;
    activeTabs: ServerWebTab[];
    attachments: IncomingAttachment[];
    attachmentsCount: number;
    html: string;
    css: string;
    js: string;
    ts: string;
    react: string;
    systemInstruction: string;
    conversationSystemInstruction: string;
    agentSystemInstruction: string;
    promptText: string;
    interactionInput: string | InteractionContentBlock[];
    responseFormat: {
      type: 'text';
      mime_type: 'application/json';
      schema: {
        type: 'object';
        properties: Record<string, {type: 'string' | 'boolean'; description?: string}>;
        required: string[];
      };
    };
  }

  function getClientForAttempt(
    ctx: Pick<PreparedAiRequest, 'ai' | 'aiFastPrimary' | 'modelPreference'>,
    model: AiResolvedModelId
  ): GoogleGenAI {
    if (ctx.modelPreference === 'auto' && model === 'gemini-4-hydrogen') {
      return ctx.aiFastPrimary;
    }
    return ctx.ai;
  }

  function buildInteractionParams(
    ctx: PreparedAiRequest,
    model: AiResolvedModelId,
    options: {
      withSchema: boolean;
      withSearch?: boolean;
      inputOverride?: string | InteractionContentBlock[];
    }
  ) {
    const thinking_level = getThinkingLevelForModel(ctx.thinkingLevelKey, model);
    return {
      model,
      input: options.inputOverride ?? ctx.interactionInput,
      system_instruction: options.withSchema
        ? ctx.systemInstruction
        : ctx.conversationSystemInstruction,
      generation_config: {thinking_level},
      ...(options.withSchema ? {response_format: ctx.responseFormat} : {}),
      ...(options.withSearch ? {tools: [{type: 'google_search' as const}]} : {}),
      store: false,
    };
  }

  function prepareAiCodeRequest(req: Request, res: Response): PreparedAiRequest | null {
    const rate = checkAiRateLimit(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Muitas requisições seguidas para a IA. Aguarde ${rate.retryAfterSec}s e tente novamente.`,
      });
      return null;
    }

    const ai = getGenAiClient(45_000);
    const aiFastPrimary = getGenAiClient(15_000);
    if (!ai || !aiFastPrimary) {
      res.status(500).json({
        error:
          'Chave GEMINI_API_KEY não configurada no servidor. Adicione-a em Settings > Secrets.',
      });
      return null;
    }

    const body = (req.body ?? {}) as AiCodePayload;
    const rawPrompt =
      typeof body.prompt === 'string'
        ? body.prompt.trim().slice(0, MAX_PROMPT_LENGTH)
        : '';
    const allowEdits = body.allowEdits !== false;
    const isConversationMode = !allowEdits;
    const useSearch = false;
    const thinkingLevelKey = resolveThinkingLevelKey(body.thinkingLevel);
    const modelPreference = resolveModelPreference(body.modelPreference);
    const codingInPortuguese = Boolean(body.codingInPortuguese);
    const keepCssInHtml = Boolean(body.keepCssInHtml);
    const projectTitle =
      typeof body.projectTitle === 'string'
        ? body.projectTitle.trim().slice(0, 120) || 'Sem título'
        : 'Sem título';

    const webTabs = Array.isArray(body.webTabs)
      ? body.webTabs.filter(
          (tab): tab is ServerWebTab =>
            typeof tab === 'string' && ALLOWED_WEB_TABS.has(tab as ServerWebTab)
        )
      : [...ALL_SERVER_WEB_TABS];
    const openTabs: ServerWebTab[] =
      webTabs.length > 0 ? Array.from(new Set(webTabs)) : [...ALL_SERVER_WEB_TABS];
    const activeTabs: ServerWebTab[] = [...ALL_SERVER_WEB_TABS];
    const currentViewTab: ServerWebTab =
      typeof body.activeTab === 'string' &&
      ALLOWED_WEB_TABS.has(body.activeTab as ServerWebTab)
        ? (body.activeTab as ServerWebTab)
        : openTabs[0] ?? 'html';

    const codeObj =
      body.code && typeof body.code === 'object'
        ? (body.code as Record<string, unknown>)
        : {};
    const html =
      typeof codeObj.html === 'string'
        ? codeObj.html.slice(0, MAX_CODE_LENGTH)
        : '';
    const css =
      typeof codeObj.css === 'string'
        ? codeObj.css.slice(0, MAX_CODE_LENGTH)
        : '';
    const js =
      typeof codeObj.js === 'string'
        ? codeObj.js.slice(0, MAX_CODE_LENGTH)
        : '';
    const ts =
      typeof codeObj.ts === 'string'
        ? codeObj.ts.slice(0, MAX_CODE_LENGTH)
        : '';
    const react =
      typeof codeObj.react === 'string'
        ? codeObj.react.slice(0, MAX_CODE_LENGTH)
        : '';

    const rawAttachments = Array.isArray(body.attachments)
      ? body.attachments.slice(0, MAX_ATTACHMENTS)
      : [];
    const attachments: IncomingAttachment[] = [];

    for (const item of rawAttachments) {
      if (!item || typeof item !== 'object') {
        res.status(400).json({error: 'Anexo inválido.'});
        return null;
      }
      const record = item as Record<string, unknown>;
      const kind = record.kind;
      const mimeType = normalizeMimeType(
        typeof record.mimeType === 'string' ? record.mimeType : ''
      );
      const dataBase64 =
        typeof record.dataBase64 === 'string'
          ? record.dataBase64.replace(/\s+/g, '')
          : '';
      const name =
        typeof record.name === 'string'
          ? record.name.trim().slice(0, 120)
          : 'anexo';

      if (kind !== 'image' && kind !== 'audio') {
        res.status(400).json({error: 'Tipo de anexo não suportado.'});
        return null;
      }
      if (kind === 'image' && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({
          error: `Formato de imagem não suportado (${mimeType || 'desconhecido'}).`,
        });
        return null;
      }
      if (kind === 'audio' && !ALLOWED_AUDIO_MIMES.has(mimeType)) {
        res.status(400).json({
          error: `Formato de áudio não suportado (${mimeType || 'desconhecido'}).`,
        });
        return null;
      }
      if (
        !dataBase64 ||
        dataBase64.length > MAX_ATTACHMENT_BASE64_LENGTH ||
        !/^[A-Za-z0-9+/=]+$/.test(dataBase64)
      ) {
        res.status(400).json({
          error: `Arquivo "${name}" excede o tamanho permitido ou está corrompido.`,
        });
        return null;
      }
      attachments.push({kind, name, mimeType, dataBase64});
    }

    if (!rawPrompt && attachments.length === 0) {
      res.status(400).json({
        error: 'Envie uma instrução em texto, uma imagem ou um áudio.',
      });
      return null;
    }

    const promptCreditCost =
      rawPrompt.length > 0 ? rawPrompt.length : attachments.length > 0 ? 1 : 0;
    if (promptCreditCost > MAX_USER_CREDITS) {
      res.status(400).json({
        error: `Seu prompt tem ${promptCreditCost} caracteres e excede o limite de ${MAX_USER_CREDITS} créditos por conta.`,
      });
      return null;
    }

    if (typeof body.creditsRemaining === 'number' && Number.isFinite(body.creditsRemaining)) {
      const remaining = Math.floor(body.creditsRemaining);
      if (remaining <= 0) {
        res.status(402).json({
          error:
            'Seus 500 créditos acabaram. Eles são renovados automaticamente a cada 24 horas.',
        });
        return null;
      }
      if (promptCreditCost > remaining) {
        res.status(402).json({
          error: `Créditos insuficientes: este prompt consome ${promptCreditCost} créditos, mas você só tem ${remaining} restantes.`,
        });
        return null;
      }
    }

    const history: IncomingHistoryItem[] = Array.isArray(body.history)
      ? body.history
          .slice(-10)
          .filter(
            (entry): entry is IncomingHistoryItem =>
              Boolean(entry) &&
              typeof entry === 'object' &&
              (entry.role === 'user' || entry.role === 'assistant') &&
              typeof entry.text === 'string' &&
              entry.text.trim().length > 0
          )
          .map((entry) => ({
            role: entry.role,
            text: entry.text.trim().slice(0, 2000),
          }))
      : [];

    const historySection =
      history.length > 0
        ? [
            'HISTÓRICO RECENTE DA CONVERSA:',
            ...history.map(
              (item) =>
                `${item.role === 'user' ? 'Usuário' : 'Assistente'}: ${item.text}`
            ),
            '',
          ].join('\n')
        : '';

    const allTabsHumanList = activeTabs
      .map((tab) => TAB_HUMAN_LABELS[tab])
      .join(', ');
    const openTabsHumanList = openTabs
      .map((tab) => TAB_HUMAN_LABELS[tab])
      .join(', ');
    const activeTabsKeyList = activeTabs.map((t) => `"${t}"`).join(', ');

    const systemInstruction = [
      `Você é o Agente Scott (Treks AI), a inteligência artificial integrada do Treks Code.`,
      'Responda sempre em português do Brasil claro, direto e natural.',
      `ACESSO TOTAL ÀS LINGUAGENS: Você enxerga e pode programar/editar TODAS as 5 linguagens do projeto (${allTabsHumanList}), mesmo que o usuário esteja visualizando apenas uma aba específica agora (aba atual: ${TAB_HUMAN_LABELS[currentViewTab]}; abas abertas: ${openTabsHumanList}). Sempre que editar qualquer uma delas, o editor abrirá a aba automaticamente.`,
      'COMO COMBINAR AS LINGUAGENS PARA O SITE FUNCIONAR PERFEITAMENTE:',
      '- Use HTML + CSS + JavaScript (ou TypeScript) quando fizer sentido para páginas web clássicas, e use React + CSS (e HTML com <div id="root"></div> se necessário) quando criar interfaces/componentes em React ou quando o usuário pedir React — podendo combinar múltiplas linguagens sempre que for necessário.',
      '- REGRA DO REACT NO PREVIEW: O ambiente de React suporta TSX/JSX com React 19 e imports ESM de "react", "react-dom/client", "framer-motion", "motion/react" e "lucide-react", montando `export default function App()` automaticamente em `#root` (mesmo sem código na aba HTML). NUNCA escreva `import "./styles.css"` ou `import "./App.css"` dentro do React (coloque estilos na aba `css` ou inline, pois CSS global já é aplicado no preview!). Também NÃO dependa de classes Tailwind sem definir as regras na aba `css`.',
      '- Ao usar React para renderizar a interface principal, garanta que `export default function App()` retorne JSX visível e estilizado na aba `css` (ou inline), e não deixe scripts conflitantes em `js`/`ts` sobrescrevendo `#root`.',
      'Você enxerga todo o código atual do projeto e também pode analisar imagens (prints, layouts, rascunhos, erros visuais) e áudios (pedidos falados ou dúvidas em áudio).',
      codingInPortuguese
        ? 'ATENÇÃO: O modo "Codar em português" está ATIVO neste projeto (o editor aceita comandos em português nas linguagens web suportadas). Se o código atual já estiver escrito em português, preserve esse estilo; caso contrário, escreva código limpo compatível com o projeto.'
        : 'Escreva código limpo, moderno, acessível e responsivo utilizando as linguagens adequadas do projeto.',
      keepCssInHtml
        ? 'PREFERÊNCIA DO USUÁRIO — NÃO SEPARAR CSS DO HTML: Quando criar ou editar páginas HTML, mantenha TODO o CSS dentro de tags `<style>...</style>` diretamente na aba `html` — NÃO separe estilos automaticamente para a aba `css` (só edite a aba `css` se o usuário pedir explicitamente ou estiver trabalhando especificamente com React).'
        : '',
      'FORMATAÇÃO OBRIGATÓRIA DO CÓDIGO: Sempre escreva o código formatado e indentado em múltiplas linhas (2 espaços por nível, quebras de linha legíveis entre tags, regras CSS, declarações e blocos). NUNCA minifique nem coloque todo o código em uma única linha.',
      allowEdits
        ? `Quando o usuário pedir para criar, corrigir, melhorar, estilizar, remover ou recriar algo a partir de texto, imagem ou áudio, defina "shouldEdit": true e atualize as abas necessárias dentre (${activeTabsKeyList}) (para abas que não precisarem de alteração, repita exatamente o código atual recebido ou "" se estiver vazia). Se o usuário pedir para retirar/apagar alterações ou limpar o código, deixe as abas solicitadas vazias ("") — nunca coloque templates padrão como "<h1>Olá</h1>".`
        : `ATENÇÃO: O usuário desativou edições automáticas no momento. Defina "shouldEdit": false e preencha (${activeTabsKeyList}) com string vazia ""; apenas explique a resposta em "reply".`,
      `Se o usuário apenas fizer uma pergunta, pedir explicação ou revisão sem pedir alterações, defina "shouldEdit": false e deixe (${activeTabsKeyList}) como "".`,
      'No campo "reply", explique de forma objetiva o que foi visto (incluindo o que entendeu da imagem ou áudio, se houver) e o que foi feito no código. No campo "summary", escreva no máximo 1 frase curta resumindo a mudança (ou string vazia se não houve edição).',
    ]
      .filter(Boolean)
      .join('\n');

    const codeSections: string[] = [
      '=== CÓDIGO ATUAL HTML ===',
      html || '(vazio)',
      '',
      '=== CÓDIGO ATUAL CSS ===',
      css || '(vazio)',
      '',
      '=== CÓDIGO ATUAL JS ===',
      js || '(vazio)',
      '',
      '=== CÓDIGO ATUAL TYPESCRIPT (TS) ===',
      ts || '(vazio)',
      '',
      '=== CÓDIGO ATUAL REACT (TSX) ===',
      react || '(vazio)',
      '',
    ];

    const promptText = [
      `PROJETO: ${projectTitle}`,
      `ABA EM FOCO AGORA NO EDITOR: ${currentViewTab} (abas abertas: ${openTabs.join(', ')})`,
      `LINGUAGENS EDITÁVEIS PELO AGENTE: ${activeTabs.join(', ')}`,
      `EDIÇÃO DIRETA NO CÓDIGO PERMITIDA: ${allowEdits ? 'sim' : 'não'}`,
      '',
      ...codeSections,
      historySection,
      '=== PEDIDO DO USUÁRIO ===',
      rawPrompt ||
        (attachments.some((a) => a.kind === 'audio')
          ? 'Ouça o áudio enviado e execute apenas o que foi pedido nele (se não houver fala audível, avise com shouldEdit: false).'
          : 'Analise a imagem enviada e ajude ou implemente no código conforme o visual mostrado.'),
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    const interactionInput = buildInteractionInput(attachments, promptText);

    const allTabDescriptions: Record<ServerWebTab, string> = {
      html: 'Código HTML completo após a edição (ou código atual / "" se não alterado).',
      css: 'Código CSS completo após a edição (sempre incluir os estilos quando houver classes/elementos em HTML ou React; ou código atual / "" se não alterado).',
      js: 'Código JavaScript completo após a edição (ou código atual / "" se não alterado).',
      ts: 'Código TypeScript completo após a edição (ou código atual / "" se não alterado).',
      react:
        'Código React/TSX completo após a edição (com export default function App e sem imports de .css locais; ou código atual / "" se não alterado).',
    };

    const schemaProperties: Record<string, {type: 'string' | 'boolean'; description: string}> = {
      shouldEdit: {
        type: 'boolean',
        description:
          'True somente quando há alteração ou criação de código para aplicar nas linguagens do projeto.',
      },
    };
    const requiredFields: string[] = ['shouldEdit'];

    for (const tab of activeTabs) {
      schemaProperties[tab] = {
        type: 'string',
        description: allTabDescriptions[tab],
      };
      requiredFields.push(tab);
    }

    schemaProperties.reply = {
      type: 'string',
      description: 'Resposta objetiva ao usuário em português do Brasil.',
    };
    schemaProperties.summary = {
      type: 'string',
      description:
        'Resumo curto em 1 linha das alterações aplicadas, ou vazio se não houve edição.',
    };
    requiredFields.push('reply', 'summary');

    const conversationSystemInstruction = [
      'Você é o Scott, o assistente inteligente e amigável integrado ao editor Treks Code.',
      'Converse de forma natural, clara, prestativa e humana em português do Brasil.',
      `Você enxerga todas as linguagens do projeto (${allTabsHumanList}; aba em foco: ${TAB_HUMAN_LABELS[currentViewTab]}) e também pode analisar imagens e áudios enviados.`,
      'Você está no modo Conversa: responda diretamente em texto natural (com blocos de código Markdown quando útil para explicar ou exemplificar), sem alterar as abas do editor.',
      useSearch
        ? 'Quando o usuário perguntar sobre assuntos atuais, novidades, bibliotecas ou fatos da web, use a Pesquisa Google.'
        : 'Responda com base no contexto da conversa, do código e do seu conhecimento.',
      'Se o usuário apenas bater papo, tirar dúvidas ou pedir ideias, responda de forma leve e objetiva.',
    ].join('\n');

    const agentSystemInstruction = [
      'Você é o Agente Scott, um agente autônomo de engenharia de software integrado ao Treks Code.',
      'Responda sempre em português do Brasil claro, direto e natural.',
      `ACESSO TOTAL A TODAS AS LINGUAGENS: Você vê e pode editar TODAS as 5 linguagens do projeto (${allTabsHumanList}), mesmo que o usuário esteja em outra aba agora (aba em foco: ${TAB_HUMAN_LABELS[currentViewTab]}; abas visíveis no momento: ${openTabsHumanList}). Sempre que precisar de HTML, CSS, JavaScript, TypeScript ou React — juntos ou separados — chame \`patch_project_tab\` para cada aba necessária (qualquer aba editada será aberta automaticamente para o usuário).`,
      'REGRAS IMPORTANTES PARA O SITE RENDERIZAR VISIVELMENTE:',
      '- Quando trabalhar em **React** (`react`), exporte `export default function App()` retornando JSX completo, e coloque a estilização na aba `css` (ou inline styles). NUNCA escreva `import "./App.css"` ou `import "./styles.css"` dentro do arquivo React, pois imports CSS locais quebram módulos no navegador e deixam o site em branco; também NÃO use classes Tailwind sem defini-las no `css`.',
      '- Se o projeto usa React como interface principal e a aba `html` está vazia ou tinha apenas estrutura antiga, mantenha `html` limpo (ou `<div id="root"></div>`) e garanta que `css` contenha estilos visuais reais e responsivos para os elementos renderizados pelo React.',
      '- Se o usuário estiver na aba HTML (ou pedir site em HTML/CSS/JS/TS ou React), você tem liberdade total para programar em HTML, CSS, JS, TS e/ou React conforme o melhor resultado visual e funcional.',
      codingInPortuguese
        ? 'MODO PORTUGUÊS ATIVO: Se o código existente usar tags/comandos em português, preserve esse padrão.'
        : 'Escreva código limpo, moderno, responsivo e acessível.',
      keepCssInHtml
        ? 'PREFERÊNCIA DO USUÁRIO — NÃO SEPARAR CSS DO HTML: Quando criar ou editar código HTML, mantenha TODO o CSS dentro de `<style>...</style>` diretamente na aba `html` — NÃO chame `patch_project_tab` na aba `css` para separar estilos automaticamente (só use a aba `css` se o usuário pedir explicitamente ou se estiver trabalhando especificamente com React).'
        : '',
      'FORMATAÇÃO OBRIGATÓRIA: Sempre escreva código perfeitamente formatado e indentado em múltiplas linhas (2 espaços por nível, quebras de linha claras após chaves, ponto e vírgula e tags). NUNCA gere ou retorne código minificado em uma linha só.',
      'FERRAMENTAS DE AGENTE:',
      '- Use `inspect_project_code` (com `tab: "all"` ou nome da aba) quando precisar revisar detalhadamente o código de HTML, CSS, JS, TS e React.',
      '- Use `audit_code_quality` para verificar sintaxe (HTML/CSS/JS/TS/React) e acessibilidade antes de concluir edições.',
      '- Use `check_preview_consistency` para confirmar integração entre HTML, CSS, JS/TS e React.',
      allowEdits
        ? `- MODO EDITAR CÓDIGO ATIVO: Sempre que o usuário pedir para criar, editar, corrigir, estilizar, adicionar ou apagar código, chame \`patch_project_tab\` para TODAS as abas que precisar atualizar (${activeTabsKeyList}). Depois de editar, execute \`audit_code_quality\` ou \`check_preview_consistency\` e responda objetivamente explicando o que foi feito em cada linguagem (sem repetir blocos gigantes de código na resposta).`
        : '- MODO CONVERSAR ATIVO: Edição de abas bloqueada (`patch_project_tab` indisponível). Você pode usar `inspect_project_code`, `audit_code_quality` e `check_preview_consistency` para analisar e responder dúvidas com precisão sem alterar o editor.',
    ]
      .filter(Boolean)
      .join('\n');

    const preferEconomical =
      isConversationMode ||
      (!isCodeCreationOrEditPrompt(rawPrompt) && attachments.length === 0);
    const primaryModel = resolveInitialModel(modelPreference, preferEconomical);

    const responseFormat = {
      type: 'text' as const,
      mime_type: 'application/json' as const,
      schema: {
        type: 'object' as const,
        properties: schemaProperties,
        required: requiredFields,
      },
    };

    return {
      ai,
      aiFastPrimary,
      rawPrompt,
      promptCreditCost,
      allowEdits,
      isConversationMode,
      useSearch,
      thinkingLevelKey,
      modelPreference,
      primaryModel,
      activeTabs,
      attachments,
      attachmentsCount: attachments.length,
      html,
      css,
      js,
      ts,
      react,
      systemInstruction,
      conversationSystemInstruction,
      agentSystemInstruction,
      promptText,
      interactionInput,
      responseFormat,
    };
  }

  function normalizeParsedEdit(
    candidate: StructuredAiCodeResponse | null,
    ctx: Pick<
      PreparedAiRequest,
      'allowEdits' | 'activeTabs' | 'html' | 'css' | 'js' | 'ts' | 'react'
    >
  ): StructuredAiCodeResponse | null {
    if (!candidate) return null;
    const copy: StructuredAiCodeResponse = {...candidate};
    delete copy.enableTabs;

    const allowedSet = new Set<ServerWebTab>(ctx.activeTabs);
    if (!allowedSet.has('html')) delete copy.html;
    if (!allowedSet.has('css')) delete copy.css;
    if (!allowedSet.has('js')) delete copy.js;
    if (!allowedSet.has('ts')) delete copy.ts;
    if (!allowedSet.has('react')) delete copy.react;

    if (!ctx.allowEdits) {
      copy.shouldEdit = false;
      delete copy.html;
      delete copy.css;
      delete copy.js;
      delete copy.ts;
      delete copy.react;
      return copy;
    }

    if (typeof copy.html === 'string') copy.html = formatServerCode(copy.html, 'html');
    if (typeof copy.css === 'string') copy.css = formatServerCode(copy.css, 'css');
    if (typeof copy.js === 'string') copy.js = formatServerCode(copy.js, 'js');
    if (typeof copy.ts === 'string') copy.ts = formatServerCode(copy.ts, 'ts');
    if (typeof copy.react === 'string') copy.react = formatServerCode(copy.react, 'react');

    if (typeof copy.html === 'string' && copy.html === ctx.html) {
      delete copy.html;
    }
    if (typeof copy.css === 'string' && copy.css === ctx.css) {
      delete copy.css;
    }
    if (typeof copy.js === 'string' && copy.js === ctx.js) {
      delete copy.js;
    }
    if (typeof copy.ts === 'string' && copy.ts === ctx.ts) {
      delete copy.ts;
    }
    if (typeof copy.react === 'string' && copy.react === ctx.react) {
      delete copy.react;
    }

    const hasActualDiff =
      copy.html !== undefined ||
      copy.css !== undefined ||
      copy.js !== undefined ||
      copy.ts !== undefined ||
      copy.react !== undefined;

    if (hasActualDiff && !copy.shouldEdit) {
      copy.shouldEdit = true;
    }
    if (!hasActualDiff) {
      copy.shouldEdit = false;
    } else {
      const enabled: ServerWebTab[] = [];
      for (const tab of ALL_SERVER_WEB_TABS) {
        if (copy[tab] !== undefined) enabled.push(tab);
      }
      if (enabled.length > 0) copy.enableTabs = enabled;
    }
    return copy;
  }

  function buildAgentTools(allowEdits: boolean, activeTabs: ServerWebTab[]) {
    const tabEnumText = activeTabs.join(', ');
    const tools: Array<Record<string, unknown>> = [
      {
        type: 'function',
        name: 'inspect_project_code',
        description: `Lê o código atual de uma aba específica (${tabEnumText}) ou de todas ('all') com contagem de linhas e caracteres.`,
        parameters: {
          type: 'object',
          properties: {
            tab: {
              type: 'string',
              description: `Aba para inspecionar: 'all' ou uma das abas abertas (${tabEnumText}).`,
            },
          },
          required: ['tab'],
        },
      },
      {
        type: 'function',
        name: 'audit_code_quality',
        description:
          'Executa análise estática real no código atual do workspace (sintaxe JS/TS/React via compilador e verificação de tags HTML / seletores CSS).',
        parameters: {
          type: 'object',
          properties: {
            focus: {
              type: 'string',
              description: "Escopo da auditoria: 'all', 'syntax', 'consistency' ou 'accessibility'.",
            },
          },
          required: ['focus'],
        },
      },
      {
        type: 'function',
        name: 'check_preview_consistency',
        description:
          'Verifica integração entre HTML, CSS e scripts (IDs referenciados em JS/TS/React, classes usadas no CSS e ponto de montagem #root em React).',
        parameters: {
          type: 'object',
          properties: {},
        },
      },
    ];

    if (allowEdits) {
      tools.push({
        type: 'function',
        name: 'patch_project_tab',
        description: `Escreve ou atualiza o código completo e bem formatado (múltiplas linhas indentadas, nunca em uma linha só) de uma das abas disponíveis (${tabEnumText}) no editor do usuário.`,
        parameters: {
          type: 'object',
          properties: {
            tab: {
              type: 'string',
              description: `Nome exato da aba aberta (${tabEnumText}).`,
            },
            code: {
              type: 'string',
              description: 'Código completo atualizado e formatado em múltiplas linhas para a aba informada.',
            },
            summary: {
              type: 'string',
              description: 'Resumo curto em 1 frase do que foi alterado nesta aba.',
            },
          },
          required: ['tab', 'code', 'summary'],
        },
      });
    }

    return tools;
  }

  function auditWorkspaceSyntaxAndQuality(
    workspace: Record<ServerWebTab, string>,
    activeTabs: ServerWebTab[]
  ) {
    const issues: string[] = [];
    const activeSet = new Set(activeTabs);

    if (activeSet.has('html') && workspace.html.trim()) {
      const htmlLower = workspace.html.toLowerCase();
      if (htmlLower.includes('<img') && !/alt\s*=/.test(htmlLower)) {
        issues.push('HTML: há <img> sem atributo alt para acessibilidade.');
      }
      const openDivs = (htmlLower.match(/<div\b/g) || []).length;
      const closeDivs = (htmlLower.match(/<\/div>/g) || []).length;
      if (openDivs !== closeDivs) {
        issues.push(`HTML: contagem de <div> (${openDivs}) difere de </div> (${closeDivs}).`);
      }
    }

    if (activeSet.has('css') && workspace.css.trim()) {
      const openBraces = (workspace.css.match(/\{/g) || []).length;
      const closeBraces = (workspace.css.match(/\}/g) || []).length;
      if (openBraces !== closeBraces) {
        issues.push(`CSS: chaves desbalanceadas (${openBraces} "{" vs ${closeBraces} "}").`);
      }
    }

    if (activeSet.has('js') && workspace.js.trim()) {
      try {
        sucraseTransform(workspace.js, {transforms: ['jsx']});
      } catch (err) {
        issues.push(
          `JS: erro de sintaxe (${err instanceof Error ? err.message : String(err)}).`
        );
      }
    }

    if (activeSet.has('ts') && workspace.ts.trim()) {
      try {
        sucraseTransform(workspace.ts, {transforms: ['typescript']});
      } catch (err) {
        issues.push(
          `TS: erro de sintaxe (${err instanceof Error ? err.message : String(err)}).`
        );
      }
    }

    if (activeSet.has('react') && workspace.react.trim()) {
      try {
        sucraseTransform(workspace.react, {transforms: ['typescript', 'jsx']});
      } catch (err) {
        issues.push(
          `React/TSX: erro de sintaxe (${err instanceof Error ? err.message : String(err)}).`
        );
      }
    }

    return {
      ok: issues.length === 0,
      issuesCount: issues.length,
      issues,
    };
  }

  function inspectPreviewConsistency(
    workspace: Record<ServerWebTab, string>,
    activeTabs: ServerWebTab[]
  ) {
    const activeSet = new Set(activeTabs);
    const htmlIds = new Set<string>();
    const htmlClasses = new Set<string>();

    if (activeSet.has('html')) {
      for (const m of workspace.html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)) {
        if (m[1]) htmlIds.add(m[1]);
      }
      for (const m of workspace.html.matchAll(/\bclass\s*=\s*["']([^"']+)["']/g)) {
        if (m[1]) {
          for (const cls of m[1].split(/\s+/)) {
            if (cls.trim()) htmlClasses.add(cls.trim());
          }
        }
      }
    }

    const warnings: string[] = [];
    const scriptSource = [
      activeSet.has('js') ? workspace.js : '',
      activeSet.has('ts') ? workspace.ts : '',
    ].join('\n');

    if (activeSet.has('html') && scriptSource.trim()) {
      for (const m of scriptSource.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)) {
        const targetId = m[1];
        if (targetId && !htmlIds.has(targetId) && !htmlIds.has('root')) {
          warnings.push(`ID "${targetId}" referenciado em script não foi encontrado no HTML atual.`);
        }
      }
    }

    if (activeSet.has('react') && workspace.react.trim()) {
      const hasDefaultApp =
        /export\s+default\s+function\s+App|function\s+App\s*\(/.test(workspace.react);
      if (!hasDefaultApp) {
        warnings.push('React: defina `export default function App()` para montagem automática no preview.');
      }
    }

    return {
      htmlIdCount: htmlIds.size,
      htmlClassCount: htmlClasses.size,
      warnings,
      consistent: warnings.length === 0,
    };
  }

  async function runScottAgent(
    ctx: PreparedAiRequest,
    hooks?: {
      isAborted?: () => boolean;
      onStatus?: (id: string, label: string) => void;
      onCodeDelta?: (tab: ServerWebTab, code: string) => void;
      onReplyDelta?: (reply: string) => void;
    }
  ): Promise<StructuredAiCodeResponse> {
    const workspace: Record<ServerWebTab, string> = {
      html: ctx.html,
      css: ctx.css,
      js: ctx.js,
      ts: ctx.ts,
      react: ctx.react,
    };
    const initialWorkspace = {...workspace};
    const activeTabsSet = new Set<ServerWebTab>(ctx.activeTabs);
    const tools = buildAgentTools(ctx.allowEdits, ctx.activeTabs);
    const agentActions: string[] = [];
    const patchSummaries: string[] = [];

    let activeModel: AiResolvedModelId = ctx.primaryModel;
    let fallbackUsed = false;

    const initialBlocks: InteractionContentBlock[] = [
      ...ctx.attachments.map((att) => ({
        type: att.kind,
        mime_type: att.mimeType,
        data: att.dataBase64,
      })),
      {type: 'text', text: ctx.promptText},
    ];

    const conversationHistory: Array<Record<string, unknown>> = [
      {type: 'user_input', content: initialBlocks},
    ];

    const invokeAgentTurn = async (
      turnInput: Array<Record<string, unknown>>,
      withTools: boolean
    ) => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const client = getClientForAttempt(ctx, activeModel);
          const thinking_level = getThinkingLevelForModel(ctx.thinkingLevelKey, activeModel);
          return await client.interactions.create({
            model: activeModel,
            input: turnInput as never,
            system_instruction: ctx.agentSystemInstruction,
            generation_config: {thinking_level},
            ...(withTools ? {tools: tools as never} : {}),
            store: false,
            stream: false as const,
          });
        } catch (err) {
          if (
            attempt < 2 &&
            ctx.modelPreference === 'auto' &&
            activeModel === 'gemini-4-hydrogen' &&
            isFallbackableModelError(err)
          ) {
            hydrogenCooldownUntil = Date.now() + 120_000;
            activeModel = 'gemini-3.5-flash-lite';
            fallbackUsed = true;
            hooks?.onStatus?.(
              'fallback',
              'Hydrogen ocupado — alternando automaticamente para Flash Lite...'
            );
            continue;
          }
          if (attempt < 2 && isFallbackableModelError(err)) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            continue;
          }
          throw err;
        }
      }
      throw new Error('Falha ao executar turno do Agente Scott.');
    };

    type AgentStep = {
      type?: string;
      id?: string;
      name?: string;
      arguments?: Record<string, unknown>;
      content?: Array<{type?: string; text?: string}>;
    };

    let finalReplyText = '';
    const MAX_AGENT_TURNS = 5;

    for (let turn = 0; turn < MAX_AGENT_TURNS; turn += 1) {
      if (hooks?.isAborted?.()) break;

      if (turn === 0) {
        hooks?.onStatus?.(
          'agent-plan',
          ctx.isConversationMode
            ? 'Agente Scott analisando contexto e projeto...'
            : 'Agente Scott planejando ações e ferramentas...'
        );
      }

      const interaction = await invokeAgentTurn(conversationHistory, true);
      if (hooks?.isAborted?.()) break;

      const steps = ((interaction as {steps?: AgentStep[]}).steps ?? []) as AgentStep[];
      const functionCalls: AgentStep[] = [];
      let thoughtEmittedThisTurn = false;

      for (const step of steps) {
        if (step.type === 'thought' && !thoughtEmittedThisTurn) {
          thoughtEmittedThisTurn = true;
          const rawThought = (step.content ?? [])
            .map((c) => (typeof c.text === 'string' ? c.text : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          const shortThought = rawThought
            ? `Scott pensando: ${rawThought.slice(0, 72)}${rawThought.length > 72 ? '…' : ''}`
            : 'Agente Scott avaliando próximos passos...';
          hooks?.onStatus?.(`thought-${turn}`, shortThought);
        } else if (step.type === 'function_call') {
          functionCalls.push(step);
        }
      }

      if (functionCalls.length === 0) {
        finalReplyText = (interaction.output_text ?? '').trim();
        break;
      }

      const functionResults: Array<Record<string, unknown>> = [];

      for (let idx = 0; idx < functionCalls.length; idx += 1) {
        const call = functionCalls[idx];
        const callName = call.name || '';
        const args = (call.arguments ?? {}) as Record<string, unknown>;
        let toolOutput: unknown = {error: 'Ferramenta desconhecida.'};

        if (callName === 'inspect_project_code') {
          const requested = typeof args.tab === 'string' ? args.tab.toLowerCase() : 'all';
          hooks?.onStatus?.(
            `inspect-${turn}-${idx}`,
            requested === 'all'
              ? 'Agente Scott: inspecionando todas as abas abertas...'
              : `Agente Scott: lendo código ${requested.toUpperCase()}...`
          );
          if (!agentActions.includes('Inspecionou código')) {
            agentActions.push('Inspecionou código');
          }

          if (requested === 'all' || !activeTabsSet.has(requested as ServerWebTab)) {
            const snapshot: Record<string, {lines: number; chars: number; code: string}> = {};
            for (const t of ctx.activeTabs) {
              const code = workspace[t];
              snapshot[t] = {
                lines: code ? code.split('\n').length : 0,
                chars: code.length,
                code,
              };
            }
            toolOutput = {activeTabs: ctx.activeTabs, files: snapshot};
          } else {
            const tabKey = requested as ServerWebTab;
            const code = workspace[tabKey];
            toolOutput = {
              tab: tabKey,
              lines: code ? code.split('\n').length : 0,
              chars: code.length,
              code,
            };
          }
        } else if (callName === 'audit_code_quality') {
          hooks?.onStatus?.(
            `audit-${turn}-${idx}`,
            'Agente Scott: auditando sintaxe e acessibilidade...'
          );
          if (!agentActions.includes('Auditou código')) {
            agentActions.push('Auditou código');
          }
          toolOutput = auditWorkspaceSyntaxAndQuality(workspace, ctx.activeTabs);
        } else if (callName === 'check_preview_consistency') {
          hooks?.onStatus?.(
            `check-${turn}-${idx}`,
            'Agente Scott: verificando consistência HTML/CSS/JS...'
          );
          if (!agentActions.includes('Validou integração')) {
            agentActions.push('Validou integração');
          }
          toolOutput = inspectPreviewConsistency(workspace, ctx.activeTabs);
        } else if (callName === 'patch_project_tab') {
          const targetTabRaw = typeof args.tab === 'string' ? args.tab.toLowerCase() : '';
          const nextCode =
            typeof args.code === 'string' ? args.code.slice(0, MAX_CODE_LENGTH) : '';
          const summaryText =
            typeof args.summary === 'string' ? args.summary.trim().slice(0, 140) : '';

          if (!ctx.allowEdits) {
            toolOutput = {
              applied: false,
              error: 'Edição desativada no modo Conversar.',
            };
          } else if (!activeTabsSet.has(targetTabRaw as ServerWebTab)) {
            toolOutput = {
              applied: false,
              error: `Aba "${targetTabRaw}" não está disponível neste projeto (${ctx.activeTabs.join(', ')}).`,
            };
          } else {
            const targetTab = targetTabRaw as ServerWebTab;
            const formattedCode = formatServerCode(nextCode, targetTab);
            workspace[targetTab] = formattedCode;
            hooks?.onStatus?.(`code-${targetTab}`, TAB_STEP_LABELS[targetTab]);
            hooks?.onCodeDelta?.(targetTab, formattedCode);
            const editLabel = `Editou ${targetTab.toUpperCase()}`;
            if (!agentActions.includes(editLabel)) {
              agentActions.push(editLabel);
            }
            if (summaryText) {
              patchSummaries.push(summaryText);
            }
            toolOutput = {
              applied: true,
              tab: targetTab,
              lines: nextCode ? nextCode.split('\n').length : 0,
              chars: nextCode.length,
            };
          }
        }

        functionResults.push({
          type: 'function_result',
          call_id: call.id,
          name: callName,
          result: JSON.stringify(toolOutput),
        });
      }

      conversationHistory.push(
        ...(steps as Array<Record<string, unknown>>),
        ...functionResults
      );

      if (turn === MAX_AGENT_TURNS - 1) {
        hooks?.onStatus?.('reply', 'Agente Scott: finalizando resumo das ações...');
        const wrapInteraction = await invokeAgentTurn(
          [
            ...conversationHistory,
            {
              type: 'user_input',
              content: [
                {
                  type: 'text',
                  text: 'Apresente agora ao usuário um resumo objetivo em português do Brasil do que foi feito.',
                },
              ],
            },
          ],
          false
        );
        finalReplyText = (wrapInteraction.output_text ?? '').trim();
      }
    }

    if (hooks?.isAborted?.()) {
      return {
        reply: 'Atividade interrompida.',
        summary: '',
        shouldEdit: false,
        modelUsed: activeModel,
        fallbackUsed,
        creditsCharged: ctx.promptCreditCost,
        agentActions,
      };
    }

    // Recover fenced code blocks if the agent replied with code fences instead of calling patch_project_tab
    let hasPatchDiff = ctx.activeTabs.some((t) => workspace[t] !== initialWorkspace[t]);
    if (ctx.allowEdits && !hasPatchDiff && finalReplyText) {
      const fenced = extractCodeFencesFromText(finalReplyText);
      if (fenced.html && activeTabsSet.has('html')) {
        workspace.html = formatServerCode(fenced.html, 'html');
        hooks?.onCodeDelta?.('html', workspace.html);
      }
      if (fenced.css && activeTabsSet.has('css')) {
        workspace.css = formatServerCode(fenced.css, 'css');
        hooks?.onCodeDelta?.('css', workspace.css);
      }
      if (fenced.js && activeTabsSet.has('js')) {
        workspace.js = formatServerCode(fenced.js, 'js');
        hooks?.onCodeDelta?.('js', workspace.js);
      }
      if (fenced.ts && activeTabsSet.has('ts')) {
        workspace.ts = formatServerCode(fenced.ts, 'ts');
        hooks?.onCodeDelta?.('ts', workspace.ts);
      }
      if (fenced.react && activeTabsSet.has('react')) {
        workspace.react = formatServerCode(fenced.react, 'react');
        hooks?.onCodeDelta?.('react', workspace.react);
      }
      hasPatchDiff = ctx.activeTabs.some((t) => workspace[t] !== initialWorkspace[t]);
      if (hasPatchDiff && fenced.strippedReply) {
        finalReplyText = fenced.strippedReply;
      }
    }

    // Safety net: if user explicitly asked to create/edit code and no tool patched yet, run structured schema fallback once
    const creationPrompt = isCodeCreationOrEditPrompt(ctx.rawPrompt);
    if (ctx.allowEdits && creationPrompt && !hasPatchDiff) {
      hooks?.onStatus?.('retry', 'Agente Scott: consolidando alterações nas abas...');
      const availableTabsHint = ctx.activeTabs.map((t) => `"${t}"`).join(', ');
      const retryInput = buildInteractionInput(
        ctx.attachments,
        `${ctx.promptText}\n\nATENÇÃO OBRIGATÓRIA: O usuário pediu para criar ou modificar código. Retorne JSON válido com "shouldEdit": true e escreva o código completo, bem formatado em múltiplas linhas e funcional apenas dentro das linguagens disponíveis (${availableTabsHint}).`
      );
      const retryResp = await createInteractionWithRetry(
        ctx.ai,
        buildInteractionParams(ctx, activeModel, {
          withSchema: true,
          withSearch: false,
          inputOverride: retryInput,
        }),
        true
      );
      const retryParsed = normalizeParsedEdit(
        parseJsonResponse(retryResp.output_text ?? ''),
        ctx
      );
      if (retryParsed?.shouldEdit) {
        for (const t of ctx.activeTabs) {
          const val = retryParsed[t];
          if (typeof val === 'string') {
            const formatted = formatServerCode(val, t);
            workspace[t] = formatted;
            hooks?.onCodeDelta?.(t, formatted);
          }
        }
        if (retryParsed.reply) finalReplyText = retryParsed.reply;
        if (retryParsed.summary) patchSummaries.push(retryParsed.summary);
        hasPatchDiff = ctx.activeTabs.some((t) => workspace[t] !== initialWorkspace[t]);
      }
    }

    const resultPayload: StructuredAiCodeResponse = {
      reply:
        finalReplyText ||
        (hasPatchDiff
          ? 'Executei as alterações solicitadas nas abas disponíveis do projeto.'
          : 'Concluí a análise do seu pedido.'),
      summary: patchSummaries.slice(0, 2).join(' · '),
      shouldEdit: ctx.allowEdits && hasPatchDiff,
      modelUsed: activeModel,
      fallbackUsed,
      creditsCharged: ctx.promptCreditCost,
      ...(agentActions.length > 0 ? {agentActions} : {}),
    };

    if (resultPayload.shouldEdit) {
      const editedTabs: ServerWebTab[] = [];
      for (const t of ctx.activeTabs) {
        if (workspace[t] !== initialWorkspace[t]) {
          resultPayload[t] = workspace[t];
          editedTabs.push(t);
        }
      }
      if (editedTabs.length > 0) {
        resultPayload.enableTabs = editedTabs;
      }
    }

    hooks?.onReplyDelta?.(resultPayload.reply);
    return resultPayload;
  }

  app.post('/api/ai/code', async (req: Request, res: Response) => {
    const ctx = prepareAiCodeRequest(req, res);
    if (!ctx) return;

    try {
      const result = await runScottAgent(ctx);
      res.json(result);
    } catch (err) {
      console.error('[AI /api/ai/code error]:', err);
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({error: apiErr.message});
    }
  });

  app.post('/api/ai/code/stream', async (req: Request, res: Response) => {
    const ctx = prepareAiCodeRequest(req, res);
    if (!ctx) return;

    let clientAborted = false;
    res.on('close', () => {
      if (!res.writableFinished) {
        clientAborted = true;
      }
    });

    const writeNdjson = (payload: unknown) => {
      if (clientAborted || res.writableEnded) return;
      res.write(`${JSON.stringify(payload)}\n`);
    };

    let lastStatusKey = '';
    const emitStatus = (id: string, label: string) => {
      const key = `${id}:${label}`;
      if (key === lastStatusKey) return;
      lastStatusKey = key;
      writeNdjson({type: 'status', step: {id, label}});
    };

    try {
      res.status(200);
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const activeTabsListText = ctx.activeTabs
        .map((tab) => tab.toUpperCase())
        .join(', ');

      emitStatus(
        'read',
        ctx.isConversationMode
          ? `Agente Scott: lendo pedido e contexto (${activeTabsListText})...`
          : `Agente Scott: analisando workspace (${activeTabsListText})...`
      );

      const finalPayload = await runScottAgent(ctx, {
        isAborted: () => clientAborted,
        onStatus: (id, label) => emitStatus(id, label),
        onCodeDelta: (tab, code) => {
          writeNdjson({
            type: 'delta',
            activeLang: tab,
            code: {[tab]: code},
          });
        },
        onReplyDelta: (reply) => {
          emitStatus('reply', 'Agente Scott: respondendo...');
          writeNdjson({
            type: 'delta',
            reply,
          });
        },
      });

      if (clientAborted) return;

      emitStatus(
        'done',
        finalPayload.shouldEdit
          ? 'Agente Scott: alterações aplicadas no editor!'
          : 'Concluído'
      );

      writeNdjson({type: 'done', payload: finalPayload});
      res.end();
    } catch (err) {
      if (clientAborted) return;
      console.error('[AI /api/ai/code/stream error]:', err);
      const apiErr = extractApiError(err);
      if (!res.headersSent) {
        res.status(apiErr.status).json({error: apiErr.message});
      } else {
        writeNdjson({type: 'error', error: apiErr.message});
        res.end();
      }
    }
  });

  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (!err) {
        next();
        return;
      }
      const errObj = err as {type?: string; status?: number};
      if (errObj.type === 'entity.too.large' || errObj.status === 413) {
        res.status(413).json({
          error:
            'Os anexos enviados ultrapassaram o tamanho máximo aceito pelo servidor. Reduza o tamanho ou envie menos arquivos.',
        });
        return;
      }
      if (err instanceof SyntaxError && errObj.status === 400) {
        res.status(400).json({error: 'Requisição JSON inválida.'});
        return;
      }
      console.error('[Express error]:', err);
      res.status(500).json({error: 'Erro interno no servidor.'});
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build não encontrado.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Treks Code server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
