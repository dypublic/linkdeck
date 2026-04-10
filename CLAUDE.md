# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Chrome extension called "书签可视化新标签页" (Bookmark Visualization New Tab) that replaces the default Chrome new tab page with a visual bookmark manager. It displays bookmarks in a card-based grid layout with favicons, titles, and URLs, and provides comprehensive bookmark management capabilities.

## Architecture

### Extension Structure
- **Manifest V3**: Uses Chrome's latest extension architecture
- **Service Worker**: Background script handles favicon fetching and extension lifecycle
- **New Tab Override**: Replaces `chrome://newtab/` with custom `newtab.html`
- **Popup**: Minimal popup interface for extension access

### Key Components

#### 1. New Tab Page (`newtab.html` + `js/newtab.js` + `css/newtab.css`)
- **Sidebar Navigation**: Hierarchical folder tree with recursive rendering
- **Main Content Area**: Grid-based bookmark display with search and sort
- **Modal System**: Add/edit bookmarks and folders via modals
- **Dynamic Rendering**: Real-time updates when bookmarks change

#### 2. Background Service Worker (`js/background.js`)
- **Favicon Service**: Handles favicon requests using Google S2 API with fallback
- **Extension Lifecycle**: Manages installation and updates
- **Fetch Interception**: Serves favicons via service worker fetch handler

#### 3. Popup (`popup/popup.html` + `popup/popup.js`)
- **Quick Access**: Opens new tab page
- **Refresh Functionality**: Triggers bookmark refresh in open new tab pages

### Data Flow
1. **Bookmark Loading**: Uses Chrome's `chrome.bookmarks.getTree()` API
2. **Folder Navigation**: Sidebar clicks trigger bookmark re-rendering
3. **Search**: Real-time filtering across all bookmarks
4. **CRUD Operations**: Direct Chrome bookmarks API integration
5. **Favicon Loading**: Service worker handles favicon requests with caching

## Development Commands

### Chrome Extension Development
- **Load Extension**: Open `chrome://extensions/` → Enable Developer Mode → Load unpacked → Select project folder
- **Reload Extension**: Click refresh button in `chrome://extensions/`
- **Inspect**: Right-click extension icon → Inspect popup OR open new tab → Right-click → Inspect

### File Structure
```
├── manifest.json          # Extension configuration
├── newtab.html           # New tab page HTML
├── css/
│   └── newtab.css        # New tab styling
├── js/
│   ├── newtab.js         # New tab functionality
│   └── background.js     # Service worker
├── popup/
│   ├── popup.html        # Extension popup
│   ├── popup.js          # Popup functionality
│   └── popup.css         # Popup styling
├── icons/                # Extension icons (SVG)
└── README.md             # Chinese documentation
```

### Key APIs Used
- `chrome.bookmarks.*` - Bookmark management
- `chrome.storage.*` - Settings storage (currently unused)
- `chrome.tabs.create()` - Open new tabs
- `chrome.runtime.getURL()` - Extension resource URLs
- `chrome.runtime.onMessage` - Extension messaging

### Testing Checklist
- [ ] Extension loads without errors in `chrome://extensions/`
- [ ] New tab page displays correctly
- [ ] Bookmarks appear with favicons
- [ ] Folder navigation works
- [ ] Search functionality filters bookmarks
- [ ] Add/edit/delete bookmarks works
- [ ] Create/edit folders works
- [ ] Sort options function correctly
- [ ] View mode toggle works (grid/list)
- [ ] Popup opens and buttons work

### Common Issues
- **Favicon Loading**: Check service worker console for favicon fetch errors
- **Bookmark Permissions**: Ensure "Bookmarks" permission is granted in manifest
- **Service Worker**: Check `chrome://extensions/` for service worker errors
- **CORS Issues**: Favicon fetching may fail for some domains

### Development Notes
- Uses Material Symbols for icons (loaded from Google Fonts)
- Responsive design with CSS Grid and Flexbox
- Real-time updates via Chrome bookmarks API callbacks
- Supports both grid and list view modes (list view partially implemented)
- All bookmark operations use Chrome's native bookmark storage