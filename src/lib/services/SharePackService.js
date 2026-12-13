/**
 * CODE-ATELIER Zero-Server Share Packs (`CODE-ATELIER://v1:`)
 * Encodes snippet bundles (code tabs + revision metadata) into Base64URL
 * URI payloads — gzip-compressed when the platform supports it — that
 * unpack instantaneously without external servers or databases.
 */

const PACK_PREFIX = 'CODE-ATELIER://v1:';

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function compressBytes(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  const stream = new CompressionStream('gzip');
  const writer = stream.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const chunks = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

async function decompressBytes(bytes) {
  const stream = new DecompressionStream('gzip');
  const writer = stream.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const chunks = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

/**
 * Encodes a snippet bundle into a `CODE-ATELIER://v1:` URI.
 * @param {{title?: string, html?: string, css?: string, js?: string, py?: string}} snippet
 * @returns {Promise<string>}
 */
export async function encodeSharePack(snippet) {
  const payload = {
    v: 1,
    title: snippet.title || 'Untitled Snippet',
    html: snippet.html || '',
    css: snippet.css || '',
    js: snippet.js || '',
    py: snippet.py || '',
    created: Date.now()
  };
  const raw = new TextEncoder().encode(JSON.stringify(payload));
  const gz = await compressBytes(raw);
  const useGzip = gz !== null && gz.length < raw.length;
  const body = useGzip ? gz : raw;
  return PACK_PREFIX + (useGzip ? 'g' : 'r') + '.' + bytesToBase64Url(body);
}

/**
 * Decodes a share pack URI (or bare payload, or URL containing `#pack=`).
 * @param {string} uri
 * @returns {Promise<{title: string, html: string, css: string, js: string, py: string, created: number}>}
 */
export async function decodeSharePack(uri) {
  let text = String(uri || '').trim();
  if (text.includes('#pack=')) {
    text = decodeURIComponent(text.split('#pack=')[1]);
  }
  if (text.startsWith(PACK_PREFIX)) {
    text = text.slice(PACK_PREFIX.length);
  }
  const dot = text.indexOf('.');
  const flag = dot >= 0 ? text.slice(0, dot) : 'r';
  const body = dot >= 0 ? text.slice(dot + 1) : text;
  const bytes = base64UrlToBytes(body);
  const raw = flag === 'g' ? await decompressBytes(bytes) : bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}

/**
 * Builds a deep-link URL carrying the pack in the location hash.
 * @param {string} encodedUri
 * @returns {string}
 */
export function buildShareUrl(encodedUri) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#pack=${encodeURIComponent(encodedUri)}`;
}
