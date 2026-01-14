// Service Worker for NoteNote 2026 Digital Planner (PDF Version)

const CACHE_NAME = 'notenote-pdf-v1.0.0';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/manifest.json',
    '/css/styles.css',
    '/js/app.js',
    '/js/pdf-viewer.js',
    '/js/hyperlink-layer.js',
    '/js/drawing-layer.js',
    '/js/text-layer.js',
    '/js/storage-manager.js',
    '/js/ui-manager.js',
    '/js/photo-manager.js',
    '/js/sticker-manager.js',
    '/js/search-manager.js',
    '/js/export-manager.js',
    '/js/calendar-sync.js',
    '/js/google-photos.js',
    '/js/google-drive-backup.js',
    // PDF.js library (loaded from CDN - won't be cached initially)
    // Note: PDF.js will be cached on first load from CDN
];

// Install event - cache assets
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[Service Worker] Caching app assets');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => {
                console.log('[Service Worker] Install complete');
                return self.skipWaiting();
            })
            .catch(err => {
                console.error('[Service Worker] Install failed:', err);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');

    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('[Service Worker] Activation complete');
            return self.clients.claim();
        })
    );
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    // Skip chrome extensions and external requests (except PDF.js CDN)
    const url = new URL(event.request.url);
    const isCDN = url.hostname === 'cdnjs.cloudflare.com' || url.hostname === 'cdn.jsdelivr.net';
    const isSameOrigin = url.origin === self.location.origin;

    if (!isSameOrigin && !isCDN) return;

    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                if (cachedResponse) {
                    // Return cached version and update cache in background
                    fetchAndCache(event.request);
                    return cachedResponse;
                }

                // Not in cache, fetch from network
                return fetchAndCache(event.request);
            })
            .catch(() => {
                // Offline fallback
                if (event.request.destination === 'document') {
                    return caches.match('/index.html');
                }
            })
    );
});

// Helper function to fetch and cache
function fetchAndCache(request) {
    return fetch(request)
        .then(response => {
            // Don't cache non-successful responses
            if (!response || response.status !== 200 || response.type === 'error') {
                return response;
            }

            // Don't cache opaque responses (CORS)
            if (response.type === 'opaque') {
                return response;
            }

            // Clone the response
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
                .then(cache => {
                    cache.put(request, responseToCache);
                });

            return response;
        })
        .catch(err => {
            console.error('[Service Worker] Fetch failed:', err);
            throw err;
        });
}

// Handle messages from clients
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

// Background sync for offline data (Google Drive/Photos)
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-annotations') {
        event.waitUntil(syncAnnotations());
    } else if (event.tag === 'sync-calendar') {
        event.waitUntil(syncCalendar());
    }
});

async function syncAnnotations() {
    console.log('[Service Worker] Background sync: annotations');
    // Sync offline annotations with Google Drive
    // This would be implemented by the google-drive-backup.js module
}

async function syncCalendar() {
    console.log('[Service Worker] Background sync: calendar');
    // Sync calendar events with Google Calendar
    // This would be implemented by the calendar-sync.js module
}

// Push notifications support (future feature)
self.addEventListener('push', (event) => {
    const options = {
        body: event.data ? event.data.text() : 'NoteNote update available',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-72.png',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'open',
                title: 'Open Planner'
            },
            {
                action: 'close',
                title: 'Dismiss'
            }
        ]
    };

    event.waitUntil(
        self.registration.showNotification('NoteNote 2026', options)
    );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    if (event.action === 'open') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});
