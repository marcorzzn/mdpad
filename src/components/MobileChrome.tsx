import React, { memo, useState } from 'react';
import {
  Bold,
  Check,
  CheckSquare,
  ChevronDown,
  Code,
  Columns2,
  Eraser,
  FileCode2,
  FileInput,
  FilePlus2,
  FileText,
  FolderOpen,
  Heading1,
  Heading2,
  Italic,
  List,
  ListTree,
  Menu,
  Moon,
  Plus,
  Printer,
  Rows2,
  Save,
  Search,
  Settings,
  StickyNote,
  Strikethrough,
  Sun,
  Table,
  Type,
  X,
} from 'lucide-react';
import type { EditorTab } from '../data/seedTabs';
import { useI18n } from '../lib/i18n/I18nContext';
import type { AppTheme, ResolvedTheme, ViewMode } from '../lib/markitdown/types';
import type { MenuActions } from './MenuBar';

interface MobileTopBarProps {
  activeTab: EditorTab;
  tabCount: number;
  effectiveTheme: ResolvedTheme;
  onOpenMenu: () => void;
  onOpenTabsSheet: () => void;
  onToggleNightMode: () => void;
  onSaveMd: () => void;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = memo(
  ({
    activeTab,
    tabCount,
    effectiveTheme,
    onOpenMenu,
    onOpenTabsSheet,
    onToggleNightMode,
    onSaveMd,
  }) => {
    const { t, locale } = useI18n();
    const isDark = effectiveTheme === 'dark' || effectiveTheme === 'high-contrast';
    const isDirty = activeTab.content !== activeTab.savedContent;
    const isIt = locale === 'it';

    return (
      <header
        className="no-print flex h-[52px] shrink-0 items-center justify-between gap-1 border-b px-1.5 select-none md:hidden"
        style={{
          backgroundColor: 'var(--md-chrome)',
          borderColor: 'var(--md-border)',
          color: 'var(--md-text)',
        }}
      >
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t.mainMenuAria}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors active:bg-black/10 dark:active:bg-white/10"
          style={{ color: 'var(--md-text)' }}
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenTabsSheet}
          aria-label={t.tabsAriaLabel}
          className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-xl px-2 text-center transition-colors active:bg-black/10 dark:active:bg-white/10"
        >
          <span className="truncate text-sm font-semibold tracking-tight">
            {activeTab.title}
          </span>
          {isDirty && (
            <span
              aria-label={t.tabModified}
              className="shrink-0 font-mono text-sm font-bold"
              style={{ color: 'var(--md-accent)' }}
            >
              *
            </span>
          )}
          <span
            className="shrink-0 font-mono text-[11px] tabular-nums"
            style={{ color: 'var(--md-text-muted)' }}
          >
            ({tabCount})
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--md-text-muted)' }}
          />
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onToggleNightMode}
            aria-pressed={isDark}
            aria-label={t.toggleNightModeAria}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors active:bg-black/10 dark:active:bg-white/10"
            style={{ color: isDark ? 'var(--md-accent)' : 'var(--md-text)' }}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onSaveMd}
            aria-label={isIt ? 'Salva documento' : t.fileSaveMd}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors active:bg-black/10 dark:active:bg-white/10"
            style={{ color: isDirty ? 'var(--md-accent)' : 'var(--md-text)' }}
          >
            <Save className="h-5 w-5" />
          </button>
        </div>
      </header>
    );
  }
);
MobileTopBar.displayName = 'MobileTopBar';

interface MobileBottomBarProps {
  viewMode: ViewMode;
  showFormatBar: boolean;
  showFolderPane: boolean;
  onChangeViewMode: (mode: ViewMode) => void;
  onToggleFormatBar: () => void;
  onOpenFolderPostIt: () => void;
  onOpenMarkItDown: () => void;
  onToggleFolderPane: () => void;
  onFormatAction: (
    action:
      | 'h1'
      | 'h2'
      | 'bold'
      | 'italic'
      | 'strike'
      | 'ul'
      | 'checklist'
      | 'code'
      | 'table'
      | 'clear'
      | 'find'
  ) => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = memo(
  ({
    viewMode,
    showFormatBar,
    showFolderPane,
    onChangeViewMode,
    onToggleFormatBar,
    onOpenFolderPostIt,
    onOpenMarkItDown,
    onToggleFolderPane,
    onFormatAction,
  }) => {
    const { t, locale } = useI18n();
    const [viewPickerOpen, setViewPickerOpen] = useState(false);
    const isIt = locale === 'it';

    const modeMeta: Record<ViewMode, { label: string; icon: React.ReactNode }> = {
      preview: {
        label: isIt ? 'Formattato' : 'Formatted',
        icon: <FileText className="h-5 w-5" />,
      },
      source: {
        label: t.modeSourceShort,
        icon: <FileCode2 className="h-5 w-5" />,
      },
      split: {
        label: t.modeSplitShort,
        icon: <Rows2 className="h-5 w-5" />,
      },
    };

    const currentMode = modeMeta[viewMode];

    const fmtBtn =
      'flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg px-2.5 text-xs font-medium transition-colors active:bg-black/10 dark:active:bg-white/10';

    return (
      <div className="no-print relative shrink-0 select-none md:hidden">
        {/* Floating View Mode selector above bottom bar */}
        {viewPickerOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setViewPickerOpen(false)}
              aria-hidden="true"
            />
            <div
              role="menu"
              aria-label={t.viewModeGroupAria}
              className="absolute right-3 bottom-full left-3 z-50 mb-2 overflow-hidden rounded-2xl border p-1.5 shadow-xl"
              style={{
                backgroundColor: 'var(--md-surface)',
                borderColor: 'var(--md-border)',
                color: 'var(--md-text)',
              }}
            >
              {(
                [
                  {
                    id: 'preview' as const,
                    title: isIt ? 'Formattato (Scrivi e modifica)' : 'Formatted (Direct Edit)',
                    sub: isIt
                      ? 'Apri e scrivi direttamente nel testo già formattato'
                      : 'Write and edit directly in rich formatted view',
                    icon: <FileText className="h-4 w-4" />,
                  },
                  {
                    id: 'source' as const,
                    title: isIt ? 'Solo Sorgente Markdown' : 'Markdown Source Only',
                    sub: isIt
                      ? 'Sintassi Markdown pura in stile Blocco Note'
                      : 'Plain Markdown syntax in classic Notepad style',
                    icon: <FileCode2 className="h-4 w-4" />,
                  },
                  {
                    id: 'split' as const,
                    title: isIt ? 'Divisa (Sopra / Sotto)' : 'Split View (Top / Bottom)',
                    sub: isIt
                      ? 'Opzionale: sorgente sopra e anteprima sotto'
                      : 'Optional: source on top and preview below',
                    icon: <Rows2 className="h-4 w-4" />,
                  },
                ] as const
              ).map((opt) => {
                const active = viewMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChangeViewMode(opt.id);
                      setViewPickerOpen(false);
                    }}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors active:bg-black/5 dark:active:bg-white/10"
                    style={{
                      backgroundColor: active ? 'var(--md-accent-soft)' : 'transparent',
                      color: active ? 'var(--md-accent)' : 'var(--md-text)',
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0">{opt.icon}</span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{opt.title}</div>
                        <div
                          className="truncate text-[11px]"
                          style={{ color: 'var(--md-text-muted)' }}
                        >
                          {opt.sub}
                        </div>
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Collapsible Touch-Friendly Formatting Accessory Strip */}
        {showFormatBar && (
          <div
            aria-label={t.formattingBarAria}
            className="flex items-center gap-1 overflow-x-auto border-t px-2 py-1"
            style={{
              backgroundColor: 'var(--md-surface-alt)',
              borderColor: 'var(--md-border)',
              color: 'var(--md-text)',
            }}
          >
            <button
              type="button"
              onClick={() => onFormatAction('h1')}
              aria-label={t.h1Label}
              className={fmtBtn}
            >
              <Heading1 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('h2')}
              aria-label={t.h2Label}
              className={fmtBtn}
            >
              <Heading2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('bold')}
              aria-label={t.boldLabel}
              className={fmtBtn}
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('italic')}
              aria-label={t.italicLabel}
              className={fmtBtn}
            >
              <Italic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('strike')}
              aria-label={t.strikeLabel}
              className={fmtBtn}
            >
              <Strikethrough className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('ul')}
              aria-label={t.bulletListLabel}
              className={fmtBtn}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('checklist')}
              aria-label={t.checklistLabel}
              className={fmtBtn}
            >
              <CheckSquare className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('code')}
              aria-label={t.codeBlockLabel}
              className={fmtBtn}
            >
              <Code className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('table')}
              aria-label={t.tableAria}
              className={fmtBtn}
            >
              <Table className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('clear')}
              aria-label={t.clearFmtLabel}
              className={fmtBtn}
            >
              <Eraser className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFormatAction('find')}
              aria-label={t.findAria}
              className={fmtBtn}
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Fixed-Height Thumb-Zone Bottom Bar (56px + safe-area) */}
        <nav
          aria-label={isIt ? 'Barra di navigazione mobile' : 'Mobile navigation bar'}
          className="grid h-[56px] grid-cols-5 items-center border-t pb-[env(safe-area-inset-bottom)]"
          style={{
            backgroundColor: 'var(--md-chrome)',
            borderColor: 'var(--md-border)',
            color: 'var(--md-text)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewPickerOpen((v) => !v)}
            aria-expanded={viewPickerOpen}
            aria-label={t.viewModeGroupAria}
            className="flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap"
            style={{ color: viewPickerOpen ? 'var(--md-accent)' : 'var(--md-text)' }}
          >
            {currentMode.icon}
            <span>{currentMode.label}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFormatBar}
            aria-pressed={showFormatBar}
            aria-label={t.formattingBarAria}
            className="flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap"
            style={{ color: showFormatBar ? 'var(--md-accent)' : 'var(--md-text)' }}
          >
            <Type className="h-5 w-5" />
            <span>{isIt ? 'Formatta' : 'Format'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFolderPostIt}
            aria-label={t.folderPostItBtn}
            className="flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap"
            style={{ color: 'var(--md-accent)' }}
          >
            <StickyNote className="h-5 w-5" />
            <span>Post-it</span>
          </button>

          <button
            type="button"
            onClick={onOpenMarkItDown}
            aria-label={t.importMarkItDownAria}
            className="flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap"
            style={{ color: 'var(--md-text)' }}
          >
            <FileInput className="h-5 w-5" />
            <span>{isIt ? 'Importa' : 'Import'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFolderPane}
            aria-pressed={showFolderPane}
            aria-label={isIt ? 'Cartella' : 'Folder'}
            className="flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap"
            style={{ color: showFolderPane ? 'var(--md-accent)' : 'var(--md-text)' }}
          >
            <FolderOpen className="h-5 w-5" />
            <span>{isIt ? 'Cartella' : 'Folder'}</span>
          </button>
        </nav>
      </div>
    );
  }
);
MobileBottomBar.displayName = 'MobileBottomBar';

interface MobileTabsSheetProps {
  open: boolean;
  tabs: EditorTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onClose: () => void;
}

export const MobileTabsSheet: React.FC<MobileTabsSheetProps> = memo(
  ({ open, tabs, activeTabId, onSelectTab, onCloseTab, onNewTab, onClose }) => {
    const { t } = useI18n();
    if (!open) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.tabsAriaLabel}
        className="no-print fixed inset-0 z-50 flex flex-col justify-end bg-black/50 md:hidden"
        onClick={onClose}
      >
        <div
          className="max-h-[75vh] overflow-hidden rounded-t-3xl border-t pb-[env(safe-area-inset-bottom)] shadow-2xl"
          style={{
            backgroundColor: 'var(--md-surface)',
            borderColor: 'var(--md-border)',
            color: 'var(--md-text)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-center pt-3 pb-1">
            <div
              className="h-1.5 w-10 rounded-full opacity-40"
              style={{ backgroundColor: 'var(--md-text-muted)' }}
            />
          </div>

          <div
            className="flex items-center justify-between border-b px-4 py-2.5"
            style={{ borderColor: 'var(--md-border)' }}
          >
            <h2 className="text-sm font-semibold">{t.tabsAriaLabel}</h2>
            <button
              type="button"
              onClick={() => {
                onNewTab();
                onClose();
              }}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--md-accent)',
                color: 'var(--md-accent-fg)',
              }}
            >
              <Plus className="h-4 w-4" />
              <span>{t.newTabLabel}</span>
            </button>
          </div>

          <div className="max-h-[55vh] divide-y overflow-y-auto px-2 py-2" style={{ borderColor: 'var(--md-border)' }}>
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const isDirty = tab.content !== tab.savedContent;
              return (
                <div
                  key={tab.id}
                  className="flex min-h-[52px] items-center justify-between gap-2 rounded-xl px-2"
                  style={{
                    backgroundColor: isActive ? 'var(--md-accent-soft)' : 'transparent',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      onClose();
                    }}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium"
                    style={{ color: isActive ? 'var(--md-accent)' : 'var(--md-text)' }}
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">{tab.title}</span>
                    {isDirty && (
                      <span className="font-mono font-bold" style={{ color: 'var(--md-accent)' }}>
                        *
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseTab(tab.id)}
                    aria-label={`${t.closeTabLabel} ${tab.title}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{ color: 'var(--md-text-muted)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);
MobileTabsSheet.displayName = 'MobileTabsSheet';

interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  actions: MenuActions;
  theme: AppTheme;
  mobileDefaultView: ViewMode;
  onChangeMobileDefaultView: (mode: ViewMode) => void;
  wordWrap: boolean;
  showOutline: boolean;
  statsText: string;
}

export const MobileMenuDrawer: React.FC<MobileMenuDrawerProps> = memo(
  ({
    open,
    onClose,
    actions,
    theme,
    mobileDefaultView,
    onChangeMobileDefaultView,
    wordWrap,
    showOutline,
    statsText,
  }) => {
    const { t, locale } = useI18n();
    if (!open) return null;
    const isIt = locale === 'it';

    const rowBtn =
      'flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors active:bg-black/5 dark:active:bg-white/10';

    const runAndClose = (fn: () => void) => {
      onClose();
      fn();
    };

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.mainMenuAria}
        className="no-print fixed inset-0 z-50 flex bg-black/50 md:hidden"
        onClick={onClose}
      >
        <div
          className="flex h-full w-[84vw] max-w-[320px] flex-col border-r shadow-2xl"
          style={{
            backgroundColor: 'var(--md-surface)',
            borderColor: 'var(--md-border)',
            color: 'var(--md-text)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="flex h-[52px] shrink-0 items-center justify-between border-b px-4"
            style={{ borderColor: 'var(--md-border)' }}
          >
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight">MDPad</span>
              <span className="ml-2 text-xs" style={{ color: 'var(--md-text-muted)' }}>
                {statsText}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeLabel}
              className="flex h-11 w-11 items-center justify-center rounded-xl"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-3">
            {/* File actions */}
            <div className="space-y-0.5">
              <p className="px-3 pb-1 text-xs font-semibold" style={{ color: 'var(--md-text-muted)' }}>
                {t.menuFile}
              </p>
              <button type="button" onClick={() => runAndClose(actions.onNewTab)} className={rowBtn}>
                <FilePlus2 className="h-4 w-4 shrink-0" />
                <span>{t.fileNewTab}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onOpenLocalFile)}
                className={rowBtn}
              >
                <FolderOpen className="h-4 w-4 shrink-0" />
                <span>{t.fileOpenLocal}</span>
              </button>
              <button type="button" onClick={() => runAndClose(actions.onSaveMd)} className={rowBtn}>
                <Save className="h-4 w-4 shrink-0" />
                <span>{t.fileSaveMd}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onOpenMarkItDown)}
                className={rowBtn}
              >
                <FileInput className="h-4 w-4 shrink-0" />
                <span>{t.fileImportMarkItDown}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onOpenPrintPreview)}
                className={rowBtn}
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>{t.filePrintPreview}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onExportHtml)}
                className={rowBtn}
              >
                <FileCode2 className="h-4 w-4 shrink-0" />
                <span>{t.fileExportHtml}</span>
              </button>
            </div>

            {/* Tools & Navigation */}
            <div className="space-y-0.5 border-t pt-3" style={{ borderColor: 'var(--md-border)' }}>
              <p className="px-3 pb-1 text-xs font-semibold" style={{ color: 'var(--md-text-muted)' }}>
                {t.menuTools}
              </p>
              <button
                type="button"
                onClick={() => runAndClose(() => actions.onOpenFind(true))}
                className={rowBtn}
              >
                <Search className="h-4 w-4 shrink-0" />
                <span>{t.findRegionAria}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onToggleOutline)}
                className={rowBtn}
                style={{ color: showOutline ? 'var(--md-accent)' : 'var(--md-text)' }}
              >
                <ListTree className="h-4 w-4 shrink-0" />
                <span>{t.viewOutline}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onOpenTableDialog)}
                className={rowBtn}
              >
                <Table className="h-4 w-4 shrink-0" />
                <span>{t.editInsertTable}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onFormatJson)}
                className={rowBtn}
              >
                <Code className="h-4 w-4 shrink-0" />
                <span>{isIt ? 'Formatta JSON' : 'Format JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(actions.onToggleWordWrap)}
                className={rowBtn}
              >
                <Columns2 className="h-4 w-4 shrink-0" />
                <span>
                  {t.formatWordWrap}: {wordWrap ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Theme switcher */}
            <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--md-border)' }}>
              <p className="px-3 text-xs font-semibold" style={{ color: 'var(--md-text-muted)' }}>
                {t.prefsThemeLabel}
              </p>
              <div className="grid grid-cols-2 gap-1.5 px-2">
                {(
                  [
                    { id: 'dark' as const, label: isIt ? 'Scuro' : 'Dark' },
                    { id: 'light' as const, label: isIt ? 'Chiaro' : 'Light' },
                    { id: 'system' as const, label: isIt ? 'Sistema' : 'System' },
                    { id: 'high-contrast' as const, label: isIt ? 'Contrasto' : 'Contrast' },
                  ] as const
                ).map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => actions.onChangeTheme(opt.id)}
                      className="min-h-[44px] rounded-xl border px-3 text-xs font-medium transition-colors"
                      style={{
                        borderColor: active ? 'var(--md-accent)' : 'var(--md-border)',
                        backgroundColor: active ? 'var(--md-accent-soft)' : 'var(--md-surface-alt)',
                        color: active ? 'var(--md-accent)' : 'var(--md-text)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile default startup view */}
            <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--md-border)' }}>
              <p className="px-3 text-xs font-semibold" style={{ color: 'var(--md-text-muted)' }}>
                {isIt ? 'Apertura predefinita su mobile' : 'Default mobile startup view'}
              </p>
              <div className="grid grid-cols-3 gap-1.5 px-2">
                {(
                  [
                    { id: 'preview' as const, label: isIt ? 'Formattato' : 'Formatted' },
                    { id: 'source' as const, label: t.modeSourceShort },
                    { id: 'split' as const, label: t.modeSplitShort },
                  ] as const
                ).map((opt) => {
                  const active = mobileDefaultView === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeMobileDefaultView(opt.id);
                        actions.onChangeViewMode(opt.id);
                      }}
                      className="min-h-[44px] rounded-xl border px-2 text-xs font-medium transition-colors"
                      style={{
                        borderColor: active ? 'var(--md-accent)' : 'var(--md-border)',
                        backgroundColor: active ? 'var(--md-accent-soft)' : 'var(--md-surface-alt)',
                        color: active ? 'var(--md-accent)' : 'var(--md-text)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full Preferences & Language */}
            <div className="border-t pt-3" style={{ borderColor: 'var(--md-border)' }}>
              <button
                type="button"
                onClick={() => runAndClose(actions.onOpenCrossPlatform)}
                className={rowBtn}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>{t.toolsCrossPlatform}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
MobileMenuDrawer.displayName = 'MobileMenuDrawer';
