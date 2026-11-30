import { extractFrontMatter } from './notepadOps';
import type { ViewMode } from '../markitdown/types';

/**
 * Pure Markdown <-> Editable Rich HTML conversion utilities for MDPad's
 * direct WYSIWYG ("Formattato") editing mode, plus responsive view-mode resolution.
 */

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtmlAttr(text: string): string {
  return escapeHtmlText(text).replace(/"/g, '&quot;');
}

function renderInlineMarkdown(text: string, assets: Record<string, string>): string {
  const codeSpans: string[] = [];
  // Protect inline code spans first so markers inside backticks are not parsed
  let work = text.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${escapeHtmlText(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Escape raw HTML in non-code segments
  work = escapeHtmlText(work);

  // Images: ![alt](src)
  work = work.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_m, alt: string, src: string) => {
    const resolved = assets[src] ?? src;
    return `<img src="${escapeHtmlAttr(resolved)}" data-md-src="${escapeHtmlAttr(src)}" alt="${escapeHtmlAttr(alt)}" loading="lazy" decoding="async" />`;
  });

  // Links: [label](href)
  work = work.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
    const safeHref = /^(https?:|mailto:|\/|#|\.)/i.test(href) ? href : '#';
    return `<a href="${escapeHtmlAttr(safeHref)}" data-md-href="${escapeHtmlAttr(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold + Italic ***text***
  work = work.replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold **text** or __text__
  work = work.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  work = work.replace(/__([^_\n]+?)__/g, '<strong>$1</strong>');
  // Strikethrough ~~text~~
  work = work.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');
  // Italic *text* or _text_
  work = work.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
  work = work.replace(/(^|[^\w_])_([^_\n]+?)_(?![\w_])/g, '$1<em>$2</em>');

  // Restore inline code spans
  work = work.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx: string) => codeSpans[Number(idx)] ?? '');

  return work;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function markdownToEditableHtml(
  markdown: string,
  assets: Record<string, string> = {}
): string {
  const normalized = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const fm = extractFrontMatter(normalized);
  const body = fm ? fm.body : normalized;
  const lines = body.split('\n');

  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Fenced code block ```lang
    const fenceMatch = line.match(/^```([\w+-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] ?? '';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // consume closing ```
      out.push(
        `<pre data-md-lang="${escapeHtmlAttr(lang)}"><code>${escapeHtmlText(codeLines.join('\n'))}</code></pre>`
      );
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // Headings H1-H6
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2].trim(), assets)}</h${level}>`);
      i++;
      continue;
    }

    // GFM Pipe Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers
        .map((h) => `<th>${renderInlineMarkdown(h, assets)}</th>`)
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (row) =>
            `<tr>${headers
              .map((_h, idx) => `<td>${renderInlineMarkdown(row[idx] ?? '', assets)}</td>`)
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      out.push(
        `<blockquote><p>${quoteLines
          .map((q) => renderInlineMarkdown(q, assets))
          .join('<br />')}</p></blockquote>`
      );
      continue;
    }

    // Task checklist items: - [ ] / - [x]
    if (/^\s*[-*+]\s+\[([ xX])\]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+\[([ xX])\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
        if (m) {
          const checked = m[1].toLowerCase() === 'x';
          items.push(
            `<li class="task-list-item"><input type="checkbox" contenteditable="false" ${
              checked ? 'checked' : ''
            } /><span>${renderInlineMarkdown(m[2], assets)}</span></li>`
          );
        }
        i++;
      }
      out.push(`<ul class="contains-task-list">${items.join('')}</ul>`);
      continue;
    }

    // Unordered list: - item / * item
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        /^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*[-*+]\s+\[([ xX])\]\s+/.test(lines[i])
      ) {
        const text = lines[i].replace(/^\s*[-*+]\s+/, '');
        items.push(`<li>${renderInlineMarkdown(text, assets)}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list: 1. item
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\s*\d+\.\s+/, '');
        items.push(`<li>${renderInlineMarkdown(text, assets)}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Regular paragraph (merge consecutive plain lines until blank or block boundary)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^```/.test(lines[i]) &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      out.push(`<p>${paraLines.map((p) => renderInlineMarkdown(p, assets)).join('<br />')}</p>`);
    }
  }

  return out.length > 0 ? out.join('\n') : '<p><br /></p>';
}

/**
 * Lightweight structural node interface compatible with browser DOM Nodes
 * AND pure-JS virtual nodes used by unit tests.
 */
export interface SimpleDomNode {
  nodeType: number; // 1 = ELEMENT_NODE, 3 = TEXT_NODE
  nodeName: string;
  textContent: string | null;
  childNodes: ArrayLike<SimpleDomNode>;
  getAttribute?: (name: string) => string | null;
  checked?: boolean;
}

function serializeInlineNode(node: SimpleDomNode): string {
  if (node.nodeType === 3) {
    return (node.textContent ?? '').replace(/\u00a0/g, ' ');
  }
  if (node.nodeType !== 1) return '';

  const tag = node.nodeName.toUpperCase();
  if (tag === 'BR') return '\n';
  if (tag === 'INPUT') return '';

  const childrenText = serializeInlineChildren(node);

  switch (tag) {
    case 'STRONG':
    case 'B':
      return childrenText.trim() ? `**${childrenText}**` : childrenText;
    case 'EM':
    case 'I':
      return childrenText.trim() ? `*${childrenText}*` : childrenText;
    case 'DEL':
    case 'S':
    case 'STRIKE':
      return childrenText.trim() ? `~~${childrenText}~~` : childrenText;
    case 'CODE':
      return childrenText ? `\`${childrenText}\`` : '';
    case 'A': {
      const href = node.getAttribute?.('data-md-href') || node.getAttribute?.('href') || '';
      if (!href) return childrenText;
      return `[${childrenText || href}](${href})`;
    }
    case 'IMG': {
      const src = node.getAttribute?.('data-md-src') || node.getAttribute?.('src') || '';
      const alt = node.getAttribute?.('alt') || '';
      return src ? `![${alt}](${src})` : '';
    }
    default:
      return childrenText;
  }
}

function serializeInlineChildren(el: SimpleDomNode): string {
  let out = '';
  for (let i = 0; i < el.childNodes.length; i++) {
    out += serializeInlineNode(el.childNodes[i]);
  }
  return out;
}

function findDirectCheckbox(li: SimpleDomNode): SimpleDomNode | null {
  for (let i = 0; i < li.childNodes.length; i++) {
    const child = li.childNodes[i];
    if (
      child.nodeType === 1 &&
      child.nodeName.toUpperCase() === 'INPUT' &&
      (child.getAttribute?.('type') ?? '').toLowerCase() === 'checkbox'
    ) {
      return child;
    }
  }
  return null;
}

function serializeTable(tableEl: SimpleDomNode): string {
  const rows: string[][] = [];
  const walkRows = (el: SimpleDomNode) => {
    for (let i = 0; i < el.childNodes.length; i++) {
      const child = el.childNodes[i];
      if (child.nodeType !== 1) continue;
      const tag = child.nodeName.toUpperCase();
      if (tag === 'THEAD' || tag === 'TBODY' || tag === 'TFOOT') {
        walkRows(child);
      } else if (tag === 'TR') {
        const cells: string[] = [];
        for (let c = 0; c < child.childNodes.length; c++) {
          const cell = child.childNodes[c];
          if (cell.nodeType === 1 && (cell.nodeName.toUpperCase() === 'TH' || cell.nodeName.toUpperCase() === 'TD')) {
            cells.push(
              serializeInlineChildren(cell)
                .replace(/\n+/g, ' ')
                .replace(/\|/g, '\\|')
                .trim()
            );
          }
        }
        if (cells.length > 0) rows.push(cells);
      }
    }
  };
  walkRows(tableEl);
  if (rows.length === 0) return '';

  const colCount = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => {
    const copy = r.slice();
    while (copy.length < colCount) copy.push('');
    return copy;
  };
  const header = pad(rows[0]);
  const sep = Array(colCount).fill('---');
  const bodyRows = rows.slice(1).map(pad);
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...bodyRows.map((r) => `| ${r.join(' | ')} |`),
  ];
  return lines.join('\n');
}

function serializeBlockNode(node: SimpleDomNode): string {
  if (node.nodeType === 3) {
    const t = (node.textContent ?? '').replace(/\u00a0/g, ' ').trim();
    return t;
  }
  if (node.nodeType !== 1) return '';

  const tag = node.nodeName.toUpperCase();

  if (/^H[1-6]$/.test(tag)) {
    const level = Number(tag.slice(1));
    const text = serializeInlineChildren(node).replace(/\n+/g, ' ').trim();
    return text ? `${'#'.repeat(level)} ${text}` : '';
  }

  if (tag === 'HR') return '---';

  if (tag === 'PRE') {
    const lang = node.getAttribute?.('data-md-lang') || '';
    const raw = (node.textContent ?? '').replace(/\r\n/g, '\n').replace(/\n$/, '');
    return `\`\`\`${lang}\n${raw}\n\`\`\``;
  }

  if (tag === 'BLOCKQUOTE') {
    const inner = serializeInlineChildren(node)
      .replace(/\n+$/g, '')
      .split('\n')
      .map((l) => `> ${l.trimEnd()}`)
      .join('\n');
    return inner;
  }

  if (tag === 'TABLE') {
    return serializeTable(node);
  }

  if (tag === 'UL' || tag === 'OL') {
    const ordered = tag === 'OL';
    const items: string[] = [];
    let num = 1;
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      if (child.nodeType !== 1 || child.nodeName.toUpperCase() !== 'LI') continue;
      const checkbox = findDirectCheckbox(child);
      const text = serializeInlineChildren(child).replace(/\n+$/g, '').trim();
      if (checkbox) {
        const isChecked =
          typeof checkbox.checked === 'boolean'
            ? checkbox.checked
            : checkbox.getAttribute?.('checked') !== null;
        items.push(`- [${isChecked ? 'x' : ' '}] ${text}`);
      } else if (ordered) {
        items.push(`${num}. ${text}`);
        num++;
      } else {
        items.push(`- ${text}`);
      }
    }
    return items.join('\n');
  }

  if (tag === 'P' || tag === 'DIV') {
    const text = serializeInlineChildren(node).replace(/\n+$/g, '');
    return text.trim() ? text : '';
  }

  return serializeInlineChildren(node).trim();
}

export function domToMarkdown(root: SimpleDomNode, originalMarkdownWithFrontMatter?: string): string {
  const blocks: string[] = [];
  for (let i = 0; i < root.childNodes.length; i++) {
    const serialized = serializeBlockNode(root.childNodes[i]);
    if (serialized !== '') {
      blocks.push(serialized);
    }
  }
  const body = blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trimEnd();

  // Preserve original YAML front matter header untouched when editing the rich body
  if (originalMarkdownWithFrontMatter) {
    const fm = extractFrontMatter(originalMarkdownWithFrontMatter);
    if (fm) {
      const norm = originalMarkdownWithFrontMatter.replace(/\r\n/g, '\n');
      const fmEndIdx = norm.indexOf(fm.body);
      const headerBlock = fmEndIdx > 0 ? norm.slice(0, fmEndIdx).trimEnd() : '';
      if (headerBlock) {
        return body ? `${headerBlock}\n\n${body}` : headerBlock;
      }
    }
  }

  return body;
}

/**
 * Resolves the initial view mode respecting device size and user preference.
 * On mobile viewports (< 768px), opens directly in `mobileDefaultView` (defaults to
 * `'preview'` — editable Formatted view) unless the user explicitly opted into Split on mobile.
 */
export function resolveInitialViewMode(params: {
  isMobile: boolean;
  savedViewMode?: ViewMode;
  mobileDefaultView?: ViewMode;
  hasExplicitSavedViewMode?: boolean;
}): ViewMode {
  const mobileDefault = params.mobileDefaultView ?? 'preview';
  if (params.isMobile) {
    if (params.hasExplicitSavedViewMode && params.savedViewMode && params.savedViewMode !== 'split') {
      return params.savedViewMode;
    }
    return mobileDefault;
  }
  return params.savedViewMode ?? 'split';
}
