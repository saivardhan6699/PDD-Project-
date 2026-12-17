/* ==========================================================================
   NutriBMI - PWA Service Worker
   Handles offline assets caching and custom local routing strategies
   ========================================================================== */

const CACHE_NAME = 'nutribmi-cache-v2';
const ASSETS_TO_CACHE = [
    'index.html',
    'style.css',
    'app.js',
    'bmi.js',
    'tracker.js',
    'exercises.js',
    'tips.js',
    'manifest.json',
    'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap',
    'https://unpkg.com/lucide@latest'
];

// --- Install Service Worker ---
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Pre-caching static assets successfully');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// --- Activate & Clean Old Caches ---
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('[Service Worker] Purging old expired cache:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// --- Fetch Interceptor (Stale-While-Revalidate) ---
self.addEventListener('fetch', (event) => {
    if (!event.request.url.startsWith('http')) return;
    // Never cache API calls — always hit the server
    if (event.request.url.includes('/api/')) return;

    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    // Start a network request in background to update the cache silently
                    fetch(event.request).then((networkResponse) => {
                        if (networkResponse.status === 200) {
                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, networkResponse);
                            });
                        }
                    }).catch(() => {/* Ignore network errors offline */});
                    
                    return cachedResponse;
                }
                
                // Fallback to normal network if not in cache
                return fetch(event.request).then((response) => {
                    // Cache newly fetched assets dynamically
                    if (response.status === 200) {
                        const responseCopy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseCopy);
                        });
                    }
                    return response;
                });
            })
    );
});
