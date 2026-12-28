const CACHE_NAME = 'boda-cache-v2';

// Al instalar, no guardamos archivos críticos para no afectar actualizaciones
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => clients.claim())
    );
});

// Estrategia Network-First solo para recursos del mismo origen (excluye APIs y dominios externos como Apps Script/Firebase)
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const reqUrl = new URL(event.request.url);
    if (reqUrl.origin !== self.location.origin || reqUrl.pathname.startsWith('/api/')) return;
    
    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (response && response.ok && response.type === 'basic') {
                    // Guarda una copia en cache de lo descargado exitosamente
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            })
            .catch(() => {
                // Si falla el internet, intenta buscarlo en cache
                return caches.match(event.request);
            })
    );
});
