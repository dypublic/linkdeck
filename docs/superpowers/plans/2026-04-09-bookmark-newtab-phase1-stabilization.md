# Bookmark New Tab Phase 1 Stabilization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stabilize the Chrome extension by removing dead entry points, hiding unfinished UI, making global search explicit, unifying post-mutation refresh, and syncing docs with the supported feature set.

**Architecture:** Keep `js/newtab.js` as the page coordinator, extract deterministic UI-state helpers into `js/newtab-state.js` so they can be tested with Vitest, and simplify `popup` and `background` to one responsibility each. Use lightweight `vitest` + `jsdom` tests for pure state and DOM shell checks, then finish with manual Chrome-extension smoke tests in Chrome.

**Tech Stack:** Manifest V3 Chrome extension, vanilla JavaScript, Vitest, jsdom, npm

---

## File Map

- Create: `package.json`
- Create: `vitest.config.js`
- Create: `js/newtab-state.js`
- Create: `tests/newtab-state.test.js`
- Create: `tests/popup.test.js`
- Create: `tests/newtab-shell.test.js`
- Modify: `newtab.html`
- Modify: `js/newtab.js`
- Modify: `js/background.js`
- Modify: `popup/popup.html`
- Modify: `popup/popup.js`
- Modify: `css/newtab.css`
- Modify: `README.md`
- Delete: `popup.html`
- Delete: `popup.js`

### Responsibility Notes

- `js/newtab.js`: Own DOM wiring, Chrome bookmarks API calls, render/update orchestration, and post-mutation reload flow.
- `js/newtab-state.js`: Own pure helpers for mode detection, header copy, sort behavior, reload planning, and folder option derivation.
- `js/background.js`: Own one favicon-loading path only.
- `popup/popup.html` + `popup/popup.js`: Own a single reliable popup action: open the new-tab page.
- `tests/*.test.js`: Lock the supported behavior before implementation and protect against regressions.

### Task 1: Add Test Harness And UI-State Helpers

**Files:**
- Create: `package.json`
- Create: `vitest.config.js`
- Create: `js/newtab-state.js`
- Create: `tests/newtab-state.test.js`

- [ ] **Step 1: Create the test harness files**

```json
{
  "name": "bookmark-newtab-extension",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "jsdom": "^24.1.0",
    "vitest": "^2.1.1"
  }
}
```

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js']
  }
});
```

- [ ] **Step 2: Install the test dependencies**

Run: `npm install`
Expected: `added ... packages` and a generated lockfile.

- [ ] **Step 3: Write the failing state-helper tests**

```js
import { describe, expect, it } from 'vitest';
import {
  getHeaderState,
  getMutationReloadPlan,
  getPageMode,
  getSelectableFolderOptions,
  sortBookmarks
} from '../js/newtab-state.js';

describe('getPageMode', () => {
  it('returns browse when query is empty', () => {
    expect(getPageMode('')).toBe('browse');
  });

  it('returns search when query has content', () => {
    expect(getPageMode('ai')).toBe('search');
  });
});

describe('getHeaderState', () => {
  it('keeps folder context in browse mode', () => {
    expect(getHeaderState({ folderTitle: '书签栏', query: '', resultCount: 4 })).toEqual({
      icon: 'folder',
      title: '书签栏',
      subtitle: '4 个书签'
    });
  });

  it('switches to explicit global-search copy in search mode', () => {
    expect(getHeaderState({ folderTitle: '书签栏', query: 'ai', resultCount: 2 })).toEqual({
      icon: 'search',
      title: '搜索结果',
      subtitle: '全局搜索 “ai” · 2 个结果'
    });
  });
});

describe('getMutationReloadPlan', () => {
  it('reloads only content for bookmark operations', () => {
    expect(getMutationReloadPlan('bookmark-delete')).toEqual({
      reloadTree: false,
      reloadFolderOptions: false,
      reloadContent: true
    });
  });

  it('reloads tree and folder options for folder operations', () => {
    expect(getMutationReloadPlan('folder-create')).toEqual({
      reloadTree: true,
      reloadFolderOptions: true,
      reloadContent: true
    });
  });
});

describe('getSelectableFolderOptions', () => {
  it('returns real folders only and omits a fake root option', () => {
    const folders = getSelectableFolderOptions([
      {
        id: '1',
        title: '书签栏',
        children: [
          { id: '10', title: 'AI', children: [] },
          { id: '11', title: 'OpenAI', url: 'https://openai.com' }
        ]
      }
    ]);

    expect(folders).toEqual([
      { id: '1', label: '书签栏' },
      { id: '10', label: '  AI' }
    ]);
  });
});

describe('sortBookmarks', () => {
  it('sorts by title ascending without mutating input', () => {
    const bookmarks = [
      { title: 'Zeta', dateAdded: 2 },
      { title: 'Alpha', dateAdded: 1 }
    ];

    expect(sortBookmarks(bookmarks, 'name_asc').map((item) => item.title)).toEqual(['Alpha', 'Zeta']);
    expect(bookmarks.map((item) => item.title)).toEqual(['Zeta', 'Alpha']);
  });
});
```

- [ ] **Step 4: Run the tests to verify they fail**

Run: `npm test -- --run tests/newtab-state.test.js`
Expected: FAIL with `Cannot find module '../js/newtab-state.js'`.

- [ ] **Step 5: Write the minimal helper module**

```js
export function getPageMode(query) {
  return query.trim() ? 'search' : 'browse';
}

export function getHeaderState({ folderTitle, query, resultCount }) {
  if (getPageMode(query) === 'search') {
    return {
      icon: 'search',
      title: '搜索结果',
      subtitle: `全局搜索 “${query.trim()}” · ${resultCount} 个结果`
    };
  }

  return {
    icon: 'folder',
    title: folderTitle || '未命名文件夹',
    subtitle: `${resultCount} 个书签`
  };
}

export function getMutationReloadPlan(operation) {
  if (operation === 'folder-create') {
    return {
      reloadTree: true,
      reloadFolderOptions: true,
      reloadContent: true
    };
  }

  return {
    reloadTree: false,
    reloadFolderOptions: false,
    reloadContent: true
  };
}

export function getSelectableFolderOptions(nodes, prefix = '') {
  const result = [];

  nodes.forEach((node) => {
    if (!node.children) {
      return;
    }

    result.push({ id: node.id, label: `${prefix}${node.title || '未命名文件夹'}` });
    result.push(...getSelectableFolderOptions(node.children, `${prefix}  `));
  });

  return result;
}

export function sortBookmarks(bookmarks, order) {
  switch (order) {
    case 'name_asc':
      return [...bookmarks].sort((a, b) => a.title.localeCompare(b.title));
    case 'name_desc':
      return [...bookmarks].sort((a, b) => b.title.localeCompare(a.title));
    case 'date_added_newest':
      return [...bookmarks].sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
    case 'date_added_oldest':
      return [...bookmarks].sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0));
    default:
      return bookmarks;
  }
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test -- --run tests/newtab-state.test.js`
Expected: PASS.

- [ ] **Step 7: Commit the harness and helper module**

```bash
git add package.json package-lock.json vitest.config.js js/newtab-state.js tests/newtab-state.test.js
git commit -m "test: add extension state test harness"
```

### Task 2: Simplify Popup To One Reliable Action

**Files:**
- Modify: `popup/popup.html`
- Modify: `popup/popup.js`
- Create: `tests/popup.test.js`
- Delete: `popup.html`
- Delete: `popup.js`

- [ ] **Step 1: Write the failing popup tests**

```js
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
```

- [ ] **Step 2: Run the popup test to verify it fails**

Run: `npm test -- --run tests/popup.test.js`
Expected: FAIL with `The requested module '../popup/popup.js' does not provide an export named 'bindPopup'`.

- [ ] **Step 3: Rewrite the popup to export one bind function and remove the refresh button**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>书签可视化</title>
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="container">
    <h1>书签可视化</h1>
    <p>主要功能位于新标签页中。</p>
    <button id="openNewTab">打开新标签页</button>
  </div>
  <div class="footer">版本 1.0</div>
  <script type="module" src="popup.js"></script>
</body>
</html>
```

```js
export function bindPopup({ document, chromeApi, closeWindow }) {
  const openNewTabButton = document.getElementById('openNewTab');

  if (!openNewTabButton) {
    return;
  }

  openNewTabButton.addEventListener('click', () => {
    chromeApi.tabs.create({ url: 'chrome://newtab' });
    closeWindow();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindPopup({
    document,
    chromeApi: chrome,
    closeWindow: () => window.close()
  });
});
```

Run: `rm popup.html popup.js`
Expected: the unused root popup files are removed.

- [ ] **Step 4: Run the popup test to verify it passes**

Run: `npm test -- --run tests/popup.test.js`
Expected: PASS.

- [ ] **Step 5: Commit the popup cleanup**

```bash
git add popup/popup.html popup/popup.js tests/popup.test.js popup.html popup.js
git commit -m "refactor: simplify popup entrypoint"
```

### Task 3: Remove Unfinished Controls And Duplicate Favicon Pathing

**Files:**
- Modify: `newtab.html`
- Modify: `js/newtab.js`
- Modify: `js/background.js`
- Create: `tests/newtab-shell.test.js`

- [ ] **Step 1: Write the failing shell-source tests**

```js
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const newtabHtml = readFileSync(new URL('../newtab.html', import.meta.url), 'utf8');
const newtabJs = readFileSync(new URL('../js/newtab.js', import.meta.url), 'utf8');
const backgroundJs = readFileSync(new URL('../js/background.js', import.meta.url), 'utf8');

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
```

- [ ] **Step 2: Run the shell test to verify it fails**

Run: `npm test -- --run tests/newtab-shell.test.js`
Expected: FAIL because the HTML still contains the unfinished buttons, the JS still references `.png`, and `background.js` still contains the message-based favicon path.

- [ ] **Step 3: Remove the unfinished controls from the HTML and update the logo asset**

```html
<div class="sidebar-footer">
  <button id="add-folder-button" class="sidebar-button">
    <span class="material-symbols-outlined">create_new_folder</span>新建文件夹
  </button>
</div>
```

```html
<div class="logo">
  <img src="icons/icon48.svg" alt="Markoob Logo">
  <span>Markoob</span>
</div>
```

- [ ] **Step 4: Remove list-view logic and the message-based favicon fallback from the scripts**

```js
const currentFolderIcon = document.querySelector('.current-folder-icon');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const noBookmarksMessage = document.getElementById('no-bookmarks-message');
const addBookmarkToEmptyFolderButton = document.getElementById('add-bookmark-to-empty-folder');

let currentFolderId = '1';
let currentSortOrder = 'default';
```

```js
favicon.onerror = () => {
  favicon.src = 'icons/icon16.svg';
};
```

```js
chrome.runtime.onInstalled.addListener(() => {
  console.log('Markoob extension installed/updated.');
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.pathname !== '/_favicon/') {
    return;
  }

  const pageUrl = url.searchParams.get('pageUrl');
  const size = url.searchParams.get('size') || '32';

  if (!pageUrl) {
    return;
  }

  event.respondWith(
    fetch(`https://www.google.com/s2/favicons?domain=${new URL(pageUrl).hostname}&sz=${size}`)
      .then((response) => {
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image')) {
          return fetch(chrome.runtime.getURL('icons/icon16.svg'));
        }

        return response;
      })
      .catch(() => fetch(chrome.runtime.getURL('icons/icon16.svg')))
  );
});
```

- [ ] **Step 5: Run the shell test to verify it passes**

Run: `npm test -- --run tests/newtab-shell.test.js`
Expected: PASS.

- [ ] **Step 6: Commit the shell cleanup**

```bash
git add newtab.html js/newtab.js js/background.js tests/newtab-shell.test.js
git commit -m "refactor: remove unfinished shell controls"
```

### Task 4: Make Global Search And Reload Behavior Explicit

**Files:**
- Modify: `js/newtab-state.js`
- Modify: `js/newtab.js`
- Modify: `newtab.html`
- Modify: `css/newtab.css`
- Modify: `tests/newtab-state.test.js`

- [ ] **Step 1: Extend the failing tests for explicit search copy and reload planning**

```js
it('uses a search icon and global-search subtitle when query has content', () => {
  expect(getHeaderState({ folderTitle: '书签栏', query: 'llm', resultCount: 3 })).toEqual({
    icon: 'search',
    title: '搜索结果',
    subtitle: '全局搜索 “llm” · 3 个结果'
  });
});

it('marks folder creation as a full UI reload operation', () => {
  expect(getMutationReloadPlan('folder-create')).toEqual({
    reloadTree: true,
    reloadFolderOptions: true,
    reloadContent: true
  });
});
```

- [ ] **Step 2: Run the state test to verify it fails**

Run: `npm test -- --run tests/newtab-state.test.js`
Expected: FAIL if the helper contract has drifted while wiring `newtab.js`.

- [ ] **Step 3: Add explicit search-status markup and styles**

```html
<div class="header-title">
  <span class="material-symbols-outlined current-folder-icon">bookmark</span>
  <div>
    <h1 id="current-folder-name">书签栏</h1>
    <p id="current-context-copy" class="current-context-copy">0 个书签</p>
  </div>
</div>
```

```css
.current-context-copy {
  margin: 4px 0 0;
  color: var(--text-color-light);
  font-size: 13px;
}
```

- [ ] **Step 4: Refactor `js/newtab.js` to consume the helpers and use one reload path**

```js
import {
  getHeaderState,
  getMutationReloadPlan,
  getPageMode,
  getSelectableFolderOptions,
  sortBookmarks
} from './newtab-state.js';

const currentContextCopy = document.getElementById('current-context-copy');
```

```js
function updateHeader(folderTitle, query, resultCount) {
  const headerState = getHeaderState({ folderTitle, query, resultCount });
  currentFolderIcon.textContent = headerState.icon;
  currentFolderName.textContent = headerState.title;
  currentContextCopy.textContent = headerState.subtitle;
}
```

```js
async function reloadUi(operation) {
  const plan = getMutationReloadPlan(operation);

  if (plan.reloadTree || plan.reloadFolderOptions) {
    await loadAllBookmarks();
  }

  if (plan.reloadTree) {
    renderSidebar();
  }

  if (plan.reloadContent) {
    await loadAndRenderBookmarks(currentFolderId, searchInput.value);
    setActiveSidebarItem(currentFolderId);
  }
}
```

```js
async function loadAndRenderBookmarks(folderId, query = '') {
  const folderDetails = await getFolderDetails(folderId);
  let bookmarksToRender = [];

  if (getPageMode(query) === 'search') {
    bookmarksToRender = await searchAllBookmarks(query);
  } else {
    bookmarksToRender = await getBookmarksInFolder(folderId);
  }

  const visibleBookmarks = sortBookmarks(bookmarksToRender.filter((bookmark) => bookmark.url), currentSortOrder);
  updateHeader(folderDetails.title, query, visibleBookmarks.length);
  renderBookmarks(visibleBookmarks);
}
```

- [ ] **Step 5: Run the targeted tests to verify they pass**

Run: `npm test -- --run tests/newtab-state.test.js tests/newtab-shell.test.js`
Expected: PASS.

- [ ] **Step 6: Commit the search and reload refactor**

```bash
git add newtab.html css/newtab.css js/newtab.js js/newtab-state.js tests/newtab-state.test.js
git commit -m "refactor: make search and reload states explicit"
```

### Task 5: Clarify Folder Creation Semantics And Sync Documentation

**Files:**
- Modify: `js/newtab.js`
- Modify: `README.md`
- Modify: `tests/newtab-state.test.js`

- [ ] **Step 1: Add the failing folder-option test that removes the fake root choice**

```js
it('does not create a synthetic root option for folder forms', () => {
  const folders = getSelectableFolderOptions([
    { id: '1', title: '书签栏', children: [] },
    { id: '2', title: '其他书签', children: [] }
  ]);

  expect(folders).toEqual([
    { id: '1', label: '书签栏' },
    { id: '2', label: '其他书签' }
  ]);
});
```

- [ ] **Step 2: Run the state test to verify it fails**

Run: `npm test -- --run tests/newtab-state.test.js`
Expected: FAIL if `populateFolderSelect` still depends on the virtual `0` option.

- [ ] **Step 3: Update folder selection to use only real folders and default to the current folder**

```js
function populateFolderSelect(selectElement, selectedFolderId) {
  selectElement.innerHTML = '';

  getSelectableFolderOptions(allBookmarks).forEach(({ id, label }) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = label;
    option.selected = id === selectedFolderId;
    selectElement.appendChild(option);
  });
}
```

```js
function openFolderModal() {
  folderForm.reset();
  populateFolderSelect(document.getElementById('parent-folder-select'), currentFolderId);
  folderModalTitle.textContent = '创建新文件夹';
  delete folderForm.dataset.editingId;
  folderModal.style.display = 'flex';
  document.getElementById('folder-name-input').focus();
}
```

```js
chrome.bookmarks.create({ parentId, title }, () => {
  reloadUi('folder-create');
});
```

- [ ] **Step 4: Rewrite the README to match the supported scope**

```md
## 功能特点

- 替换 Chrome 新标签页，展示当前文件夹中的书签
- 支持全局搜索全部书签
- 支持按名称和添加时间排序当前展示结果
- 支持新增、编辑、删除书签
- 支持创建文件夹
- popup 仅提供打开新标签页的快捷入口

## 当前版本暂不支持

- 设置页
- 完整列表视图
- 复杂文件夹编辑与移动
```

- [ ] **Step 5: Run the full automated suite**

Run: `npm test`
Expected: PASS for `tests/newtab-state.test.js`, `tests/popup.test.js`, and `tests/newtab-shell.test.js`.

- [ ] **Step 6: Run the manual Chrome smoke checklist**

Run:
1. Open `chrome://extensions/`
2. Reload the unpacked extension
3. Open a new tab
4. Verify folder switching works
5. Search for a term and confirm the header reads `搜索结果`
6. Add, edit, and delete a bookmark
7. Create a folder inside the current folder
8. Click the extension icon and confirm popup only opens a new tab

Expected: every supported flow works and no removed control remains visible.

- [ ] **Step 7: Commit the folder-semantics and docs updates**

```bash
git add js/newtab.js README.md tests/newtab-state.test.js
git commit -m "docs: align supported scope with stabilized behavior"
```
