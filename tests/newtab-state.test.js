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
