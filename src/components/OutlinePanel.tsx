import React from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../lib/i18n/I18nContext';
import type { OutlineHeading } from '../lib/editor/markdownOps';

interface OutlinePanelProps {
  headings: OutlineHeading[];
  onJump: (heading: OutlineHeading) => void;
  onClose: () => void;
}

export const OutlinePanel: React.FC<OutlinePanelProps> = ({ headings, onJump, onClose }) => {
  const { t } = useI18n();
  return (
    <>
      <div
        className="no-print fixed inset-0 z-30 bg-black/45 md:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label={t.outlineTitle}
        className="no-print fixed inset-y-0 left-0 z-40 flex h-full w-[82vw] max-w-[300px] shrink-0 flex-col border-r shadow-2xl md:static md:z-auto md:w-60 md:max-w-none md:shadow-none"
        style={{
          backgroundColor: 'var(--md-surface-alt)',
          borderColor: 'var(--md-border)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-3 py-2"
          style={{ borderColor: 'var(--md-border)' }}
        >
          <span className="text-xs font-semibold tracking-tight" style={{ color: 'var(--md-text)' }}>
            {t.outlineTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.outlineCloseAria}
            className="flex h-9 w-9 items-center justify-center rounded transition-colors hover:bg-black/5 md:h-auto md:w-auto md:p-1 dark:hover:bg-white/10"
            style={{ color: 'var(--md-text-muted)' }}
          >
            <X className="h-4 w-4 md:h-3.5 md:w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {headings.length === 0 ? (
            <p className="px-2 py-4 text-xs" style={{ color: 'var(--md-text-muted)' }}>
              {t.outlineEmpty}
            </p>
          ) : (
            <nav aria-label={t.outlineNavAria} className="space-y-0.5">
              {headings.map((h) => (
                <button
                  key={`${h.line}-${h.offset}`}
                  type="button"
                  onClick={() => onJump(h)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors hover:bg-black/5 md:min-h-0 dark:hover:bg-white/10"
                  style={{
                    paddingLeft: `${(h.level - 1) * 12 + 8}px`,
                    color: h.level === 1 ? 'var(--md-text)' : 'var(--md-text-muted)',
                    fontWeight: h.level === 1 ? 600 : 400,
                  }}
                >
                  <span className="truncate">{h.text}</span>
                  <span className="shrink-0 font-mono text-[11px] opacity-70 tabular-nums">
                    L{h.line}
                  </span>
                </button>
              ))}
            </nav>
          )}
        </div>
      </aside>
    </>
  );
};
