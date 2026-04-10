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

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    bindPopup({
      document,
      chromeApi: chrome,
      closeWindow: () => window.close()
    });
  });
}
