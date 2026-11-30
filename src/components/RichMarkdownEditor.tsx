import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { extractFrontMatter } from '../lib/editor/notepadOps';
import { domToMarkdown, markdownToEditableHtml } from '../lib/editor/richMarkdown';
import { useI18n } from '../lib/i18n/I18nContext';

export type RichFormatCommand =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'h1'
  | 'h2'
  | 'ul'
  | 'checklist'
  | 'code'
  | 'clear';

export interface RichEditorHandle {
  applyCommand: (cmd: RichFormatCommand) => void;
  insertMarkdownSnippet: (snippet: string) => void;
  focus: () => void;
}

interface RichMarkdownEditorProps {
  markdown: string;
  zoom: number;
  readOnly?: boolean;
  assets: Record<string, string>;
  onChangeMarkdown: (nextMarkdown: string) => void;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
}

const RichMarkdownEditorInner = forwardRef<RichEditorHandle, RichMarkdownEditorProps>(
  ({ markdown, zoom, readOnly = false, assets, onChangeMarkdown, scrollRef }, ref) => {
    const { t, locale } = useI18n();
    const articleRef = useRef<HTMLElement | null>(null);
    const lastEmittedRef = useRef<string | null>(null);
    const markdownRef = useRef<string>(markdown);
    markdownRef.current = markdown;

    const parsedFrontMatter = useMemo(() => extractFrontMatter(markdown), [markdown]);

    // Re-hydrate innerHTML ONLY when markdown changed externally (tab switch, file open, source edit)
    useEffect(() => {
      const el = articleRef.current;
      if (!el) return;
      if (lastEmittedRef.current === markdown) return;
      el.innerHTML = markdownToEditableHtml(markdown, assets);
      lastEmittedRef.current = markdown;
    }, [markdown, assets]);

    const syncDomToMarkdown = useCallback(() => {
      const el = articleRef.current;
      if (!el) return;
      const nextMd = domToMarkdown(el, markdownRef.current);
      lastEmittedRef.current = nextMd;
      if (nextMd !== markdownRef.current) {
        onChangeMarkdown(nextMd);
      }
    }, [onChangeMarkdown]);

    const placeCaretAtEnd = useCallback((node: Node) => {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        focus() {
          articleRef.current?.focus();
        },
        applyCommand(cmd: RichFormatCommand) {
          const el = articleRef.current;
          if (!el || readOnly) return;
          el.focus();

          switch (cmd) {
            case 'bold':
              document.execCommand('bold', false);
              break;
            case 'italic':
              document.execCommand('italic', false);
              break;
            case 'strike':
              document.execCommand('strikeThrough', false);
              break;
            case 'h1':
              document.execCommand('formatBlock', false, 'H1');
              break;
            case 'h2':
              document.execCommand('formatBlock', false, 'H2');
              break;
            case 'ul':
              document.execCommand('insertUnorderedList', false);
              break;
            case 'clear':
              document.execCommand('removeFormat', false);
              document.execCommand('formatBlock', false, 'P');
              break;
            case 'checklist': {
              const ul = document.createElement('ul');
              ul.className = 'contains-task-list';
              const li = document.createElement('li');
              li.className = 'task-list-item';
              const cb = document.createElement('input');
              cb.type = 'checkbox';
              cb.setAttribute('contenteditable', 'false');
              const span = document.createElement('span');
              span.textContent = locale === 'it' ? 'Nuova attività' : 'New task';
              li.appendChild(cb);
              li.appendChild(span);
              ul.appendChild(li);
              el.appendChild(ul);
              placeCaretAtEnd(span);
              break;
            }
            case 'code': {
              const pre = document.createElement('pre');
              pre.setAttribute('data-md-lang', '');
              const code = document.createElement('code');
              code.textContent = locale === 'it' ? 'codice' : 'code';
              pre.appendChild(code);
              el.appendChild(pre);
              placeCaretAtEnd(code);
              break;
            }
          }

          syncDomToMarkdown();
        },
        insertMarkdownSnippet(snippet: string) {
          const el = articleRef.current;
          if (!el || readOnly) return;
          const html = markdownToEditableHtml(snippet, assets);
          const wrapper = document.createElement('div');
          wrapper.innerHTML = html;
          const frag = document.createDocumentFragment();
          let lastInserted: Node | null = null;
          while (wrapper.firstChild) {
            lastInserted = wrapper.firstChild;
            frag.appendChild(lastInserted);
          }
          el.appendChild(frag);
          if (lastInserted) {
            el.focus();
            placeCaretAtEnd(lastInserted);
          }
          syncDomToMarkdown();
        },
      }),
      [assets, locale, placeCaretAtEnd, readOnly, syncDomToMarkdown]
    );

    const handleChangeCapture = useCallback(
      (e: React.FormEvent<HTMLElement>) => {
        const target = e.target as HTMLElement | null;
        if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
          const input = target as HTMLInputElement;
          input.defaultChecked = input.checked;
          if (input.checked) input.setAttribute('checked', '');
          else input.removeAttribute('checked');
          syncDomToMarkdown();
        }
      },
      [syncDomToMarkdown]
    );

    const handlePaste = useCallback(
      (e: React.ClipboardEvent<HTMLElement>) => {
        if (readOnly) return;
        const plain = e.clipboardData.getData('text/plain');
        if (!plain) return;
        e.preventDefault();

        const trimmed = plain.trim();
        const sel = window.getSelection();
        if (
          /^https?:\/\/\S+$/i.test(trimmed) &&
          sel &&
          !sel.isCollapsed &&
          sel.toString().trim().length > 0
        ) {
          const label = sel.toString();
          const a = document.createElement('a');
          a.href = trimmed;
          a.setAttribute('data-md-href', trimmed);
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = label;
          const range = sel.getRangeAt(0);
          range.deleteContents();
          range.insertNode(a);
          range.setStartAfter(a);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        } else {
          document.execCommand('insertText', false, plain);
        }
        syncDomToMarkdown();
      },
      [readOnly, syncDomToMarkdown]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLElement>) => {
        if (readOnly) return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.key.toLowerCase() === 'b') {
          e.preventDefault();
          document.execCommand('bold', false);
          syncDomToMarkdown();
        } else if (mod && e.key.toLowerCase() === 'i') {
          e.preventDefault();
          document.execCommand('italic', false);
          syncDomToMarkdown();
        }
      },
      [readOnly, syncDomToMarkdown]
    );

    return (
      <div
        ref={scrollRef}
        aria-label={t.previewArticleAria}
        className="print-only-preview h-full overflow-y-auto px-4 py-4 sm:px-8 sm:py-5"
        style={{
          backgroundColor: 'var(--md-surface)',
          fontSize: `${Math.round(16 * (zoom / 100))}px`,
          contain: 'layout style',
        }}
      >
        <div className="mx-auto max-w-[78ch]">
          {parsedFrontMatter && parsedFrontMatter.entries.length > 0 && (
            <div
              aria-label="Front matter"
              className="mb-4 overflow-x-auto rounded-md border"
              style={{
                borderColor: 'var(--md-border)',
                backgroundColor: 'var(--md-surface-alt)',
              }}
            >
              <table className="m-0 w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--md-border)' }}>
                    {parsedFrontMatter.entries.map((entry) => (
                      <th
                        key={entry.key}
                        className="px-3 py-1.5 font-semibold"
                        style={{ color: 'var(--md-text-muted)' }}
                      >
                        {entry.key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {parsedFrontMatter.entries.map((entry) => (
                      <td key={entry.key} className="px-3 py-1.5 font-mono text-xs">
                        {entry.value || '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <article
            ref={articleRef}
            contentEditable={!readOnly}
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label={
              locale === 'it'
                ? 'Editor formattato Markdown'
                : 'Formatted Markdown editor'
            }
            data-placeholder={
              locale === 'it'
                ? 'Tocca qui per scrivere direttamente nel testo formattato…'
                : 'Tap here to write directly in formatted view…'
            }
            spellCheck
            onInput={syncDomToMarkdown}
            onChangeCapture={handleChangeCapture}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            className="md-preview md-rich-editor min-h-[65vh] pb-16 outline-none"
          />
        </div>
      </div>
    );
  }
);

RichMarkdownEditorInner.displayName = 'RichMarkdownEditor';

export const RichMarkdownEditor = memo(RichMarkdownEditorInner);
