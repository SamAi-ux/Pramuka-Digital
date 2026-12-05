import { KegiatanItem, LabTaskItem, MateriItem } from '../types/scout';

const ALLOWED_TAGS = new Set([
  'p',
  'div',
  'span',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'h1',
  'h2',
  'h3',
  'h4',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'iframe',
  'video',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
]);

const STRIP_ENTIRELY_TAGS = new Set([
  'script',
  'style',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'meta',
  'link',
  'base',
  'svg',
]);

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return null;
  const candidate =
    /^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')
      ? trimmed.startsWith('//')
        ? `https:${trimmed}`
        : trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeSafeImageSrc(rawSrc: string): string | null {
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeSafeHttpUrl(trimmed);
}

export function parseVideoEmbed(
  rawUrl: string
): { type: 'iframe' | 'video'; src: string } | null {
  const safeUrl = sanitizeSafeHttpUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { type: 'iframe', src: `https://www.youtube.com/embed/${id}` };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
        return { type: 'iframe', src: `https://www.youtube.com/embed/${vParam}` };
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])
      ) {
        return { type: 'iframe', src: `https://www.youtube.com/embed/${parts[1]}` };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const id = host === 'player.vimeo.com' && parts[0] === 'video' ? parts[1] : parts[0];
      if (id && /^\d{5,15}$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: 'video', src: safeUrl };
    }

    return null;
  } catch {
    return null;
  }
}

function isAllowedIframeEmbedSrc(rawSrc: string): boolean {
  try {
    const parsed = new URL(rawSrc);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      (host === 'www.youtube.com' || host === 'youtube.com' || host === 'www.youtube-nocookie.com') &&
      parsed.pathname.startsWith('/embed/')
    ) || (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/'));
  } catch {
    return false;
  }
}

function sanitizeInlineStyle(rawStyle: string): string {
  const safeParts: string[] = [];
  const declarations = rawStyle.split(';');

  for (const decl of declarations) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (!val || /url\s*\(|expression\s*\(|javascript:/i.test(val)) continue;

    if (prop === 'text-align' && /^(left|center|right|justify)$/i.test(val)) {
      safeParts.push(`text-align: ${val.toLowerCase()}`);
    } else if (
      prop === 'font-family' &&
      /^[a-zA-Z0-9\s,'"-]{1,100}$/.test(val)
    ) {
      safeParts.push(`font-family: ${val}`);
    } else if (
      prop === 'font-size' &&
      /^(\d{1,2}(\.\d+)?(px|rem|em)|x-small|small|medium|large|x-large|xx-large)$/i.test(val)
    ) {
      safeParts.push(`font-size: ${val}`);
    } else if (
      prop === 'font-weight' &&
      /^(normal|bold|600|700|400)$/i.test(val)
    ) {
      safeParts.push(`font-weight: ${val}`);
    } else if (prop === 'font-style' && /^(normal|italic)$/i.test(val)) {
      safeParts.push(`font-style: ${val}`);
    } else if (
      (prop === 'text-decoration' || prop === 'text-decoration-line') &&
      /^(none|underline|line-through|underline line-through)$/i.test(val)
    ) {
      safeParts.push(`${prop}: ${val}`);
    }
  }

  return safeParts.join('; ');
}

function sanitizeNodeRecursive(node: Node, doc: Document): Node | null {
  if (node.nodeType === 3) {
    return doc.createTextNode(node.textContent || '');
  }
  if (node.nodeType !== 1) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (STRIP_ENTIRELY_TAGS.has(tag)) {
    return null;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    const fragment = doc.createDocumentFragment();
    el.childNodes.forEach((child) => {
      const cleaned = sanitizeNodeRecursive(child, doc);
      if (cleaned) fragment.appendChild(cleaned);
    });
    return fragment;
  }

  const cleanEl = doc.createElement(tag);

  const rawStyle = el.getAttribute('style');
  if (rawStyle) {
    const safeStyle = sanitizeInlineStyle(rawStyle);
    if (safeStyle) {
      cleanEl.setAttribute('style', safeStyle);
    }
  }

  if (tag === 'a') {
    const safeHref = sanitizeSafeHttpUrl(el.getAttribute('href') || '');
    if (!safeHref) {
      const fragment = doc.createDocumentFragment();
      el.childNodes.forEach((child) => {
        const cleaned = sanitizeNodeRecursive(child, doc);
        if (cleaned) fragment.appendChild(cleaned);
      });
      return fragment;
    }
    cleanEl.setAttribute('href', safeHref);
    cleanEl.setAttribute('target', '_blank');
    cleanEl.setAttribute('rel', 'noopener noreferrer');
  } else if (tag === 'img') {
    const safeSrc = sanitizeSafeImageSrc(el.getAttribute('src') || '');
    if (!safeSrc) return null;
    cleanEl.setAttribute('src', safeSrc);
    const alt = (el.getAttribute('alt') || 'Gambar materi Pramuka').slice(0, 160);
    cleanEl.setAttribute('alt', alt);
    cleanEl.setAttribute('loading', 'lazy');
  } else if (tag === 'iframe') {
    const safeSrc = el.getAttribute('src') || '';
    if (!isAllowedIframeEmbedSrc(safeSrc)) return null;
    cleanEl.setAttribute('src', safeSrc);
    cleanEl.setAttribute('title', el.getAttribute('title') || 'Video Pramuka Digital');
    cleanEl.setAttribute('loading', 'lazy');
    cleanEl.setAttribute('allowfullscreen', 'true');
    cleanEl.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    cleanEl.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-presentation allow-popups'
    );
  } else if (tag === 'video') {
    const safeSrc = sanitizeSafeHttpUrl(el.getAttribute('src') || '');
    if (!safeSrc) return null;
    cleanEl.setAttribute('src', safeSrc);
    cleanEl.setAttribute('controls', 'true');
    cleanEl.setAttribute('preload', 'metadata');
  }

  const dataVideo = el.getAttribute('data-scout-video');
  if (dataVideo) {
    cleanEl.setAttribute('data-scout-video', dataVideo);
  }

  if (tag !== 'img' && tag !== 'br' && tag !== 'iframe') {
    el.childNodes.forEach((child) => {
      const cleaned = sanitizeNodeRecursive(child, doc);
      if (cleaned) cleanEl.appendChild(cleaned);
    });
  }

  return cleanEl;
}

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    // Safe fallback during SSR / non-DOM execution
    return rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
      .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1="#"');
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');
  const outDoc = parsed.implementation.createHTMLDocument('');
  const wrapper = outDoc.createElement('div');

  parsed.body.childNodes.forEach((node) => {
    const cleaned = sanitizeNodeRecursive(node, outDoc);
    if (cleaned) {
      wrapper.appendChild(cleaned);
    }
  });

  return wrapper.innerHTML;
}

export function buildMateriDefaultHtml(item: MateriItem): string {
  if (item.contentHtml && item.contentHtml.trim()) {
    return item.contentHtml;
  }
  const summaryHtml = item.summary
    ? `<p>${escapeHtmlText(item.summary)}</p>`
    : '';
  const pointsHtml =
    item.points && item.points.length > 0
      ? `<h3>Poin Inti Pembelajaran</h3><ul>${item.points
          .map((pt) => `<li>${escapeHtmlText(pt)}</li>`)
          .join('')}</ul>`
      : '';
  return `${summaryHtml}${pointsHtml}` || '<p>Materi kepramukaan Gudep.</p>';
}

export function buildKegiatanDefaultHtml(item: KegiatanItem): string {
  if (item.contentHtml && item.contentHtml.trim()) {
    return item.contentHtml;
  }
  return [
    `<p><strong>Agenda:</strong> ${escapeHtmlText(item.title)}</p>`,
    `<ul>`,
    `<li><strong>Hari/Tanggal:</strong> ${escapeHtmlText(item.date)}</li>`,
    `<li><strong>Waktu:</strong> ${escapeHtmlText(item.time)}</li>`,
    `<li><strong>Lokasi:</strong> ${escapeHtmlText(item.location)}</li>`,
    `<li><strong>Kategori:</strong> ${escapeHtmlText(item.category)} (${escapeHtmlText(item.status)})</li>`,
    `</ul>`,
    `<p>Pastikan perlengkapan regu dan buku SKU disiapkan sebelum kegiatan dimulai.</p>`,
  ].join('');
}

export function buildLabTaskDefaultHtml(item: LabTaskItem): string {
  if (item.contentHtml && item.contentHtml.trim()) {
    return item.contentHtml;
  }
  return [
    `<p>${escapeHtmlText(item.instruction)}</p>`,
    `<ul>`,
    `<li><strong>Alat Lab Terkait:</strong> ${escapeHtmlText(item.tool.toUpperCase())}</li>`,
    `<li><strong>Bobot Nilai:</strong> ${item.points} Poin</li>`,
    `</ul>`,
  ].join('');
}
