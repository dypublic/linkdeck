import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { bindPopup } from '../popup/popup.js';

describe('bindPopup', () => {
  let chromeApi;
  let closeWindow;
  let document;

  beforeEach(() => {
    const dom = new JSDOM(`
      <body>
        <button id="openNewTab">打开新标签页</button>
      </body>
    `);

    document = dom.window.document;
    chromeApi = {
      tabs: {
        create: vi.fn()
      }
    };
    closeWindow = vi.fn();
  });

  it('opens chrome://newtab and closes the popup', () => {
    bindPopup({ document, chromeApi, closeWindow });

    document.getElementById('openNewTab').click();

    expect(chromeApi.tabs.create).toHaveBeenCalledWith({ url: 'chrome://newtab' });
    expect(closeWindow).toHaveBeenCalledTimes(1);
  });
});
