chrome.runtime.onInstalled.addListener(() => {
  console.log('LinkDeck extension installed/updated.');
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
