import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const newtabHtml = readFileSync(resolve(process.cwd(), 'newtab.html'), 'utf8');
const newtabJs = readFileSync(resolve(process.cwd(), 'js/newtab.js'), 'utf8');
const backgroundJs = readFileSync(resolve(process.cwd(), 'js/background.js'), 'utf8');

describe('new tab shell cleanup', () => {
  it('removes unfinished settings and list-view controls', () => {
    expect(newtabHtml).not.toContain('id="settings-button"');
    expect(newtabHtml).not.toContain('id="view-toggle-button"');
  });

  it('uses the svg assets that actually exist in the repo', () => {
    expect(newtabHtml).toContain('icons/icon48.svg');
    expect(newtabJs).not.toContain('icon16.png');
  });

  it('keeps only the fetch-based favicon implementation in background.js', () => {
    expect(backgroundJs).not.toContain("request.action === 'getFavicon'");
  });
});
