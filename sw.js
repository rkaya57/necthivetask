const CACHE_NAME = 'hive-task-v2-mobile-wallet';
const OFFLINE_URL = '/index.html';

const urlsToCache = [
  '/',
  '/index.html',
  '/login.html',
  '/register.html',
  '/css/style.css',
  '/js/config.js',
  '/js/app.js',
  '/js/particles.js',
  '/js/wallet-connector.js',
  '/assets/logo.png'
];

// Install event
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event
self.addEventListener('fetch', event => {
  // Skip non-HTTP requests (chrome-extension, etc.)
  if (!event.request.url.startsWith('http')) {
    return;
  }

  const request = event.request;
  const destination = request.destination;
  const shouldNetworkFirst = request.mode === 'navigate' || ['document', 'script', 'style'].includes(destination);

  if (shouldNetworkFirst) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.status === 200 && response.type === 'basic') {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, responseToCache));
          }
          return response;
        })
        .catch(() => caches.match(request).then(response => response || caches.match(OFFLINE_URL)))
    );
    return;
  }
  
  event.respondWith(
    caches.match(request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(request).then(response => {
          // Only cache same-origin requests
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(request, responseToCache);
            });
          return response;
        }).catch(() => {
          if (request.mode === 'navigate') {
            return caches.match(OFFLINE_URL);
          }
        });
      })
  );
});

// Background sync for offline submissions
self.addEventListener('sync', event => {
  if (event.tag === 'sync-submissions') {
    event.waitUntil(syncSubmissions());
  }
});

async function syncSubmissions() {
  const pendingSubmissions = await getPendingSubmissions();
  for (const submission of pendingSubmissions) {
    try {
      await submitToServer(submission);
      await removePendingSubmission(submission.id);
    } catch (e) {
      console.error('Sync failed for:', submission.id);
    }
  }
}

function getPendingSubmissions() {
  return new Promise((resolve) => {
    chrome.storage.local.get('pendingSubmissions', (result) => {
      resolve(result.pendingSubmissions || []);
    });
  });
}

function removePendingSubmission(id) {
  return new Promise((resolve) => {
    chrome.storage.local.get('pendingSubmissions', (result) => {
      const pending = result.pendingSubmissions || [];
      const updated = pending.filter(s => s.id !== id);
      chrome.storage.local.set({ pendingSubmissions: updated }, resolve);
    });
  });
}
