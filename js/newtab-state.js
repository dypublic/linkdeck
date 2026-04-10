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

    result.push({
      id: node.id,
      label: `${prefix}${node.title || '未命名文件夹'}`
    });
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
