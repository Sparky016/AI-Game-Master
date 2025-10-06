// AI Game Master Service Worker
// Provides offline capability and asset caching

const CACHE_NAME = 'ai-game-master-v1';
const RUNTIME_CACHE = 'ai-game-master-runtime';
const IMAGE_CACHE = 'ai-game-master-images';
const API_CACHE = 'ai-game-master-api';

// Assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/icons/icon-192x192.png',
  '/assets/icons/icon-512x512.png',
  '/assets/fallback-images/default-scene.jpg',
  '/assets/fallback-images/character-placeholder.jpg',
  '/assets/fallback-images/error-scene.jpg'
];

// API endpoints that can be cached
const CACHEABLE_API_PATTERNS = [
  /\/api\/campaigns/,
  /\/api\/characters/,
  /\/api\/character-classes/
];

// Image patterns for caching
const IMAGE_PATTERNS = [
  /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
  /\/generated-images\//,
  /\/character-images\//
];

// Install event - cache static assets
self.addEventListener('install', event => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Static assets cached successfully');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('Failed to cache static assets:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && 
                cacheName !== RUNTIME_CACHE && 
                cacheName !== IMAGE_CACHE && 
                cacheName !== API_CACHE) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Handle different types of requests
  if (isStaticAsset(request)) {
    event.respondWith(handleStaticAsset(request));
  } else if (isImage(request)) {
    event.respondWith(handleImage(request));
  } else if (isAPI(request)) {
    event.respondWith(handleAPI(request));
  } else if (isNavigation(request)) {
    event.respondWith(handleNavigation(request));
  } else {
    event.respondWith(handleRuntime(request));
  }
});

// Message event - handle commands from the app
self.addEventListener('message', event => {
  const { type, payload } = event.data;
  
  switch (type) {
    case 'CACHE_IMAGE':
      handleCacheImageCommand(payload);
      break;
    case 'CLEAR_CACHE':
      handleClearCacheCommand(payload);
      break;
    case 'GET_CACHE_STATUS':
      handleGetCacheStatusCommand(event);
      break;
    case 'PRELOAD_ASSETS':
      handlePreloadAssetsCommand(payload);
      break;
    default:
      console.warn('Unknown message type:', type);
  }
});

// Caching strategies

async function handleStaticAsset(request) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Static asset fetch failed:', error);
    return getFallbackResponse(request);
  }
}

async function handleImage(request) {
  try {
    const cache = await caches.open(IMAGE_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Cache images with size limit
      const responseSize = parseInt(networkResponse.headers.get('content-length') || '0');
      if (responseSize < 5 * 1024 * 1024) { // 5MB limit
        cache.put(request, networkResponse.clone());
      }
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Image fetch failed:', error);
    return getFallbackImage(request);
  }
}

async function handleAPI(request) {
  try {
    // Try network first for API requests
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok && isCacheableAPI(request)) {
      const cache = await caches.open(API_CACHE);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('API fetch failed, trying cache:', error);
    
    // Fallback to cache
    const cache = await caches.open(API_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    return getFallbackAPIResponse(request);
  }
}

async function handleNavigation(request) {
  try {
    const networkResponse = await fetch(request);
    return networkResponse;
  } catch (error) {
    console.error('Navigation fetch failed:', error);
    
    // Return cached index.html for SPA routing
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match('/index.html');
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    return new Response('Offline - Please check your connection', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

async function handleRuntime(request) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Runtime fetch failed:', error);
    
    const cache = await caches.open(RUNTIME_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    return getFallbackResponse(request);
  }
}

// Helper functions

function isStaticAsset(request) {
  const url = new URL(request.url);
  return STATIC_ASSETS.some(asset => url.pathname === asset) ||
         url.pathname.startsWith('/assets/');
}

function isImage(request) {
  const url = new URL(request.url);
  return IMAGE_PATTERNS.some(pattern => pattern.test(url.pathname));
}

function isAPI(request) {
  const url = new URL(request.url);
  return url.pathname.startsWith('/api/') || 
         url.hostname.includes('supabase');
}

function isCacheableAPI(request) {
  const url = new URL(request.url);
  return CACHEABLE_API_PATTERNS.some(pattern => pattern.test(url.pathname));
}

function isNavigation(request) {
  return request.mode === 'navigate';
}

function getFallbackResponse(request) {
  const url = new URL(request.url);
  
  if (url.pathname.endsWith('.html') || isNavigation(request)) {
    return caches.match('/index.html');
  }
  
  return new Response('Resource not available offline', {
    status: 503,
    statusText: 'Service Unavailable'
  });
}

function getFallbackImage(request) {
  const url = new URL(request.url);
  
  if (url.pathname.includes('character')) {
    return caches.match('/assets/fallback-images/character-placeholder.jpg');
  } else if (url.pathname.includes('error')) {
    return caches.match('/assets/fallback-images/error-scene.jpg');
  } else {
    return caches.match('/assets/fallback-images/default-scene.jpg');
  }
}

function getFallbackAPIResponse(request) {
  const url = new URL(request.url);
  
  // Return appropriate offline responses for different API endpoints
  if (url.pathname.includes('/campaigns')) {
    return new Response(JSON.stringify({
      error: 'Offline - Campaign data not available',
      offline: true
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return new Response(JSON.stringify({
    error: 'Service unavailable offline',
    offline: true
  }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Message handlers

async function handleCacheImageCommand(payload) {
  try {
    const { url, prompt } = payload;
    const cache = await caches.open(IMAGE_CACHE);
    
    const response = await fetch(url);
    if (response.ok) {
      await cache.put(url, response);
      console.log('Image cached successfully:', url);
    }
  } catch (error) {
    console.error('Failed to cache image:', error);
  }
}

async function handleClearCacheCommand(payload) {
  try {
    const { cacheType } = payload;
    
    if (cacheType === 'all') {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
    } else {
      await caches.delete(cacheType);
    }
    
    console.log('Cache cleared:', cacheType);
  } catch (error) {
    console.error('Failed to clear cache:', error);
  }
}

async function handleGetCacheStatusCommand(event) {
  try {
    const cacheNames = await caches.keys();
    const cacheStatus = {};
    
    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      cacheStatus[cacheName] = {
        itemCount: keys.length,
        items: keys.map(key => key.url)
      };
    }
    
    event.ports[0].postMessage({
      type: 'CACHE_STATUS_RESPONSE',
      payload: cacheStatus
    });
  } catch (error) {
    console.error('Failed to get cache status:', error);
    event.ports[0].postMessage({
      type: 'CACHE_STATUS_ERROR',
      payload: error.message
    });
  }
}

async function handlePreloadAssetsCommand(payload) {
  try {
    const { assets } = payload;
    const cache = await caches.open(RUNTIME_CACHE);
    
    const preloadPromises = assets.map(async (asset) => {
      try {
        const response = await fetch(asset);
        if (response.ok) {
          await cache.put(asset, response);
        }
      } catch (error) {
        console.warn('Failed to preload asset:', asset, error);
      }
    });
    
    await Promise.allSettled(preloadPromises);
    console.log('Assets preloaded successfully');
  } catch (error) {
    console.error('Failed to preload assets:', error);
  }
}

// Background sync for offline actions
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync-game-actions') {
    event.waitUntil(syncGameActions());
  }
});

async function syncGameActions() {
  try {
    // Get pending actions from IndexedDB
    const pendingActions = await getPendingActions();
    
    for (const action of pendingActions) {
      try {
        // Attempt to sync action
        const response = await fetch(action.url, {
          method: action.method,
          headers: action.headers,
          body: action.body
        });
        
        if (response.ok) {
          await removePendingAction(action.id);
          console.log('Synced action:', action.id);
        }
      } catch (error) {
        console.warn('Failed to sync action:', action.id, error);
      }
    }
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// IndexedDB helpers for offline actions
async function getPendingActions() {
  // Implementation would use IndexedDB to store/retrieve pending actions
  return [];
}

async function removePendingAction(actionId) {
  // Implementation would remove action from IndexedDB
}

console.log('AI Game Master Service Worker loaded');