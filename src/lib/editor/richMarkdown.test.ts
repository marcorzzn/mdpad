import test from 'node:test';
import assert from 'node:assert/strict';
import {
  domToMarkdown,
  markdownToEditableHtml,
  resolveInitialViewMode,
  type SimpleDomNode,
} from './richMarkdown';

function el(
  tag: string,
  children: SimpleDomNode[] = [],
  attrs: Record<string, string> = {},
  checked?: boolean
): SimpleDomNode {
  return {
    nodeType: 1,
    nodeName: tag.toUpperCase(),
    textContent: children.map((c) => c.textContent ?? '').join(''),
    childNodes: children,
    getAttribute: (name: string) => (name in attrs ? attrs[name] : null),
    checked,
  };
}

function txt(value: string): SimpleDomNode {
  return {
    nodeType: 3,
    nodeName: '#text',
    textContent: value,
    childNodes: [],
  };
}

test('markdownToEditableHtml renders headings, inline styles, checklists, tables, and code safely', () => {
  const md = [
    '# Titolo Principale',
    '',
    'Testo con **grassetto**, *corsivo*, ~~barrato~~, `codice` e [link](https://example.com).',
    '',
    '- [x] Voce completata',
    '- [ ] Voce aperta',
    '',
    '| Col A | Col B |',
    '| --- | --- |',
    '| 1 | 2 |',
    '',
    '```ts',
    'const x = 1 < 2;',
    '```',
  ].join('\n');

  const html = markdownToEditableHtml(md);
  assert.match(html, /<h1>Titolo Principale<\/h1>/);
  assert.match(html, /<strong>grassetto<\/strong>/);
  assert.match(html, /<em>corsivo<\/em>/);
  assert.match(html, /<del>barrato<\/del>/);
  assert.match(html, /<code>codice<\/code>/);
  assert.match(html, /<a href="https:\/\/example\.com"/);
  assert.match(html, /<input type="checkbox" contenteditable="false" checked \/>/);
  assert.match(html, /<input type="checkbox" contenteditable="false"  \/>/);
  assert.match(html, /<table><thead><tr><th>Col A<\/th><th>Col B<\/th><\/tr><\/thead>/);
  assert.match(html, /<pre data-md-lang="ts"><code>const x = 1 &lt; 2;<\/code><\/pre>/);
});

test('domToMarkdown serializes rich DOM nodes back to clean GFM Markdown and preserves YAML front matter', () => {
  const root = el('article', [
    el('h1', [txt('MDPad Mobile')]),
    el('p', [
      txt('Scrivi '),
      el('strong', [txt('direttamente')]),
      txt(' in '),
      el('em', [txt('formattato')]),
      txt(' con '),
      el('code', [txt('md')]),
    ]),
    el('ul', [
      el('li', [el('input', [], { type: 'checkbox' }, true), el('span', [txt('Fatto')])]),
      el('li', [el('input', [], { type: 'checkbox' }, false), el('span', [txt('Da fare')])]),
    ]),
    el('table', [
      el('thead', [el('tr', [el('th', [txt('OS')]), el('th', [txt('Stato')])])]),
      el('tbody', [el('tr', [el('td', [txt('Android')]), el('td', [txt('OK')])])]),
    ]),
  ]);

  const originalWithFm = '---\ntitle: Nota\nauthor: Marco Razzano\n---\n\n# Vecchio';
  const result = domToMarkdown(root, originalWithFm);

  assert.ok(result.startsWith('---\ntitle: Nota\nauthor: Marco Razzano\n---\n\n'));
  assert.ok(result.includes('# MDPad Mobile'));
  assert.ok(result.includes('Scrivi **direttamente** in *formattato* con `md`'));
  assert.ok(result.includes('- [x] Fatto\n- [ ] Da fare'));
  assert.ok(result.includes('| OS | Stato |\n| --- | --- |\n| Android | OK |'));
});

test('resolveInitialViewMode defaults mobile to formatted editable view and desktop to split', () => {
  assert.equal(resolveInitialViewMode({ isMobile: true }), 'preview');
  assert.equal(
    resolveInitialViewMode({ isMobile: true, mobileDefaultView: 'source' }),
    'source'
  );
  assert.equal(
    resolveInitialViewMode({ isMobile: true, mobileDefaultView: 'split' }),
    'split'
  );
  assert.equal(
    resolveInitialViewMode({
      isMobile: true,
      savedViewMode: 'split',
      hasExplicitSavedViewMode: true,
      mobileDefaultView: 'preview',
    }),
    'preview'
  );
  assert.equal(resolveInitialViewMode({ isMobile: false }), 'split');
  assert.equal(
    resolveInitialViewMode({ isMobile: false, savedViewMode: 'preview' }),
    'preview'
  );
});
