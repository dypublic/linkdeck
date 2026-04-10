import {
  getHeaderState,
  getMutationReloadPlan,
  getPageMode,
  getSelectableFolderOptions,
  sortBookmarks
} from './newtab-state.js';

document.addEventListener('DOMContentLoaded', () => {
  const sidebarNav = document.getElementById('sidebar-nav');
  const bookmarksGrid = document.getElementById('bookmarks-grid');
  const currentFolderName = document.getElementById('current-folder-name');
  const currentFolderIcon = document.querySelector('.current-folder-icon');
  const currentContextCopy = document.getElementById('current-context-copy');
  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const noBookmarksMessage = document.getElementById('no-bookmarks-message');
  const noBookmarksText = noBookmarksMessage.querySelector('p');
  const addBookmarkToEmptyFolderButton = document.getElementById('add-bookmark-to-empty-folder');
  const bookmarkModal = document.getElementById('bookmark-modal');
  const folderModal = document.getElementById('folder-modal');
  const bookmarkForm = document.getElementById('bookmark-form');
  const folderForm = document.getElementById('folder-form');
  const modalTitle = document.getElementById('modal-title');
  const folderModalTitle = document.getElementById('folder-modal-title');
  const closeModalButtons = document.querySelectorAll('.close-modal-button, .cancel-button');
  const addFolderButton = document.getElementById('add-folder-button');

  let currentFolderId = '1';
  let allBookmarks = [];
  let currentSortOrder = 'default';

  async function initialize() {
    await loadAllBookmarks();
    renderSidebar();
    await loadAndRenderBookmarks(currentFolderId);
    setupEventListeners();
  }

  async function loadAllBookmarks() {
    return new Promise((resolve) => {
      chrome.bookmarks.getTree((tree) => {
        allBookmarks = tree[0]?.children || [];
        resolve();
      });
    });
  }

  async function getBookmarksInFolder(folderId) {
    return new Promise((resolve) => {
      chrome.bookmarks.getChildren(folderId, (bookmarks) => {
        resolve(bookmarks || []);
      });
    });
  }

  async function getFolderDetails(folderId) {
    return new Promise((resolve) => {
      chrome.bookmarks.get(folderId, (results) => {
        resolve(results?.[0] || { id: folderId, title: '未知文件夹' });
      });
    });
  }

  function renderSidebar() {
    sidebarNav.innerHTML = '';
    const rootList = document.createElement('ul');

    function buildSidebar(nodes, parentElement) {
      nodes.forEach((node) => {
        if (!node.children) {
          return;
        }

        const item = document.createElement('li');
        const link = document.createElement('a');
        const icon = document.createElement('span');
        const title = document.createElement('span');

        link.href = '#';
        link.dataset.folderId = node.id;
        icon.className = 'material-symbols-outlined';
        icon.textContent = 'folder';
        title.textContent = node.title || '未命名文件夹';
        link.append(icon, title);
        item.appendChild(link);

        link.addEventListener('click', async (event) => {
          event.preventDefault();
          currentFolderId = node.id;
          await loadAndRenderBookmarks(currentFolderId, searchInput.value);
          setActiveSidebarItem(currentFolderId);
        });

        if (node.children.length > 0) {
          const subMenu = document.createElement('ul');
          subMenu.className = 'sub-menu';
          buildSidebar(node.children, subMenu);
          item.appendChild(subMenu);
        }

        parentElement.appendChild(item);
      });
    }

    buildSidebar(allBookmarks, rootList);
    sidebarNav.appendChild(rootList);
    setActiveSidebarItem(currentFolderId);
  }

  function setActiveSidebarItem(folderId) {
    document.querySelectorAll('#sidebar-nav li').forEach((item) => item.classList.remove('active'));
    const activeItem = document.querySelector(`#sidebar-nav a[data-folder-id="${folderId}"]`);

    if (!activeItem) {
      return;
    }

    activeItem.parentElement.classList.add('active');
    let parent = activeItem.closest('ul.sub-menu');

    while (parent) {
      const parentItem = parent.closest('li');

      if (parentItem) {
        parentItem.classList.add('active');
      }

      parent = parent.parentElement.closest('ul.sub-menu');
    }
  }

  function updateHeader(folderTitle, query, resultCount) {
    const headerState = getHeaderState({ folderTitle, query, resultCount });
    currentFolderIcon.textContent = headerState.icon;
    currentFolderName.textContent = headerState.title;
    currentContextCopy.textContent = headerState.subtitle;
  }

  function renderBookmarks(bookmarks, query) {
    bookmarksGrid.innerHTML = '';

    if (bookmarks.length === 0) {
      noBookmarksText.textContent = getPageMode(query) === 'search' ? '没有找到匹配的书签。' : '这个文件夹是空的。';
      noBookmarksMessage.style.display = 'flex';
      bookmarksGrid.style.display = 'none';
      return;
    }

    noBookmarksMessage.style.display = 'none';
    bookmarksGrid.style.display = 'grid';

    bookmarks.forEach((bookmark) => {
      bookmarksGrid.appendChild(createBookmarkCard(bookmark));
    });
  }

  function createBookmarkCard(bookmark) {
    const card = document.createElement('div');
    card.className = 'bookmark-card';
    card.dataset.bookmarkId = bookmark.id;

    const favicon = document.createElement('img');
    favicon.className = 'favicon';
    favicon.src = `chrome-extension://${chrome.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(bookmark.url)}&size=32`;
    favicon.alt = '';
    favicon.onerror = () => {
      favicon.src = 'icons/icon16.svg';
    };

    const info = document.createElement('div');
    info.className = 'bookmark-info';

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = bookmark.title || '未命名书签';

    const url = document.createElement('div');
    url.className = 'url';
    url.textContent = new URL(bookmark.url).hostname;

    info.append(title, url);
    card.append(favicon, info);

    const menuButton = document.createElement('button');
    menuButton.className = 'bookmark-menu-button';
    menuButton.innerHTML = '<span class="material-symbols-outlined">more_vert</span>';
    menuButton.title = '操作';

    const dropdown = createDropdownMenu(bookmark);
    card.append(menuButton, dropdown);

    menuButton.addEventListener('click', (event) => {
      event.stopPropagation();
      closeAllDropdowns();
      dropdown.classList.toggle('show');
    });

    card.addEventListener('click', () => {
      chrome.tabs.create({ url: bookmark.url });
    });

    return card;
  }

  function createDropdownMenu(bookmark) {
    const dropdown = document.createElement('div');
    dropdown.className = 'bookmark-dropdown-menu';

    const editButton = document.createElement('button');
    editButton.textContent = '编辑';
    editButton.addEventListener('click', (event) => {
      event.stopPropagation();
      openBookmarkModal(bookmark);
      dropdown.classList.remove('show');
    });

    const deleteButton = document.createElement('button');
    deleteButton.textContent = '删除';
    deleteButton.addEventListener('click', async (event) => {
      event.stopPropagation();

      if (confirm(`确定要删除书签 "${bookmark.title}" 吗？`)) {
        chrome.bookmarks.remove(bookmark.id, async () => {
          await reloadUi('bookmark-delete');
        });
      }

      dropdown.classList.remove('show');
    });

    dropdown.append(editButton, deleteButton);
    return dropdown;
  }

  function closeAllDropdowns() {
    document.querySelectorAll('.bookmark-dropdown-menu.show').forEach((menu) => {
      menu.classList.remove('show');
    });
  }

  async function searchAllBookmarks(query) {
    return new Promise((resolve) => {
      chrome.bookmarks.search(query, (results) => {
        resolve(results || []);
      });
    });
  }

  async function loadAndRenderBookmarks(folderId, query = '') {
    const folderDetails = await getFolderDetails(folderId);
    let bookmarksToRender = [];

    if (getPageMode(query) === 'search') {
      bookmarksToRender = await searchAllBookmarks(query);
    } else {
      bookmarksToRender = await getBookmarksInFolder(folderId);
    }

    const visibleBookmarks = sortBookmarks(
      bookmarksToRender.filter((bookmark) => bookmark.url),
      currentSortOrder
    );

    updateHeader(folderDetails.title, query, visibleBookmarks.length);
    renderBookmarks(visibleBookmarks, query);
  }

  function setupEventListeners() {
    searchInput.addEventListener('input', async (event) => {
      await loadAndRenderBookmarks(currentFolderId, event.target.value);
      setActiveSidebarItem(currentFolderId);
    });

    sortSelect.addEventListener('change', async (event) => {
      currentSortOrder = event.target.value;
      await loadAndRenderBookmarks(currentFolderId, searchInput.value);
    });

    addBookmarkToEmptyFolderButton.addEventListener('click', () => {
      openBookmarkModal(null, currentFolderId);
    });

    closeModalButtons.forEach((button) => {
      button.addEventListener('click', closeAllModals);
    });

    addFolderButton.addEventListener('click', openFolderModal);
    bookmarkForm.addEventListener('submit', handleBookmarkFormSubmit);
    folderForm.addEventListener('submit', handleFolderFormSubmit);

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.bookmark-menu-button')) {
        closeAllDropdowns();
      }
    });
  }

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

  function openBookmarkModal(bookmark = null, defaultFolderId = currentFolderId) {
    bookmarkForm.reset();
    populateFolderSelect(
      document.getElementById('bookmark-folder-select'),
      bookmark ? bookmark.parentId : defaultFolderId
    );

    if (bookmark) {
      modalTitle.textContent = '编辑书签';
      document.getElementById('bookmark-title-input').value = bookmark.title;
      document.getElementById('bookmark-url-input').value = bookmark.url;
      bookmarkForm.dataset.editingId = bookmark.id;
    } else {
      modalTitle.textContent = '添加书签';
      delete bookmarkForm.dataset.editingId;
    }

    bookmarkModal.style.display = 'flex';
    document.getElementById('bookmark-title-input').focus();
  }

  function openFolderModal() {
    folderForm.reset();
    populateFolderSelect(document.getElementById('parent-folder-select'), currentFolderId);
    folderModalTitle.textContent = '创建新文件夹';
    delete folderForm.dataset.editingId;
    folderModal.style.display = 'flex';
    document.getElementById('folder-name-input').focus();
  }

  function closeAllModals() {
    bookmarkModal.style.display = 'none';
    folderModal.style.display = 'none';
  }

  async function reloadUi(operation) {
    const plan = getMutationReloadPlan(operation);
    closeAllModals();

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

  function handleBookmarkFormSubmit(event) {
    event.preventDefault();
    const title = document.getElementById('bookmark-title-input').value.trim();
    const url = document.getElementById('bookmark-url-input').value.trim();
    const parentId = document.getElementById('bookmark-folder-select').value;
    const editingId = bookmarkForm.dataset.editingId;

    if (editingId) {
      chrome.bookmarks.update(editingId, { title, url }, (updatedBookmark) => {
        if (updatedBookmark.parentId !== parentId) {
          chrome.bookmarks.move(editingId, { parentId }, async () => {
            await reloadUi('bookmark-save');
          });
          return;
        }

        reloadUi('bookmark-save');
      });
      return;
    }

    chrome.bookmarks.create({ parentId, title, url }, async () => {
      await reloadUi('bookmark-save');
    });
  }

  function handleFolderFormSubmit(event) {
    event.preventDefault();
    const title = document.getElementById('folder-name-input').value.trim();
    const parentId = document.getElementById('parent-folder-select').value;

    if (!title) {
      alert('文件夹名称不能为空。');
      return;
    }

    chrome.bookmarks.create({ parentId, title }, async () => {
      await reloadUi('folder-create');
    });
  }

  initialize();
});
