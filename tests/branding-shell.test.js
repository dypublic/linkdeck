import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const manifest = readFileSync(resolve(process.cwd(), 'manifest.json'), 'utf8');
const newtabHtml = readFileSync(resolve(process.cwd(), 'newtab.html'), 'utf8');
const popupHtml = readFileSync(resolve(process.cwd(), 'popup/popup.html'), 'utf8');
const backgroundJs = readFileSync(resolve(process.cwd(), 'js/background.js'), 'utf8');
const packageJson = readFileSync(resolve(process.cwd(), 'package.json'), 'utf8');
const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');

describe('LinkDeck branding', () => {
  it('uses LinkDeck in extension entry points and metadata', () => {
    expect(manifest).toContain('"name": "LinkDeck"');
    expect(manifest).toContain('"default_title": "LinkDeck"');
    expect(newtabHtml).toContain('<title>LinkDeck');
    expect(newtabHtml).toContain('alt="LinkDeck Logo"');
    expect(newtabHtml).toContain('<span>LinkDeck</span>');
    expect(popupHtml).toContain('<title>LinkDeck</title>');
    expect(popupHtml).toContain('<h1>LinkDeck</h1>');
    expect(backgroundJs).toContain("console.log('LinkDeck extension installed/updated.')");
    expect(packageJson).toContain('"name": "linkdeck"');
    expect(readme).toContain('# LinkDeck');
  });

  it('removes old project branding from shipped files', () => {
    expect(manifest).not.toContain('书签可视化');
    expect(newtabHtml).not.toContain('Markoob');
    expect(popupHtml).not.toContain('书签可视化');
    expect(backgroundJs).not.toContain('Markoob');
    expect(packageJson).not.toContain('bookmark-newtab-extension');
    expect(readme).not.toContain('书签可视化新标签页');
  });
});
